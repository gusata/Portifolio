/* eslint-disable @next/next/no-img-element */

type Props = { src: string; dark?: boolean; alt?: string };

export function IPhone({ src, dark = true, alt = "" }: Props) {
  return (
    <div className={dark ? "iphone" : "iphone light"}>
      <span className="iphone-btn l" style={{ top: "17%", height: "3.5%" }} />
      <span className="iphone-btn l" style={{ top: "24%", height: "6.5%" }} />
      <span className="iphone-btn l" style={{ top: "32.5%", height: "6.5%" }} />
      <span className="iphone-btn r" style={{ top: "27%", height: "10%" }} />
      <div className="iphone-bezel">
        <div className="iphone-screen">
          <div className="iphone-status" />
          <span className="iphone-time">9:41</span>
          <span className="iphone-batt">
            <span />
          </span>
          <img className="iphone-shot" src={src} alt={alt} loading="lazy" />
          <span className="iphone-island" />
          <span className="iphone-home" />
        </div>
      </div>
    </div>
  );
}
