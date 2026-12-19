import React from "react";
import { useCurrentFrame } from "remotion";
import { C, Card, F, prog, Reveal, Slide, usePop } from "../kit";

export const S15: React.FC = () => {
  const frame = useCurrentFrame();
  const q = usePop(130, 10);
  const take = [
    ["Reasoning sensitivity is real", "Stable across seeds (ρ 0.98) and unlike generic text (ρ −0.56)."],
    ["A better proxy did not pick better models", "−18% KL, yet −8.5 to −12.5 points against equal-memory controls."],
    ["Low-bit reasoning fails by not finishing", "Unfinished share predicts accuracy (ρ −0.94); KL does not (−0.31)."],
  ];
  return (
    <Slide
      n={15}
      tag="Conclusion"
      headline="Measure what fails: for reasoning models, that is ^finishing, not the next token"
      note="Code, settings, run logs and the AI-use disclosure are in the report annexures A–D"
    >
      <div style={{ position: "absolute", left: 120, top: 330, width: 1100, display: "flex", flexDirection: "column", gap: 22 }}>
        {take.map(([h, t], i) => (
          <Reveal key={h} delay={18 + i * 14} kind="left">
            <div style={{ display: "flex", gap: 28, alignItems: "flex-start" }}>
              <div style={{ fontFamily: F.serif, fontSize: 72, fontWeight: 700, color: C.orange, lineHeight: 0.9, width: 60 }}>{i + 1}</div>
              <div>
                <div style={{ fontSize: 34, fontWeight: 700 }}>{h}</div>
                <div style={{ fontSize: 28, color: C.sub, marginTop: 4 }}>{t}</div>
              </div>
            </div>
          </Reveal>
        ))}
        <Reveal delay={70} kind="up" style={{ marginTop: 10 }}>
          <Card style={{ padding: "18px 28px" }}>
            <div style={{ fontFamily: F.mono, fontSize: 24, fontWeight: 600, letterSpacing: 2, color: C.orangeText }}>NEXT</div>
            <div style={{ fontSize: 28, marginTop: 6, lineHeight: 1.35 }}>
              Score allocations by completion rate in short generations · run every control on 3+ seeds · combine LWRSA with finer groups
            </div>
          </Card>
        </Reveal>
      </div>
      <div
        style={{
          position: "absolute",
          left: 1330,
          top: 380,
          width: 470,
          height: 470,
          borderRadius: 235,
          background: C.ink,
          transform: `scale(${q})`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: `0 30px 80px rgba(20,23,31,${0.25 * prog(frame, 140, 30)})`,
        }}
      >
        <div style={{ fontFamily: F.serif, fontSize: 84, fontWeight: 700, color: C.bg, lineHeight: 1 }}>Thank you</div>
        <div style={{ fontSize: 34, color: C.orange, fontWeight: 700, marginTop: 18 }}>Questions?</div>
      </div>
    </Slide>
  );
};
