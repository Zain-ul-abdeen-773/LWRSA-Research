import React from "react";
import { AxisX, C, Card, DrawLine, F, Key, PopDot, Reveal, scale, Slide, T } from "../kit";
import { SWEEP } from "../data";

export const S08: React.FC = () => {
  const LX = 560, X1 = 1250;
  const sx = scale(0.04, 0.055, LX, X1);
  const top = 80, row = 42;
  const Yax = top + SWEEP.length * row + 10;
  const col = { trace: C.orange, uninformed: C.teal, generic: C.blue } as const;
  return (
    <Slide
      n={8}
      tag="Ablations · RQ2"
      headline="Ablations: every score measured on ^reasoning traces beats every uninformed or generic signal"
      note="Stitched proxy, seed 42, all allocations at B* = 1.473 GB · dev KL on 32 held-out traces · axis starts at 0.040"
    >
      <div style={{ position: "absolute", left: 120, top: 318, display: "flex", gap: 36 }}>
        <Reveal delay={14} kind="fade"><Key color={C.orange} label="Scored on reasoning traces" shape="dot" /></Reveal>
        <Reveal delay={18} kind="fade"><Key color={C.teal} label="No information" shape="dot" /></Reveal>
        <Reveal delay={22} kind="fade"><Key color={C.blue} label="Generic text / activation statistics" shape="dot" /></Reveal>
      </div>
      <svg style={{ position: "absolute", left: 60, top: 350 }} width={1290} height={640}>
        {SWEEP.map((s, i) => {
          const y = top + i * row + row / 2;
          return (
            <g key={s.name}>
              <DrawLine x1={LX} y1={y} x2={sx(s.kl)} y2={y} delay={26 + i * 5} stroke={C.grid} width={3} />
              <T x={LX - 20} y={y + 9} delay={22 + i * 5} anchor="end" weight={i === 0 ? 700 : 500} color={i === 0 ? C.orangeText : C.ink}>{s.name}</T>
              <PopDot x={sx(s.kl)} y={y} r={13} color={col[s.kind]} delay={34 + i * 5} />
              <T x={sx(s.kl) + 22} y={y + 9} delay={40 + i * 5} color={C.sub} size={24}>{s.kl.toFixed(4)}</T>
            </g>
          );
        })}
        <DrawLine x1={sx(0.0541)} y1={top - 20} x2={sx(0.0541)} y2={Yax} delay={100} stroke={C.blue} width={3} dash="8 8" />
        <T x={sx(0.0541) - 8} y={top - 28} delay={106} anchor="end" color={C.blue} weight={700}>uniform W3: 0.0541</T>
        <DrawLine x1={sx(0.0415)} y1={top - 20} x2={sx(0.0415)} y2={Yax} delay={110} stroke={C.grey} width={3} dash="8 8" />
        <T x={sx(0.0415) + 8} y={top - 28} delay={116} color={C.grey} weight={700}>W3-g64: 0.0415</T>
        <AxisX y={Yax} x0={LX} x1={X1} ticks={[0.04, 0.045, 0.05, 0.055]} sx={sx} fmt={(v) => v.toFixed(3)} delay={18} label="Dev KL per token (lower = better)" labelDy={74} />
      </svg>
      <div style={{ position: "absolute", left: 1390, top: 330, width: 410, display: "flex", flexDirection: "column", gap: 16 }}>
        {[
          ["8-bit option", "Never chosen: one 8-bit block costs five 3→4 promotions"],
          ["Profile size", "¼ of the traces (6) reproduces the full ranking, ρ = 0.965"],
          ["Additivity", "Summed block KLs rank 38 real configurations, ρ = 0.993"],
          ["Generic signals", "WikiText KL and activation outliers do worse than random"],
        ].map(([h, t], i) => (
          <Reveal key={h} delay={120 + i * 9} kind="right">
            <Card style={{ padding: "16px 24px" }}>
              <div style={{ fontSize: 28, fontWeight: 700, fontFamily: F.sans }}>{h}</div>
              <div style={{ fontSize: 24, color: C.sub, marginTop: 4, lineHeight: 1.3 }}>{t}</div>
            </Card>
          </Reveal>
        ))}
      </div>
    </Slide>
  );
};
