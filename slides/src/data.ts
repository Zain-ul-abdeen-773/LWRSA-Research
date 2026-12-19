// All numbers come from the run-2 results (report/stats2.json, analysis_output.txt, report tables).

// 3-bit damage per decoder block (isolated GPTQ-W3, seed 42), each profile scaled to its max.
export const SENS_REASONING = [
  0.246, 0.078, 0.346, 0.264, 0.409, 0.364, 0.495, 0.638, 0.677, 0.666, 0.732, 0.739, 0.69, 0.654,
  0.823, 0.883, 0.896, 0.742, 0.752, 0.839, 0.754, 0.664, 0.529, 0.456, 0.417, 0.396, 0.459, 1.0,
];
export const SENS_WIKI = [
  1.0, 0.261, 0.798, 0.921, 0.771, 0.765, 0.681, 0.666, 0.588, 0.438, 0.408, 0.382, 0.337, 0.243,
  0.283, 0.228, 0.213, 0.238, 0.273, 0.365, 0.296, 0.363, 0.412, 0.449, 0.343, 0.435, 0.466, 0.749,
];
export const PROMOTED_S42 = [14, 15, 19, 27];

// Test results, seed 42 unless noted. gb = weight memory, gsm/math/avg = accuracy %, noans = % of 400 with no final answer
export type Row = { name: string; gb: number; gsm: number; math: number; avg: number; noans: number; devkl: number; tokens: number };
export const R: Record<string, Row> = {
  fp16: { name: "FP16", gb: 3.554, gsm: 69.67, math: 61.0, avg: 65.33, noans: 27.75, devkl: 0, tokens: 1682 },
  p1: { name: "P1 (W4 + four 8-bit)", gb: 1.709, gsm: 72.0, math: 56.0, avg: 64.0, noans: 27.75, devkl: 0.0075, tokens: 1645 },
  gptq4: { name: "GPTQ-W4", gb: 1.614, gsm: 65.67, math: 60.0, avg: 62.83, noans: 31.25, devkl: 0.0098, tokens: 1696 },
  awq4: { name: "AWQ-W4 (B1)", gb: 1.614, gsm: 66.33, math: 60.0, avg: 63.17, noans: 31.5, devkl: 0.0165, tokens: 1680 },
  rtn4: { name: "RTN-W4", gb: 1.614, gsm: 61.0, math: 54.0, avg: 57.5, noans: 38.25, devkl: 0.0248, tokens: 1726 },
  g64: { name: "GPTQ-W3-g64", gb: 1.474, gsm: 56.33, math: 54.0, avg: 55.17, noans: 39.75, devkl: 0.0415, tokens: 1832 },
  fl: { name: "First / Last", gb: 1.473, gsm: 58.33, math: 47.0, avg: 52.67, noans: 41.25, devkl: 0.0472, tokens: 1851 },
  rnd: { name: "Random", gb: 1.473, gsm: 54.33, math: 48.0, avg: 51.17, noans: 44.25, devkl: 0.0456, tokens: 1911 },
  lw42: { name: "LWRSA s42", gb: 1.473, gsm: 60.0, math: 50.0, avg: 55.0, noans: 39.0, devkl: 0.0435, tokens: NaN }, // run 3; tokens not recorded
  lw17: { name: "LWRSA s17", gb: 1.473, gsm: 58.67, math: 49.0, avg: 53.83, noans: 39.0, devkl: 0.0427, tokens: 1799 },
  lw73: { name: "LWRSA s73", gb: 1.473, gsm: 55.67, math: 41.0, avg: 48.33, noans: 45.0, devkl: 0.0421, tokens: 1901 },
  lwawq: { name: "LWRSA on AWQ", gb: 1.473, gsm: 41.33, math: 29.0, avg: 35.17, noans: 57.5, devkl: 0.0623, tokens: 2059 },
  w3: { name: "GPTQ-W3 s42", gb: 1.449, gsm: 41.0, math: 42.0, avg: 41.5, noans: 55.75, devkl: 0.0541, tokens: 2048 },
  w3s17: { name: "GPTQ-W3 s17", gb: 1.449, gsm: 52.67, math: 39.0, avg: 45.83, noans: 46.5, devkl: 0.0527, tokens: 1914 },
  w3s73: { name: "GPTQ-W3 s73", gb: 1.449, gsm: 54.0, math: 40.0, avg: 47.0, noans: 46.0, devkl: 0.0532, tokens: 1951 },
  rtn3: { name: "RTN-W3", gb: 1.449, gsm: 34.0, math: 22.0, avg: 28.0, noans: 66.0, devkl: 0.1351, tokens: 2086 },
  awq3: { name: "AWQ-W3", gb: 1.449, gsm: 17.33, math: 9.0, avg: 13.17, noans: 83.0, devkl: 0.0787, tokens: 2328 },
};

/** share of the 400 test questions answered correctly (pooled, not macro) */
export const pooledCorrect = (r: Row) => (r.gsm * 300 + r.math * 100) / 400;

// Dev KL at B* = 1.473 GB, stitched proxy (seed: w3, fl, random draws, lwrsa)
export const PROXY: Record<string, { w3: number; fl: number; lw: number; rnd: number[] }> = {
  "42": { w3: 0.05407, fl: 0.04884, lw: 0.04424, rnd: [0.04678, 0.0483, 0.04584, 0.04655, 0.04727] },
  "17": { w3: 0.05275, fl: 0.04783, lw: 0.04292, rnd: [0.04558, 0.04931, 0.04533, 0.04568, 0.04594] },
  "73": { w3: 0.05322, fl: 0.04732, lw: 0.04314, rnd: [0.04643, 0.04768, 0.04609, 0.04704, 0.04608] },
};

// Allocation sweep (report Table: KL at B*, seed 42)
export const SWEEP: { name: string; kl: number; kind: "trace" | "uninformed" | "generic" }[] = [
  { name: "LWRSA iso{4}, ¼ profile (selected)", kl: 0.0442, kind: "trace" },
  { name: "Top-k of isolated 3-bit KL", kl: 0.0442, kind: "trace" },
  { name: "LWRSA iso{4}, full profile", kl: 0.0443, kind: "trace" },
  { name: "GPTQ local error", kl: 0.0446, kind: "trace" },
  { name: "LWRSA loo{4}", kl: 0.0447, kind: "trace" },
  { name: "Random (mean of 5)", kl: 0.0469, kind: "uninformed" },
  { name: "Activation variance", kl: 0.048, kind: "generic" },
  { name: "First / Last", kl: 0.0488, kind: "uninformed" },
  { name: "Activation outlier", kl: 0.0489, kind: "generic" },
  { name: "WikiText-2 KL", kl: 0.0508, kind: "generic" },
];
