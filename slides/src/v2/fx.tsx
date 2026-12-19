import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BACK, EMBER_GRAD, FONT, K, OUT, SOFT, TOTAL, fmt, mix, p, rand } from "./theme";

/* ------------------------------------------------------------------ backdrop */

/** Warm paper, slow aurora light, fading dot grid and live film grain. */
export const Backdrop: React.FC<{ seed?: number; hue?: "ember" | "blue" | "mix" }> = ({ seed = 1, hue = "mix" }) => {
  const f = useCurrentFrame();
  const t = f / 60;
  const blob = (i: number, color: string, r: number) => {
    const x = 50 + 38 * Math.sin(t * 0.11 + seed * 1.7 + i * 2.1);
    const y = 50 + 30 * Math.cos(t * 0.09 + seed * 0.9 + i * 1.3);
    return `radial-gradient(${r}px ${r}px at ${x}% ${y}%, ${color}, transparent 70%)`;
  };
  const c1 = hue === "blue" ? "rgba(47,107,255,0.16)" : "rgba(255,106,19,0.16)";
  const c2 = hue === "ember" ? "rgba(255,176,46,0.16)" : "rgba(47,107,255,0.11)";
  const c3 = "rgba(15,164,127,0.08)";
  const gx = (f * 7.3) % 512;
  const gy = (f * 13.1) % 512;
  return (
    <AbsoluteFill style={{ background: K.paper }}>
      <AbsoluteFill style={{ background: [blob(0, c1, 1100), blob(1, c2, 950), blob(2, c3, 900)].join(",") }} />
      <AbsoluteFill
        style={{
          backgroundImage: "radial-gradient(rgba(15,17,21,0.10) 1.2px, transparent 1.4px)",
          backgroundSize: "34px 34px",
          WebkitMaskImage: "radial-gradient(1200px 700px at 70% 20%, black, transparent 75%)",
          maskImage: "radial-gradient(1200px 700px at 70% 20%, black, transparent 75%)",
          opacity: 0.55,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `url(${staticFile("v2/grain.png")})`,
          backgroundPosition: `${gx}px ${gy}px`,
          mixBlendMode: "multiply",
          opacity: 0.07,
        }}
      />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------- glass */

export const glass = (tint = 0.58): React.CSSProperties => ({
  // frosted look without backdrop-filter: headless Chromium intermittently drops
  // backdrop-filter layers from captured frames, so the frost is painted instead
  background: `linear-gradient(160deg, rgba(255,255,255,${Math.min(0.97, tint + 0.3)}) 0%, rgba(255,253,250,${tint + 0.14}) 55%, rgba(255,250,245,${tint + 0.04}) 100%)`,
  border: "1.5px solid rgba(255,255,255,0.9)",
  boxShadow: "0 1px 0 rgba(255,255,255,0.9) inset, 0 30px 70px -20px rgba(60,35,10,0.18), 0 8px 20px -8px rgba(60,35,10,0.10)",
  borderRadius: 28,
});

/* ----------------------------------------------------------------- reveals */

type Kind = "rise" | "tilt" | "left" | "right" | "zoom" | "wipe" | "drop" | "fade";

export const Reveal: React.FC<{
  at: number;
  kind?: Kind;
  dur?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ at, kind = "rise", dur = 54, style, children }) => {
  const f = useCurrentFrame();
  const q = p(f, at, dur, kind === "drop" ? BACK : OUT);
  const o = p(f, at, dur * 0.6, SOFT);
  let tr = "";
  let clip: string | undefined;
  let blur = (1 - q) * 14;
  switch (kind) {
    case "rise": tr = `translateY(${(1 - q) * 70}px)`; break;
    case "tilt": tr = `perspective(1400px) translateY(${(1 - q) * 90}px) rotateX(${(1 - q) * 38}deg)`; break;
    case "left": tr = `translateX(${(1 - q) * -110}px)`; break;
    case "right": tr = `translateX(${(1 - q) * 110}px)`; break;
    case "zoom": tr = `scale(${mix(0.82, 1, q)})`; break;
    case "drop": tr = `translateY(${(1 - q) * -120}px)`; blur = 0; break;
    case "wipe": clip = `inset(0 ${(1 - q) * 100}% 0 0)`; blur = 0; break;
    case "fade": blur = (1 - q) * 6; break;
  }
  return (
    <div
      style={{
        ...style,
        opacity: kind === "wipe" ? 1 : o,
        // at rest, drop transform/clip so the element is painted normally (no composited 3D layer)
        transform: q < 0.999 && tr ? tr : undefined,
        transformOrigin: "50% 100%",
        filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
        clipPath: q < 0.999 ? clip : undefined,
      }}
    >
      {children}
    </div>
  );
};

/* -------------------------------------------------------- kinetic headline */

/** Words in *stars* are set in the italic accent face with the ember gradient. */
export const KHead: React.FC<{
  text: string;
  at: number;
  size?: number;
  width?: number;
  color?: string;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({ text, at, size = 76, width = 1500, color = K.ink, stagger = 1.15, style }) => {
  const f = useCurrentFrame();
  const words = text.split(" ");
  let ci = 0;
  return (
    <div style={{ width, fontFamily: FONT.display, fontWeight: 700, fontSize: size, lineHeight: 1.04, letterSpacing: "-0.035em", color, perspective: 900, ...style }}>
      {words.map((w, wi) => {
        const accent = w.startsWith("*");
        const clean = w.replace(/\*/g, "");
        const chars = [...clean];
        return (
          <span key={wi} style={{ display: "inline-block", whiteSpace: "nowrap", marginRight: "0.24em", paddingBottom: "0.08em" }}>
            {chars.map((c, i) => {
              const k = ci++;
              const q = p(f, at + k * stagger, 46, OUT);
              const st: React.CSSProperties = {
                display: "inline-block",
                transform: q < 0.999 ? `translateY(${(1 - q) * 0.75}em) rotateX(${(1 - q) * -85}deg)` : undefined,
                transformOrigin: "50% 100%",
                opacity: q,
                filter: q < 0.98 ? `blur(${(1 - q) * 10}px)` : undefined,
              };
              if (accent) {
                Object.assign(st, {
                  fontFamily: FONT.accent,
                  fontStyle: "italic",
                  fontWeight: 400,
                  fontSize: "1.12em",
                  letterSpacing: "-0.01em",
                  backgroundImage: EMBER_GRAD,
                  backgroundSize: `${chars.length * 100}% 100%`,
                  backgroundPosition: `${chars.length > 1 ? (i / (chars.length - 1)) * 100 : 0}% 0`,
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                  paddingRight: "0.04em",
                });
              }
              return (
                <span key={i} style={st}>
                  {c}
                </span>
              );
            })}
          </span>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ chrome */

export const Eyebrow: React.FC<{ at: number; children: React.ReactNode; color?: string; style?: React.CSSProperties }> = ({ at, children, color = K.emberDeep, style }) => {
  const f = useCurrentFrame();
  const q = p(f, at, 50);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: FONT.mono, fontSize: 22, fontWeight: 500, letterSpacing: "0.22em", textTransform: "uppercase", color, ...style }}>
      <div style={{ width: 46 * q, height: 3, borderRadius: 2, background: EMBER_GRAD }} />
      <div style={{ opacity: q, transform: `translateX(${(1 - q) * -20}px)` }}>{children}</div>
    </div>
  );
};

/** Big outlined slide number, a section label and a glowing progress line. */
export const Chrome: React.FC<{ n: number; section: string; backup?: boolean }> = ({ n, section, backup }) => {
  const f = useCurrentFrame();
  const q = p(f, 10, 90, SOFT);
  const prog = backup ? 1 : mix((n - 1) / TOTAL, n / TOTAL, p(f, 30, 120, SOFT));
  const label = backup ? "B1" : String(n).padStart(2, "0");
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", right: 96, top: 44, fontFamily: FONT.display, fontWeight: 800, fontSize: 132, lineHeight: 1, letterSpacing: "-0.05em", color: "transparent", WebkitTextStroke: `2px rgba(15,17,21,${0.13 * q})`, transform: `translateY(${(1 - q) * -30}px)` }}>
        {label}
      </div>
      <div style={{ position: "absolute", left: 120, bottom: 46, right: 120, display: "flex", alignItems: "center", gap: 28, opacity: q }}>
        <div style={{ fontFamily: FONT.mono, fontSize: 19, letterSpacing: "0.2em", color: K.mute, textTransform: "uppercase", whiteSpace: "nowrap" }}>LWRSA · {section}</div>
        <div style={{ flex: 1, height: 3, borderRadius: 2, background: "rgba(15,17,21,0.08)", position: "relative" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${prog * 100}%`, borderRadius: 2, background: EMBER_GRAD }} />
          <div style={{ position: "absolute", left: `calc(${prog * 100}% - 7px)`, top: -5.5, width: 14, height: 14, borderRadius: 7, background: K.emberGold, boxShadow: `0 0 18px 6px rgba(255,140,40,0.55)` }} />
        </div>
        <div style={{ fontFamily: FONT.mono, fontSize: 19, letterSpacing: "0.12em", color: K.mute }}>{backup ? "BACKUP" : `${label} / ${TOTAL}`}</div>
      </div>
    </AbsoluteFill>
  );
};

/** Small source note above the footer. */
export const Note: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const f = useCurrentFrame();
  const q = p(f, at, 60);
  return (
    <div style={{ position: "absolute", left: 120, right: 120, bottom: 86, fontFamily: FONT.body, fontSize: 21, color: K.mute, opacity: q, transform: `translateY(${(1 - q) * 12}px)` }}>
      {children}
    </div>
  );
};

/* ------------------------------------------------------------------ count */

export const Count: React.FC<{ to: number; from?: number; at: number; dur?: number; dec?: number; pre?: string; suf?: string; signed?: boolean }> = ({
  to, from = 0, at, dur = 90, dec = 1, pre = "", suf = "", signed,
}) => {
  const f = useCurrentFrame();
  const v = mix(from, to, p(f, at, dur, OUT));
  const s = fmt(v, dec);
  return <>{pre}{signed && v > 0 ? "+" : ""}{s}{suf}</>;
};

/* ----------------------------------------------------------------- embers */

/** Glowing ember particles rising from a box (continuous, deterministic). */
export const Embers: React.FC<{ x: number; y: number; w: number; h?: number; n?: number; at?: number; seed?: number; rise?: number; size?: number }> = ({
  x, y, w, h = 10, n = 26, at = 0, seed = 3, rise = 260, size = 7,
}) => {
  const f = useCurrentFrame();
  const on = p(f, at, 60, SOFT);
  if (on <= 0) return null;
  const items = [];
  for (let i = 0; i < n; i++) {
    const life = 90 + rand(seed * 31 + i) * 110;
    const off = rand(seed * 17 + i * 3) * life;
    const age = ((f - at + off) % life) / life;
    const px = x + rand(seed + i * 7) * w + Math.sin(age * 6 + i) * 14;
    const py = y + rand(seed * 5 + i) * h - age * rise * (0.6 + rand(i * 11 + seed) * 0.6);
    const a = Math.sin(Math.PI * age) * (0.55 + 0.45 * Math.sin(f * 0.4 + i * 1.7)) * on;
    const s = size * (1 - age * 0.6) * (0.6 + rand(i * 13 + seed) * 0.8);
    items.push(
      <div key={i} style={{ position: "absolute", left: px, top: py, width: s, height: s, borderRadius: s, opacity: Math.max(0, a), background: "radial-gradient(circle, #FFF3C4 0%, #FFB02E 40%, rgba(255,80,20,0.0) 72%)", boxShadow: `0 0 ${s * 2.2}px ${s * 0.6}px rgba(255,110,30,0.45)` }} />,
    );
  }
  return <>{items}</>;
};

/* ---------------------------------------------------------- svg chart kit */

export const Grads: React.FC<{ id: string }> = ({ id }) => (
  <defs>
    {[
      ["ember", K.emberGold, K.emberHot],
      ["blue", "#7EA2FF", K.blue],
      ["teal", "#5FD3B2", K.teal],
      ["graphite", "#9AA0AA", K.graphite],
      ["violet", "#B3A3FF", K.violet],
      ["gold", "#FFD66B", K.gold],
    ].map(([n, a, b]) => (
      <linearGradient key={n} id={`${id}-${n}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={a} />
        <stop offset="1" stopColor={b} />
      </linearGradient>
    ))}
    {[
      ["emberH", K.emberHot, K.emberGold],
      ["blueH", K.blue, "#7EA2FF"],
      ["tealH", K.teal, "#5FD3B2"],
    ].map(([n, a, b]) => (
      <linearGradient key={n} id={`${id}-${n}`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={a} />
        <stop offset="1" stopColor={b} />
      </linearGradient>
    ))}
    <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="9" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="160%">
      <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#3C230A" floodOpacity="0.16" />
    </filter>
  </defs>
);

export const Txt: React.FC<{
  x: number; y: number; at: number; children?: React.ReactNode; size?: number; weight?: number; color?: string;
  anchor?: "start" | "middle" | "end"; font?: "body" | "mono" | "display"; num?: number; dec?: number; pre?: string; suf?: string; signed?: boolean; dur?: number; halo?: string;
}> = ({ x, y, at, children, size = 26, weight = 500, color = K.ink, anchor = "start", font = "body", num, dec = 1, pre = "", suf = "", signed, dur = 50, halo }) => {
  const f = useCurrentFrame();
  const q = p(f, at, dur);
  let content: React.ReactNode = children;
  if (num !== undefined) {
    const v = mix(0, num, p(f, at, 90));
    content = `${pre}${signed && v > 0 ? "+" : ""}${fmt(v, dec)}${suf}`;
  }
  return (
    <text x={x} y={y + (1 - q) * 16} textAnchor={anchor} fontFamily={FONT[font]} fontSize={size} fontWeight={weight} fill={color} opacity={q} {...(halo ? { stroke: halo, strokeWidth: 9, strokeLinejoin: "round" as const, paintOrder: "stroke" } : {})}>
      {content}
    </text>
  );
};

export const Line: React.FC<{ x1: number; y1: number; x2: number; y2: number; at: number; dur?: number; color?: string; w?: number; dash?: string; op?: number }> = ({
  x1, y1, x2, y2, at, dur = 60, color = K.ink, w = 2, dash, op = 1,
}) => {
  const f = useCurrentFrame();
  const q = p(f, at, dur, SOFT);
  if (q <= 0) return null;
  return <line x1={x1} y1={y1} x2={mix(x1, x2, q)} y2={mix(y1, y2, q)} stroke={color} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" opacity={op} />;
};

export const AxisL: React.FC<{
  x: number; y0: number; y1: number; ticks: number[]; sy: (v: number) => number; at: number; label: string;
  fmt?: (v: number) => string; gridTo?: number; labelDx?: number;
}> = ({ x, y0, y1, ticks, sy, at, label, fmt: tf = (v) => String(v), gridTo, labelDx = 86 }) => {
  const f = useCurrentFrame();
  return (
    <g>
      <Line x1={x} y1={y0} x2={x} y2={y1} at={at} dur={70} color={K.ink} w={2} />
      {ticks.map((t, i) => {
        const q = p(f, at + 8 + i * 4, 50);
        const y = sy(t);
        return (
          <g key={i} opacity={q}>
            {gridTo !== undefined ? <line x1={x} y1={y} x2={mix(x, gridTo, q)} y2={y} stroke="rgba(15,17,21,0.09)" strokeWidth={1.5} strokeDasharray="2 8" strokeLinecap="round" /> : null}
            <text x={x - 16} y={y + 8} textAnchor="end" fontFamily={FONT.mono} fontSize={21} fill={K.mute}>{tf(t)}</text>
          </g>
        );
      })}
      <text x={x - labelDx} y={(y0 + y1) / 2} transform={`rotate(-90 ${x - labelDx} ${(y0 + y1) / 2})`} textAnchor="middle" fontFamily={FONT.body} fontSize={23} fontWeight={600} fill={K.sub} opacity={p(f, at + 20, 60)}>
        {label}
      </text>
    </g>
  );
};

export const AxisB: React.FC<{
  y: number; x0: number; x1: number; ticks: number[]; sx: (v: number) => number; at: number; label: string;
  fmt?: (v: number) => string; gridTo?: number; labelDy?: number;
}> = ({ y, x0, x1, ticks, sx, at, label, fmt: tf = (v) => String(v), gridTo, labelDy = 70 }) => {
  const f = useCurrentFrame();
  return (
    <g>
      <Line x1={x0} y1={y} x2={x1} y2={y} at={at} dur={70} color={K.ink} w={2} />
      {ticks.map((t, i) => {
        const q = p(f, at + 8 + i * 4, 50);
        const x = sx(t);
        return (
          <g key={i} opacity={q}>
            {gridTo !== undefined ? <line x1={x} y1={y} x2={x} y2={mix(y, gridTo, q)} stroke="rgba(15,17,21,0.09)" strokeWidth={1.5} strokeDasharray="2 8" strokeLinecap="round" /> : null}
            <line x1={x} y1={y} x2={x} y2={y + 9} stroke={K.ink} strokeWidth={2} />
            <text x={x} y={y + 38} textAnchor="middle" fontFamily={FONT.mono} fontSize={21} fill={K.mute}>{tf(t)}</text>
          </g>
        );
      })}
      <text x={(x0 + x1) / 2} y={y + labelDy} textAnchor="middle" fontFamily={FONT.body} fontSize={23} fontWeight={600} fill={K.sub} opacity={p(f, at + 20, 60)}>
        {label}
      </text>
    </g>
  );
};

/** Vertical bar with rounded top that grows with a soft overshoot. */
export const VBar: React.FC<{ x: number; w: number; y0: number; y: number; fill: string; at: number; dur?: number; glow?: string }> = ({ x, w, y0, y, fill, at, dur = 80, glow }) => {
  const f = useCurrentFrame();
  const q = p(f, at, dur, BACK);
  const top = mix(y0, y, q);
  const h = Math.max(0, y0 - top);
  if (h <= 0.5) return null;
  const r = Math.min(12, h / 2, w / 2);
  const d = `M ${x} ${y0} L ${x} ${top + r} Q ${x} ${top} ${x + r} ${top} L ${x + w - r} ${top} Q ${x + w} ${top} ${x + w} ${top + r} L ${x + w} ${y0} Z`;
  return <path d={d} fill={fill} filter={glow} />;
};

/** Horizontal bar growing from x0. */
export const HBar: React.FC<{ x0: number; x: number; y: number; h: number; fill: string; at: number; dur?: number; r?: number }> = ({ x0, x, y, h, fill, at, dur = 80, r = 8 }) => {
  const f = useCurrentFrame();
  const q = p(f, at, dur, OUT);
  const w = (x - x0) * q;
  if (w <= 0.5) return null;
  return <rect x={x0} y={y} width={w} height={h} rx={Math.min(r, w / 2)} fill={fill} />;
};

/** Dot that pops in, with an optional slow pulsing ring. */
export const Dot: React.FC<{ x: number; y: number; r?: number; fill: string; at: number; ring?: boolean; stroke?: string }> = ({ x, y, r = 12, fill, at, ring, stroke = "#fff" }) => {
  const f = useCurrentFrame();
  const q = p(f, at, 40, BACK);
  if (q <= 0) return null;
  const pulse = ring ? ((f - at) % 90) / 90 : 0;
  return (
    <g>
      {ring && f > at + 30 ? <circle cx={x} cy={y} r={r + pulse * 26} fill="none" stroke={fill} strokeWidth={2.5} opacity={(1 - pulse) * 0.6} /> : null}
      <circle cx={x} cy={y} r={r * q} fill={fill} stroke={stroke} strokeWidth={3} />
    </g>
  );
};

/** Path drawn progressively, with a glowing head while it draws. */
export const DrawPath: React.FC<{ d: string; len: number; at: number; dur?: number; color: string; w?: number; dash?: string; head?: boolean; pts?: [number, number][] }> = ({
  d, len, at, dur = 120, color, w = 4, dash, head, pts,
}) => {
  const f = useCurrentFrame();
  const q = p(f, at, dur, SOFT);
  if (q <= 0) return null;
  let hx = 0, hy = 0;
  if (head && pts && q < 1) {
    const idx = q * (pts.length - 1);
    const i0 = Math.floor(idx), t = idx - i0;
    const a = pts[i0], b = pts[Math.min(pts.length - 1, i0 + 1)];
    hx = mix(a[0], b[0], t); hy = mix(a[1], b[1], t);
  }
  return (
    <g>
      {dash ? (
        <path d={d} fill="none" stroke={color} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" strokeLinejoin="round" style={{ clipPath: `inset(0 ${(1 - q) * 100}% 0 0)` }} />
      ) : (
        <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - q)} />
      )}
      {head && q < 1 ? (
        <>
          <circle cx={hx} cy={hy} r={16} fill={color} opacity={0.25} />
          <circle cx={hx} cy={hy} r={7} fill="#fff" stroke={color} strokeWidth={3} />
        </>
      ) : null}
    </g>
  );
};

/** Hand-drawn ring around a point. */
export const Ring: React.FC<{ x: number; y: number; r: number; at: number; color?: string }> = ({ x, y, r, at, color = K.ember }) => {
  const f = useCurrentFrame();
  const q = p(f, at, 50, SOFT);
  if (q <= 0) return null;
  const c = 2 * Math.PI * r;
  return <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={3.5} strokeDasharray={c} strokeDashoffset={c * (1 - q)} transform={`rotate(-90 ${x} ${y})`} strokeLinecap="round" />;
};

/** Legend chip. */
export const Key: React.FC<{ color: string; label: string; shape?: "dot" | "box" | "line" | "dash" }> = ({ color, label, shape = "dot" }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: FONT.body, fontSize: 23, fontWeight: 500, color: K.sub }}>
    {shape === "line" || shape === "dash" ? (
      <div style={{ width: 34, height: 0, borderTop: `4px ${shape === "dash" ? "dashed" : "solid"} ${color}` }} />
    ) : (
      <div style={{ width: 18, height: 18, borderRadius: shape === "dot" ? 9 : 5, background: color }} />
    )}
    {label}
  </div>
);

export { Img };
