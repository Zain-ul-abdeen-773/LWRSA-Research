import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont as loadSerif } from "@remotion/google-fonts/Fraunces";
import { loadFont as loadSans } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

const serif = loadSerif("normal", { weights: ["500", "600", "700"], subsets: ["latin"] });
const sans = loadSans("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });
const mono = loadMono("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });

export const F = { serif: serif.fontFamily, sans: sans.fontFamily, mono: mono.fontFamily };

// Light, high-contrast palette (dark ink on warm off-white)
export const C = {
  bg: "#F6F4EF",
  card: "#FFFFFF",
  ink: "#14171F",
  sub: "#4E5462",
  faint: "#8C909B",
  grid: "#E2DED4",
  rule: "#CFCABE",
  orange: "#E0561B", // LWRSA
  orangeText: "#B5440F",
  orangeSoft: "#FBE3D6",
  blue: "#2364C8", // uniform / generic
  blueSoft: "#DCE8F8",
  teal: "#0B8A6B", // controls
  tealSoft: "#D5EFE7",
  grey: "#6B7080", // FP16
  gold: "#C99400",
};

export const TOTAL = 15;
export const FPS = 30;

export const EASE = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);

/** 0→1 progress between start and start+dur frames (clamped, eased). */
export const prog = (frame: number, start: number, dur: number, easing = EASE) =>
  interpolate(frame, [start, start + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

/** Springy 0→1 with a small overshoot. */
export const usePop = (delay: number, damping = 11) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, stiffness: 160, mass: 0.7 } });
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------------- Reveal wrappers ---------------- */
type RevealKind = "up" | "down" | "left" | "right" | "pop" | "blur" | "fade";
export const Reveal: React.FC<{
  delay: number;
  kind?: RevealKind;
  dur?: number;
  dist?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ delay, kind = "up", dur = 22, dist = 60, style, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = prog(frame, delay, dur);
  const s = spring({ frame: frame - delay, fps, config: { damping: 12, stiffness: 150, mass: 0.7 } });
  let transform = "";
  let filter = "";
  let opacity = p;
  if (kind === "up") transform = `translateY(${(1 - p) * dist}px)`;
  if (kind === "down") transform = `translateY(${-(1 - p) * dist}px)`;
  if (kind === "left") transform = `translateX(${-(1 - p) * dist * 2}px)`;
  if (kind === "right") transform = `translateX(${(1 - p) * dist * 2}px)`;
  if (kind === "pop") {
    transform = `scale(${0.3 + 0.7 * s})`;
    opacity = Math.min(1, s * 1.6);
  }
  if (kind === "blur") {
    filter = `blur(${(1 - p) * 18}px)`;
    transform = `scale(${1 + (1 - p) * 0.12})`;
  }
  return <div style={{ opacity, transform, filter, ...style }}>{children}</div>;
};

/* ---------------- Count-up ---------------- */
export const Count: React.FC<{
  to: number;
  from?: number;
  delay: number;
  dur?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  style?: React.CSSProperties;
}> = ({ to, from = 0, delay, dur = 40, decimals = 1, prefix = "", suffix = "", style }) => {
  const frame = useCurrentFrame();
  const v = lerp(from, to, prog(frame, delay, dur, EASE_IN_OUT));
  const sign = v < 0 ? "−" : "";
  return (
    <span style={{ fontVariantNumeric: "tabular-nums", ...style }}>
      {prefix}
      {sign}
      {Math.abs(v).toFixed(decimals)}
      {suffix}
    </span>
  );
};

/* ---------------- Headline: words rise and sharpen one by one ---------------- */
// Wrap a word in ^…^ to colour it with the accent.
export const Headline: React.FC<{ text: string; delay?: number; size?: number; width?: number }> = ({
  text,
  delay = 8,
  size = 64,
  width = 1640,
}) => {
  const frame = useCurrentFrame();
  const words = text.split(" ");
  return (
    <div
      style={{
        fontFamily: F.serif,
        fontWeight: 600,
        fontSize: size,
        lineHeight: 1.12,
        letterSpacing: -1.2,
        color: C.ink,
        width,
        display: "flex",
        flexWrap: "wrap",
        columnGap: size * 0.26,
      }}
    >
      {words.map((w, i) => {
        const hl = w.startsWith("^");
        const clean = w.replace(/\^/g, "");
        const p = prog(frame, delay + i * 2.2, 20);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: p,
              transform: `translateY(${(1 - p) * 38}px)`,
              filter: `blur(${(1 - p) * 10}px)`,
              color: hl ? C.orangeText : C.ink,
            }}
          >
            {clean}
          </span>
        );
      })}
    </div>
  );
};

/* ---------------- Slide frame ---------------- */
export const Slide: React.FC<{
  n: number;
  tag: string;
  headline: string;
  hsize?: number;
  note?: string;
  children: React.ReactNode;
  backup?: boolean;
}> = ({ n, tag, headline, hsize = 62, note, children, backup }) => {
  const frame = useCurrentFrame();
  // opening wipe: an accent panel sweeps across, then the slide is revealed
  const wipeIn = prog(frame, 0, 10, EASE_IN_OUT);
  const wipeOut = prog(frame, 9, 12, EASE_IN_OUT);
  const tagP = prog(frame, 6, 18);
  const bar = prog(frame, 4, 26);
  const foot = prog(frame, 14, 30);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily: F.sans, color: C.ink }}>
      {/* soft moving light in a corner */}
      <div
        style={{
          position: "absolute",
          right: -260 + Math.sin(frame / 50) * 40,
          top: -300 + Math.cos(frame / 60) * 30,
          width: 820,
          height: 820,
          borderRadius: 410,
          background: "radial-gradient(circle, rgba(224,86,27,0.10), rgba(224,86,27,0) 70%)",
        }}
      />
      {/* tag row */}
      <div
        style={{
          position: "absolute",
          left: 120,
          top: 84,
          display: "flex",
          alignItems: "center",
          gap: 18,
          opacity: tagP,
          transform: `translateX(${(1 - tagP) * -80}px)`,
        }}
      >
        <div style={{ width: 54 * bar, height: 6, borderRadius: 3, background: C.orange }} />
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            fontWeight: 600,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.orangeText,
          }}
        >
          {tag}
        </span>
      </div>
      <div style={{ position: "absolute", left: 120, top: 130 }}>
        <Headline text={headline} size={hsize} />
      </div>
      {/* evidence area */}
      <AbsoluteFill>{children}</AbsoluteFill>
      {/* note line (source / n) */}
      {note ? (
        <div
          style={{
            position: "absolute",
            left: 120,
            bottom: 92,
            fontSize: 24,
            color: C.sub,
            opacity: foot,
          }}
        >
          {note}
        </div>
      ) : null}
      {/* footer */}
      <div
        style={{
          position: "absolute",
          left: 120,
          right: 120,
          bottom: 40,
          height: 30,
          display: "flex",
          alignItems: "center",
          gap: 28,
          opacity: foot,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.faint, whiteSpace: "nowrap" }}>
          LWRSA · CS 493 CCP · GIKI
        </span>
        <div style={{ flex: 1, display: "flex", gap: 6 }}>
          {Array.from({ length: TOTAL }).map((_, i) => {
            const done = i < n - 1;
            const cur = i === n - 1 && !backup;
            return (
              <div
                key={i}
                style={{ flex: 1, height: 6, borderRadius: 3, background: C.grid, overflow: "hidden" }}
              >
                <div
                  style={{
                    width: `${done ? 100 : cur ? 100 * prog(frame, 16, 40) : 0}%`,
                    height: "100%",
                    background: cur ? C.orange : C.rule,
                  }}
                />
              </div>
            );
          })}
        </div>
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.faint }}>
          {backup ? "Backup" : `${String(n).padStart(2, "0")} / ${TOTAL}`}
        </span>
      </div>
      {/* opening wipe */}
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${-100 + 100 * wipeIn + 100 * wipeOut}%`,
          width: "100%",
          background: C.orange,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${-100 + 100 * prog(frame, 3, 10, EASE_IN_OUT) + 100 * prog(frame, 12, 12, EASE_IN_OUT)}%`,
          width: "100%",
          background: C.ink,
        }}
      />
    </AbsoluteFill>
  );
};

/* ---------------- Chart helpers ---------------- */
export const scale = (d0: number, d1: number, r0: number, r1: number) => (v: number) =>
  r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);

/** A line that draws itself. */
export const DrawLine: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  delay: number;
  dur?: number;
  stroke?: string;
  width?: number;
  dash?: string;
}> = ({ x1, y1, x2, y2, delay, dur = 20, stroke = C.ink, width = 2, dash }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, delay, dur);
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x1 + (x2 - x1) * p}
      y2={y1 + (y2 - y1) * p}
      stroke={stroke}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeLinecap="round"
    />
  );
};

/** Hand-drawn style circle that draws itself around a point. */
export const DrawCircle: React.FC<{
  cx: number;
  cy: number;
  r: number;
  delay: number;
  color?: string;
  width?: number;
  dur?: number;
}> = ({ cx, cy, r, delay, color = C.orange, width = 4, dur = 22 }) => {
  const frame = useCurrentFrame();
  const len = 2 * Math.PI * r;
  const p = prog(frame, delay, dur);
  return (
    <circle
      cx={cx}
      cy={cy}
      r={r}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeDasharray={len}
      strokeDashoffset={len * (1 - p)}
      transform={`rotate(-90 ${cx} ${cy})`}
      strokeLinecap="round"
    />
  );
};

/** Axis with ticks + labels, drawn in SVG coordinates. */
export const AxisY: React.FC<{
  x: number;
  y0: number; // bottom pixel
  y1: number; // top pixel
  ticks: number[];
  sy: (v: number) => number;
  fmt?: (v: number) => string;
  delay: number;
  gridTo?: number; // x pixel the grid runs to
  label?: string;
  labelDx?: number;
}> = ({ x, y0, y1, ticks, sy, fmt = (v) => String(v), delay, gridTo, label, labelDx = 92 }) => {
  const frame = useCurrentFrame();
  return (
    <g>
      <DrawLine x1={x} y1={y0} x2={x} y2={y1} delay={delay} stroke={C.ink} width={2} />
      {ticks.map((t, i) => {
        const p = prog(frame, delay + 6 + i * 2, 16);
        const y = sy(t);
        return (
          <g key={i} opacity={p}>
            {gridTo !== undefined ? (
              <line x1={x} y1={y} x2={x + (gridTo - x) * p} y2={y} stroke={C.grid} strokeWidth={2} />
            ) : null}
            <line x1={x - 10} y1={y} x2={x} y2={y} stroke={C.ink} strokeWidth={2} />
            <text
              x={x - 18}
              y={y + 9}
              textAnchor="end"
              fontFamily={F.sans}
              fontSize={26}
              fill={C.sub}
            >
              {fmt(t)}
            </text>
          </g>
        );
      })}
      {label ? (
        <text
          x={x - labelDx}
          y={(y0 + y1) / 2}
          transform={`rotate(-90 ${x - labelDx} ${(y0 + y1) / 2})`}
          textAnchor="middle"
          fontFamily={F.sans}
          fontSize={26}
          fontWeight={600}
          fill={C.ink}
          opacity={prog(frame, delay + 10, 20)}
        >
          {label}
        </text>
      ) : null}
    </g>
  );
};

export const AxisX: React.FC<{
  y: number;
  x0: number;
  x1: number;
  ticks: number[];
  sx: (v: number) => number;
  fmt?: (v: number) => string;
  delay: number;
  gridTo?: number; // y pixel the grid runs to
  label?: string;
  labelDy?: number;
}> = ({ y, x0, x1, ticks, sx, fmt = (v) => String(v), delay, gridTo, label, labelDy = 78 }) => {
  const frame = useCurrentFrame();
  return (
    <g>
      <DrawLine x1={x0} y1={y} x2={x1} y2={y} delay={delay} stroke={C.ink} width={2} />
      {ticks.map((t, i) => {
        const p = prog(frame, delay + 6 + i * 2, 16);
        const x = sx(t);
        return (
          <g key={i} opacity={p}>
            {gridTo !== undefined ? (
              <line x1={x} y1={y} x2={x} y2={y + (gridTo - y) * p} stroke={C.grid} strokeWidth={2} />
            ) : null}
            <line x1={x} y1={y} x2={x} y2={y + 10} stroke={C.ink} strokeWidth={2} />
            <text x={x} y={y + 40} textAnchor="middle" fontFamily={F.sans} fontSize={26} fill={C.sub}>
              {fmt(t)}
            </text>
          </g>
        );
      })}
      {label ? (
        <text
          x={(x0 + x1) / 2}
          y={y + labelDy}
          textAnchor="middle"
          fontFamily={F.sans}
          fontSize={26}
          fontWeight={600}
          fill={C.ink}
          opacity={prog(frame, delay + 10, 20)}
        >
          {label}
        </text>
      ) : null}
    </g>
  );
};

/** Pill / chip */
export const Chip: React.FC<{ children: React.ReactNode; color?: string; bg?: string; style?: React.CSSProperties }> = ({
  children,
  color = C.ink,
  bg = C.card,
  style,
}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 12,
      padding: "12px 24px",
      borderRadius: 999,
      background: bg,
      border: `2px solid ${C.grid}`,
      color,
      fontSize: 28,
      fontWeight: 600,
      ...style,
    }}
  >
    {children}
  </div>
);

export const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; accent?: string }> = ({
  children,
  style,
  accent,
}) => (
  <div
    style={{
      background: C.card,
      borderRadius: 22,
      border: `2px solid ${accent ?? C.grid}`,
      boxShadow: "0 18px 50px rgba(20,23,31,0.07)",
      padding: "30px 36px",
      boxSizing: "border-box",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Legend swatch + label */
export const Key: React.FC<{ color: string; label: string; shape?: "box" | "dot" | "line" }> = ({
  color,
  label,
  shape = "box",
}) => (
  <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 26, color: C.ink }}>
    {shape === "line" ? (
      <div style={{ width: 36, height: 5, borderRadius: 3, background: color }} />
    ) : (
      <div style={{ width: 24, height: 24, borderRadius: shape === "dot" ? 12 : 6, background: color }} />
    )}
    <span>{label}</span>
  </div>
);

/* ---------------- SVG chart parts ---------------- */
export const fmtN = (v: number, d = 1) => `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(d)}`;

/** SVG text that fades/slides in, optional count-up of a number. */
export const T: React.FC<{
  x: number;
  y: number;
  delay: number;
  children?: React.ReactNode;
  num?: number;
  dec?: number;
  pre?: string;
  suf?: string;
  size?: number;
  weight?: number;
  color?: string;
  anchor?: "start" | "middle" | "end";
  font?: string;
}> = ({ x, y, delay, children, num, dec = 1, pre = "", suf = "", size = 26, weight = 500, color = C.ink, anchor = "start", font }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, delay, 16);
  const c = num !== undefined ? fmtN(num * prog(frame, delay, 30, EASE_IN_OUT), dec) : null;
  return (
    <text
      x={x}
      y={y + (1 - p) * 14}
      textAnchor={anchor}
      fontFamily={font ?? F.sans}
      fontSize={size}
      fontWeight={weight}
      fill={color}
      opacity={p}
      style={{ fontVariantNumeric: "tabular-nums" }}
    >
      {c !== null ? `${pre}${c}${suf}` : children}
    </text>
  );
};

/** Vertical bar growing up from baseline y0 to y. */
export const VBar: React.FC<{ x: number; w: number; y0: number; y: number; color: string; delay: number; opacity?: number }> = ({
  x, w, y0, y, color, delay, opacity = 1,
}) => {
  const s = usePop(delay, 14);
  const h = Math.max(0, (y0 - y) * s);
  return <rect x={x} y={y0 - h} width={w} height={h} rx={6} fill={color} opacity={opacity} />;
};

/** Horizontal bar growing right from x0 to x. */
export const HBar: React.FC<{ y: number; h: number; x0: number; x: number; color: string; delay: number; opacity?: number }> = ({
  y, h, x0, x, color, delay, opacity = 1,
}) => {
  const s = usePop(delay, 14);
  const w = Math.max(0, (x - x0) * s);
  return <rect x={x0} y={y} width={w} height={h} rx={6} fill={color} opacity={opacity} />;
};

export const PopDot: React.FC<{ x: number; y: number; r?: number; color: string; delay: number; ring?: string }> = ({
  x, y, r = 13, color, delay, ring = C.bg,
}) => {
  const s = usePop(delay);
  return <circle cx={x} cy={y} r={Math.max(0, r * s)} fill={color} stroke={ring} strokeWidth={4} />;
};

/** A path that draws itself (give its approximate length). */
export const DrawPath: React.FC<{ d: string; len: number; delay: number; dur?: number; stroke?: string; width?: number; fill?: string }> = ({
  d, len, delay, dur = 30, stroke = C.ink, width = 3, fill = "none",
}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, delay, dur);
  return (
    <path d={d} fill={fill} stroke={stroke} strokeWidth={width} strokeDasharray={len} strokeDashoffset={len * (1 - p)} strokeLinecap="round" strokeLinejoin="round" />
  );
};

/** Small caps label above a chart / panel */
export const Eyebrow: React.FC<{ children: React.ReactNode; delay: number; color?: string }> = ({ children, delay, color = C.sub }) => (
  <Reveal delay={delay} kind="left" dist={30}>
    <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 2, color, fontWeight: 600, textTransform: "uppercase" }}>{children}</div>
  </Reveal>
);
