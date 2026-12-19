import React from "react";
import { AxisX, C, Card, DrawLine, Key, PopDot, Reveal, scale, Slide, T } from "../kit";

export const S11: React.FC = () => {
  const sx = scale(35, 60, 200, 1150);
  const rows = [
    { s: "Seed 42", w3: 41.5, lw: 42.67, d: "+1.2 [−4.5, +6.8]", v: "inconclusive" },
    { s: "Seed 17", w3: 45.83, lw: 53.83, d: "+8.0 [+2.5, +13.7]", v: "supported" },
    { s: "Seed 73", w3: 47.0, lw: 48.33, d: "+1.3 [−3.7, +6.3]", v: "inconclusive" },
  ];
  return (
    <Slide
      n={11}
      tag="Result 4 · three seeds"
      headline="Against plain 3-bit, LWRSA was ahead on ^every seed, but only ^+3.5 points pooled"
      note="Macro accuracy, 400 questions per seed · LWRSA costs +1.7% memory (1.473 vs 1.449 GB) · CIs: paired bootstrap, 10,000 resamples"
    >
      <div style={{ position: "absolute", left: 270, top: 318, display: "flex", gap: 36 }}>
        <Reveal delay={12} kind="fade"><Key color={C.blue} label="Uniform GPTQ-W3" shape="dot" /></Reveal>
        <Reveal delay={16} kind="fade"><Key color={C.orange} label="LWRSA" shape="dot" /></Reveal>
      </div>
      <svg style={{ position: "absolute", left: 70, top: 360 }} width={1200} height={460}>
        {rows.map((r, i) => {
          const y = 60 + i * 110;
          return (
            <g key={r.s}>
              <T x={150} y={y + 10} delay={18 + i * 6} anchor="end" weight={700} size={30}>{r.s}</T>
              <DrawLine x1={200} y1={y} x2={1150} y2={y} delay={18 + i * 6} stroke={C.grid} width={2} />
              <PopDot x={sx(r.w3)} y={y} r={15} color={C.blue} delay={36 + i * 14} />
              <DrawLine x1={sx(r.w3) + 16} y1={y} x2={sx(r.lw) - 16} y2={y} delay={44 + i * 14} stroke={C.orange} width={6} />
              <PopDot x={sx(r.lw)} y={y} r={17} color={C.orange} delay={54 + i * 14} />
              <T x={sx(r.w3) - 24} y={y + 9} delay={40 + i * 14} anchor="end" size={24} color={C.blue} num={r.w3} />
              <T x={sx(r.lw) + 24} y={y + 9} delay={58 + i * 14} anchor="start" size={24} weight={700} color={C.orangeText} num={r.lw} />
            </g>
          );
        })}
        <AxisX y={370} x0={200} x1={1150} ticks={[35, 40, 45, 50, 55, 60]} sx={sx} delay={20} label="Macro accuracy (%)" labelDy={72} />
      </svg>
      <div style={{ position: "absolute", left: 1320, top: 382, width: 480, display: "flex", flexDirection: "column", gap: 28 }}>
        {rows.map((r, i) => (
          <Reveal key={r.s} delay={64 + i * 14} kind="right">
            <div style={{ fontSize: 30, fontWeight: 700 }}>{r.d}</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: r.v === "supported" ? C.teal : C.sub }}>{r.v}</div>
          </Reveal>
        ))}
      </div>
      <div style={{ position: "absolute", left: 120, top: 830, width: 1680, display: "flex", gap: 24 }}>
        <Reveal delay={120} kind="up" style={{ flex: 1.2 }}>
          <Card accent={C.orange} style={{ padding: "14px 24px" }}>
            <div style={{ fontSize: 28 }}><b style={{ color: C.orangeText }}>Pooled: +3.5 [+0.4, +6.7]</b> supported · seed-level t-interval [−6.2, +13.2]</div>
          </Card>
        </Reveal>
        <Reveal delay={136} kind="up" style={{ flex: 1 }}>
          <Card style={{ padding: "14px 24px" }}>
            <div style={{ fontSize: 28 }}><b>Seed noise:</b> GPTQ-W3 seed 73 vs 42 on GSM8K: +13.0 (p &lt; .001)</div>
          </Card>
        </Reveal>
      </div>
    </Slide>
  );
};
