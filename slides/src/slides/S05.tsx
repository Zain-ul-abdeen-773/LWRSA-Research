import React from "react";
import { useCurrentFrame } from "remotion";
import { C, Card, F, prog, Reveal, Slide } from "../kit";

const steps = [
  ["1", "Profile", "FP16 writes its own reasoning traces on training problems"],
  ["2", "Score", "Quantize one block to 3-bit; measure KL to FP16 on those traces"],
  ["3", "Allocate", "Exact knapsack (DP) picks blocks within budget B"],
  ["4", "Build & test", "Real mixed-precision model on 300 GSM8K + 100 MATH-500"],
];

const Flow: React.FC<{ x: number; y: number; w: number; delay: number }> = ({ x, y, w, delay }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, delay, 16);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: 10 }}>
      <div style={{ position: "absolute", left: 0, top: 3, width: w * p, height: 4, background: C.rule, borderRadius: 2 }} />
      {[0, 1, 2].map((k) => {
        const t = ((frame - delay + k * 14) % 42) / 42;
        return frame > delay + 10 ? (
          <div key={k} style={{ position: "absolute", left: t * (w - 12), top: -1, width: 12, height: 12, borderRadius: 6, background: C.orange, opacity: Math.sin(t * Math.PI) }} />
        ) : null;
      })}
    </div>
  );
};

export const S05: React.FC = () => {
  const cardW = 370, gap = 66, top = 330;
  return (
    <Slide
      n={5}
      tag="Method · LWRSA"
      headline="LWRSA scores each block on the model’s ^own reasoning, then solves an ^exact knapsack"
      note="RTN, GPTQ and AWQ implemented from scratch · weight-only, simulated quantization · group size 128 · 28 decoder blocks"
    >
      {steps.map(([k, h, t], i) => (
        <Reveal key={k} delay={20 + i * 12} kind="pop" style={{ position: "absolute", left: 120 + i * (cardW + gap), top, width: cardW }}>
          <Card accent={i === 2 ? C.orange : undefined} style={{ height: 300 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ width: 54, height: 54, borderRadius: 27, background: i === 2 ? C.orange : C.ink, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.mono, fontSize: 28, fontWeight: 700 }}>{k}</div>
              <div style={{ fontFamily: F.serif, fontSize: 40, fontWeight: 600 }}>{h}</div>
            </div>
            <div style={{ fontSize: 28, lineHeight: 1.35, color: C.sub, marginTop: 22 }}>{t}</div>
          </Card>
        </Reveal>
      ))}
      {[0, 1, 2].map((i) => (
        <Flow key={i} x={120 + (i + 1) * cardW + i * gap + 6} y={top + 146} w={gap - 12} delay={40 + i * 12} />
      ))}
      <div style={{ position: "absolute", left: 120, top: 680, width: 1680, display: "flex", gap: 28 }}>
        <Reveal delay={90} kind="up" style={{ flex: 1 }}>
          <Card>
            <div style={{ fontFamily: F.mono, fontSize: 24, fontWeight: 600, letterSpacing: 2, color: C.sub }}>DAMAGE PROXY</div>
            <div style={{ fontFamily: F.serif, fontSize: 36, marginTop: 12 }}>
              D(<b>b</b>) = mean<sub style={{ fontSize: 24 }}>t</sub> KL( p<sub style={{ fontSize: 24 }}>FP16</sub> ‖ p<sub style={{ fontSize: 24 }}>b</sub> ) ≈ Σ<sub style={{ fontSize: 24 }}>l</sub> d<sub style={{ fontSize: 24 }}>l</sub>(b<sub style={{ fontSize: 24 }}>l</sub>)
            </div>
            <div style={{ fontSize: 26, color: C.sub, marginTop: 8 }}>over response tokens of FP16 reasoning traces</div>
          </Card>
        </Reveal>
        <Reveal delay={102} kind="up" style={{ flex: 1 }}>
          <Card accent={C.orange}>
            <div style={{ fontFamily: F.mono, fontSize: 24, fontWeight: 600, letterSpacing: 2, color: C.orangeText }}>BUDGET CONSTRAINT</div>
            <div style={{ fontFamily: F.serif, fontSize: 36, marginTop: 12 }}>
              min Σ<sub style={{ fontSize: 24 }}>l</sub> d<sub style={{ fontSize: 24 }}>l</sub>(b<sub style={{ fontSize: 24 }}>l</sub>) s.t. mean<sub style={{ fontSize: 24 }}>l</sub> bpw(b<sub style={{ fontSize: 24 }}>l</sub>) ≤ B
            </div>
            <div style={{ fontSize: 26, color: C.sub, marginTop: 8 }}>bpw(b, g) = b + (16 + b) / g, &nbsp;b ∈ {"{3, 4, 8}"}</div>
          </Card>
        </Reveal>
      </div>
    </Slide>
  );
};
