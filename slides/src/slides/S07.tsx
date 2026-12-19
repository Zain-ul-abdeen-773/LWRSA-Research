import React from "react";
import { useCurrentFrame } from "remotion";
import { AxisX, AxisY, C, Card, Count, DrawCircle, DrawPath, F, Key, prog, Reveal, scale, Slide, T } from "../kit";
import { PROMOTED_S42, SENS_REASONING, SENS_WIKI } from "../data";

export const S07: React.FC = () => {
  const frame = useCurrentFrame();
  const X0 = 150, X1 = 1220, Y0 = 500, Y1 = 30;
  const sx = scale(0, 27, X0 + 20, X1 - 20);
  const sy = scale(0, 1, Y0, Y1);
  const pts = (a: number[]) => a.map((v, i) => [sx(i), sy(v)] as [number, number]);
  const pathOf = (p: [number, number][]) => p.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ");
  const len = (p: [number, number][]) => p.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - p[i][0], y - p[i][1]), 0);
  const pr = pts(SENS_REASONING), pw = pts(SENS_WIKI);
  const area = `${pathOf(pr)} L ${sx(27)} ${Y0} L ${sx(0)} ${Y0} Z`;
  return (
    <Slide
      n={7}
      tag="Result 1 · RQ1"
      headline="Reasoning damage peaks in ^middle-to-late blocks, the ^opposite of what generic text suggests"
      note="Isolated 3-bit GPTQ damage per block (KL to FP16), seed 42; each profile scaled to its own maximum"
    >
      <div style={{ position: "absolute", left: 240, top: 318, display: "flex", gap: 40 }}>
        <Reveal delay={20} kind="fade"><Key color={C.orange} label="Reasoning traces (ours)" shape="line" /></Reveal>
        <Reveal delay={60} kind="fade"><Key color={C.blue} label="WikiText-2 (generic text)" shape="line" /></Reveal>
      </div>
      <svg style={{ position: "absolute", left: 70, top: 370 }} width={1260} height={600}>
        <AxisY x={X0} y0={Y0} y1={Y1} ticks={[0, 0.25, 0.5, 0.75, 1]} sy={sy} fmt={(v) => v.toFixed(2)} delay={14} gridTo={X1} label="3-bit damage (scaled)" />
        <AxisX y={Y0} x0={X0} x1={X1} ticks={[0, 3, 6, 9, 12, 15, 18, 21, 24, 27]} sx={sx} delay={16} label="Decoder block index (0 = first)" labelDy={74} />
        <path d={area} fill={C.orange} opacity={0.12 * prog(frame, 60, 30)} />
        <DrawPath d={pathOf(pr)} len={len(pr)} delay={24} dur={50} stroke={C.orange} width={5} />
        <DrawPath d={pathOf(pw)} len={len(pw)} delay={64} dur={50} stroke={C.blue} width={4} />
        {PROMOTED_S42.map((b, k) => (
          <g key={b}>
            <DrawCircle cx={sx(b)} cy={sy(SENS_REASONING[b])} r={20} delay={120 + k * 6} color={C.ink} width={3} />
            <T x={sx(b)} y={sy(SENS_REASONING[b]) - 32} delay={124 + k * 6} anchor="middle" weight={700} color={C.orangeText}>{String(b)}</T>
          </g>
        ))}
        <T x={sx(0) + 14} y={sy(1) + 8} delay={110} weight={600} color={C.blue}>WikiText peak: block 0</T>
      </svg>
      <div style={{ position: "absolute", left: 1380, top: 330, width: 420, display: "flex", flexDirection: "column", gap: 18 }}>
        {[
          { big: <Count to={-0.56} decimals={2} delay={140} prefix="ρ = " />, t: "rank agreement, reasoning vs WikiText", c: C.blue },
          { big: <Count to={58} decimals={0} delay={150} suffix="%" />, t: "of reasoning damage in blocks 14–27", c: C.orangeText },
          { big: <Count to={0.98} decimals={2} delay={160} />, t: "profile agreement across 3 seeds (0.979–0.986)", c: C.teal },
          { big: <span>19 &amp; 27</span>, t: "chosen on every seed; any two sets share 3 of 4 blocks", c: C.ink },
        ].map((s, i) => (
          <Reveal key={i} delay={136 + i * 10} kind="right">
            <Card style={{ padding: "16px 26px" }}>
              <div style={{ fontFamily: F.serif, fontSize: 52, fontWeight: 700, color: s.c, lineHeight: 1.05 }}>{s.big}</div>
              <div style={{ fontSize: 24, color: C.sub, marginTop: 4, lineHeight: 1.3 }}>{s.t}</div>
            </Card>
          </Reveal>
        ))}
      </div>
    </Slide>
  );
};
