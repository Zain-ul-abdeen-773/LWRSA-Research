import React from "react";
import { AxisY, C, DrawLine, Eyebrow, scale, Slide, T, VBar } from "../kit";

export const S03: React.FC = () => {
  // left chart: uniform 3-bit collapse
  const Y0 = 470, Y1 = 20;
  const sy = scale(0, 70, Y0, Y1);
  const bars = [
    { l: "FP16", v: 65.33, c: C.grey },
    { l: "GPTQ-W3", v: 41.5, c: C.orange },
    { l: "RTN-W3", v: 28.0, c: C.orange },
    { l: "AWQ-W3", v: 13.17, c: C.orange },
  ];
  // right charts: generic vs reasoning calibration
  const sp = scale(0, 80, 470, 40);
  const sk = scale(0, 0.18, 470, 40);
  return (
    <Slide
      n={3}
      tag="Why naive approaches fail"
      headline="Naive fixes fail: uniform 3-bit ^collapses, and generic-text metrics point the ^wrong way"
      note="Left: macro accuracy, seed 42 · Right: GPTQ-W3 calibrated on WikiText-2 vs on the model’s own reasoning traces (dev split, 32 traces)"
    >
      <div style={{ position: "absolute", left: 120, top: 320 }}>
        <Eyebrow delay={16}>Naive fix 1 · same bits everywhere</Eyebrow>
      </div>
      <svg style={{ position: "absolute", left: 90, top: 370 }} width={800} height={560}>
        <AxisY x={130} y0={Y0} y1={Y1} ticks={[0, 20, 40, 60]} sy={sy} delay={18} gridTo={770} label="Macro accuracy (%)" />
        <DrawLine x1={130} y1={Y0} x2={770} y2={Y0} delay={18} />
        {bars.map((b, i) => {
          const x = 170 + i * 150;
          return (
            <g key={b.l}>
              <VBar x={x} w={100} y0={Y0} y={sy(b.v)} color={b.c} delay={30 + i * 8} />
              <T x={x + 50} y={sy(b.v) - 16} delay={38 + i * 8} num={b.v} anchor="middle" size={32} weight={700} color={i === 0 ? C.ink : C.orangeText} />
              <T x={x + 50} y={Y0 + 40} delay={30 + i * 8} anchor="middle" color={C.sub}>{b.l}</T>
            </g>
          );
        })}
        <DrawLine x1={150} y1={sy(65.33)} x2={770} y2={sy(65.33)} delay={70} dur={30} stroke={C.grey} width={2} dash="8 8" />
        <T x={770} y={sy(65.33) - 12} delay={86} anchor="end" color={C.sub}>FP16 level</T>
      </svg>
      <div style={{ position: "absolute", left: 980, top: 320 }}>
        <Eyebrow delay={60}>Naive fix 2 · calibrate on generic text</Eyebrow>
      </div>
      <svg style={{ position: "absolute", left: 950, top: 370 }} width={880} height={560}>
        {/* panel A: perplexity */}
        <AxisY x={110} y0={470} y1={40} ticks={[0, 20, 40, 60, 80]} sy={sp} delay={64} label="WikiText-2 PPL" />
        <DrawLine x1={110} y1={470} x2={400} y2={470} delay={64} />
        <VBar x={140} w={100} y0={470} y={sp(64.41)} color={C.orange} delay={76} />
        <VBar x={270} w={100} y0={470} y={sp(49.8)} color={C.blue} delay={82} />
        <T x={190} y={sp(64.41) - 14} delay={84} num={64.41} anchor="middle" size={30} weight={700} />
        <T x={320} y={sp(49.8) - 14} delay={90} num={49.8} anchor="middle" size={30} weight={700} color={C.blue} />
        <T x={255} y={30} delay={100} anchor="middle" weight={700} color={C.blue}>Looks 23% better</T>
        {/* panel B: reasoning KL */}
        <AxisY x={560} y0={470} y1={40} ticks={[0, 0.05, 0.1, 0.15]} sy={sk} fmt={(v) => v.toFixed(2)} delay={104} label="Reasoning KL / token" />
        <DrawLine x1={560} y1={470} x2={850} y2={470} delay={104} />
        <VBar x={590} w={100} y0={470} y={sk(0.0541)} color={C.orange} delay={116} />
        <VBar x={720} w={100} y0={470} y={sk(0.1394)} color={C.blue} delay={122} />
        <T x={640} y={sk(0.0541) - 14} delay={124} num={0.0541} dec={3} anchor="middle" size={30} weight={700} />
        <T x={770} y={sk(0.1394) - 14} delay={130} num={0.1394} dec={3} anchor="middle" size={30} weight={700} color={C.blue} />
        <T x={705} y={30} delay={140} anchor="middle" weight={700} color={C.orangeText}>Actually 2.6× worse</T>
        <T x={255} y={515} delay={70} anchor="middle" color={C.sub}>lower = better</T>
        <T x={705} y={515} delay={110} anchor="middle" color={C.sub}>lower = better</T>
      </svg>
      <div style={{ position: "absolute", left: 1120, top: 905, display: "flex", gap: 30, fontSize: 26 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 10 }}><span style={{ width: 22, height: 22, borderRadius: 5, background: C.orange }} />Reasoning-trace calibration</span>
        <span style={{ display: "flex", alignItems: "center", gap: 10 }}><span style={{ width: 22, height: 22, borderRadius: 5, background: C.blue }} />WikiText-2 calibration</span>
      </div>
    </Slide>
  );
};
