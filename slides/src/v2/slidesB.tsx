import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { PROMOTED_S42, PROXY, R, SENS_REASONING, SENS_WIKI, SWEEP } from "../data";
import { AxisB, AxisL, Chrome, Count, Dot, DrawPath, Embers, Eyebrow, Grads, KHead, Line, Note, Reveal, Ring, Txt, VBar, glass } from "./fx";
import { BACK, EMBER_GRAD, FONT, K, OUT, SOFT, mix, p, scale } from "./theme";

const Head: React.FC<{ eyebrow: string; text: string; size?: number; width?: number; top?: number; left?: number }> = ({ eyebrow, text, size = 64, width = 1420, top = 70, left = 120 }) => (
  <div style={{ position: "absolute", left, top }}>
    <Eyebrow at={0}>{eyebrow}</Eyebrow>
    <div style={{ height: 22 }} />
    <KHead text={text} at={8} size={size} width={width} />
  </div>
);

const Stat: React.FC<{ at: number; big: React.ReactNode; text: string; accent?: string }> = ({ at, big, text, accent = K.emberDeep }) => (
  <Reveal at={at} kind="right">
    <div style={{ ...glass(0.62), padding: "18px 26px" }}>
      <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 52, lineHeight: 1.05, letterSpacing: "-0.03em", color: accent }}>{big}</div>
      <div style={{ fontFamily: FONT.body, fontSize: 21.5, color: K.sub, marginTop: 4, lineHeight: 1.3 }}>{text}</div>
    </div>
  </Reveal>
);

/* =============================================================== S06 design */

export const S06: React.FC = () => {
  const f = useCurrentFrame();
  const sx = scale(1.42, 1.74, 160, 1120);
  const pins = [
    { v: 1.449, l: "GPTQ-W3", c: K.blue, up: false },
    { v: 1.473, l: "B* = 1.473", c: K.ember, up: true },
    { v: 1.614, l: "W4 · B1 = 1.614", c: "#7EA2FF", up: true },
    { v: 1.709, l: "P1 = 1.709", c: K.emberGold, up: true },
  ];
  const Y = 470;
  const rivals = ["LWRSA · 4 blocks → 4-bit", "Random 4 blocks → 4-bit", "First / Last 4 blocks → 4-bit", "GPTQ-W3 with group 64"];
  const flow = [
    { t: "288", s: "training problems", d: "144 GSM8K + 144 MATH train splits", c: K.ink },
    { t: "256", s: "calibration & profiling", d: "GPTQ / AWQ calibration, LWRSA scores", c: K.ink },
    { t: "32", s: "dev split", d: "only used to pick the LWRSA variant", c: K.ink },
  ];
  const lock = p(f, 330, 40, BACK);
  return (
    <AbsoluteFill>
      <Chrome n={6} section="Experimental design" />
      <Head eyebrow="Experimental design · fair baselines" text="A fair fight: every rival gets *exactly* 1.473 GB, and no test question touched any choice" size={56} width={1440} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <Line x1={160} y1={Y} x2={1120} y2={Y} at={20} dur={80} color={K.ink} w={3} />
        {[1.45, 1.5, 1.55, 1.6, 1.65, 1.7].map((t, i) => (
          <g key={t} opacity={p(f, 40 + i * 6, 40)}>
            <line x1={sx(t)} y1={Y} x2={sx(t)} y2={Y + 12} stroke={K.ink} strokeWidth={2} />
            <text x={sx(t)} y={Y + 44} textAnchor="middle" fontFamily={FONT.mono} fontSize={21} fill={K.mute}>{t.toFixed(2)}</text>
          </g>
        ))}
        <Txt x={640} y={Y + 86} at={70} anchor="middle" weight={600} size={23} color={K.sub}>Weight memory (GB)</Txt>
        {pins.map((pin, i) => {
          const q = p(f, 90 + i * 24, 60, BACK);
          const x = sx(pin.v);
          const top = Y - (pin.up ? 120 : 70);
          return (
            <g key={pin.l} opacity={Math.min(1, q * 2)}>
              <line x1={x} y1={Y} x2={x} y2={mix(Y - 300, top, q)} stroke={pin.c} strokeWidth={3} />
              <circle cx={x} cy={mix(Y - 300, top, q)} r={11} fill={pin.c} stroke="#fff" strokeWidth={3} />
              <text x={x + (i === 0 ? -16 : 16)} y={mix(Y - 300, top, q) - 18} textAnchor={i === 0 ? "end" : "start"} fontFamily={FONT.body} fontWeight={700} fontSize={23} fill={i === 1 ? K.emberDeep : K.ink}>{pin.l}</text>
            </g>
          );
        })}
        <rect x={sx(1.473) - 18} y={Y - 340} width={36} height={340} fill="url(#beam)" opacity={p(f, 150, 60) * (0.75 + 0.25 * Math.sin(f / 14))} />
        <defs>
          <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="rgba(255,120,40,0.45)" />
            <stop offset="1" stopColor="rgba(255,176,46,0)" />
          </linearGradient>
        </defs>
      </svg>
      <Embers x={sx(1.473) - 16} y={Y - 130} w={32} h={10} n={12} at={170} seed={6} rise={190} size={5} />
      <Reveal at={170} kind="tilt" style={{ position: "absolute", left: 120, top: 600, width: 1000 }}>
        <div style={{ ...glass(0.62), padding: "22px 28px" }}>
          <div style={{ fontFamily: FONT.mono, fontSize: 18, letterSpacing: "0.06em", color: K.emberDeep }}>EQUAL-MEMORY RIVALS · B* = bpw(3, 64) = 3.297 bits/weight = 1.473 GB</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 16 }}>
            {rivals.map((r, i) => (
              <Reveal key={r} at={200 + i * 18} kind="drop">
                <div style={{ padding: "10px 20px", borderRadius: 999, fontFamily: FONT.body, fontWeight: 600, fontSize: 23, color: i === 0 ? "#fff" : K.ink, background: i === 0 ? EMBER_GRAD : "rgba(15,164,127,0.12)", border: i === 0 ? "none" : "1.5px solid rgba(15,164,127,0.35)" }}>{r}</div>
              </Reveal>
            ))}
          </div>
        </div>
      </Reveal>
      <Reveal at={260} kind="rise" style={{ position: "absolute", left: 120, top: 846, display: "flex", gap: 12 }}>
        {["Math-Verify accuracy", "Paired bootstrap ×10,000", "Exact McNemar", "3 seeds"].map((m) => (
          <div key={m} style={{ padding: "8px 18px", borderRadius: 12, fontFamily: FONT.mono, fontSize: 19, color: K.sub, background: "rgba(255,255,255,0.6)", border: `1px solid ${K.line}` }}>{m}</div>
        ))}
      </Reveal>
      {/* data hygiene */}
      <div style={{ position: "absolute", left: 1220, top: 330, width: 580 }}>
        <Reveal at={60} kind="fade" style={{ fontFamily: FONT.mono, fontSize: 19, letterSpacing: "0.2em", color: K.mute, marginBottom: 14 }}>DATA HYGIENE</Reveal>
        {flow.map((d, i) => (
          <Reveal key={d.t} at={90 + i * 40} kind="right" style={{ marginBottom: 12, marginLeft: i === 0 ? 0 : 36 }}>
            <div style={{ ...glass(0.62), padding: "14px 22px", display: "flex", alignItems: "baseline", gap: 16 }}>
              <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 40, color: d.c, minWidth: 72 }}><Count to={Number(d.t)} at={100 + i * 40} dec={0} /></div>
              <div>
                <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 23 }}>{d.s}</div>
                <div style={{ fontFamily: FONT.body, fontSize: 19.5, color: K.sub }}>{d.d}</div>
              </div>
            </div>
          </Reveal>
        ))}
        <Reveal at={250} kind="zoom" style={{ marginTop: 14 }}>
          <div style={{ ...glass(0.7), padding: "18px 22px", display: "flex", alignItems: "center", gap: 20, border: `2px solid ${K.blue}` }}>
            <svg width={60} height={66} viewBox="0 0 60 66">
              <rect x={6} y={28} width={48} height={34} rx={8} fill={K.blue} />
              <path d={`M16 28 V${mix(10, 18, lock)} a14 14 0 0 1 28 0 V28`} fill="none" stroke={K.blue} strokeWidth={6} transform={`translate(0 ${mix(-10, 0, lock)})`} />
              <circle cx={30} cy={44} r={5} fill="#fff" />
            </svg>
            <div>
              <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 40, color: K.blue }}>400 <span style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 24, color: K.ink }}>test questions</span></div>
              <div style={{ fontFamily: FONT.body, fontSize: 20, color: K.sub }}>300 GSM8K (seed 0) + 100 MATH-500 (seed 1) · locked until the end</div>
            </div>
          </div>
        </Reveal>
      </div>
      <Note at={380}>B1 = AWQ-W4, the pre-registered baseline from Assignment 1 · P1 = pre-registered 4-bit + 8-bit variant · each set of 144 problems: 128 calibration pool + 16 dev</Note>
    </AbsoluteFill>
  );
};

/* ========================================================== S07 sensitivity */

export const S07: React.FC = () => {
  const f = useCurrentFrame();
  const G = "s07";
  const X0 = 150, X1 = 1180, Y0 = 470, Y1 = 40;
  const sx = scale(0, 27, X0 + 20, X1 - 10);
  const sy = scale(0, 1, Y0, Y1);
  const ptsR = SENS_REASONING.map((v, i) => [sx(i), sy(v)] as [number, number]);
  const ptsW = SENS_WIKI.map((v, i) => [sx(i), sy(v)] as [number, number]);
  const path = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const len = (pts: [number, number][]) => pts.reduce((a, c, i) => (i ? a + Math.hypot(c[0] - pts[i - 1][0], c[1] - pts[i - 1][1]) : 0), 0);
  const area = `${path(ptsR)} L ${sx(27)} ${Y0} L ${sx(0)} ${Y0} Z`;
  return (
    <AbsoluteFill>
      <Chrome n={7} section="Result 1 · RQ1" />
      <Head eyebrow="Result 1 · RQ1" text="Reasoning damage peaks in *middle-to-late* blocks, the *opposite* of generic text" size={60} />
      <Reveal at={20} kind="tilt" style={{ position: "absolute", left: 110, top: 300, width: 1220, height: 650, ...glass(0.5) }}>
        <div style={{ position: "absolute", left: 160, top: 22, display: "flex", gap: 34, fontFamily: FONT.body, fontSize: 22, color: K.sub }}>
          <span><span style={{ display: "inline-block", width: 32, height: 5, borderRadius: 3, background: EMBER_GRAD, verticalAlign: 5, marginRight: 10 }} />Reasoning traces (ours)</span>
          <span><span style={{ display: "inline-block", width: 32, height: 0, borderTop: `4px solid ${K.violet}`, verticalAlign: 5, marginRight: 10 }} />WikiText-2 (generic text)</span>
        </div>
        <svg width={1220} height={650} style={{ position: "absolute", inset: 0 }}>
          <Grads id={G} />
          <defs>
            <linearGradient id={`${G}-area`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="rgba(255,106,19,0.35)" />
              <stop offset="1" stopColor="rgba(255,176,46,0.02)" />
            </linearGradient>
          </defs>
          <g transform="translate(0,40)">
            <AxisL x={X0} y0={Y0} y1={Y1} ticks={[0, 0.25, 0.5, 0.75, 1]} sy={sy} fmt={(v) => v.toFixed(2)} at={30} label="3-bit damage (scaled to max)" gridTo={X1} labelDx={92} />
            {/* heat strip */}
            {SENS_REASONING.map((v, i) => (
              <rect key={i} x={sx(i) - 16} y={Y0 + 10} width={32} height={22} rx={5} fill={`rgba(255,${Math.round(200 - v * 150)},${Math.round(120 - v * 110)},${0.25 + v * 0.75})`} opacity={p(f, 60 + i * 3, 40)} />
            ))}
            <AxisB y={Y0 + 40} x0={X0} x1={X1} ticks={[0, 3, 6, 9, 12, 15, 18, 21, 24, 27]} sx={sx} at={40} label="Decoder block index (0 = first)" labelDy={70} />
            <path d={area} fill={`url(#${G}-area)`} opacity={p(f, 200, 80)} />
            <DrawPath d={path(ptsW)} len={len(ptsW)} at={210} dur={150} color={K.violet} w={3.5} />
            <DrawPath d={path(ptsR)} len={len(ptsR)} at={70} dur={170} color={K.ember} w={5} head pts={ptsR} />
            {PROMOTED_S42.map((b, k) => (
              <g key={b}>
                <Ring x={sx(b)} y={sy(SENS_REASONING[b])} r={20} at={270 + k * 14} />
                <Txt x={sx(b)} y={sy(SENS_REASONING[b]) - 32} at={280 + k * 14} anchor="middle" weight={800} size={24} color={K.emberDeep} font="display">{String(b)}</Txt>
              </g>
            ))}
            <Txt x={sx(0) + 18} y={sy(1) + 10} at={320} weight={700} size={22} color={K.violet}>WikiText peak: block 0</Txt>
          </g>
        </svg>
      </Reveal>
      <div style={{ position: "absolute", left: 1370, top: 300, width: 430, display: "flex", flexDirection: "column", gap: 14 }}>
        <Stat at={120} big={<>ρ = <Count to={-0.56} at={130} dec={2} /></>} text="rank agreement, reasoning vs WikiText profile" accent={K.violet} />
        <Stat at={150} big={<><Count to={58} at={160} dec={0} />%</>} text="of reasoning damage sits in blocks 14–27" />
        <Stat at={180} big={<Count to={0.98} at={190} dec={2} />} text="profile agreement across 3 seeds (0.979–0.986)" />
        <Stat at={210} big="19 & 27" text="chosen on every seed; block 27 is 13× as sensitive as block 1" />
      </div>
      <Note at={400}>Isolated 3-bit GPTQ damage per block (KL to FP16 on reasoning traces), seed 42; each profile scaled to its own maximum · strip colour = reasoning damage</Note>
    </AbsoluteFill>
  );
};

/* ============================================================ S08 ablations */

export const S08: React.FC = () => {
  const f = useCurrentFrame();
  const L = 410, X0 = L + 20, X1 = 1020;
  const sx = scale(0.04, 0.055, X0, X1);
  const top = 160, row = 50;
  const col = (k: string) => (k === "trace" ? K.ember : k === "uninformed" ? K.teal : K.violet);
  const y0 = top + SWEEP.length * row + 6;
  return (
    <AbsoluteFill>
      <Chrome n={8} section="Ablations" />
      <Head eyebrow="Ablations · RQ2" text="Scores measured on *reasoning* beat every uninformed or generic signal" size={56} width={560} />
      <div style={{ position: "absolute", left: 120, top: 462, width: 560, display: "flex", flexDirection: "column", gap: 12 }}>
        <Stat at={280} big="Never 8-bit" text="one 8-bit block costs as much memory as five 3 → 4 promotions" />
        <Stat at={310} big={<>¼ of traces</>} text="6 profiling traces reproduce the full ranking (ρ = 0.965)" />
        <Stat at={340} big={<>ρ = <Count to={0.993} at={350} dec={3} /></>} text="summed block KLs rank 38 real configurations" />
      </div>
      <Reveal at={20} kind="tilt" style={{ position: "absolute", left: 730, top: 210, width: 1080, height: 740, ...glass(0.5) }}>
        <div style={{ position: "absolute", left: 34, top: 24, display: "flex", gap: 28, fontFamily: FONT.body, fontSize: 21, color: K.sub }}>
          {[["Scored on reasoning traces", K.ember], ["No information", K.teal], ["Generic text / activations", K.violet]].map(([l, c]) => (
            <span key={l}><span style={{ display: "inline-block", width: 16, height: 16, borderRadius: 8, background: c, marginRight: 9, verticalAlign: -2 }} />{l}</span>
          ))}
        </div>
        <svg width={1080} height={740} style={{ position: "absolute", inset: 0 }}>
          <Line x1={sx(0.0541)} y1={top - 30} x2={sx(0.0541)} y2={y0} at={40} color={K.blue} w={2.5} dash="7 8" />
          <Txt x={sx(0.0541) + 10} y={top - 40} at={60} anchor="end" weight={700} size={20} color={K.blue}>uniform W3 0.0541</Txt>
          <Line x1={sx(0.0415)} y1={top - 30} x2={sx(0.0415)} y2={y0} at={40} color={K.teal} w={2.5} dash="7 8" />
          <Txt x={sx(0.0415)} y={top - 40} at={60} anchor="middle" weight={700} size={20} color={K.teal}>W3-g64 0.0415</Txt>
          {SWEEP.map((s, i) => {
            const y = top + 26 + i * row;
            const at = 90 + i * 16;
            const q = p(f, at, 110, OUT);
            const x = mix(sx(0.0548), sx(s.kl), q);
            const c = col(s.kind);
            return (
              <g key={s.name}>
                <line x1={X0} y1={y} x2={X1} y2={y} stroke="rgba(15,17,21,0.06)" strokeWidth={1.5} />
                <text x={L} y={y + 7} textAnchor="end" fontFamily={FONT.body} fontSize={21} fontWeight={i === 0 ? 700 : 500} fill={i === 0 ? K.emberDeep : K.ink} opacity={p(f, at - 20, 40)}>{s.name}</text>
                {q > 0 ? <line x1={sx(0.0548)} y1={y} x2={x} y2={y} stroke={c} strokeWidth={4} strokeLinecap="round" opacity={0.25 * (1 - p(f, at + 110, 60))} /> : null}
                {q > 0 ? <circle cx={x} cy={y} r={11} fill={c} stroke="#fff" strokeWidth={3} /> : null}
                <Txt x={sx(s.kl) + 20} y={y + 7} at={at + 100} size={19} font="mono" color={K.sub}>{s.kl.toFixed(4)}</Txt>
              </g>
            );
          })}
          <AxisB y={y0} x0={X0} x1={X1} ticks={[0.04, 0.045, 0.05, 0.055]} sx={sx} fmt={(v) => v.toFixed(3)} at={40} label="Dev KL per token (lower = better)" labelDy={68} />
        </svg>
      </Reveal>
      <Note at={400}>Stitched proxy at B* = 1.473 GB, seed 42 · dev KL on 32 held-out traces · axis starts at 0.040</Note>
    </AbsoluteFill>
  );
};

/* ================================================================ S09 proxy */

export const S09: React.FC = () => {
  const f = useCurrentFrame();
  const Y0 = 520, Y1 = 40;
  const sy = scale(0.04, 0.056, Y0, Y1);
  const seeds = ["42", "17", "73"];
  const gx = (s: number) => 200 + s * 315;
  const red = [-18.3, -18.6, -19.0];
  return (
    <AbsoluteFill>
      <Chrome n={9} section="Result 2 · RQ2" />
      <Head eyebrow="Result 2 · RQ2" text="On the proxy, LWRSA cut KL by *18–19%* on every seed and beat all 15 random draws" size={58} />
      <Reveal at={20} kind="tilt" style={{ position: "absolute", left: 110, top: 300, width: 1180, height: 650, ...glass(0.5) }}>
        <svg width={1180} height={650} style={{ position: "absolute", inset: 0 }}>
          <g transform="translate(0,20)">
            <AxisL x={140} y0={Y0} y1={Y1} ticks={[0.04, 0.044, 0.048, 0.052, 0.056]} sy={sy} fmt={(v) => v.toFixed(3)} at={30} label="Dev KL per token" gridTo={1150} labelDx={104} />
            <Line x1={140} y1={Y0} x2={1150} y2={Y0} at={30} />
            <Line x1={140} y1={sy(0.0415)} x2={1150} y2={sy(0.0415)} at={360} color={K.teal} w={2.5} dash="8 8" />
            <Txt x={150} y={sy(0.0415) + 30} at={380} size={20} weight={600} color={K.teal}>GPTQ-W3-g64 (seed 42): 0.0415, lower still</Txt>
            {seeds.map((s, k) => {
              const d = PROXY[s];
              const x = gx(k);
              const at = 60 + k * 50;
              const mean = d.rnd.reduce((a, b) => a + b, 0) / d.rnd.length;
              const drop = (v: number, a: number) => mix(Y1 - 40, sy(v), p(f, a, 60, BACK));
              const vis = (a: number) => (f > a ? 1 : 0);
              return (
                <g key={s}>
                  <circle cx={x} cy={drop(d.w3, at)} r={13} fill={K.blue} stroke="#fff" strokeWidth={3} opacity={vis(at)} />
                  <circle cx={x + 80} cy={drop(d.fl, at + 12)} r={12} fill={K.teal} stroke="#fff" strokeWidth={3} opacity={vis(at + 12)} />
                  {d.rnd.map((v, j) => (
                    <circle key={j} cx={x + 150 + (j - 2) * 11} cy={drop(v, at + 20 + j * 4)} r={6.5} fill={K.teal} opacity={0.75 * vis(at + 20 + j * 4)} />
                  ))}
                  <line x1={x + 122} y1={sy(mean)} x2={x + 178} y2={sy(mean)} stroke={K.teal} strokeWidth={3.5} opacity={p(f, at + 70, 30)} />
                  <Dot x={x + 240} y={sy(d.lw)} r={15} fill={K.ember} at={at + 120} ring />
                  <Txt x={x + 262} y={sy(d.lw) + 7} at={at + 140} weight={700} size={20} color={K.emberDeep} font="mono">{d.lw.toFixed(4)}</Txt>
                  <path d={`M ${x + 18} ${sy(d.w3) + 4} Q ${x + 150} ${sy(d.w3) - 60} ${x + 226} ${sy(d.lw) - 18}`} fill="none" stroke={K.emberHot} strokeWidth={2.5} strokeDasharray={300} strokeDashoffset={300 * (1 - p(f, at + 170, 50, SOFT))} />
                  <Txt x={x + 130} y={sy(d.w3) - 46} at={at + 200} anchor="middle" weight={800} size={24} color={K.emberDeep} font="display">{`${red[k].toFixed(1).replace("-", "−")}%`}</Txt>
                  {["W3", "F/L", "Rand.", "LWRSA"].map((l, j) => (
                    <text key={l} x={x + [0, 80, 150, 240][j]} y={Y0 + 34} textAnchor="middle" fontFamily={FONT.mono} fontSize={18} fill={K.mute} opacity={p(f, at, 40)}>{l}</text>
                  ))}
                  <Txt x={x + 120} y={Y0 + 70} at={at} anchor="middle" weight={700} size={23}>{`Seed ${s}`}</Txt>
                </g>
              );
            })}
          </g>
        </svg>
      </Reveal>
      <div style={{ position: "absolute", left: 1330, top: 300, width: 470, display: "flex", flexDirection: "column", gap: 14 }}>
        <Reveal at={150} kind="right">
          <div style={{ ...glass(0.65), padding: "20px 26px", border: `1.5px solid ${K.ember}` }}>
            <div style={{ fontFamily: FONT.mono, fontSize: 18, letterSpacing: "0.16em", color: K.mute }}>KL VS UNIFORM 3-BIT</div>
            {red.map((r, k) => (
              <div key={k} style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 6 }}>
                <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 52, color: K.emberDeep, letterSpacing: "-0.03em", minWidth: 210 }}><Count to={r} at={170 + k * 25} />%</div>
                <div style={{ fontFamily: FONT.mono, fontSize: 20, color: K.sub }}>seed {seeds[k]}</div>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal at={260} kind="right">
          <div style={{ ...glass(0.65), padding: "18px 26px" }}>
            <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 25 }}>Beat all 15 random draws</div>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              {Array.from({ length: 15 }, (_, i) => {
                const q = p(f, 280 + i * 5, 30, BACK);
                return <div key={i} style={{ width: 20, height: 20, borderRadius: 10, background: K.ember, transform: `scale(${q})` }} />;
              })}
            </div>
          </div>
        </Reveal>
        <Reveal at={380} kind="right">
          <div style={{ ...glass(0.65), padding: "16px 26px" }}>
            <div style={{ fontFamily: FONT.body, fontSize: 22, color: K.ink, lineHeight: 1.35 }}><b>Honest catch:</b> finer groups everywhere (g64) were ~6% lower still.</div>
          </div>
        </Reveal>
      </div>
      <Note at={420}>Dev KL per token at B* = 1.473 GB (stitched models, 32 dev traces) · W3 = uniform GPTQ-W3 · F/L = first/last · axis starts at 0.040</Note>
    </AbsoluteFill>
  );
};

/* ================================================================= S10 test */

export const S10: React.FC = () => {
  const f = useCurrentFrame();
  const G = "s10";
  const sy = scale(0, 60, 470, 60);
  const bars = [
    { n: "W3-g64", v: R.g64.avg, c: `url(#${G}-teal)` },
    { n: "First/Last", v: R.fl.avg, c: `url(#${G}-teal)` },
    { n: "Random", v: R.rnd.avg, c: `url(#${G}-teal)` },
    { n: "LWRSA", v: R.lw42.avg, c: `url(#${G}-ember)` },
  ];
  const fx = scale(-10, 15, 260, 860);
  const rows = [
    { l: "vs W3-g64", m: -0.17, lo: -8.13, hi: 7.8 },
    { l: "vs First/Last", m: 2.33, lo: -5.63, hi: 10.3 },
    { l: "vs Random", m: 3.83, lo: -4.14, hi: 11.81 },
  ];
  const stamp = p(f, 380, 40, BACK);
  const sg = (v: number) => (v > 0.05 ? "+" : v < -0.05 ? "−" : "") + Math.abs(v).toFixed(1);
  return (
    <AbsoluteFill>
      <Chrome n={10} section="Result 3 · RQ3" />
      <Head eyebrow="Result 3 · RQ3 · the test" text="On 400 test questions, LWRSA *matched* the equal-memory controls" size={66} />
      <Reveal at={20} kind="tilt" style={{ position: "absolute", left: 110, top: 310, width: 760, height: 640, ...glass(0.5) }}>
        <svg width={760} height={640} style={{ position: "absolute", inset: 0 }}>
          <Grads id={G} />
          <g transform="translate(0,30)">
            <AxisL x={130} y0={470} y1={60} ticks={[0, 10, 20, 30, 40, 50, 60]} sy={sy} at={30} label="Macro accuracy (%)" gridTo={720} labelDx={74} />
            <Line x1={130} y1={470} x2={720} y2={470} at={30} />
            {bars.map((b, i) => {
              const x = 165 + i * 140;
              const isL = i === 3;
              const rise = p(f, 80 + i * 26, 90, isL ? OUT : BACK);
              const top = mix(470, sy(b.v), rise);
              return (
                <g key={b.n}>
                  {470 - top > 1 ? <rect x={x} y={top} width={100} height={470 - top} rx={10} fill={b.c} /> : null}
                  <Txt x={x + 50} y={sy(b.v) - 16} at={isL ? 200 : 150 + i * 26} anchor="middle" weight={800} size={30} font="display" num={b.v} color={isL ? K.emberDeep : K.ink} />
                  <Txt x={x + 50} y={508} at={80 + i * 26} anchor="middle" size={21} font="mono" color={K.sub}>{b.n}</Txt>
                </g>
              );
            })}
          </g>
        </svg>
      </Reveal>
      <Reveal at={60} kind="tilt" style={{ position: "absolute", left: 900, top: 310, width: 910, height: 640, ...glass(0.5) }}>
        <svg width={910} height={640} style={{ position: "absolute", inset: 0 }}>
          <Txt x={40} y={60} at={120} weight={700} size={24}>LWRSA minus rival · 95% CI (unpaired)</Txt>
          {[[112, 116], [150, 236], [270, 356], [390, 510]].map(([a, b]) => <Line key={a} x1={fx(0)} y1={a} x2={fx(0)} y2={b} at={130} color={K.ink} w={3} dash="8 9" />)}
          <Txt x={fx(0)} y={100} at={150} anchor="middle" size={20} color={K.sub}>no difference</Txt>
          {rows.map((r, i) => {
            const y = 170 + i * 120;
            const at = 160 + i * 36;
            const q = p(f, at + 20, 70, SOFT);
            return (
              <g key={r.l}>
                <Txt x={236} y={y + 8} at={at} anchor="end" weight={600} size={23}>{r.l}</Txt>
                <line x1={fx(r.m) - (fx(r.m) - fx(r.lo)) * q} y1={y} x2={fx(r.m) + (fx(r.hi) - fx(r.m)) * q} y2={y} stroke={K.ember} strokeWidth={7} strokeLinecap="round" />
                <Dot x={fx(r.m)} y={y} r={15} fill={K.ember} at={at} />
                <Txt x={fx(r.m)} y={y - 30} at={at + 60} anchor="middle" weight={700} size={23} color={K.emberDeep} halo="#FBF8F4">{`${sg(r.m)} [${sg(r.lo)}, ${sg(r.hi)}]`}</Txt>
              </g>
            );
          })}
          <AxisB y={520} x0={260} x1={860} ticks={[-10, -5, 0, 5, 10, 15]} sx={fx} fmt={(v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0")} at={130} label="Difference in macro accuracy (points)" labelDy={66} />
        </svg>
      </Reveal>
      <div style={{ position: "absolute", left: 1150, top: 222, transform: `scale(${mix(2.2, 1, stamp)}) rotate(${mix(-14, -5, stamp)}deg)`, opacity: Math.min(1, stamp * 1.6), transformOrigin: "50% 50%" }}>
        <div style={{ padding: "12px 28px", border: `4px solid ${K.graphite}`, borderRadius: 14, fontFamily: FONT.display, fontWeight: 800, fontSize: 34, letterSpacing: "0.02em", color: K.graphite, background: "rgba(255,255,255,0.86)", boxShadow: "0 0 40px rgba(15,17,21,0.18)" }}>
          ALL 3 INTERVALS CROSS ZERO
        </div>
      </div>
      <Embers x={1160} y={300} w={460} h={6} n={22} at={400} seed={10} rise={150} size={6} />
      <Note at={420}>All models 1.47 GB, seed 42 · unpaired 95% CIs computed from counts · no GSM8K difference significant (p ≥ 0.16)</Note>
    </AbsoluteFill>
  );
};

export { PROMOTED_S42, Embers, VBar };
