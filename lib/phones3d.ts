/**
 * The hero phones in 3D (three.js), with anime.js for the choreography.
 *
 * One scene, two modes:
 * - loader (first visit, or ?loader): full-screen; the phones spin while a big counter follows
 *   the real loading of the screenshots, their screens cycling through project shots. At 100
 *   they turn to the front and fly to the collage phones' spots on the page.
 * - hero: the same canvas moves into the collage and the phones stay there for good, tracking
 *   the (hidden) CSS phones' boxes, so layout, parallax and resizing keep working. They tilt
 *   with the mouse and float a little. The scene only renders while the collage is on screen.
 *
 * Later visits start straight in hero mode: the CSS collage plays its intro, then the 3D phones
 * fade in on top of it and the CSS phones hide.
 *
 * The phones are built in code, or come from an optional .glb (NEXT_PUBLIC_PHONE_MODEL); the
 * screens are drawn like components/IPhone.tsx.
 */
import { createTimeline, stagger } from "animejs";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Shot = { src: string; dark: boolean };
export type PhonesStage = { dispose: () => void };

const SEEN_KEY = "gsg-loader-seen";
const PHONE_W = 0.9;
const PHONE_H = PHONE_W * (19.5 / 9);
const PHONE_D = 0.085;
const FOV = 22;
const HERO_DIST = 10;
const MIN_LOADING_MS = 1500;
const MAX_LOADING_MS = 6000;
/**
 * Detailed phone model (.glb, meshopt-compressed or not). If it is missing or slow, the phone
 * built in code is used. NEXT_PUBLIC_PHONE_MODEL overrides the path; set it empty to turn it off.
 */
const MODEL_URL = process.env.NEXT_PUBLIC_PHONE_MODEL ?? "/models/phone.glb";
const MODEL_TIMEOUT_MS = 3000;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 2;

/* ---------- assets ---------- */

/**
 * Draws a phone screen. The phone built in code gets the CSS iPhone's look (bezel, rounded
 * corners, status bar, island); a model's screen (`framed` false) gets only the screenshot,
 * edge to edge, flipped for glTF texture coordinates, since the model has its own island.
 */
function drawScreen(img: HTMLImageElement | null, dark: boolean, framed = true) {
  const W = 512;
  const H = Math.round(W * (19.5 / 9));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  if (!framed) {
    // A model has its own glass, island and camera: just the screenshot, edge to edge.
    g.fillStyle = dark ? "#000" : "#f5f5f7";
    g.fillRect(0, 0, W, H);
    if (img && img.naturalWidth) {
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * s;
      g.drawImage(img, (W - dw) / 2, 0, dw, img.naturalHeight * s); // cover, aligned to the top
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.flipY = false;
    return tex;
  }
  // Phone built in code: black bezel, rounded screen, status bar and island.
  g.fillStyle = "#000";
  g.beginPath();
  g.roundRect(0, 0, W, H, W * 0.155);
  g.fill();
  const pad = W * 0.034;
  const sw = W - pad * 2;
  const sh = H - pad * 2;
  g.save();
  g.beginPath();
  g.roundRect(pad, pad, sw, sh, sw * 0.128);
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
    const model = (await loader.loadAsync(MODEL_URL)).scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = PHONE_H / size.y;
    model.position.copy(center.multiplyScalar(-s));
    model.scale.setScalar(s);
    const wrap = new THREE.Group();
    wrap.add(model);
    return wrap;
  } catch (err) {
    console.warn("[phones3d] phone model not loaded, using the built-in phone:", err);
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

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/* ---------- the page's collage phones ---------- */

function collageEl(main: HTMLElement) {
  return main.querySelector<HTMLElement>(".collage");
}

/** The collage phones' boxes on the page (unrotated) and their CSS rotation. */
function placeholders(main: HTMLElement) {
  return [...main.querySelectorAll<HTMLElement>(".collage-phone [data-collage]")].map((el) => {
    const rotEl = el.firstElementChild as HTMLElement;
    const box = rotEl.firstElementChild as HTMLElement;
    const deg = parseFloat(rotEl.style.transform.match(/rotate\(([-\d.]+)deg\)/)?.[1] ?? "0");
    return { box, rad: -THREE.MathUtils.degToRad(deg) };
  });
}

/* ---------- the scene ---------- */

async function buildStage(main: HTMLElement, finals: Shot[], cycle: Shot[]) {
  const root = document.documentElement;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const canvas = renderer.domElement;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

  const model = await Promise.race([loadModel(), wait(MODEL_TIMEOUT_MS).then(() => null)]);
  const n = finals.length;
  const framed = !model;

  // Phone built in code: rounded body, a camera module on the back, a screen plane.
  const bodyGeo = new RoundedBoxGeometry(PHONE_W, PHONE_H, PHONE_D, 6, 0.11);
  const bodyMat = new THREE.MeshPhysicalMaterial({ metalness: 0.85, roughness: 0.28, clearcoat: 0.6 });
  // Lighter titanium on the dark theme, so the phones do not sink into the background.
  const paintBody = () => bodyMat.color.setHex(root.dataset.theme === "dark" ? 0x8a8a92 : 0x3a3a3e);
  paintBody();
  const themeObs = new MutationObserver(paintBody);
  themeObs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  const screenGeo = new THREE.PlaneGeometry(PHONE_W * 0.975, PHONE_H * 0.985);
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
  const makePhone = () => {
    const mat = new THREE.MeshBasicMaterial({ transparent: framed, toneMapped: false });
    if (model) {
      const phone = model.clone(true);
      let found = false;
      phone.traverse((o) => {
        if ((o as THREE.Mesh).isMesh && o.name === "Front_Screen") {
          (o as THREE.Mesh).material = mat;
          found = true;
        }
      });
      if (found) return { phone, mat };
    }
    const phone = new THREE.Group();
    const screen = new THREE.Mesh(screenGeo, mat);
    screen.position.z = PHONE_D / 2 + 0.002;
    phone.add(new THREE.Mesh(bodyGeo, bodyMat), makeBump(), screen);
    return { phone, mat };
  };

  const group = new THREE.Group();
  scene.add(group);
  const phones = finals.map(() => {
    const { phone, mat } = makePhone();
    group.add(phone);
    return { phone, mat, spin: 0, cycleAt: 0, facing: true };
  });

  // Textures: final screens first, then the cycle.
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

  const dispose = () => {
    themeObs.disconnect();
    renderer.dispose();
    renderer.forceContextLoss();
    pmrem.dispose();
    textures.forEach((t) => t?.dispose());
    canvas.remove();
  };

  return {
    renderer,
    canvas,
    scene,
    camera,
    group,
    phones,
    textures,
    blank,
    loading,
    progress: () => loaded / all.length,
    finalTexture: (i: number) => textures[i] ?? blank,
    cycleTexture: (k: number) => (cycle.length ? textures[n + (k % cycle.length)] : null) ?? textures[k % n] ?? blank,
    dispose,
  };
}

type Stage = Awaited<ReturnType<typeof buildStage>>;

/**
 * Hero mode: the canvas sits in the collage and the phones follow the CSS phones' boxes.
 * Returns a stop function.
 */
function runHero(main: HTMLElement, st: Stage) {
  const collage = collageEl(main)!;
  const { renderer, canvas, camera, scene, phones, group } = st;
  canvas.className = "collage-canvas";
  collage.appendChild(canvas);
  phones.forEach((p, i) => (p.mat.map = st.finalTexture(i)));
  group.position.set(0, 0, 0);
  group.rotation.set(0, 0, 0);

  const size = () => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    camera.position.set(0, 0, HERO_DIST);
    camera.updateProjectionMatrix();
  };
  size();
  const ro = new ResizeObserver(size);
  ro.observe(canvas);

  const slots = placeholders(main);
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const t0 = performance.now();
  let raf = 0;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const R = canvas.getBoundingClientRect();
    if (R.bottom < 0 || R.top > innerHeight || !R.height) return; // off screen: no work
    const t = (performance.now() - t0) / 1000;
    const k = Math.min(1, t / 0.9);
    const ease = k * k * (3 - 2 * k); // tilt and float fade in after the hand-over
    mouse.sx += (mouse.x - mouse.sx) * 0.06;
    mouse.sy += (mouse.y - mouse.sy) * 0.06;
    const unit = (TAN * HERO_DIST) / R.height;
    phones.forEach((p, i) => {
      const s = slots[i];
      if (!s) return;
      const r = s.box.getBoundingClientRect();
      const h = s.box.offsetHeight;
      const float = Math.sin(t * 1.1 + i * 1.9) * h * 0.012 * ease;
      p.phone.position.set(
        (r.left + r.width / 2 - R.left - R.width / 2) * unit,
        -(r.top + r.height / 2 + float - R.top - R.height / 2) * unit,
        0,
      );
      p.phone.scale.setScalar((h * unit) / PHONE_H);
      p.phone.rotation.set(
        ease * (mouse.sy * 0.16 + Math.sin(t * 0.7 + i) * 0.035),
        ease * (mouse.sx * 0.3 + Math.sin(t * 0.55 + i * 1.3) * 0.07),
        s.rad,
      );
    });
    renderer.render(scene, camera);
  };
  frame();

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    window.removeEventListener("pointermove", onMove);
    collage.classList.remove("phones-3d");
  };
}

/* ---------- entry points ---------- */

/**
 * Later visits: once the intro is over, the 3D phones fade in over the CSS ones.
 * Throws if WebGL is not available (the CSS collage simply stays).
 */
export async function startHero(main: HTMLElement, finals: Shot[]): Promise<PhonesStage> {
  const root = document.documentElement;
  const st = await buildStage(main, finals, []);
  await Promise.race([st.loading, wait(4000)]);
  while (root.classList.contains("intro")) await wait(120);
  if (!main.isConnected) {
    st.dispose();
    return { dispose: () => {} };
  }
  st.canvas.style.opacity = "0";
  const stop = runHero(main, st);
  // The 3D phones fade in over the CSS ones (same spot); then the CSS ones hide.
  createTimeline({ onComplete: () => collageEl(main)?.classList.add("phones-3d") }).add(st.canvas, {
    opacity: [0, 1],
    duration: 450,
    ease: "outQuad",
  });
  return {
    dispose: () => {
      stop();
      st.dispose();
    },
  };
}

/**
 * First visit: plays the loader, then hands the scene to the hero.
 * Throws if WebGL is not available, so the caller can fall back.
 */
export async function playLoader(main: HTMLElement, finals: Shot[], cycle: Shot[]): Promise<PhonesStage> {
  const root = document.documentElement;
  const overlay = main.querySelector<HTMLElement>(".loader")!;
  const bg = overlay.querySelector<HTMLElement>(".loader-bg")!;
  const countEl = overlay.querySelector<HTMLElement>(".loader-count")!;
  const metaEls = [...overlay.querySelectorAll<HTMLElement>(".loader-meta > *")];
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {}

  const st = await buildStage(main, finals, cycle);
  const { renderer, canvas, camera, scene, group, phones } = st;
  const n = phones.length;
  canvas.className = "loader-canvas";
  overlay.appendChild(canvas);

  // Fit the spinning group in any window shape.
  const fit = () => {
    const aspect = innerWidth / innerHeight;
    const dist = Math.max(PHONE_H / (TAN * 0.54), (n * 1.25 + 0.6) / (TAN * aspect * 0.86));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = aspect;
    camera.position.set(0, 0, dist);
    camera.updateProjectionMatrix();
  };
  fit();
  window.addEventListener("resize", fit);

  const spread = n === 3 ? [-1.25, 0, 1.25] : n === 2 ? [-0.68, 0.68] : [0];
  const depth = n === 3 ? [-0.5, 0.35, -0.5] : [0, 0, 0];
  phones.forEach((p, i) => {
    p.phone.position.set(spread[i], 0, depth[i]);
    p.phone.rotation.set(0.12, -0.6 + i * 1.1, (i - (n - 1) / 2) * -0.06);
    p.spin = 1.7 + i * 0.35;
    p.cycleAt = i;
  });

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
          p.mat.map = st.cycleTexture(p.cycleAt);
        }
        p.facing = facing;
      });
      const target = Math.min(st.progress(), (now - t0) / MIN_LOADING_MS) * 100;
      shown += (target - shown) * (1 - Math.exp(-6 * dt));
      countEl.textContent = String(Math.min(100, Math.round(shown))).padStart(3, "0");
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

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

  // Wait for the images (bounded), then for the counter to reach 100.
  await Promise.race([Promise.all([st.loading, wait(MIN_LOADING_MS)]), wait(MAX_LOADING_MS), skipP]);
  if (!skipped) {
    let forceDone = false;
    await Promise.race([
      new Promise<void>((r) => {
        const check = () => (shown > 99.4 || forceDone ? r() : requestAnimationFrame(check));
        check();
      }),
      skipP,
      wait(1500).then(() => (forceDone = true)),
    ]);
  }
  countEl.textContent = "100";

  // The page's collage goes to its final pose under the overlay (CSS phones hidden for good),
  // so the 3D phones can be aimed at it.
  const collageItems = [...main.querySelectorAll<HTMLElement>("[data-collage]")];
  collageItems.forEach((el) => {
    el.style.opacity = "1";
    el.style.transform = "none";
  });
  collageEl(main)?.classList.add("phones-3d");

  const finish = () => {
    skipEvents.forEach((e) => window.removeEventListener(e, onSkip));
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", fit);
    scene.remove(shadow);
    shadowMat.map?.dispose();
    shadowMat.dispose();
    const stop = runHero(main, st);
    root.classList.remove("loader3d");
    bg.style.removeProperty("opacity");
    metaEls.forEach((el) => el.style.removeProperty("opacity"));
    return {
      dispose: () => {
        stop();
        st.dispose();
      },
    };
  };

  if (skipped) return finish();

  // Finale: final screens on, phones face front and fly to the collage.
  idle = false;
  phones.forEach((p, i) => (p.mat.map = st.finalTexture(i)));
  const slots = placeholders(main);
  const unit = (TAN * camera.position.z) / innerHeight;

  await new Promise<void>((resolve) => {
    const tl = createTimeline({ defaults: { ease: "inOutCubic" }, onComplete: () => resolve() });
    tl.add(metaEls, { opacity: [1, 0], y: [0, 12], duration: 400, ease: "outQuad", delay: stagger(60) }, 0);
    tl.add(group.position, { x: 0, y: 0, z: 0, duration: 900 }, 0);
    tl.add(group.rotation, { x: 0, y: 0, z: 0, duration: 900 }, 0);
    tl.add(shadowMat, { opacity: 0, duration: 500, ease: "outQuad" }, 0);
    phones.forEach((p, i) => {
      const s = slots[i];
      if (!s) return;
      const r = s.box.getBoundingClientRect();
      const turns = Math.ceil(p.phone.rotation.y / (Math.PI * 2) + 0.25) * Math.PI * 2;
      const scale = (s.box.offsetHeight * unit) / PHONE_H;
      const at = i * 90;
      tl.add(p.phone.rotation, { x: 0, y: turns, z: s.rad, duration: 1050 }, at);
      tl.add(
        p.phone.position,
        {
          x: (r.left + r.width / 2 - innerWidth / 2) * unit,
          y: -(r.top + r.height / 2 - innerHeight / 2) * unit,
          z: 0,
          duration: 1050,
        },
        at,
      );
      tl.add(p.phone.scale, { x: scale, y: scale, z: scale, duration: 1050 }, at);
    });
    // The background leaves as the phones land, revealing the page around them.
    tl.add(bg, { opacity: [1, 0], duration: 420, ease: "outQuad" }, 900);
    skipP.then(() => tl.complete());
  });

  // Same spot on screen, now drawn from inside the collage.
  return finish();
}
