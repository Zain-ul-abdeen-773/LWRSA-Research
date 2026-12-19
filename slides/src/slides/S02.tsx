import React from "react";
import { useCurrentFrame } from "remotion";
import { AxisX, AxisY, C, Card, DrawLine, F, prog, Reveal, scale, Slide, T, usePop } from "../kit";

const Dot: React.FC<{ x: number; y: number; r?: number; color: string; delay: number }> = ({ x, y, r = 13, color, delay }) => {
  const s = usePop(delay);
  return <circle cx={x} cy={y} r={r * s} fill={color} stroke={C.bg} strokeWidth={4} />;
};

const Lbl: React.FC<{ x: number; y: number; t: string; delay: number; anchor?: "start" | "end"; color?: string; bold?: boolean; size?: number }> = ({
  x, y, t, delay, anchor = "start", color = C.ink, bold, size = 26,
}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, delay, 16);
  return (
    <text x={x + (anchor === "start" ? -20 : 20) * (1 - p)} y={y} textAnchor={anchor} fontFamily={F.sans} fontSize={size} fontWeight={bold ? 700 : 500} fill={color} opacity={p}>
      {t}
    </text>
  );
};

export const S02: React.FC = () => {
  const frame = useCurrentFrame();
  const X0 = 150, X1 = 1120, Y0 = 520, Y1 = 20;
  const sx = scale(1.3, 3.7, X0, X1);
  const sy = scale(0, 70, Y0, Y1);
  const shade = prog(frame, 40, 24);
  return (
    <Slide
      n={2}
      tag="Problem framing"
      headline="Fitting a reasoning model under 2.5 GB trades ^memory against ^accuracy, and 3-bit falls off a cliff"
      note="Macro accuracy = mean of GSM8K (n = 300) and MATH-500 (n = 100) accuracy · greedy decoding · seed 42"
    >
      <svg style={{ position: "absolute", left: 70, top: 318 }} width={1180} height={620}>
        <rect x={sx(2.5)} y={Y1} width={(X1 - sx(2.5)) * shade} height={Y0 - Y1} fill="#EFEBE3" />
        <AxisY x={X0} y0={Y0} y1={Y1} ticks={[0, 10, 20, 30, 40, 50, 60, 70]} sy={sy} delay={18} gridTo={X1} label="Macro accuracy (%)" />
        <AxisX y={Y0} x0={X0} x1={X1} ticks={[1.5, 2.0, 2.5, 3.0, 3.5]} sx={sx} fmt={(v) => v.toFixed(1)} delay={20} label="Weight memory (GB)" labelDy={74} />
        <DrawLine x1={sx(2.5)} y1={Y0} x2={sx(2.5)} y2={Y1} delay={44} dur={24} stroke={C.ink} width={3} dash="10 10" />
        <Lbl x={sx(2.5) + 18} y={Y0 - 54} t="Budget: 2.5 GB" delay={56} bold />
        <Lbl x={sx(2.5) + 18} y={Y0 - 20} t="Over budget" delay={60} color={C.sub} />
        <Dot x={sx(3.554)} y={sy(65.33)} color={C.grey} delay={60} r={15} />
        <Lbl x={sx(3.554) - 28} y={sy(65.33) + 9} t="FP16 · 3.55 GB · 65.3%" delay={66} anchor="end" bold />
        <DrawLine x1={sx(1.614)} y1={sy(57.5)} x2={sx(1.614)} y2={sy(63.17)} delay={74} stroke={C.blue} width={4} />
        <Dot x={sx(1.614)} y={sy(63.17)} color={C.blue} delay={74} />
        <Dot x={sx(1.614)} y={sy(57.5)} color={C.blue} delay={80} r={10} />
        <Lbl x={sx(1.614) + 26} y={sy(63.17) + 4} t="4-bit: AWQ 63.2 · GPTQ 62.8" delay={84} color={C.blue} bold size={22} />
        <Lbl x={sx(1.614) + 26} y={sy(57.5) + 9} t="RTN 57.5" delay={88} color={C.blue} />
        <DrawLine x1={sx(1.449)} y1={sy(13.17)} x2={sx(1.449)} y2={sy(41.5)} delay={96} stroke={C.orange} width={4} />
        <Dot x={sx(1.449)} y={sy(41.5)} color={C.orange} delay={96} />
        <Dot x={sx(1.449)} y={sy(28.0)} color={C.orange} delay={102} r={10} />
        <Dot x={sx(1.449)} y={sy(13.17)} color={C.orange} delay={108} r={10} />
        <Lbl x={sx(1.449) + 26} y={sy(41.5) + 9} t="3-bit: GPTQ 41.5" delay={104} color={C.orangeText} bold />
        <Lbl x={sx(1.449) + 26} y={sy(28.0) + 9} t="RTN 28.0" delay={110} color={C.orangeText} />
        <Lbl x={sx(1.449) + 26} y={sy(13.17) + 9} t="AWQ 13.2" delay={116} color={C.orangeText} />
        <T x={sx(1.449) + 175} y={sy(33)} delay={132} weight={700}>4 → 3 bits:</T>
        <T x={sx(1.449) + 175} y={sy(33) + 34} delay={138} weight={700} color={C.orangeText}>−21.3 points</T>
        <T x={sx(1.449) + 175} y={sy(33) + 68} delay={144} color={C.sub}>for only −0.165 GB</T>
      </svg>
      <div style={{ position: "absolute", left: 1330, top: 330, width: 470, display: "flex", flexDirection: "column", gap: 16 }}>
        <Reveal delay={34} kind="right">
          <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 2, color: C.sub, fontWeight: 600 }}>COMPETING CONSTRAINTS</div>
        </Reveal>
        {[
          ["Memory", "≤ 2.5 GB; FP16 needs 3.55 GB"],
          ["Accuracy", "GSM8K + MATH-500 maths"],
          ["Reasoning length", "1,650–2,330 tokens per answer"],
          ["Open search space", "3²⁸ ≈ 2.3 × 10¹³ bit allocations"],
        ].map(([h, t], i) => (
          <Reveal key={h} delay={42 + i * 8} kind="right">
            <Card style={{ padding: "18px 26px" }}>
              <div style={{ fontSize: 30, fontWeight: 700 }}>{h}</div>
              <div style={{ fontSize: 26, color: C.sub, marginTop: 4, lineHeight: 1.3 }}>{t}</div>
            </Card>
          </Reveal>
        ))}
      </div>
    </Slide>
  );
};
