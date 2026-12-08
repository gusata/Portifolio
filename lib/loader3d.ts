/**
 * First-visit loader: the hero collage's phones, built in three.js, spin in the air while
 * the counter follows the real image loading; their screens cycle through project
 * screenshots. At 100 they turn to face the camera and fly to the exact spot of the collage
 * phones on the page, the canvas fades and the real page takes over.
 *
 * The phones are made in code (no model download) and drawn like components/IPhone.tsx.
 * anime.js drives the finale by animating the three.js objects' plain numeric properties.
 */
import { createTimeline, stagger } from "animejs";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Shot = { src: string; dark: boolean };

const SEEN_KEY = "gsg-loader-seen";
const PHONE_W = 0.9;
const PHONE_H = PHONE_W * (19.5 / 9);
const PHONE_D = 0.085;
const FOV = 22;
const MIN_LOADING_MS = 1500;
const MAX_LOADING_MS = 6000;
/** Optional detailed phone model (.glb). Unset: the phone built in code is used. */
const MODEL_URL = process.env.NEXT_PUBLIC_PHONE_MODEL || "";
const MODEL_TIMEOUT_MS = 3000;

/**
 * Draws a screenshot the way the CSS iPhone does: status bar, island and, for the phone built
 * in code, the black bezel and rounded corners. A model's screen mesh has its own shape, so
 * it gets the bare screen (`framed` false), flipped for glTF texture coordinates.
 */
function drawScreen(img: HTMLImageElement | null, dark: boolean, framed = true) {
  const W = 512;
  const H = Math.round(W * (19.5 / 9));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  if (framed) {
    // Bezel (the plane covers the body's front, minus a thin metal rim).
    g.fillStyle = "#000";
    g.beginPath();
    g.roundRect(0, 0, W, H, W * 0.155);
    g.fill();
  }
  // Screen.
  const pad = framed ? W * 0.034 : 0;
  const sw = W - pad * 2;
  const sh = H - pad * 2;
  g.save();
  g.beginPath();
  g.roundRect(pad, pad, sw, sh, framed ? sw * 0.128 : 0);
  g.clip();
  const bar = sh * 0.06;
  g.fillStyle = dark ? "#000" : "#f5f5f7";
  g.fillRect(pad, pad, sw, sh);
  if (img && img.naturalWidth) {
    // object-fit: cover; object-position: top
    const tw = sw;
    const th = sh - bar;
    const s = Math.max(tw / img.naturalWidth, th / img.naturalHeight);
    const dw = img.naturalWidth * s;
    g.drawImage(img, pad + (tw - dw) / 2, pad + bar, dw, img.naturalHeight * s);
  }
  g.fillStyle = dark ? "#000" : "#f5f5f7";
  g.fillRect(pad, pad, sw, bar);
  g.fillStyle = dark ? "#fff" : "#000";
  g.font = `600 ${Math.round(sw * 0.046)}px -apple-system, system-ui, sans-serif`;
  g.textBaseline = "middle";
  g.fillText("9:41", pad + sw * 0.11, pad + bar * 0.48);
  g.fillStyle = "#000";
  g.beginPath();
  g.roundRect(pad + sw * 0.345, pad + sh * 0.016, sw * 0.31, sh * 0.031, 999);
  g.fill();
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (!framed) tex.flipY = false;
  return tex;
}

/** Loads the optional phone model, centred and scaled to the code phone's height. */
async function loadModel(): Promise<THREE.Object3D | null> {
  if (!MODEL_URL) return null;
  try {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import("three/examples/jsm/loaders/GLTFLoader.js"),
      import("three/examples/jsm/libs/meshopt_decoder.module.js"),
    ]);
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(MODEL_URL);
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = PHONE_H / size.y;
    model.position.copy(center.multiplyScalar(-s));
    model.scale.setScalar(s);
    const wrap = new THREE.Group();
    wrap.add(model);
    return wrap;
  } catch {
    return null;
  }
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** The collage phones' boxes on the page, unrotated, plus their CSS rotation. */
function collageTargets(main: HTMLElement) {
  return [...main.querySelectorAll<HTMLElement>(".collage-phone [data-collage]")].map((el) => {
    const rotEl = el.firstElementChild as HTMLElement;
    const box = rotEl.firstElementChild as HTMLElement;
    const r = box.getBoundingClientRect(); // rotation keeps the centre where it is
    const deg = parseFloat(rotEl.style.transform.match(/rotate\(([-\d.]+)deg\)/)?.[1] ?? "0");
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, h: box.offsetHeight, deg };
  });
}

/**
 * Plays the loader. Resolves when the page is ready for the rest of the intro.
 * Throws if WebGL is not available, so the caller can fall back.
 */
export async function playLoader(main: HTMLElement, finals: Shot[], cycle: Shot[]) {
  const root = document.documentElement;
  const overlay = main.querySelector<HTMLElement>(".loader")!;
  const countEl = overlay.querySelector<HTMLElement>(".loader-count")!;
  const metaEls = [...overlay.querySelectorAll<HTMLElement>(".loader-meta > *")];
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {}

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.className = "loader-canvas";
  overlay.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.1, 100);

  // Fit the idle group (about 3.6 × 2.6 world units) in any window shape.
  const fit = () => {
    const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 2;
    const aspect = innerWidth / innerHeight;
    const dist = Math.max(PHONE_H / (t * 0.54), (finals.length * 1.25 + 0.6) / (t * aspect * 0.86));
    camera.aspect = aspect;
    camera.position.set(0, 0, dist);
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  };
  fit();
  window.addEventListener("resize", fit);

  // Phones: the detailed model when there is one (bounded wait), otherwise built in code.
  const model = await Promise.race([loadModel(), new Promise<null>((r) => setTimeout(() => r(null), MODEL_TIMEOUT_MS))]);
  const n = finals.length;
  const bodyGeo = new RoundedBoxGeometry(PHONE_W, PHONE_H, PHONE_D, 6, 0.11);
  // Lighter titanium on the dark theme, so the phones do not sink into the background.
  const darkTheme = root.dataset.theme === "dark";
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: darkTheme ? 0x8a8a92 : 0x3a3a3e,
    metalness: 0.85,
    roughness: 0.28,
    clearcoat: 0.6,
  });
  const screenGeo = new THREE.PlaneGeometry(PHONE_W * 0.975, PHONE_H * 0.985);
  // Camera module on the back: a raised plate with three lenses, so the back is not a flat slab.
  const bumpGeo = new RoundedBoxGeometry(0.36, 0.36, 0.03, 4, 0.07);
  const lensGeo = new THREE.CylinderGeometry(0.058, 0.064, 0.03, 32);
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0d, metalness: 0.2, roughness: 0.08, clearcoat: 1 });
  const ringMat = new THREE.MeshPhysicalMaterial({ color: 0x55555a, metalness: 1, roughness: 0.25 });
  const makeBump = () => {
    const bump = new THREE.Group();
    bump.add(new THREE.Mesh(bumpGeo, bodyMat));
    for (const [x, y] of [
      [-0.085, 0.085],
      [-0.085, -0.085],
      [0.085, 0],
    ]) {
      const ring = new THREE.Mesh(lensGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, y, -0.012);
      ring.scale.set(1.18, 1, 1.18);
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(x, y, -0.02);
      bump.add(ring, lens);
    }
    // Seen from the back the phone's left is +x, so the module sits at +x, top.
    bump.position.set(PHONE_W / 2 - 0.25, PHONE_H / 2 - 0.25, -PHONE_D / 2 - 0.012);
    return bump;
  };
  const group = new THREE.Group();
  scene.add(group);
  const spread = n === 3 ? [-1.25, 0, 1.25] : n === 2 ? [-0.68, 0.68] : [0];
  const depth = n === 3 ? [-0.5, 0.35, -0.5] : [0, 0];
  const makePhone = () => {
    const screenMat = new THREE.MeshBasicMaterial({ transparent: !model, toneMapped: false });
    if (model) {
      const phone = model.clone(true);
      let found = false;
      phone.traverse((o) => {
        if ((o as THREE.Mesh).isMesh && o.name === "Front_Screen") {
          (o as THREE.Mesh).material = screenMat;
          found = true;
        }
      });
      if (found) return { phone, screenMat };
    }
    const phone = new THREE.Group();
    phone.add(new THREE.Mesh(bodyGeo, bodyMat), makeBump());
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.z = PHONE_D / 2 + 0.002;
    phone.add(screen);
    return { phone, screenMat };
  };
  const phones = finals.map((_, i) => {
    const { phone, screenMat } = makePhone();
    phone.position.set(spread[i], 0, depth[i] ?? 0);
    phone.rotation.set(0.12, -0.6 + i * 1.1, (i - (n - 1) / 2) * -0.06);
    group.add(phone);
    return { phone, mat: screenMat, spin: 1.7 + i * 0.35, cycleAt: i, facing: true };
  });
  const framed = !model;

  // A soft shadow on an invisible floor, so the phones do not float in a void.
  const sc = document.createElement("canvas");
  sc.width = sc.height = 128;
  const sg = sc.getContext("2d")!;
  const grad = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,0.22)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  sg.fillStyle = grad;
  sg.fillRect(0, 0, 128, 128);
  const shadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(n * 1.4 + 1.2, 1.3), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -PHONE_H / 2 - 0.32;
  scene.add(shadow);

  // Textures: final screens first, then the cycle. Progress follows real loading.
  const all = [...finals, ...cycle];
  let loaded = 0;
  const textures: (THREE.Texture | null)[] = new Array(all.length).fill(null);
  const blank = drawScreen(null, true, framed);
  phones.forEach((p) => (p.mat.map = blank));
  const loading = Promise.all(
    all.map((s, i) =>
      loadImage(s.src).then((img) => {
        textures[i] = drawScreen(img, s.dark, framed);
        loaded++;
        // A phone still on the blank screen gets its own screenshot right away.
        if (i < n && phones[i].mat.map === blank) phones[i].mat.map = textures[i];
      }),
    ),
  );
  const cycleTex = (k: number) => {
    if (!cycle.length) return textures[k % n] ?? blank;
    return textures[n + (k % cycle.length)] ?? textures[k % n] ?? blank;
  };

  // Idle loop: spin, float, swap screens while they face away (so the swap is never seen).
  const t0 = performance.now();
  let idle = true;
  let shown = 0;
  let raf = 0;
  let last = t0;
  const frame = () => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;
    if (idle) {
      group.position.y = Math.sin(t * 1.3) * 0.06;
      group.rotation.y = Math.sin(t * 0.5) * 0.12;
      phones.forEach((p, i) => {
        p.phone.rotation.y += p.spin * dt;
        p.phone.position.y = Math.sin(t * 1.6 + i * 1.7) * 0.08;
        const facing = Math.cos(p.phone.rotation.y) > 0;
        if (!facing && p.facing) {
          p.cycleAt += n;
          p.mat.map = cycleTex(p.cycleAt);
        }
        p.facing = facing;
      });
      const target = Math.min(loaded / all.length, (performance.now() - t0) / MIN_LOADING_MS) * 100;
      shown += (target - shown) * (1 - Math.exp(-6 * dt));
      countEl.textContent = String(Math.min(100, Math.round(shown))).padStart(3, "0");
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  const cleanup = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", fit);
    renderer.dispose();
    renderer.forceContextLoss();
    pmrem.dispose();
    renderer.domElement.remove();
  };

  // Skip: any input ends the loader at once.
  let skipped = false;
  let resolveSkip!: () => void;
  const skipP = new Promise<void>((r) => (resolveSkip = r));
  const skipEvents = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
  const onSkip = () => {
    skipped = true;
    resolveSkip();
  };
  skipEvents.forEach((e) => window.addEventListener(e, onSkip, { passive: true }));
  const unSkip = () => skipEvents.forEach((e) => window.removeEventListener(e, onSkip));

  // Wait for the images (bounded), then for the counter to reach 100.
  await Promise.race([
    Promise.all([loading, new Promise((r) => setTimeout(r, MIN_LOADING_MS))]),
    new Promise((r) => setTimeout(r, MAX_LOADING_MS)),
    skipP,
  ]);
  if (!skipped) {
    await Promise.race([
      new Promise<void>((r) => {
        const check = () => (shown > 99.4 ? r() : requestAnimationFrame(check));
        loaded = all.length; // nothing left to wait for
        check();
      }),
      skipP,
    ]);
  }
  countEl.textContent = "100";

  const collage = [...main.querySelectorAll<HTMLElement>("[data-collage]")];
  const showCollage = () =>
    collage.forEach((el) => {
      el.style.opacity = "1";
      el.style.transform = "none";
    });

  if (skipped) {
    unSkip();
    showCollage();
    cleanup();
    root.classList.remove("loader3d");
    return;
  }

  // Finale: final screens on, phones face front and fly to the collage.
  idle = false;
  phones.forEach((p, i) => (p.mat.map = textures[i] ?? blank));
  // The real phones go to their final pose (still under the opaque overlay) so they can be measured.
  showCollage();
  const targets = collageTargets(main);
  const unit = (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * camera.position.z) / innerHeight;

  await new Promise<void>((resolve) => {
    const tl = createTimeline({ defaults: { ease: "inOutCubic" }, onComplete: () => resolve() });
    tl.add(metaEls, { opacity: [1, 0], y: [0, 12], duration: 400, ease: "outQuad", delay: stagger(60) }, 0);
    tl.add(group.position, { x: 0, y: 0, z: 0, duration: 900 }, 0);
    tl.add(group.rotation, { x: 0, y: 0, z: 0, duration: 900 }, 0);
    tl.add(shadowMat, { opacity: 0, duration: 500, ease: "outQuad" }, 0);
    phones.forEach((p, i) => {
      const g = targets[i];
      if (!g) return;
      const turns = Math.ceil(p.phone.rotation.y / (Math.PI * 2) + 0.25) * Math.PI * 2;
      const s = (g.h * unit) / PHONE_H;
      const at = i * 90;
      tl.add(p.phone.rotation, { x: 0, y: turns, z: -THREE.MathUtils.degToRad(g.deg), duration: 1050 }, at);
      tl.add(
        p.phone.position,
        { x: (g.cx - innerWidth / 2) * unit, y: -(g.cy - innerHeight / 2) * unit, z: 0, duration: 1050 },
        at,
      );
      tl.add(p.phone.scale, { x: s, y: s, z: s, duration: 1050 }, at);
    });
    if (skipped) tl.complete();
    skipP.then(() => tl.complete());
  });
  unSkip();

  // Hand over to the page: the real phones are already under the 3D ones; fade the overlay.
  await new Promise<void>((resolve) => {
    createTimeline({ onComplete: () => resolve() }).add(overlay, { opacity: [1, 0], duration: 380, ease: "outQuad" });
  });
  cleanup();
  root.classList.remove("loader3d");
  overlay.style.removeProperty("opacity");
}
