import { Easing, interpolate } from "remotion";
import { loadFont as loadDisplay } from "@remotion/google-fonts/BricolageGrotesque";
import { loadFont as loadAccent } from "@remotion/google-fonts/InstrumentSerif";
import { loadFont as loadBody } from "@remotion/google-fonts/Geist";
import { loadFont as loadMono } from "@remotion/google-fonts/GeistMono";

const display = loadDisplay("normal", { weights: ["400", "600", "700", "800"], subsets: ["latin"] });
const accent = loadAccent("italic", { weights: ["400"], subsets: ["latin"] });
const body = loadBody("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });
const mono = loadMono("normal", { weights: ["400", "500", "600"], subsets: ["latin"] });

export const FONT = {
  display: display.fontFamily,
  accent: accent.fontFamily,
  body: body.fontFamily,
  mono: mono.fontFamily,
};

export const FPS = 60;
export const W = 1920;
export const H = 1080;
export const TOTAL = 13;

// Light palette. Ember = LWRSA, blue = uniform 3-bit, teal = equal-memory controls,
// violet = generic text, graphite = FP16, gold = wrong answers.
export const K = {
  paper: "#FBF8F3",
  paper2: "#F2ECE2",
  ink: "#0F1115",
  sub: "#454B57",
  mute: "#8A8F99",
  line: "#E4DDD1",
  ember: "#F25A1A",
  emberDeep: "#C2410C",
  emberHot: "#FF3D2E",
  emberGold: "#FFB02E",
  blue: "#2F6BFF",
  blueSoft: "#DCE6FF",
  teal: "#0FA47F",
  violet: "#7B61FF",
  graphite: "#555B66",
  gold: "#E3A008",
  unf: "#D4CEC3",
};

export const EMBER_GRAD = `linear-gradient(100deg, ${K.emberHot} 0%, ${K.ember} 45%, ${K.emberGold} 100%)`;

// Slow, cinematic easing curves.
export const OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const INOUT = Easing.bezier(0.65, 0, 0.35, 1);
export const SOFT = Easing.bezier(0.22, 1, 0.36, 1);

/** 0..1 progress between frame a and a+dur, clamped, eased. */
export const p = (frame: number, a: number, dur: number, ease = OUT) =>
  interpolate(frame, [a, a + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Overshooting ease for bars that settle (back-out). */
export const BACK = Easing.bezier(0.34, 1.45, 0.64, 1);

/** Deterministic pseudo-random in [0,1). */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const scale = (d0: number, d1: number, r0: number, r1: number) => (v: number) =>
  r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);

export const fmt = (v: number, dec = 1) => {
  const s = Math.abs(v).toFixed(dec);
  return (v < 0 ? "−" : "") + s;
};
