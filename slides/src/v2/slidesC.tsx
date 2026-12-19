import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { R, pooledCorrect } from "../data";
import { AxisB, AxisL, Chrome, Count, Dot, Embers, Eyebrow, Grads, HBar, KHead, Line, Note, Reveal, Txt, VBar, glass } from "./fx";
import { BACK, EMBER_GRAD, FONT, INOUT, K, OUT, SOFT, mix, p, rand, scale } from "./theme";

const Head: React.FC<{ eyebrow: string; text: string; size?: number; width?: number; top?: number; left?: number }> = ({ eyebrow, text, size = 64, width = 1420, top = 70, left = 120 }) => (
  <div style={{ position: "absolute", left, top }}>
    <Eyebrow at={0}>{eyebrow}</Eyebrow>
    <div style={{ height: 22 }} />
    <KHead text={text} at={8} size={size} width={width} />
  </div>
);

/* ================================================================ S11 seeds */

export const S11: React.FC = () => {
  const f = useCurrentFrame();
  const sx = scale(35, 60, 260, 1020);
  const rows = [
    { s: "Seed 42", w3: R.w3.avg, lw: R.lw42.avg, d: "+13.5 [+5.6, +21.4]", v: "supported (unpaired)", ok: true },
    { s: "Seed 17", w3: R.w3s17.avg, lw: R.lw17.avg, d: "+8.0 [+2.5, +13.7]", v: "supported", ok: true },
    { s: "Seed 73", w3: R.w3s73.avg, lw: R.lw73.avg, d: "+1.3 [−3.7, +6.3]", v: "inconclusive", ok: false },
  ];
  const ci = scale(-10, 25, 8, 310);
  return (
    <AbsoluteFill>
      <Chrome n={11} section="Result 4 · three seeds" />
      <Head eyebrow="Result 4 · three calibration seeds" text="Against plain 3-bit, LWRSA was ahead on *every* seed: *+7.6* points on average" size={58} />
      <Reveal at={20} kind="tilt" style={{ position: "absolute", left: 110, top: 300, width: 1290, height: 480, ...glass(0.5) }}>
        <div style={{ position: "absolute", left: 260, top: 22, display: "flex", gap: 30, fontFamily: FONT.body, fontSize: 22, color: K.sub }}>
          <span><span style={{ display: "inline-block", width: 16, height: 16, borderRadius: 8, background: K.blue, marginRight: 9, verticalAlign: -2 }} />Uniform GPTQ-W3 (1.449 GB)</span>
          <span><span style={{ display: "inline-block", width: 16, height: 16, borderRadius: 8, background: K.ember, marginRight: 9, verticalAlign: -2 }} />LWRSA (1.473 GB)</span>
        </div>
        <svg width={1290} height={480} style={{ position: "absolute", inset: 0 }}>
          {rows.map((r, i) => {
            const y = 110 + i * 90;
            const at = 60 + i * 70;
            const burn = p(f, at + 40, 90, INOUT);
            const tipX = mix(sx(r.w3), sx(r.lw), burn);
            return (
              <g key={r.s}>
                <Txt x={40} y={y + 9} at={at - 30} weight={700} size={27} font="display">{r.s}</Txt>
                <line x1={260} y1={y} x2={1020} y2={y} stroke="rgba(15,17,21,0.07)" strokeWidth={2} />
                <line x1={sx(r.w3)} y1={y} x2={tipX} y2={y} stroke={K.ember} strokeWidth={6} strokeLinecap="round" opacity={burn > 0 ? 1 : 0} />
                {burn > 0 && burn < 1 ? (
                  <>
                    <circle cx={tipX} cy={y} r={14} fill="rgba(255,176,46,0.5)" />
                    <circle cx={tipX} cy={y} r={6} fill="#FFF3C4" />
                  </>
                ) : null}
                <Dot x={sx(r.w3)} y={y} r={13} fill={K.blue} at={at} />
                <Dot x={sx(r.lw)} y={y} r={15} fill={K.ember} at={at + 125} />
                <Txt x={sx(r.w3) - 24} y={y + 8} at={at + 10} anchor="end" weight={600} size={22} color={K.blue} font="mono">{r.w3.toFixed(1)}</Txt>
                <Txt x={sx(r.lw) + 26} y={y + 8} at={at + 130} weight={700} size={22} color={K.emberDeep} font="mono">{r.lw.toFixed(1)}</Txt>
                <Txt x={1060} y={y + 2} at={at + 150} weight={800} size={25} font="display">{r.d}</Txt>
                <Txt x={1060} y={y + 30} at={at + 160} weight={600} size={20} color={r.ok ? K.teal : K.mute}>{r.v}</Txt>
              </g>
            );
          })}
          <AxisB y={380} x0={260} x1={1020} ticks={[35, 40, 45, 50, 55, 60]} sx={sx} at={40} label="Macro accuracy (%)" labelDy={66} />
        </svg>
      </Reveal>
      {rows.map((r, i) => {
        const burn = p(f, 60 + i * 70 + 40, 90, INOUT);
        const tipX = mix(sx(r.w3), sx(r.lw), burn);
        return burn > 0 && burn < 1 ? <Embers key={i} x={110 + tipX - 6} y={300 + 110 + i * 90 - 4} w={12} h={6} n={10} at={0} seed={i + 30} rise={60} size={5} /> : null;
      })}
      <Reveal at={300} kind="right" style={{ position: "absolute", left: 1440, top: 300, width: 370 }}>
        <div style={{ ...glass(0.65), padding: "22px 26px", height: 480, boxSizing: "border-box", border: `1.5px solid ${K.ember}` }}>
          <div style={{ fontFamily: FONT.mono, fontSize: 18, letterSpacing: "0.16em", color: K.mute }}>MEAN OF 3 SEEDS</div>
          <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 96, lineHeight: 1, color: K.emberDeep, letterSpacing: "-0.04em", marginTop: 8 }}><Count to={7.6} at={320} signed /></div>
          <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 24 }}>CI above 0 on 2 of 3 seeds</div>
          <svg width={320} height={170} style={{ marginTop: 14 }}>
            <text x={8} y={22} fontFamily={FONT.body} fontSize={18} fontWeight={600} fill={K.emberDeep} opacity={p(f, 380, 30)}>Per-seed gains +13.5, +8.0, +1.3</text>
            {[13.5, 8.0, 1.33].map((v, j) => <circle key={j} cx={ci(v)} cy={41} r={8} fill={K.ember} opacity={p(f, 370 + j * 8, 24)} />)}
            <text x={8} y={90} fontFamily={FONT.body} fontSize={18} fontWeight={600} fill={K.sub} opacity={p(f, 410, 30)}>Seed-level t-interval [−7.5, +22.7]</text>
            <HBar x0={ci(-7.5)} x={ci(22.7)} y={102} h={14} fill={K.unf} at={400} />
            <line x1={ci(0)} y1={28} x2={ci(0)} y2={56} stroke={K.ink} strokeWidth={2} strokeDasharray="4 5" opacity={p(f, 360, 30)} />
            <line x1={ci(0)} y1={96} x2={ci(0)} y2={124} stroke={K.ink} strokeWidth={2} strokeDasharray="4 5" opacity={p(f, 360, 30)} />
            <text x={ci(0)} y={146} textAnchor="middle" fontFamily={FONT.mono} fontSize={15} fill={K.mute} opacity={p(f, 360, 30)}>0</text>
            <text x={310} y={166} textAnchor="end" fontFamily={FONT.body} fontSize={16} fill={K.mute} opacity={p(f, 420, 30)}>points vs uniform 3-bit</text>
          </svg>
        </div>
      </Reveal>
      <Reveal at={420} kind="rise" style={{ position: "absolute", left: 120, top: 816, width: 1290 }}>
        <div style={{ ...glass(0.62), padding: "16px 26px", fontFamily: FONT.body, fontSize: 23, color: K.ink }}>
          <b>Seed noise is large:</b> uniform GPTQ-W3 alone moved <b>+13.0</b> GSM8K points between seeds 42 and 73 (p &lt; .001); with 3 seeds the mean gain is not significant.
        </div>
      </Reveal>
      <Note at={440}>Macro accuracy, 400 questions per seed · LWRSA costs +1.7% memory (1.473 vs 1.449 GB) · seeds 17, 73: paired bootstrap; seed 42: unpaired, from counts</Note>
    </AbsoluteFill>
  );
};

/* ============================================================== S12 failure */

const Waffle: React.FC<{ x: number; y: number; c: number; w: number; at: number; cell?: number }> = ({ x, y, c, w, at, cell = 15 }) => {
  const f = useCurrentFrame();
  const g = cell + 3;
  const out = [];
  for (let i = 0; i < 400; i++) {
    const r = Math.floor(i / 20), k = i % 20;
    const col = i < c ? K.teal : i < c + w ? K.gold : K.unf;
    const d = at + (r + k) * 2.2 + rand(i) * 6;
    const q = p(f, d, 24, BACK);
    if (q <= 0) continue;
    out.push(<rect key={i} x={x + k * g + (cell / 2) * (1 - q)} y={y + r * g + (cell / 2) * (1 - q)} width={cell * q} height={cell * q} rx={3.5} fill={col} />);
  }
  return <g>{out}</g>;
};

export const S12: React.FC = () => {
  const f = useCurrentFrame();
  const models = [
    { n: "FP16", r: R.fp16 },
    { n: "LWRSA (seed 42)", r: R.lw42 },
    { n: "AWQ-W3", r: R.awq3 },
  ].map((m) => {
    const c = Math.round(pooledCorrect(m.r) * 4);
    const u = Math.round(m.r.noans * 4);
    return { ...m, c, u, w: 400 - c - u };
  });
  const pr = [
    ["Unfinished share", 0.81, K.ink],
    ["WikiText-2 perplexity", 0.37, K.violet],
    ["Dev KL (our proxy)", 0.31, K.ember],
  ] as const;
  const px = scale(0, 1, 230, 360);
  return (
    <AbsoluteFill>
      <Chrome n={10} section="Failure analysis" />
      <Head eyebrow="Failure analysis" text="Quantized models rarely answer *wrong*; they run out of *tokens*" size={64} />
      <div style={{ position: "absolute", left: 120, top: 300, display: "flex", gap: 34, fontFamily: FONT.body, fontSize: 22, color: K.sub }}>
        {[["Correct", K.teal], ["Wrong answer", K.gold], ["Unfinished (hit the 2,048 / 4,096-token cap)", K.unf]].map(([l, c]) => (
          <span key={l}><span style={{ display: "inline-block", width: 18, height: 18, borderRadius: 4, background: c, marginRight: 10, verticalAlign: -3 }} />{l}</span>
        ))}
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {models.map((m, i) => (
          <g key={m.n}>
            <Waffle x={120 + i * 400} y={360} c={m.c} w={m.w} at={40 + i * 50} />
            <Txt x={120 + i * 400} y={760} at={60 + i * 50} weight={800} size={30} font="display" color={i === 1 ? K.emberDeep : K.ink}>{m.n}</Txt>
            <Txt x={120 + i * 400} y={796} at={160 + i * 50} size={22} color={K.sub}>{`${(m.c / 4).toFixed(1)}% correct · ${(m.w / 4).toFixed(1)}% wrong`}</Txt>
            <Txt x={120 + i * 400} y={828} at={180 + i * 50} weight={700} size={22} color={K.graphite}>{`${(m.u / 4).toFixed(1)}% unfinished`}</Txt>
          </g>
        ))}
      </svg>
      <div style={{ position: "absolute", left: 1330, top: 340, width: 470, display: "flex", flexDirection: "column", gap: 16 }}>
        <Reveal at={260} kind="right">
          <div style={{ ...glass(0.65), padding: "18px 24px", border: `1.5px solid ${K.teal}` }}>
            <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 50, color: K.teal, letterSpacing: "-0.03em" }}>89.7–96.0%</div>
            <div style={{ fontFamily: FONT.body, fontSize: 21, color: K.sub }}>of the answers models did give were correct, in all 17 models</div>
          </div>
        </Reveal>
        <Reveal at={310} kind="right">
          <div style={{ ...glass(0.6), padding: "16px 22px 8px" }}>
            <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 22 }}>What predicts accuracy at equal memory?</div>
            <svg width={430} height={250}>
              {pr.map(([l, v, c], i) => {
                const y = 30 + i * 58;
                return (
                  <g key={l}>
                    <text x={218} y={y + 18} textAnchor="end" fontFamily={FONT.body} fontSize={19} fill={K.ink} opacity={p(f, 330 + i * 12, 30)}>{l}</text>
                    <HBar x0={230} x={px(v)} y={y} h={24} fill={c} at={340 + i * 14} r={6} />
                    <Txt x={px(v) + 8} y={y + 19} at={380 + i * 14} size={18} weight={700} font="mono" color={c === K.ember ? K.emberDeep : c}>{`−${v.toFixed(2)}`}</Txt>
                  </g>
                );
              })}
              <line x1={230} y1={210} x2={360} y2={210} stroke={K.ink} strokeWidth={2} opacity={p(f, 330, 30)} />
              {[0, 0.5, 1].map((t) => (
                <text key={t} x={px(t)} y={234} textAnchor="middle" fontFamily={FONT.mono} fontSize={16} fill={K.mute} opacity={p(f, 340, 30)}>{t.toFixed(1)}</text>
              ))}
              <text x={218} y={234} textAnchor="end" fontFamily={FONT.body} fontSize={16} fill={K.sub} opacity={p(f, 340, 30)}>Spearman |ρ| →</text>
            </svg>
          </div>
        </Reveal>
      </div>
      <Note at={440}>Seed 42 · each square = one of the 400 test questions · Spearman ρ with macro accuracy over the 6 equal-memory GPTQ models (across all 17: unfinished −0.99, KL −0.96)</Note>
    </AbsoluteFill>
  );
};

/* ============================================================== S13 helped */

export const S13: React.FC = () => {
  const f = useCurrentFrame();
  const G = "s13";
  const sy = scale(0, 70, 440, 40);
  const hx = scale(0, 70, 300, 820);
  const right = [
    { l: "FP16", gb: "3.55 GB", v: R.fp16.avg, c: K.graphite },
    { l: "P1", gb: "1.71 GB", v: R.p1.avg, c: K.ember },
    { l: "AWQ-W4 (B1)", gb: "1.61 GB", v: R.awq4.avg, c: K.blue },
    { l: "GPTQ-W4", gb: "1.61 GB", v: R.gptq4.avg, c: K.blue },
  ];
  const rocket = p(f, 120, 120, OUT);
  return (
    <AbsoluteFill>
      <Chrome n={11} section="Where it helped" />
      <Head eyebrow="Where it did help" text="Extra bits paid off twice: *rescuing* broken AWQ, and staying *near* FP16 at 4-bit" size={58} />
      <Reveal at={20} kind="tilt" style={{ position: "absolute", left: 110, top: 300, width: 760, height: 650, ...glass(0.5) }}>
        <div style={{ position: "absolute", left: 32, top: 24, fontFamily: FONT.mono, fontSize: 19, letterSpacing: "0.16em", color: K.emberDeep }}>AWQ 3-BIT RESCUE · +1.7% MEMORY</div>
        <svg width={760} height={650} style={{ position: "absolute", inset: 0 }}>
          <Grads id={G} />
          <g transform="translate(0,60)">
            <AxisL x={130} y0={440} y1={40} ticks={[0, 10, 20, 30, 40, 50, 60, 70]} sy={sy} at={30} label="Macro accuracy (%)" gridTo={720} labelDx={72} />
            <Line x1={130} y1={440} x2={720} y2={440} at={30} />
            <VBar x={200} w={170} y0={440} y={sy(R.awq3.avg)} fill={`url(#${G}-blue)`} at={70} />
            {rocket > 0 ? <rect x={460} y={mix(440, sy(R.lwawq.avg), rocket)} width={170} height={440 - mix(440, sy(R.lwawq.avg), rocket)} rx={12} fill={`url(#${G}-ember)`} /> : null}
            <Txt x={285} y={sy(R.awq3.avg) - 16} at={110} anchor="middle" weight={800} size={34} font="display" num={R.awq3.avg} />
            <Txt x={545} y={sy(R.lwawq.avg) - 16} at={210} anchor="middle" weight={800} size={34} font="display" num={R.lwawq.avg} color={K.emberDeep} />
            <Txt x={285} y={480} at={70} anchor="middle" size={22} font="mono" color={K.sub}>AWQ-W3</Txt>
            <Txt x={545} y={480} at={120} anchor="middle" size={22} font="mono" color={K.sub}>LWRSA on AWQ</Txt>
            <path d={`M 300 ${sy(R.awq3.avg) - 54} C 330 ${sy(46)}, 420 ${sy(52)}, 520 ${sy(R.lwawq.avg) - 56}`} fill="none" stroke={K.emberHot} strokeWidth={3} strokeDasharray={420} strokeDashoffset={420 * (1 - p(f, 240, 60, SOFT))} />
          </g>
        </svg>
        <Reveal at={280} kind="zoom" style={{ position: "absolute", left: 420, top: 96 }}>
          <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 46, color: K.emberDeep, letterSpacing: "-0.03em" }}>+22.0 <span style={{ fontSize: 26, fontWeight: 600, color: K.sub }}>[+16.7, +27.5]</span></div>
        </Reveal>
        <Reveal at={340} kind="rise" style={{ position: "absolute", left: 32, bottom: 24, right: 32 }}>
          <div style={{ padding: "10px 18px", borderRadius: 14, background: "rgba(227,160,8,0.12)", border: "1.5px solid rgba(227,160,8,0.5)", fontFamily: FONT.body, fontSize: 21, color: K.ink }}>Caveat: no random-block controls were run for AWQ</div>
        </Reveal>
      </Reveal>
      <Embers x={110 + 460} y={300 + 60 + sy(R.lwawq.avg)} w={170} h={10} n={20} at={150} seed={13} rise={120} size={6} />
      <Reveal at={60} kind="tilt" style={{ position: "absolute", left: 910, top: 300, width: 900, height: 650, ...glass(0.5) }}>
        <div style={{ position: "absolute", left: 32, top: 24, fontFamily: FONT.mono, fontSize: 19, letterSpacing: "0.16em", color: K.emberDeep }}>PRE-REGISTERED P1 · 4-BIT + FOUR 8-BIT BLOCKS</div>
        <svg width={900} height={650} style={{ position: "absolute", inset: 0 }}>
          {right.map((b, i) => {
            const y = 110 + i * 82;
            return (
              <g key={b.l}>
                <Txt x={280} y={y + 26} at={100 + i * 20} anchor="end" weight={700} size={25}>{b.l}</Txt>
                <Txt x={280} y={y + 52} at={110 + i * 20} anchor="end" size={19} font="mono" color={K.mute}>{b.gb}</Txt>
                <HBar x0={300} x={hx(b.v)} y={y + 6} h={40} fill={b.c} at={120 + i * 24} r={10} />
                <Txt x={hx(b.v) + 14} y={y + 36} at={190 + i * 24} weight={800} size={26} font="display" num={b.v} color={i === 1 ? K.emberDeep : K.ink} />
              </g>
            );
          })}
          <AxisB y={450} x0={300} x1={820} ticks={[0, 10, 20, 30, 40, 50, 60, 70]} sx={hx} at={90} label="Macro accuracy (%)" gridTo={100} labelDy={62} />
        </svg>
        <div style={{ position: "absolute", left: 32, right: 32, bottom: 24, display: "flex", gap: 16 }}>
          <Reveal at={300} kind="rise" style={{ flex: 1 }}>
            <div style={{ ...glass(0.75), padding: "12px 18px", borderRadius: 18 }}>
              <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 23 }}>vs FP16: −1.3 points</div>
              <div style={{ fontFamily: FONT.body, fontSize: 19, color: K.sub }}>at 48% of FP16 memory</div>
            </div>
          </Reveal>
          <Reveal at={330} kind="rise" style={{ flex: 1 }}>
            <div style={{ ...glass(0.75), padding: "12px 18px", borderRadius: 18 }}>
              <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 23 }}>vs B1: +0.8 [−4.2, +5.8]</div>
              <div style={{ fontFamily: FONT.body, fontSize: 19, color: K.sub }}>inconclusive (CI crosses 0)</div>
            </div>
          </Reveal>
        </div>
      </Reveal>
      <Note at={420}>P1 = 4-bit everywhere + 8-bit blocks 15, 16, 19, 27 · B1 = pre-registered AWQ-W4 baseline · seed 42, paired 95% CIs</Note>
    </AbsoluteFill>
  );
};

/* ============================================================== S14 limits */

const Mark: React.FC<{ kind: "ok" | "no" | "edge"; at: number }> = ({ kind, at }) => {
  const f = useCurrentFrame();
  const q = p(f, at, 30, SOFT);
  const c = kind === "ok" ? K.teal : kind === "no" ? K.emberHot : K.graphite;
  return (
    <svg width={34} height={34} style={{ flexShrink: 0, marginTop: 2 }}>
      <circle cx={17} cy={17} r={15} fill="none" stroke={c} strokeWidth={2.5} strokeDasharray={95} strokeDashoffset={95 * (1 - q)} />
      {kind === "ok" ? <path d="M10 18 L15 23 L25 11" fill="none" stroke={c} strokeWidth={3.5} strokeLinecap="round" strokeDasharray={26} strokeDashoffset={26 * (1 - q)} /> : null}
      {kind === "no" ? <path d="M11 11 L23 23 M23 11 L11 23" fill="none" stroke={c} strokeWidth={3.5} strokeLinecap="round" strokeDasharray={36} strokeDashoffset={36 * (1 - q)} /> : null}
      {kind === "edge" ? <path d="M10 17 L24 17" stroke={c} strokeWidth={3.5} strokeLinecap="round" strokeDasharray={14} strokeDashoffset={14 * (1 - q)} /> : null}
    </svg>
  );
};

export const S14: React.FC = () => {
  const f = useCurrentFrame();
  const cols = [
    { h: "Supported", sub: "CI above zero", k: "ok" as const, c: K.teal, items: ["Reasoning sensitivity is uneven and stable across seeds (ρ 0.98)", "LWRSA beats uniform 3-bit on every seed: +13.5, +8.0, +1.3", "LWRSA rescues AWQ-W3: +22.0 [+16.7, +27.5]"] },
    { h: "Not supported", sub: "we concede", k: "no" as const, c: K.emberHot, items: ["Beating equal-memory controls: −0.2 to +3.8, all CIs cross 0", "P1 beating AWQ-W4 (B1): +0.8, CI crosses 0", "Lower proxy KL ⇒ higher accuracy at equal memory"] },
    { h: "Boundaries", sub: "where the claim stops", k: "edge" as const, c: K.graphite, items: ["Greedy decoding, 2,048 / 4,096-token caps", "300 + 100 questions: MATH CIs ≈ ±10 points", "One 1.5B model; controls at seed 42 only", "Simulated quantization: memory, not speed", "AWQ without output-projection scaling"] },
  ];
  return (
    <AbsoluteFill>
      <Chrome n={12} section="Limitations · scope" />
      <Head eyebrow="Limitations · scope of claims" text="What the evidence *supports*, what it does *not*, and where it stops" size={64} />
      <div style={{ position: "absolute", left: 120, top: 320, width: 1680, display: "flex", gap: 28, perspective: 1800 }}>
        {cols.map((c, i) => {
          const q = p(f, 30 + i * 26, 90, OUT);
          const ry = (i - 1) * 24 * (1 - q);
          return (
            <div key={c.h} style={{ flex: 1, transform: `rotateY(${-ry}deg) translateZ(${(1 - q) * -200}px) translateY(${(1 - q) * 60}px)`, opacity: Math.min(1, q * 1.5) }}>
              <div style={{ ...glass(0.62), height: 540, boxSizing: "border-box", padding: "28px 30px", borderTop: `5px solid ${c.c}` }}>
                <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 42, letterSpacing: "-0.03em", color: c.c }}>{c.h}</div>
                <div style={{ fontFamily: FONT.mono, fontSize: 18, letterSpacing: "0.16em", color: K.mute, textTransform: "uppercase", marginTop: 2 }}>{c.sub}</div>
                <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 18 }}>
                  {c.items.map((t, j) => (
                    <Reveal key={t} at={110 + i * 26 + j * 18} kind="left">
                      <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                        <Mark kind={c.k} at={120 + i * 26 + j * 18} />
                        <div style={{ fontFamily: FONT.body, fontSize: 24, lineHeight: 1.32, color: K.ink }}>{t}</div>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <Note at={400}>FP16 MATH-500 here is 61.0% vs 83.9% on the model card (sampling, 32k tokens): only within-study comparisons are valid</Note>
    </AbsoluteFill>
  );
};

/* =============================================================== S15 close */

export const S15: React.FC = () => {
  const f = useCurrentFrame();
  const take = [
    ["Reasoning sensitivity is real", "Stable across seeds (0.98) and unlike generic text (ρ −0.56)."],
    ["A better proxy did not pick clearly better models", "−18% KL, yet only −0.2 to +3.8 points vs equal-memory controls."],
    ["Low-bit reasoning fails by not finishing", "Unfinished share predicts accuracy (ρ −0.81); our KL proxy does not (−0.31)."],
  ];
  const ty = p(f, 300, 90, BACK);
  return (
    <AbsoluteFill>
      <Chrome n={13} section="Conclusion" />
      <Head eyebrow="Conclusion" text="Measure what fails: for reasoning models, that is *finishing*" size={64} width={1100} />
      <div style={{ position: "absolute", left: 120, top: 350, width: 1060, display: "flex", flexDirection: "column", gap: 36 }}>
        {take.map(([h, t], i) => (
          <Reveal key={h} at={40 + i * 40} kind="left">
            <div style={{ display: "flex", gap: 26, alignItems: "flex-start" }}>
              <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 64, lineHeight: 0.95, letterSpacing: "-0.04em", backgroundImage: EMBER_GRAD, WebkitBackgroundClip: "text", color: "transparent", width: 90 }}>0{i + 1}</div>
              <div>
                <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 34, letterSpacing: "-0.02em", color: K.ink }}>{h}</div>
                <div style={{ fontFamily: FONT.body, fontSize: 24, color: K.sub, marginTop: 4 }}>{t}</div>
              </div>
            </div>
          </Reveal>
        ))}
        <div style={{ display: "flex", gap: 18, marginTop: 6 }}>
          <Reveal at={190} kind="tilt" style={{ flex: 1.15 }}>
            <div style={{ ...glass(0.65), padding: "16px 22px" }}>
              <div style={{ fontFamily: FONT.mono, fontSize: 17, letterSpacing: "0.18em", color: K.emberDeep }}>NEXT</div>
              <div style={{ fontFamily: FONT.body, fontSize: 21, lineHeight: 1.35, marginTop: 4 }}>Score allocations by completion rate on short generations · run every control on 3+ seeds · combine LWRSA with finer groups</div>
            </div>
          </Reveal>
          <Reveal at={220} kind="tilt" style={{ flex: 1 }}>
            <div style={{ ...glass(0.65), padding: "16px 22px" }}>
              <div style={{ fontFamily: FONT.mono, fontSize: 17, letterSpacing: "0.18em", color: K.teal }}>DEPLOY TODAY</div>
              <div style={{ fontFamily: FONT.body, fontSize: 21, lineHeight: 1.35, marginTop: 4 }}>W3-g64 or LWRSA at 1.47 GB, or 4-bit (GPTQ, AWQ, P1) at 1.6–1.7 GB</div>
            </div>
          </Reveal>
        </div>
      </div>
      <div style={{ position: "absolute", left: 1230, top: 360, width: 580, height: 520, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 300, background: "radial-gradient(closest-side, rgba(255,150,60,0.28), rgba(255,176,46,0.08) 60%, transparent)", transform: `scale(${mix(0.4, 1, ty)})`, opacity: p(f, 290, 60) }} />
        <div style={{ fontFamily: FONT.accent, fontStyle: "italic", fontSize: 150, lineHeight: 1, letterSpacing: "-0.02em", backgroundImage: EMBER_GRAD, WebkitBackgroundClip: "text", color: "transparent", transform: `translateY(${(1 - ty) * 60}px) scale(${mix(0.85, 1, ty)})`, opacity: Math.min(1, ty * 1.4), filter: ty < 0.98 ? `blur(${(1 - ty) * 12}px)` : undefined, paddingRight: 10 }}>Thank you</div>
        <Reveal at={360} kind="zoom" style={{ marginTop: 26 }}>
          <div style={{ ...glass(0.75), borderRadius: 999, padding: "16px 40px", fontFamily: FONT.display, fontWeight: 700, fontSize: 38, color: K.ink }}>Questions?</div>
        </Reveal>
      </div>
      <Embers x={1300} y={720} w={440} h={20} n={34} at={320} seed={15} rise={330} size={7} />
      <Note at={420}>Code, settings, run logs, extended results and the AI-use disclosure are in the report annexures A–E</Note>
    </AbsoluteFill>
  );
};

/* ================================================================ B01 table */

/** round half to even, as in the report tables */
const r1 = (x: number) => {
  const y = Math.round(x * 1e6) / 1e5, fl = Math.floor(y), d = y - fl;
  return ((d > 0.5 + 1e-9 || (Math.abs(d - 0.5) < 1e-9 && fl % 2 !== 0) ? fl + 1 : fl) / 10).toFixed(1);
};

const ORDER = ["fp16", "p1", "gptq4", "awq4", "rtn4", "g64", "fl", "rnd", "lw42", "lw17", "lw73", "lwawq", "w3", "w3s17", "w3s73", "rtn3", "awq3"];

export const B01: React.FC = () => {
  const f = useCurrentFrame();
  const cols = ["Memory (GB)", "GSM8K", "MATH-500", "Macro", "Unfinished", "Dev KL"];
  return (
    <AbsoluteFill>
      <Chrome n={16} section="Backup · all test runs" backup />
      <div style={{ position: "absolute", left: 120, top: 70 }}>
        <Eyebrow at={0}>Backup · all 17 test runs</Eyebrow>
        <div style={{ height: 16 }} />
        <KHead text="All test results (accuracy %, 300 GSM8K + 100 MATH-500)" at={8} size={46} width={1400} stagger={0.6} />
      </div>
      <Reveal at={20} kind="tilt" style={{ position: "absolute", left: 110, top: 200, width: 1700, ...glass(0.6), padding: "14px 30px 10px", boxSizing: "border-box" }}>
        <div style={{ display: "flex", fontFamily: FONT.mono, fontSize: 19, fontWeight: 600, letterSpacing: "0.06em", color: K.sub, borderBottom: `2.5px solid ${K.ink}`, paddingBottom: 8 }}>
          <div style={{ width: 470 }}>CONFIGURATION</div>
          {cols.map((h) => <div key={h} style={{ flex: 1, textAlign: "right" }}>{h.toUpperCase()}</div>)}
        </div>
        {ORDER.map((k, i) => {
          const r = R[k];
          const lw = k.startsWith("lw");
          const q = p(f, 40 + i * 6, 40, OUT);
          return (
            <div key={k} style={{ display: "flex", fontFamily: FONT.body, fontSize: 24, padding: "5px 0", borderBottom: `1px solid ${K.line}`, color: lw ? K.emberDeep : K.ink, fontWeight: lw ? 700 : 500, fontVariantNumeric: "tabular-nums", opacity: q, transform: `translateX(${(1 - q) * -40}px)`, background: lw ? "rgba(255,140,40,0.07)" : undefined }}>
              <div style={{ width: 470 }}>{r.name}</div>
              <div style={{ flex: 1, textAlign: "right" }}>{r.gb.toFixed(3)}</div>
              <div style={{ flex: 1, textAlign: "right" }}>{r.gsm.toFixed(1)}</div>
              <div style={{ flex: 1, textAlign: "right" }}>{r.math.toFixed(1)}</div>
              <div style={{ flex: 1, textAlign: "right" }}>{r.avg.toFixed(1)}</div>
              <div style={{ flex: 1, textAlign: "right" }}>{r1(r.noans)}%</div>
              <div style={{ flex: 1, textAlign: "right" }}>{r.devkl ? r.devkl.toFixed(4) : "—"}</div>
            </div>
          );
        })}
      </Reveal>
    </AbsoluteFill>
  );
};

export { AxisL, Dot, Grads, Line, VBar, BACK };
