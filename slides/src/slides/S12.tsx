import React from "react";
import { AxisX, C, Card, Count, F, HBar, Key, Reveal, scale, Slide, T } from "../kit";
import { pooledCorrect, R } from "../data";

export const S12: React.FC = () => {
  const keys: [string, string][] = [["fp16", "FP16"], ["gptq4", "GPTQ-W4"], ["g64", "W3-g64"], ["rnd", "Random"], ["lw42", "LWRSA s42"], ["w3", "GPTQ-W3"], ["awq3", "AWQ-W3"]];
  const x0 = 190, x1 = 940;
  const sx = scale(0, 100, x0, x1);
  const row = 58;
  const preds = [
    { l: "Unfinished share", v: 0.94, c: C.ink },
    { l: "Mean answer length", v: 0.89, c: C.ink },
    { l: "WikiText-2 PPL", v: 0.43, c: C.blue },
    { l: "Dev KL (our proxy)", v: 0.31, c: C.orange },
  ];
  const px = scale(0, 1, 280, 590);
  return (
    <Slide
      n={12}
      tag="Failure analysis"
      headline="Failure mode: quantized models rarely answer ^wrong; they ^run out of tokens"
      note="Per-question records, seed 42 · unfinished = no final boxed answer (nearly all hit the 2,048 / 4,096-token cap) · right: 6 GPTQ models at equal memory"
    >
      <div style={{ position: "absolute", left: 120, top: 318, display: "flex", gap: 30 }}>
        <Reveal delay={10} kind="fade"><Key color={C.teal} label="Correct" /></Reveal>
        <Reveal delay={14} kind="fade"><Key color={C.gold} label="Wrong answer" /></Reveal>
        <Reveal delay={18} kind="fade"><Key color="#C9C6BE" label="Unfinished" /></Reveal>
      </div>
      <svg style={{ position: "absolute", left: 70, top: 370 }} width={1000} height={580}>
        {keys.map(([k, l], i) => {
          const r = R[k];
          const c = pooledCorrect(r), u = r.noans, w = Math.max(0, 100 - c - u);
          const y = 20 + i * row;
          const d = 24 + i * 7;
          return (
            <g key={k}>
              <T x={x0 - 16} y={y + 30} delay={d} anchor="end" weight={k === "lw42" ? 700 : 500} color={k === "lw42" ? C.orangeText : C.ink}>{l}</T>
              <HBar y={y} h={42} x0={x0} x={sx(c)} color={C.teal} delay={d} />
              <HBar y={y} h={42} x0={sx(c)} x={sx(c + w)} color={C.gold} delay={d + 8} />
              <HBar y={y} h={42} x0={sx(c + w)} x={sx(100)} color="#C9C6BE" delay={d + 14} />
              <T x={sx(c) - 10} y={y + 30} delay={d + 14} anchor="end" size={24} weight={700} color="#fff">{`${c.toFixed(0)}%`}</T>
              <T x={sx(100) - 10} y={y + 30} delay={d + 22} anchor="end" size={24} weight={700} color={C.ink}>{`${u.toFixed(0)}%`}</T>
            </g>
          );
        })}
        <AxisX y={20 + keys.length * row + 4} x0={x0} x1={x1} ticks={[0, 25, 50, 75, 100]} sx={sx} delay={20} label="Share of the 400 test questions (%)" labelDy={72} />
      </svg>
      <div style={{ position: "absolute", left: 1110, top: 330, width: 690 }}>
        <Reveal delay={80} kind="right">
          <Card accent={C.teal} style={{ padding: "18px 26px" }}>
            <div style={{ fontFamily: F.serif, fontSize: 52, fontWeight: 700, color: C.teal, lineHeight: 1.05 }}>
              <Count to={89.7} delay={88} />–<Count to={96.0} delay={92} suffix="%" />
            </div>
            <div style={{ fontSize: 26, color: C.sub, marginTop: 6 }}>of given answers were correct, in all 17 models</div>
          </Card>
        </Reveal>
      </div>
      <svg style={{ position: "absolute", left: 1090, top: 540 }} width={760} height={420}>
        <T x={20} y={34} delay={100} weight={700}>What predicts accuracy at equal memory?</T>
        {preds.map((p, i) => {
          const y = 66 + i * 64;
          return (
            <g key={p.l}>
              <T x={262} y={y + 30} delay={104 + i * 6} anchor="end" size={24}>{p.l}</T>
              <HBar y={y + 6} h={36} x0={280} x={px(p.v)} color={p.c} delay={108 + i * 6} />
              <T x={px(p.v) + 12} y={y + 32} delay={114 + i * 6} size={26} weight={700} color={p.c === C.orange ? C.orangeText : p.c}>{`ρ = −${p.v.toFixed(2)}`}</T>
            </g>
          );
        })}
        <AxisX y={330} x0={280} x1={590} ticks={[0, 0.5, 1]} sx={px} fmt={(v) => v.toFixed(1)} delay={100} label="|Spearman ρ| with accuracy" labelDy={70} />
      </svg>
    </Slide>
  );
};
