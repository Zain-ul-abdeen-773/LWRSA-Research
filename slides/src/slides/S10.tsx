import React from "react";
import { useCurrentFrame } from "remotion";
import { AxisX, AxisY, C, DrawLine, PopDot, prog, scale, Slide, T, usePop, VBar } from "../kit";

export const S10: React.FC = () => {
  const frame = useCurrentFrame();
  const Y0 = 470, Y1 = 30;
  const sy = scale(0, 60, Y0, Y1);
  const bars = [
    { l: "W3-g64", v: 55.17, c: C.blue },
    { l: "First/Last", v: 52.67, c: C.teal },
    { l: "Random", v: 51.17, c: C.teal },
    { l: "LWRSA", v: 42.67, c: C.orange },
  ];
  const fx = scale(-20, 5, 250, 840);
  const rows = [
    { l: "vs W3-g64", m: -12.5, lo: -17.83, hi: -7.17 },
    { l: "vs First/Last", m: -10.0, lo: -16.17, hi: -3.67 },
    { l: "vs Random", m: -8.5, lo: -14.33, hi: -2.33 },
  ];
  const stamp = usePop(150, 9);
  return (
    <Slide
      n={10}
      tag="Result 3 · RQ3 · the test"
      headline="But on 400 test questions, LWRSA ^lost to every equal-memory control"
      note="All models 1.473 GB, seed 42 · paired bootstrap (10,000 resamples, stratified by benchmark) · GSM8K differences p ≤ 0.002 (exact McNemar)"
    >
      <svg style={{ position: "absolute", left: 70, top: 330 }} width={820} height={620}>
        <AxisY x={130} y0={Y0} y1={Y1} ticks={[0, 10, 20, 30, 40, 50, 60]} sy={sy} delay={14} gridTo={780} label="Macro accuracy (%)" />
        <DrawLine x1={130} y1={Y0} x2={780} y2={Y0} delay={14} />
        {bars.map((b, i) => {
          const x = 170 + i * 150;
          return (
            <g key={b.l}>
              <VBar x={x} w={104} y0={Y0} y={sy(b.v)} color={b.c} delay={26 + i * 10} />
              <T x={x + 52} y={sy(b.v) - 16} delay={34 + i * 10} num={b.v} anchor="middle" size={32} weight={700} color={i === 3 ? C.orangeText : C.ink} />
              <T x={x + 52} y={Y0 + 40} delay={26 + i * 10} anchor="middle" color={C.sub}>{b.l}</T>
            </g>
          );
        })}
      </svg>
      <svg style={{ position: "absolute", left: 940, top: 330 }} width={900} height={620}>
        <T x={250} y={40} delay={70} weight={700}>LWRSA minus rival, paired 95% CI</T>
        {rows.map((r, i) => {
          const y = 120 + i * 110;
          return (
            <g key={r.l}>
              <T x={226} y={y + 9} delay={76 + i * 10} anchor="end" weight={600}>{r.l}</T>
              <DrawLine x1={fx(r.lo)} y1={y} x2={fx(r.hi)} y2={y} delay={82 + i * 10} stroke={C.orange} width={6} />
              <PopDot x={fx(r.m)} y={y} r={14} color={C.orange} delay={90 + i * 10} />
              <T x={fx(r.m)} y={y - 26} delay={94 + i * 10} anchor="middle" weight={700} color={C.orangeText}>{`${r.m.toFixed(1).replace("-", "−")} [${r.lo.toFixed(1).replace("-", "−")}, ${r.hi.toFixed(1).replace("-", "−")}]`}</T>
            </g>
          );
        })}
        <DrawLine x1={fx(0)} y1={70} x2={fx(0)} y2={430} delay={72} stroke={C.ink} width={3} dash="8 8" />
        <T x={fx(0) + 10} y={86} delay={78} color={C.sub}>no difference</T>
        <AxisX y={440} x0={250} x1={840} ticks={[-20, -15, -10, -5, 0, 5]} sx={fx} fmt={(v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0")} delay={70} label="Difference in macro accuracy (points)" labelDy={74} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: 1330,
          top: 872,
          transform: `scale(${stamp}) rotate(${-2 * stamp}deg)`,
          opacity: Math.min(1, stamp * 1.5) * prog(frame, 150, 4),
          padding: "12px 26px",
          border: `4px solid ${C.orangeText}`,
          borderRadius: 12,
          color: C.orangeText,
          fontSize: 28,
          fontWeight: 800,
          letterSpacing: 1,
          background: "rgba(255,255,255,0.85)",
        }}
      >
        All 3 intervals below zero: LOST
      </div>
    </Slide>
  );
};
