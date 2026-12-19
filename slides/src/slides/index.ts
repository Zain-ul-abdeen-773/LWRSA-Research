import React from "react";
import { S01 } from "./S01";
import { S02 } from "./S02";
import { S03 } from "./S03";
import { S04 } from "./S04";
import { S05 } from "./S05";
import { S06 } from "./S06";
import { S07 } from "./S07";
import { S08 } from "./S08";
import { S09 } from "./S09";
import { S10 } from "./S10";
import { S11 } from "./S11";
import { S12 } from "./S12";
import { S13 } from "./S13";
import { S14 } from "./S14";
import { S15 } from "./S15";
import { B01 } from "./B01";

export const SLIDES: { id: string; c: React.FC; dur: number }[] = [
  { id: "s01-title", c: S01, dur: 160 },
  { id: "s02-problem", c: S02, dur: 190 },
  { id: "s03-naive", c: S03, dur: 180 },
  { id: "s04-gap", c: S04, dur: 200 },
  { id: "s05-method", c: S05, dur: 160 },
  { id: "s06-design", c: S06, dur: 170 },
  { id: "s07-sensitivity", c: S07, dur: 240 },
  { id: "s08-ablations", c: S08, dur: 190 },
  { id: "s09-proxy", c: S09, dur: 220 },
  { id: "s10-test", c: S10, dur: 210 },
  { id: "s11-seeds", c: S11, dur: 200 },
  { id: "s12-failure", c: S12, dur: 200 },
  { id: "s13-helped", c: S13, dur: 190 },
  { id: "s14-limits", c: S14, dur: 170 },
  { id: "s15-close", c: S15, dur: 200 },
  { id: "b01-allresults", c: B01, dur: 120 },
];
