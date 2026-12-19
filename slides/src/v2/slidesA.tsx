import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { PROMOTED_S42, R, SENS_REASONING } from "../data";
import { AxisB, AxisL, Chrome, Count, Dot, Embers, Eyebrow, Grads, KHead, Line, Note, Reveal, Txt, VBar, glass } from "./fx";
import { BACK, EMBER_GRAD, FONT, INOUT, K, OUT, SOFT, clamp01, mix, p, rand, scale } from "./theme";

const Head: React.FC<{ eyebrow: string; text: string; size?: number; width?: number; top?: number; left?: number }> = ({ eyebrow, text, size = 64, width = 1420, top = 70, left = 120 }) => (
  <div style={{ position: "absolute", left, top }}>
    <Eyebrow at={0}>{eyebrow}</Eyebrow>
    <div style={{ height: 22 }} />
    <KHead text={text} at={8} size={size} width={width} />
  </div>
);

/* ================================================================ S01 title */

export const S01: React.FC = () => {
  const f = useCurrentFrame();
  const s = 21;
  const c30 = Math.cos(Math.PI / 6) * s, s30 = Math.sin(Math.PI / 6) * s;
  const X0 = 1250, Y0 = 905;
  const iso = (u: number, v: number, z: number): [number, number] => [X0 + (u - v) * c30, Y0 + (u + v) * s30 - z];
  const pts = (a: [number, number][]) => a.map((q) => q.join(",")).join(" ");
  const ignite = p(f, 230, 90, SOFT);
  const prisms = [];
  for (let i = 27; i >= 0; i--) {
    const hot = PROMOTED_S42.includes(i);
    const grow = p(f, 40 + i * 4, 90, BACK);
    const h = (30 + SENS_REASONING[i] * 300) * grow + (hot ? 34 * ignite : 0);
    const u0 = 0, v0 = -i * 1.1, a = 0.86;
    const top = [iso(u0, v0, h), iso(u0 + a, v0, h), iso(u0 + a, v0 + a, h), iso(u0, v0 + a, h)];
    const left = [iso(u0, v0 + a, 0), iso(u0 + a, v0 + a, 0), iso(u0 + a, v0 + a, h), iso(u0, v0 + a, h)];
    const right = [iso(u0 + a, v0, 0), iso(u0 + a, v0 + a, 0), iso(u0 + a, v0 + a, h), iso(u0 + a, v0, h)];
    const cold = ["#E3EAF8", "#C4D2EE", "#A9BCE3"];
    const warm = ["#FFD27A", "#FF8A2A", "#E8501A"];
    const col = (k: number) => (hot ? mixColor(cold[k], warm[k], ignite) : cold[k]);
    prisms.push(
      <g key={i} opacity={grow > 0 ? 1 : 0}>
        <polygon points={pts(left)} fill={col(1)} stroke="rgba(255,255,255,0.7)" strokeWidth={1} />
        <polygon points={pts(right)} fill={col(2)} stroke="rgba(255,255,255,0.6)" strokeWidth={1} />
        <polygon points={pts(top)} fill={col(0)} stroke="rgba(255,255,255,0.9)" strokeWidth={1} />
      </g>,
    );
  }
  const float = Math.sin(f / 70) * 6;
  const emberAt = PROMOTED_S42.map((i) => {
    const h = 30 + SENS_REASONING[i] * 300 + 34;
    return iso(0.43, -i * 1.1 + 0.43, h);
  });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 120, top: 118 }}>
        <Eyebrow at={0}>CS 493 · Complex Computing Problem · GIKI</Eyebrow>
      </div>
      <div style={{ position: "absolute", left: 116, top: 176 }}>
        <KHead text="Layer-Wise *Reasoning-Sensitivity* Allocation" at={14} size={104} width={1060} stagger={1.6} />
      </div>
      <Reveal at={120} kind="rise" style={{ position: "absolute", left: 120, top: 560, width: 900, fontFamily: FONT.body, fontSize: 31, lineHeight: 1.4, color: K.sub }}>
        Low-bit quantization of DeepSeek-R1-Distill-Qwen-1.5B, and what a token-level proxy <b style={{ color: K.emberDeep }}>can and cannot predict</b>.
      </Reveal>
      <div style={{ position: "absolute", left: 120, top: 700, display: "flex", gap: 16 }}>
        {["Omer Khan · 2023578", "Muhammad Umar · 2023535", "Zain Ul Abdeen · 2023773"].map((t, i) => (
          <Reveal key={t} at={170 + i * 16} kind="tilt">
            <div style={{ ...glass(0.6), borderRadius: 999, padding: "14px 26px", fontFamily: FONT.body, fontWeight: 600, fontSize: 25, color: K.ink }}>{t}</div>
          </Reveal>
        ))}
      </div>
      <Reveal at={230} kind="fade" style={{ position: "absolute", left: 122, top: 800, fontFamily: FONT.mono, fontSize: 21, letterSpacing: "0.06em", color: K.mute }}>
        Instructor: Dr. M. Omer Bin Saeed · FCSE, GIKI · December 2026
      </Reveal>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, transform: `translateY(${float}px)` }}>
        <ellipse cx={1560} cy={760} rx={460} ry={120} fill="rgba(60,35,10,0.06)" transform="rotate(-30 1560 760)" />
        {prisms}
      </svg>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${float}px)` }}>
        {emberAt.map(([x, y], k) => (
          <Embers key={k} x={x - 14} y={y - 6} w={28} h={8} n={14} at={250 + k * 10} seed={k + 2} rise={170} size={6} />
        ))}
      </div>
      <Reveal at={300} kind="fade" style={{ position: "absolute", left: 1210, top: 960, width: 600, fontFamily: FONT.body, fontSize: 20, lineHeight: 1.35, color: K.mute, textAlign: "right" }}>
        28 decoder blocks · height = 3-bit damage on reasoning traces · <span style={{ color: K.emberDeep, fontWeight: 600 }}>glowing: the 4 blocks LWRSA keeps at 4-bit</span>
      </Reveal>
    </AbsoluteFill>
  );
};

function mixColor(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(mix(v, pb[i], t))).join(",")})`;
}

/* ============================================================== S02 problem */

export const S02: React.FC = () => {
  const f = useCurrentFrame();
  const G = "s02";
  const sx = scale(1.3, 3.7, 150, 1010);
  const sy = scale(0, 70, 560, 40);
  const fall = (from: number, to: number, at: number) => mix(sy(from), sy(to), p(f, at, 80, BACK));
  const three = [
    { n: "GPTQ", v: R.w3.avg, at: 250 },
    { n: "RTN", v: R.rtn3.avg, at: 268 },
    { n: "AWQ", v: R.awq3.avg, at: 286 },
  ];
  const tiles = [
    ["01", "Memory", "≤ 2.5 GB budget; FP16 needs 3.55 GB"],
    ["02", "Accuracy", "GSM8K + MATH-500 maths reasoning"],
    ["03", "Long answers", "1,650–2,330 tokens; one early error spreads"],
    ["04", "Search space", "3²⁸ ≈ 2.3 × 10¹³ possible bit allocations"],
  ];
  return (
    <AbsoluteFill>
      <Chrome n={2} section="Problem framing" />
      <Head eyebrow="Problem framing" text="Under 2.5 GB, memory fights *accuracy*, and 3-bit falls off a *cliff*" size={66} />
      <Reveal at={20} kind="tilt" style={{ position: "absolute", left: 110, top: 310, width: 1110, height: 640, ...glass(0.5) }}>
        <svg width={1110} height={640} style={{ position: "absolute", inset: 0 }}>
          <Grads id={G} />
          <defs>
            <pattern id={`${G}-hatch`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="14" stroke="rgba(255,61,46,0.16)" strokeWidth="5" />
            </pattern>
          </defs>
          <rect x={sx(2.5)} y={40} width={(sx(3.7) - sx(2.5)) * p(f, 70, 90, SOFT)} height={520} fill={`url(#${G}-hatch)`} />
          <AxisL x={150} y0={560} y1={40} ticks={[0, 10, 20, 30, 40, 50, 60, 70]} sy={sy} at={30} label="Macro accuracy (%)" gridTo={1010} labelDx={78} />
          <AxisB y={560} x0={150} x1={1010} ticks={[1.5, 2.0, 2.5, 3.0, 3.5]} sx={sx} fmt={(v) => v.toFixed(1)} at={30} label="Weight memory (GB)" labelDy={66} />
          <Line x1={sx(2.5)} y1={565} x2={sx(2.5)} y2={36} at={80} dur={70} color={K.emberHot} w={3} dash="10 10" />
          <Txt x={sx(2.5) + 16} y={500} at={110} weight={700} color={K.emberDeep} size={24}>Budget 2.5 GB</Txt>
          <Txt x={sx(2.5) + 16} y={530} at={118} color={K.mute} size={22}>Over budget →</Txt>
          <Dot x={sx(R.fp16.gb)} y={sy(R.fp16.avg)} r={14} fill={K.graphite} at={130} />
          <Txt x={sx(R.fp16.gb) - 24} y={sy(R.fp16.avg) + 8} at={140} anchor="end" weight={700}>FP16 · 3.55 GB · 65.3%</Txt>
          <Dot x={sx(1.614)} y={sy(R.awq4.avg)} r={12} fill="#7EA2FF" at={170} />
          <Dot x={sx(1.614)} y={sy(R.rtn4.avg)} r={10} fill="#7EA2FF" at={180} />
          <Txt x={sx(1.614) + 24} y={sy(R.awq4.avg) + 4} at={180} weight={700} color={K.blue} size={20}>4-bit AWQ 63.2 · GPTQ 62.8</Txt>
          <Txt x={sx(1.614) + 24} y={sy(R.rtn4.avg) + 12} at={188} color={K.blue} size={23}>RTN 57.5</Txt>
          {three.map((t) => (
            <g key={t.n}>
              <circle cx={sx(1.449)} cy={fall(63, t.v, t.at)} r={12 * p(f, t.at - 20, 20)} fill={K.blue} stroke="#fff" strokeWidth={3} />
              <Txt x={sx(1.449) + 24} y={sy(t.v) + 8} at={t.at + 60} weight={700} color={K.blue} size={23}>{`3-bit ${t.n} ${t.v.toFixed(1)}`}</Txt>
            </g>
          ))}
          <Line x1={sx(2.62)} y1={sy(40)} x2={sx(1.449) + 250} y2={sy(R.w3.avg) - 2} at={330} dur={50} color={K.emberHot} w={2.5} dash="6 7" />
        </svg>
      </Reveal>
      <Reveal at={340} kind="zoom" style={{ position: "absolute", left: 110 + sx(2.62), top: 310 + sy(48), width: 330 }}>
        <div style={{ ...glass(0.85), padding: "18px 22px", border: `1.5px solid ${K.emberHot}` }}>
          <div style={{ fontFamily: FONT.mono, fontSize: 18, letterSpacing: "0.14em", color: K.mute }}>4 → 3 BITS</div>
          <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 44, color: K.emberDeep, lineHeight: 1.1 }}><Count to={-21.3} at={350} /> points</div>
          <div style={{ fontFamily: FONT.body, fontSize: 21, color: K.sub }}>for only −0.165 GB saved</div>
        </div>
      </Reveal>
      <div style={{ position: "absolute", left: 1270, top: 310, width: 530 }}>
        <Reveal at={60} kind="fade" style={{ fontFamily: FONT.mono, fontSize: 20, letterSpacing: "0.2em", color: K.mute, marginBottom: 16 }}>COMPETING CONSTRAINTS</Reveal>
        {tiles.map(([n, h, t], i) => (
          <Reveal key={n} at={90 + i * 28} kind="right" style={{ marginBottom: 16 }}>
            <div style={{ ...glass(0.62), padding: "20px 26px", display: "flex", gap: 22, alignItems: "center" }}>
              <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 44, lineHeight: 1, backgroundImage: EMBER_GRAD, WebkitBackgroundClip: "text", color: "transparent", width: 64 }}>{n}</div>
              <div>
                <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 27, color: K.ink }}>{h}</div>
                <div style={{ fontFamily: FONT.body, fontSize: 21.5, color: K.sub, marginTop: 2 }}>{t}</div>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      <Note at={400}>Macro accuracy = mean of GSM8K (n = 300) and MATH-500 (n = 100) accuracy · greedy decoding · seed 42</Note>
    </AbsoluteFill>
  );
};

/* ================================================================ S03 naive */

export const S03: React.FC = () => {
  const f = useCurrentFrame();
  const G = "s03";
  const sy = scale(0, 70, 440, 40);
  const bars = [
    { n: "FP16", v: R.fp16.avg, c: `url(#${G}-graphite)` },
    { n: "GPTQ-W3", v: R.w3.avg, c: `url(#${G}-blue)` },
    { n: "RTN-W3", v: R.rtn3.avg, c: `url(#${G}-blue)` },
    { n: "AWQ-W3", v: R.awq3.avg, c: `url(#${G}-blue)` },
  ];
  const crash = 230;
  return (
    <AbsoluteFill>
      <Chrome n={3} section="Why naive approaches fail" />
      <Head eyebrow="Why naive approaches fail" text="Two naive fixes, two *failures*" size={80} />
      <Reveal at={60} kind="rise" style={{ position: "absolute", left: 120, top: 250, fontFamily: FONT.body, fontSize: 30, color: K.sub }}>
        Same bits everywhere collapses; calibrating on generic text points the wrong way.
      </Reveal>
      {/* fix 1 */}
      <Reveal at={70} kind="tilt" style={{ position: "absolute", left: 110, top: 320, width: 830, height: 630, ...glass(0.5) }}>
        <div style={{ position: "absolute", left: 34, top: 26, fontFamily: FONT.mono, fontSize: 20, letterSpacing: "0.16em", color: K.emberDeep }}>NAIVE FIX 1 · SAME 3 BITS IN ALL 28 BLOCKS</div>
        <svg width={830} height={630} style={{ position: "absolute", inset: 0 }}>
          <Grads id={G} />
          <g transform="translate(0,70)">
            <AxisL x={130} y0={440} y1={40} ticks={[0, 20, 40, 60]} sy={sy} at={90} label="Macro accuracy (%)" gridTo={780} labelDx={72} />
            <Line x1={130} y1={440} x2={790} y2={440} at={90} color={K.ink} />
            <Line x1={130} y1={sy(R.fp16.avg)} x2={790} y2={sy(R.fp16.avg)} at={150} color={K.graphite} w={2} dash="8 8" />
            <Txt x={786} y={sy(R.fp16.avg) - 12} at={160} anchor="end" size={21} color={K.graphite}>FP16 level</Txt>
            {bars.map((b, i) => {
              const x = 175 + i * 152;
              const first = p(f, 110 + i * 14, 70, BACK);
              const drop = i === 0 ? 0 : p(f, crash + i * 16, 70, BACK);
              const top = i === 0 ? mix(440, sy(b.v), first) : mix(mix(440, sy(R.fp16.avg), first), sy(b.v), drop);
              const h = 440 - top;
              const frags = [];
              if (i > 0) {
                for (let k = 0; k < 10; k++) {
                  const t0 = crash + i * 16;
                  const age = (f - t0) / 70;
                  if (age <= 0 || age >= 1) continue;
                  const fx = x + rand(i * 50 + k) * 100;
                  const fy = sy(R.fp16.avg) + rand(k * 7 + i) * (sy(b.v) - sy(R.fp16.avg)) + age * age * 380;
                  frags.push(<rect key={k} x={fx + (rand(k + i) - 0.5) * 80 * age} y={fy} width={14} height={10} rx={2} fill={K.blue} opacity={1 - age} transform={`rotate(${age * 300 * (rand(k) - 0.5)} ${fx} ${fy})`} />);
                }
              }
              return (
                <g key={b.n}>
                  {h > 1 ? <rect x={x} y={top} width={104} height={h} rx={10} fill={b.c} /> : null}
                  {frags}
                  <Txt x={x + 52} y={sy(b.v) - 16} at={i === 0 ? 170 : crash + 60 + i * 16} anchor="middle" weight={800} size={30} font="display" num={b.v} />
                  <Txt x={x + 52} y={480} at={110 + i * 14} anchor="middle" size={22} font="mono" color={K.sub}>{b.n}</Txt>
                </g>
              );
            })}
          </g>
        </svg>
      </Reveal>
      {/* fix 2 */}
      <Reveal at={100} kind="tilt" style={{ position: "absolute", left: 980, top: 320, width: 830, height: 630, ...glass(0.5) }}>
        <div style={{ position: "absolute", left: 34, top: 26, fontFamily: FONT.mono, fontSize: 20, letterSpacing: "0.16em", color: K.emberDeep }}>NAIVE FIX 2 · CALIBRATE ON GENERIC TEXT</div>
        <svg width={830} height={630} style={{ position: "absolute", inset: 0 }}>
          <Grads id={`${G}b`} />
          {[
            { x0: 110, lab: "WikiText-2 perplexity", unit: "lower = better", vals: [64.41, 49.8], max: 80, ticks: [0, 20, 40, 60, 80], fmtT: (v: number) => String(v), dec: 1, verdict: "Looks 23% better", vc: K.teal, at: 170 },
            { x0: 525, lab: "Reasoning KL / token", unit: "lower = better", vals: [0.0541, 0.1394], max: 0.16, ticks: [0, 0.05, 0.1, 0.15], fmtT: (v: number) => v.toFixed(2), dec: 3, verdict: "Actually 2.6× worse", vc: K.emberHot, at: 300 },
          ].map((c) => {
            const sY = scale(0, c.max, 510, 150);
            return (
              <g key={c.lab}>
                <AxisL x={c.x0} y0={510} y1={150} ticks={c.ticks} sy={sY} fmt={c.fmtT} at={c.at - 40} label={c.lab} labelDx={c.x0 > 300 ? 86 : 70} />
                <Line x1={c.x0} y1={510} x2={c.x0 + 270} y2={510} at={c.at - 40} />
                {c.vals.map((v, j) => (
                  <g key={j}>
                    <VBar x={c.x0 + 30 + j * 120} w={96} y0={510} y={sY(v)} fill={j === 0 ? `url(#${G}b-ember)` : `url(#${G}b-violet)`} at={c.at + j * 20} />
                    <Txt x={c.x0 + 78 + j * 120} y={sY(v) - 14} at={c.at + 40 + j * 20} anchor="middle" weight={800} size={26} font="display" num={v} dec={c.dec} />
                  </g>
                ))}
                <Txt x={c.x0 + 135} y={548} at={c.at} anchor="middle" size={20} color={K.mute}>{c.unit}</Txt>
                <g opacity={p(f, c.at + 80, 30)} transform={`translate(${c.x0 + 135} ${112}) scale(${mix(0.6, 1, p(f, c.at + 80, 40, BACK))})`}>
                  <rect x={-140} y={-26} width={280} height={46} rx={23} fill={c.vc} />
                  <text x={0} y={6} textAnchor="middle" fontFamily={FONT.body} fontWeight={700} fontSize={23} fill="#fff">{c.verdict}</text>
                </g>
              </g>
            );
          })}
        </svg>
        <div style={{ position: "absolute", left: 34, bottom: 24, display: "flex", gap: 28, fontFamily: FONT.body, fontSize: 21, color: K.sub }}>
          <span><span style={{ display: "inline-block", width: 16, height: 16, borderRadius: 4, background: K.ember, marginRight: 10, verticalAlign: -2 }} />Calibrated on reasoning traces</span>
          <span><span style={{ display: "inline-block", width: 16, height: 16, borderRadius: 4, background: K.violet, marginRight: 10, verticalAlign: -2 }} />Calibrated on WikiText-2</span>
        </div>
      </Reveal>
      <Note at={420}>Left: macro accuracy, seed 42. Right: GPTQ-W3 calibrated on WikiText-2 vs on the model's own reasoning traces; KL on 32 held-out dev traces</Note>
    </AbsoluteFill>
  );
};

/* ================================================================== S04 gap */

export const S04: React.FC = () => {
  const f = useCurrentFrame();
  const tw = 52, gap = 8;
  const scan = 200;
  const tile = (i: number, row: 0 | 1) => {
    const hot = row === 1 && PROMOTED_S42.includes(i);
    const flip = row === 1 ? p(f, scan + i * 5, 36, INOUT) : 0;
    const showBack = flip > 0.5;
    const ang = flip * 180;
    const appear = p(f, (row === 0 ? 60 : 110) + i * 2.5, 40, BACK);
    const isHot = hot && showBack;
    return (
      <div key={i} style={{ width: tw, height: 64, perspective: 500, opacity: appear, transform: `translateY(${(1 - appear) * 30}px)` }}>
        <div
          style={{
            width: tw, height: 64, borderRadius: 12,
            transform: `rotateY(${showBack ? ang - 180 : ang}deg) translateY(${isHot ? -10 * p(f, scan + i * 5 + 30, 40, BACK) : 0}px)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: FONT.display, fontWeight: 800, fontSize: 30,
            background: isHot ? EMBER_GRAD : "linear-gradient(180deg, rgba(255,255,255,0.9), rgba(220,230,255,0.8))",
            color: isHot ? "#fff" : K.blue,
            border: isHot ? "none" : "1.5px solid rgba(47,107,255,0.25)",
            boxShadow: isHot ? "0 12px 30px rgba(255,90,30,0.45), 0 0 0 4px rgba(255,176,46,0.25)" : "0 6px 14px rgba(60,35,10,0.07)",
          }}
        >
          {isHot ? 4 : 3}
        </div>
      </div>
    );
  };
  const scanX = 120 + mix(0, 28 * (tw + gap), p(f, scan, 28 * 5 + 36, (t) => t));
  const scanOn = f > scan && f < scan + 28 * 5 + 40 ? 1 : 0;
  const rqs = [
    ["RQ1", "Is reasoning sensitivity concentrated in a few blocks, and different from generic text?"],
    ["RQ2", "At equal memory, does LWRSA lower proxy damage more than uninformed allocations?"],
    ["RQ3", "Does that turn into higher GSM8K and MATH-500 accuracy?"],
  ];
  return (
    <AbsoluteFill>
      <Chrome n={4} section="Research gap" />
      <Head eyebrow="Research gap" text="Every block gets the *same* bits, and sensitivity is judged on generic text, *not* on reasoning" size={58} width={1440} />
      <Reveal at={50} kind="fade" style={{ position: "absolute", left: 120, top: 318, fontFamily: FONT.mono, fontSize: 20, letterSpacing: "0.14em", color: K.blue }}>UNIFORM GPTQ · AWQ · RTN — 3 BITS × 28 BLOCKS</Reveal>
      <div style={{ position: "absolute", left: 120, top: 352, display: "flex", gap }}>{Array.from({ length: 28 }, (_, i) => tile(i, 0))}</div>
      <Reveal at={100} kind="fade" style={{ position: "absolute", left: 120, top: 448, fontFamily: FONT.mono, fontSize: 20, letterSpacing: "0.14em", color: K.emberDeep }}>LWRSA — EXTRA BITS ONLY WHERE REASONING BREAKS (+1.7% MEMORY)</Reveal>
      <div style={{ position: "absolute", left: 120, top: 482, display: "flex", gap }}>{Array.from({ length: 28 }, (_, i) => tile(i, 1))}</div>
      <div style={{ position: "absolute", left: scanX - 40, top: 470, width: 80, height: 90, opacity: scanOn, background: "radial-gradient(closest-side, rgba(255,176,46,0.55), transparent)", filter: "blur(6px)" }} />
      {PROMOTED_S42.map((i, k) => (
        <Embers key={i} x={120 + i * (tw + gap) + 6} y={470} w={40} h={6} n={10} at={scan + i * 5 + 40} seed={i} rise={110} size={5} />
      ))}
      <Reveal at={380} kind="zoom" style={{ position: "absolute", left: 120, top: 590 }}>
        <div style={{ ...glass(0.7), borderRadius: 999, padding: "12px 26px", fontFamily: FONT.body, fontSize: 23, fontWeight: 600, color: K.ink }}>
          <svg width="22" height="24" viewBox="0 0 22 24" style={{ verticalAlign: -3, marginRight: 12 }}><rect x="2" y="10" width="18" height="13" rx="3" fill={K.ember} /><path d="M6 10 V7 a5 5 0 0 1 10 0 V10" fill="none" stroke={K.ember} strokeWidth="2.6" /></svg>Pre-registered: a claim counts only if its paired 95% bootstrap CI (10,000 resamples) lies above zero
        </div>
      </Reveal>
      <div style={{ position: "absolute", left: 120, top: 680, width: 1680, display: "flex", gap: 26 }}>
        {rqs.map(([k, q], i) => (
          <Reveal key={k} at={300 + i * 30} kind="tilt" style={{ flex: 1 }}>
            <div style={{ ...glass(0.55), padding: "22px 28px", height: 220, boxSizing: "border-box" }}>
              <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 64, lineHeight: 1, color: "transparent", WebkitTextStroke: `2px ${K.ember}` }}>{k}</div>
              <div style={{ fontFamily: FONT.body, fontSize: 25, lineHeight: 1.35, color: K.ink, marginTop: 12 }}>{q}</div>
            </div>
          </Reveal>
        ))}
      </div>
      <Note at={420}>Prior mixed precision: HAWQ (needs gradients, vision); SpQR, SqueezeLLM, OWQ score sensitivity on generic calibration text</Note>
    </AbsoluteFill>
  );
};

/* =============================================================== S05 method */

export const S05: React.FC = () => {
  const f = useCurrentFrame();
  const stages = [
    ["Profile", "FP16 writes its own reasoning traces on training problems (GSM8K + MATH train splits)"],
    ["Score", "Quantize one block at a time to 3-bit; measure KL to FP16 over those traces → damage d(b)"],
    ["Allocate", "An exact knapsack (dynamic programming) picks which blocks get more bits within budget B"],
    ["Build & test", "Real mixed-precision model, scored once on 300 GSM8K + 100 MATH-500 test questions"],
  ];
  const y0 = 205, step = 186;
  const travel = p(f, 90, 360, INOUT);
  const py = y0 + 70 + travel * step * 3;
  return (
    <AbsoluteFill>
      <Chrome n={5} section="Method" />
      <Head eyebrow="Method · LWRSA" text="Score each block on the model's *own* reasoning, then solve an *exact* knapsack" size={60} width={600} />
      {/* formulas */}
      <Reveal at={260} kind="tilt" style={{ position: "absolute", left: 110, top: 560, width: 590 }}>
        <div style={{ ...glass(0.62), padding: "22px 28px" }}>
          <div style={{ fontFamily: FONT.mono, fontSize: 19, letterSpacing: "0.18em", color: K.mute }}>DAMAGE PROXY</div>
          <div style={{ fontFamily: FONT.accent, fontStyle: "italic", fontSize: 38, color: K.ink, marginTop: 8, clipPath: `inset(0 ${(1 - p(f, 290, 70, SOFT)) * 100}% 0 0)` }}>
            D(b) = mean<sub style={{ fontSize: 22 }}>t</sub> KL(p<sub style={{ fontSize: 22 }}>FP16</sub> ‖ p<sub style={{ fontSize: 22 }}>b</sub>) ≈ Σ<sub style={{ fontSize: 22 }}>l</sub> d<sub style={{ fontSize: 22 }}>l</sub>(b<sub style={{ fontSize: 22 }}>l</sub>)
          </div>
          <div style={{ fontFamily: FONT.body, fontSize: 20, color: K.sub, marginTop: 4 }}>over response tokens of FP16 reasoning traces</div>
        </div>
      </Reveal>
      <Reveal at={320} kind="tilt" style={{ position: "absolute", left: 110, top: 752, width: 590 }}>
        <div style={{ ...glass(0.62), padding: "22px 28px", border: `1.5px solid ${K.ember}` }}>
          <div style={{ fontFamily: FONT.mono, fontSize: 19, letterSpacing: "0.18em", color: K.emberDeep }}>BUDGET CONSTRAINT</div>
          <div style={{ fontFamily: FONT.accent, fontStyle: "italic", fontSize: 36, color: K.ink, marginTop: 8, clipPath: `inset(0 ${(1 - p(f, 350, 70, SOFT)) * 100}% 0 0)` }}>
            min Σ<sub style={{ fontSize: 21 }}>l</sub> d<sub style={{ fontSize: 21 }}>l</sub>(b<sub style={{ fontSize: 21 }}>l</sub>)  s.t.  mean<sub style={{ fontSize: 21 }}>l</sub> bpw(b<sub style={{ fontSize: 21 }}>l</sub>) ≤ B
          </div>
          <div style={{ fontFamily: FONT.body, fontSize: 20, color: K.sub, marginTop: 4 }}>bpw(b, g) = b + (16 + b) / g, &nbsp;b ∈ {"{3, 4, 8}"}</div>
        </div>
      </Reveal>
      {/* pipeline */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={820} y1={y0 + 70} x2={820} y2={mix(y0 + 70, y0 + 70 + step * 3, p(f, 40, 120, SOFT))} stroke="rgba(15,17,21,0.12)" strokeWidth={4} strokeLinecap="round" />
        <line x1={820} y1={y0 + 70} x2={820} y2={py} stroke={K.ember} strokeWidth={4} strokeLinecap="round" opacity={f > 90 ? 1 : 0} />
        {f > 90 ? (
          <>
            <circle cx={820} cy={py} r={22} fill={K.emberGold} opacity={0.35} />
            <circle cx={820} cy={py} r={10} fill="#fff" stroke={K.ember} strokeWidth={4} />
          </>
        ) : null}
      </svg>
      {stages.map(([h, t], i) => {
        const arrive = 90 + (i / 3) * 360;
        const act = p(f, arrive - 20, 40, SOFT);
        return (
          <Reveal key={h} at={30 + i * 22} kind="right" style={{ position: "absolute", left: 790, top: y0 + i * step, width: 1010 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
              <div style={{ width: 62, height: 62, borderRadius: 31, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT.display, fontWeight: 800, fontSize: 28, color: act > 0.5 ? "#fff" : K.ember, background: act > 0.5 ? EMBER_GRAD : "#fff", border: `3px solid ${K.ember}`, boxShadow: act > 0.5 ? "0 0 0 8px rgba(255,140,40,0.18)" : undefined, zIndex: 2 }}>{i + 1}</div>
              <div style={{ ...glass(0.62), flex: 1, padding: "24px 30px", transform: `scale(${1 + act * 0.015})`, border: act > 0.5 ? `1.5px solid rgba(242,90,26,0.6)` : glass().border, boxShadow: act > 0.5 ? "0 30px 60px -20px rgba(242,90,26,0.35)" : glass().boxShadow }}>
                <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 36, color: K.ink, letterSpacing: "-0.02em" }}>{h}</div>
                <div style={{ fontFamily: FONT.body, fontSize: 24, color: K.sub, marginTop: 6, lineHeight: 1.35 }}>{t}</div>
              </div>
            </div>
          </Reveal>
        );
      })}
      <Note at={420}>RTN, GPTQ and AWQ implemented from scratch · weight-only, simulated quantization · group size 128 · 28 decoder blocks</Note>
    </AbsoluteFill>
  );
};

export { OUT, Count, clamp01 };
