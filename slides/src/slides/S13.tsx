import React from "react";
import { AxisY, C, Card, DrawLine, Eyebrow, Reveal, scale, Slide, T, VBar } from "../kit";

export const S13: React.FC = () => {
  const Y0 = 350, Y1 = 30;
  const sy = scale(0, 70, Y0, Y1);
  const right = [
    { l: "FP16", gb: "3.55 GB", v: 65.33, c: C.grey },
    { l: "P1", gb: "1.71 GB", v: 64.0, c: C.orange },
    { l: "AWQ-W4 (B1)", gb: "1.61 GB", v: 63.17, c: C.blue },
    { l: "GPTQ-W4", gb: "1.61 GB", v: 62.83, c: C.blue },
  ];
  return (
    <Slide
      n={13}
      tag="Where it did help"
      headline="Extra bits paid off in two places: ^rescuing broken AWQ, and staying ^near FP16 at 4-bit"
      note="P1 = 4-bit everywhere + four 8-bit blocks (15, 16, 19, 27) · B1 = pre-registered AWQ-W4 baseline · seed 42, paired 95% CIs"
    >
      <div style={{ position: "absolute", left: 120, top: 320 }}><Eyebrow delay={12}>AWQ 3-bit rescue (+1.7% memory)</Eyebrow></div>
      <svg style={{ position: "absolute", left: 70, top: 370 }} width={640} height={520}>
        <AxisY x={130} y0={Y0} y1={Y1} ticks={[0, 20, 40, 60]} sy={sy} delay={14} gridTo={600} label="Macro accuracy (%)" />
        <DrawLine x1={130} y1={Y0} x2={600} y2={Y0} delay={14} />
        <VBar x={180} w={150} y0={Y0} y={sy(13.17)} color={C.blue} delay={26} />
        <VBar x={400} w={150} y0={Y0} y={sy(35.17)} color={C.orange} delay={40} />
        <T x={255} y={sy(13.17) - 16} delay={32} num={13.17} anchor="middle" size={32} weight={700} />
        <T x={475} y={sy(35.17) - 16} delay={46} num={35.17} anchor="middle" size={32} weight={700} color={C.orangeText} />
        <T x={255} y={Y0 + 40} delay={26} anchor="middle" color={C.sub}>AWQ-W3</T>
        <T x={475} y={Y0 + 40} delay={40} anchor="middle" color={C.sub}>LWRSA on AWQ</T>
      </svg>
      <Reveal delay={60} kind="pop" style={{ position: "absolute", left: 140, top: 845, width: 640 }}>
        <Card accent={C.orange} style={{ padding: "14px 22px" }}>
          <div style={{ fontSize: 26, fontWeight: 700, color: C.orangeText }}>+22.0 points [+16.7, +27.5]</div>
          <div style={{ fontSize: 23, color: C.sub }}>No random-block controls were run for AWQ</div>
        </Card>
      </Reveal>
      <div style={{ position: "absolute", left: 820, top: 320 }}><Eyebrow delay={70}>Pre-registered P1 vs FP16 and 4-bit baselines</Eyebrow></div>
      <svg style={{ position: "absolute", left: 770, top: 370 }} width={1080} height={520}>
        <AxisY x={130} y0={Y0} y1={Y1} ticks={[0, 20, 40, 60]} sy={sy} delay={74} gridTo={1030} label="Macro accuracy (%)" />
        <DrawLine x1={130} y1={Y0} x2={1030} y2={Y0} delay={74} />
        {right.map((b, i) => {
          const x = 170 + i * 215;
          return (
            <g key={b.l}>
              <VBar x={x} w={150} y0={Y0} y={sy(b.v)} color={b.c} delay={84 + i * 8} />
              <T x={x + 75} y={sy(b.v) - 16} delay={90 + i * 8} num={b.v} anchor="middle" size={32} weight={700} color={i === 1 ? C.orangeText : C.ink} />
              <T x={x + 75} y={Y0 + 38} delay={84 + i * 8} anchor="middle" weight={600}>{b.l}</T>
              <T x={x + 75} y={Y0 + 70} delay={84 + i * 8} anchor="middle" color={C.sub} size={24}>{b.gb}</T>
            </g>
          );
        })}
      </svg>
      <div style={{ position: "absolute", left: 900, top: 845, width: 940, display: "flex", gap: 20 }}>
        <Reveal delay={124} kind="pop" style={{ flex: 1 }}>
          <Card style={{ padding: "14px 22px" }}>
            <div style={{ fontSize: 25, fontWeight: 700 }}>vs FP16: −1.3 points</div><div style={{ fontSize: 23, color: C.sub }}>at 48% of FP16 memory</div>
          </Card>
        </Reveal>
        <Reveal delay={134} kind="pop" style={{ flex: 1.1 }}>
          <Card style={{ padding: "14px 22px" }}>
            <div style={{ fontSize: 25, fontWeight: 700 }}>vs B1: +0.8 [−4.2, +5.8]</div><div style={{ fontSize: 23, color: C.sub }}>inconclusive (CI crosses 0)</div>
          </Card>
        </Reveal>
      </div>
    </Slide>
  );
};
