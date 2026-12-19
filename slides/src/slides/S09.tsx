import React from "react";
import { AxisY, C, Card, Count, DrawLine, F, Key, PopDot, Reveal, scale, Slide, T } from "../kit";
import { PROXY } from "../data";

export const S09: React.FC = () => {
  const X0 = 150, X1 = 1200, Y0 = 500, Y1 = 30;
  const sy = scale(0.04, 0.056, Y0, Y1);
  const seeds = ["42", "17", "73"];
  const gw = (X1 - X0) / 3;
  const cats = [
    { k: "w3", l: "W3", c: C.blue },
    { k: "fl", l: "F/L", c: C.teal },
    { k: "rnd", l: "Rand.", c: C.teal },
    { k: "lw", l: "LWRSA", c: C.orange },
  ];
  return (
    <Slide
      n={9}
      tag="Result 2 · RQ2"
      headline="On the proxy, LWRSA cut KL by ^18–19% on all three seeds and beat all 15 random draws"
      note="Dev KL per token at B* = 1.473 GB (stitched models, 32 dev traces) · W3 = uniform GPTQ-W3 · F/L = first/last · axis starts at 0.040"
    >
      <div style={{ position: "absolute", left: 240, top: 318, display: "flex", gap: 36 }}>
        <Reveal delay={12} kind="fade"><Key color={C.blue} label="Uniform 3-bit" shape="dot" /></Reveal>
        <Reveal delay={16} kind="fade"><Key color={C.teal} label="Controls (random: 5 draws, bar = mean)" shape="dot" /></Reveal>
        <Reveal delay={20} kind="fade"><Key color={C.orange} label="LWRSA" shape="dot" /></Reveal>
      </div>
      <svg style={{ position: "absolute", left: 70, top: 370 }} width={1260} height={600}>
        <AxisY x={X0} y0={Y0} y1={Y1} ticks={[0.04, 0.044, 0.048, 0.052, 0.056]} sy={sy} fmt={(v) => v.toFixed(3)} delay={14} gridTo={X1} label="Dev KL per token" labelDx={116} />
        <DrawLine x1={X0} y1={Y0} x2={X1} y2={Y0} delay={14} />
        {seeds.map((s, g) => {
          const d = PROXY[s];
          return (
            <g key={s}>
              <T x={X0 + gw * g + gw / 2} y={Y0 + 84} delay={20 + g * 4} anchor="middle" weight={700}>{`Seed ${s}`}</T>
              {cats.map((c, j) => {
                const x = X0 + gw * g + 50 + j * 74;
                const base = 30 + g * 22 + j * 5;
                const v = c.k === "rnd" ? d.rnd.reduce((a, b) => a + b, 0) / 5 : (d as unknown as Record<string, number>)[c.k];
                return (
                  <g key={c.k}>
                    <T x={x} y={Y0 + 40} delay={base} anchor="middle" size={22} color={C.sub}>{c.l}</T>
                    {c.k === "rnd" ? (
                      <>
                        {d.rnd.map((r, q) => <PopDot key={q} x={x - 16 + q * 8} y={sy(r)} r={7} color={C.teal} delay={base + q * 2} ring="#fff" />)}
                        <DrawLine x1={x - 26} y1={sy(v)} x2={x + 26} y2={sy(v)} delay={base + 10} stroke={C.teal} width={4} />
                      </>
                    ) : (
                      <PopDot x={x} y={sy(v)} r={c.k === "lw" ? 16 : 13} color={c.c} delay={base} />
                    )}
                    {c.k === "lw" ? <T x={x} y={sy(v) - 26} delay={base + 10} anchor="middle" size={24} weight={700} color={C.orangeText}>{v.toFixed(4)}</T> : null}
                  </g>
                );
              })}
            </g>
          );
        })}
        <DrawLine x1={X0} y1={sy(0.0415)} x2={X1} y2={sy(0.0415)} delay={130} dur={30} stroke={C.grey} width={3} dash="10 8" />
        <T x={X0 + 14} y={sy(0.0415) + 34} delay={146} weight={700} color={C.grey}>GPTQ-W3-g64 (seed 42): 0.0415, lower still</T>
      </svg>
      <div style={{ position: "absolute", left: 1380, top: 340, width: 420, display: "flex", flexDirection: "column", gap: 18 }}>
        <Reveal delay={100} kind="pop">
          <Card accent={C.orange}>
            <div style={{ fontFamily: F.mono, fontSize: 24, fontWeight: 600, color: C.sub, letterSpacing: 2 }}>KL VS UNIFORM 3-BIT</div>
            {[[-18.3, "42"], [-18.6, "17"], [-19.0, "73"]].map(([v, s], i) => (
              <div key={String(s)} style={{ display: "flex", alignItems: "baseline", gap: 16, marginTop: 8 }}>
                <span style={{ fontFamily: F.serif, fontSize: 54, fontWeight: 700, color: C.orangeText }}>
                  <Count to={v as number} delay={108 + i * 8} suffix="%" />
                </span>
                <span style={{ fontSize: 26, color: C.sub }}>seed {s}</span>
              </div>
            ))}
          </Card>
        </Reveal>
        <Reveal delay={150} kind="right">
          <Card style={{ padding: "16px 24px" }}>
            <div style={{ fontSize: 26, lineHeight: 1.35 }}>Honest catch: finer groups everywhere (g64) were <b>~6% lower</b> still.</div>
          </Card>
        </Reveal>
      </div>
    </Slide>
  );
};
