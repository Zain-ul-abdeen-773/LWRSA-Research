import { Spec } from "./Clip";
import { S01, S02, S03, S04, S05 } from "./slidesA";
import { S06, S07 } from "./slidesB";
import { S12, S13, S14, S15 } from "./slidesC";
import { M08, M09 } from "./slidesM";

// 13-slide deck. Transition into each slide, and how long its own animation runs (frames at 60 fps, incl. ~1 s hold).
export const V2: Spec[] = [
  { id: "v2-s01", C: S01, t: "burn", len: 520, burnMap: "burn_center", hue: "ember" },
  { id: "v2-s02", C: S02, t: "flare", len: 540 },
  { id: "v2-s03", C: S03, t: "shatter", len: 560, origin: [1380, 420] },
  { id: "v2-s04", C: S04, t: "ink", len: 560 },
  { id: "v2-s05", C: S05, t: "blinds", len: 560, hue: "ember" },
  { id: "v2-s06", C: S06, t: "glass", len: 520, hue: "blue" },
  { id: "v2-s07", C: S07, t: "zoom", len: 560 },
  { id: "v2-s08", C: M08, t: "mosaic", len: 560 },
  { id: "v2-s09", C: M09, t: "burn", len: 600, burnMap: "burn_corner" },
  { id: "v2-s10", C: S12, t: "blinds", len: 560 },
  { id: "v2-s11", C: S13, t: "flare", len: 540, hue: "ember" },
  { id: "v2-s12", C: S14, t: "glass", len: 520 },
  { id: "v2-s13", C: S15, t: "burn", len: 560, burnMap: "burn_bottom", hue: "ember" },
];
