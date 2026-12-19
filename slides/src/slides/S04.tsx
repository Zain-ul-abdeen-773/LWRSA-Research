import React from "react";
import { useCurrentFrame } from "remotion";
import { C, Card, Eyebrow, F, prog, Reveal, Slide, usePop } from "../kit";
import { PROMOTED_S42 } from "../data";

const Cell: React.FC<{ i: number; row: number }> = ({ i, row }) => {
  const frame = useCurrentFrame();
  const appear = usePop(18 + row * 24 + i * 1.4, 13);
  const hot = row === 1 && PROMOTED_S42.includes(i);
  const k = PROMOTED_S42.indexOf(i);
  const turn = hot ? prog(frame, 80 + k * 7, 14) : 0;
  const bump = usePop(80 + Math.max(0, k) * 7, 8);
  return (
    <div
      style={{
        width: 50,
        height: 64,
        borderRadius: 10,
        background: turn > 0.5 ? C.orange : C.blueSoft,
        border: `2px solid ${turn > 0.5 ? C.orange : "#A9C3EC"}`,
        transform: `scale(${appear}) translateY(${hot ? -bump * 14 : 0}px)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: F.mono,
        fontSize: 26,
        fontWeight: 700,
        color: turn > 0.5 ? "#fff" : C.blue,
        boxSizing: "border-box",
      }}
    >
      {turn > 0.5 ? "4" : "3"}
    </div>
  );
};

export const S04: React.FC = () => {
  return (
    <Slide
      n={4}
      tag="Research gap"
      headline="Gap: blocks get the ^same bits, and sensitivity is judged on generic text, ^not on reasoning"
      note="Prior mixed precision: HAWQ (vision, needs gradients); SpQR, SqueezeLLM, OWQ (sensitivity on generic calibration text)"
    >
      <div style={{ position: "absolute", left: 120, top: 330, width: 1680 }}>
        <Eyebrow delay={14}>Uniform (GPTQ, AWQ, RTN): 3 bits in all 28 blocks</Eyebrow>
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          {Array.from({ length: 28 }).map((_, i) => <Cell key={i} i={i} row={0} />)}
        </div>
        <div style={{ marginTop: 34 }}>
          <Eyebrow delay={40} color={C.orangeText}>LWRSA: extra bits only where reasoning is damaged (+1.7% memory)</Eyebrow>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          {Array.from({ length: 28 }).map((_, i) => <Cell key={i} i={i} row={1} />)}
        </div>
      </div>
      <div style={{ position: "absolute", left: 120, top: 640, width: 1680, display: "flex", gap: 28 }}>
        {[
          ["RQ1", "Is reasoning sensitivity concentrated in a few blocks, and different from generic text?"],
          ["RQ2", "At equal memory, does LWRSA lower the proxy damage more than uninformed allocations?"],
          ["RQ3", "Does that translate into higher GSM8K and MATH-500 accuracy?"],
        ].map(([k, t], i) => (
          <Reveal key={k} delay={110 + i * 10} kind="up" style={{ flex: 1 }}>
            <Card style={{ height: 210 }}>
              <div style={{ fontFamily: F.mono, fontSize: 28, fontWeight: 700, color: C.orangeText }}>{k}</div>
              <div style={{ fontSize: 28, lineHeight: 1.32, marginTop: 10 }}>{t}</div>
            </Card>
          </Reveal>
        ))}
      </div>
      <Reveal delay={150} kind="pop" style={{ position: "absolute", left: 120, top: 880 }}>
        <div style={{ fontSize: 26, fontWeight: 600, padding: "10px 22px", borderRadius: 999, background: C.ink, color: C.bg }}>
          Pre-registered: a claim counts only if its paired 95% bootstrap CI (10,000 resamples) lies above zero
        </div>
      </Reveal>
    </Slide>
  );
};
