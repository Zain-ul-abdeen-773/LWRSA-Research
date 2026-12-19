import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { R, SWEEP } from "../data";
import { AxisB, Chrome, Count, Dot, Embers, Eyebrow, KHead, Line, Note, Reveal, Txt, glass } from "./fx";
import { BACK, FONT, INOUT, K, OUT, SOFT, mix, p, scale } from "./theme";

/* Merged scenes for the 13-slide deck: RQ2 + ablations (slide 8), RQ3 + three seeds (slide 9). */

const Head: React.FC<{ eyebrow: string; text: string; size?: number; width?: number }> = ({ eyebrow, text, size = 56, width = 1480 }) => (
  <div style={{ position: "absolute", left: 120, top: 70 }}>
    <Eyebrow at={0}>{eyebrow}</Eyebrow>
    <div style={{ height: 22 }} />
    <KHead text={text} at={8} size={size} width={width} />
  </div>
);

const Card: React.FC<{ at: number; children: React.ReactNode; accent?: string; pad?: string }> = ({ at, children, accent, pad = "16px 24px" }) => (
  <Reveal at={at} kind="right">
    <div style={{ ...glass(0.65), padding: pad, border: accent ? `1.5px solid ${accent}` : undefined }}>{children}</div>
  </Reveal>
);

const Cap: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = K.mute }) => (
  <div style={{ fontFamily: FONT.mono, fontSize: 17, letterSpacing: "0.16em", color, textTransform: "uppercase" }}>{children}</div>
);

/* ===================================================== slide 8: RQ2 + ablations */

export const M08: React.FC = () => {
  const f = useCurrentFrame();
  const L = 410, X0 = 430, X1 = 880;
  const sx = scale(0.04, 0.055, X0, X1);
  const top = 140, row = 43;
  const col = (k: string) => (k === "trace" ? K.ember : k === "uninformed" ? K.teal : K.violet);
  const y0 = top + SWEEP.length * row + 6;
  const seeds = [["−18.3", "42", 0], ["−18.6", "17", 1], ["−19.0", "73", 2]] as const;
  const facts: [React.ReactNode, string][] = [
    ["Never 8-bit", "one 8-bit block costs as much memory as five 3 → 4 promotions"],
    [<>¼ of traces</>, "6 profiling traces reproduce the full ranking (ρ = 0.965)"],
    [<>ρ = <Count to={0.993} at={302} dur={70} dec={3} /></>, "summed block KLs rank 38 real configurations"],
  ];
  return (
    <AbsoluteFill>
      <Chrome n={8} section="Result 2 · RQ2 + ablations" />
      <Head eyebrow="Result 2 · RQ2 · the proxy and ablations" text="On the proxy, LWRSA cut KL by *18–19%* on every seed and beat every uninformed or generic signal" size={54} />
      <Reveal at={20} kind="tilt" style={{ position: "absolute", left: 110, top: 290, width: 1000, height: 660, ...glass(0.5) }}>
        <div style={{ position: "absolute", left: 34, top: 22, display: "flex", gap: 26, fontFamily: FONT.body, fontSize: 20, color: K.sub }}>
          {[["Scored on reasoning traces", K.ember], ["No information", K.teal], ["Generic text / activations", K.violet]].map(([l, c]) => (
            <span key={l}><span style={{ display: "inline-block", width: 15, height: 15, borderRadius: 8, background: c, marginRight: 8, verticalAlign: -2 }} />{l}</span>
          ))}
        </div>
        <svg width={1000} height={660} style={{ position: "absolute", inset: 0 }}>
          <Line x1={sx(0.0541)} y1={top - 30} x2={sx(0.0541)} y2={y0} at={40} color={K.blue} w={2.5} dash="7 8" />
          <Txt x={sx(0.0541) + 10} y={top - 40} at={60} anchor="end" weight={700} size={19} color={K.blue}>uniform W3 0.0541</Txt>
          <Line x1={sx(0.0415)} y1={top - 30} x2={sx(0.0415)} y2={y0} at={40} color={K.teal} w={2.5} dash="7 8" />
          <Txt x={sx(0.0415)} y={top - 40} at={60} anchor="middle" weight={700} size={19} color={K.teal}>W3-g64 0.0415</Txt>
          {SWEEP.map((s, i) => {
            const y = top + 26 + i * row;
            const at = 90 + i * 16;
            const q = p(f, at, 110, OUT);
            const x = mix(sx(0.0548), sx(s.kl), q);
            const c = col(s.kind);
            return (
              <g key={s.name}>
                <line x1={X0} y1={y} x2={X1} y2={y} stroke="rgba(15,17,21,0.06)" strokeWidth={1.5} />
                <text x={L} y={y + 7} textAnchor="end" fontFamily={FONT.body} fontSize={20} fontWeight={i === 0 ? 700 : 500} fill={i === 0 ? K.emberDeep : K.ink} opacity={p(f, at - 20, 40)}>{s.name}</text>
                {q > 0 ? <line x1={sx(0.0548)} y1={y} x2={x} y2={y} stroke={c} strokeWidth={4} strokeLinecap="round" opacity={0.25 * (1 - p(f, at + 110, 60))} /> : null}
                {q > 0 ? <circle cx={x} cy={y} r={10.5} fill={c} stroke="#fff" strokeWidth={3} /> : null}
                <Txt x={sx(s.kl) + 19} y={y + 7} at={at + 100} size={18} font="mono" color={K.sub}>{s.kl.toFixed(4)}</Txt>
              </g>
            );
          })}
          <AxisB y={y0} x0={X0} x1={X1} ticks={[0.04, 0.045, 0.05, 0.055]} sx={sx} fmt={(v) => v.toFixed(3)} at={40} label="Dev KL per token, seed 42 (lower = better)" labelDy={63} />
        </svg>
      </Reveal>
      <div style={{ position: "absolute", left: 1140, top: 290, width: 670, display: "flex", flexDirection: "column", gap: 14 }}>
        <Card at={150} accent={K.ember} pad="16px 26px 14px">
          <Cap>KL vs uniform 3-bit · all three seeds</Cap>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
            {seeds.map(([v, s, k]) => (
              <div key={s}>
                <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 50, color: K.emberDeep, letterSpacing: "-0.03em", lineHeight: 1.05 }}><Count to={Number(v.replace("−", "-"))} at={170 + k * 25} />%</div>
                <div style={{ fontFamily: FONT.mono, fontSize: 18, color: K.sub }}>seed {s}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card at={230} pad="14px 26px">
          <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 24 }}>Beat all 15 random draws (5 per seed)</div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            {Array.from({ length: 15 }, (_, i) => {
              const q = p(f, 250 + i * 5, 30, BACK);
              return <div key={i} style={{ width: 20, height: 20, borderRadius: 10, background: K.ember, transform: `scale(${q})` }} />;
            })}
          </div>
        </Card>
        <Card at={300} pad="14px 26px">
          <Cap>Ablations · same memory</Cap>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
            {facts.map(([big, t], i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 31, color: K.emberDeep, letterSpacing: "-0.02em", width: 210, flexShrink: 0 }}>{big}</div>
                <div style={{ fontFamily: FONT.body, fontSize: 20, lineHeight: 1.3, color: K.sub }}>{t}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card at={380} pad="14px 26px">
          <div style={{ fontFamily: FONT.body, fontSize: 21.5, color: K.ink, lineHeight: 1.35 }}><b>Honest catch:</b> finer groups everywhere (W3-g64) were ~6% lower still.</div>
        </Card>
      </div>
      <Note at={420}>Stitched proxy at B* = 1.473 GB · dev KL on 32 held-out traces · axis starts at 0.040 · 15 random draws = 5 per seed × 3 seeds</Note>
    </AbsoluteFill>
  );
};

/* ===================================================== slide 9: RQ3 + three seeds */

export const M09: React.FC = () => {
  const f = useCurrentFrame();
  const sx = scale(35, 60, 170, 520);
  const seeds = [
    { s: "Seed 42", w3: R.w3.avg, lw: R.lw42.avg, d: "+13.5 [+5.6, +21.4]", v: "supported (unpaired)", ok: true },
    { s: "Seed 17", w3: R.w3s17.avg, lw: R.lw17.avg, d: "+8.0 [+2.5, +13.7]", v: "supported", ok: true },
    { s: "Seed 73", w3: R.w3s73.avg, lw: R.lw73.avg, d: "+1.3 [−3.7, +6.3]", v: "inconclusive", ok: false },
  ];
  const fx = scale(-10, 15, 270, 790);
  const rivals = [
    { l: "vs W3-g64", acc: R.g64.avg, m: -0.17, lo: -8.13, hi: 7.8 },
    { l: "vs First/Last", acc: R.fl.avg, m: 2.33, lo: -5.63, hi: 10.3 },
    { l: "vs Random", acc: R.rnd.avg, m: 3.83, lo: -4.14, hi: 11.81 },
  ];
  const sg = (v: number) => (v > 0.05 ? "+" : v < -0.05 ? "−" : "") + Math.abs(v).toFixed(1);
  const stamp = p(f, 400, 40, BACK);
  return (
    <AbsoluteFill>
      <Chrome n={9} section="Result 3 · RQ3" />
      <Head eyebrow="Result 3 · RQ3 · the test · 400 questions" text="LWRSA beat plain 3-bit on *every* seed, but only *matched* the equal-memory rivals" size={56} />

      {/* A: against uniform 3-bit, three seeds */}
      <Reveal at={20} kind="tilt" style={{ position: "absolute", left: 110, top: 290, width: 840, height: 490, ...glass(0.5) }}>
        <div style={{ position: "absolute", left: 30, top: 20, fontFamily: FONT.body, fontWeight: 700, fontSize: 23, color: K.ink }}>A · vs plain 3-bit (+1.7% memory), three seeds</div>
        <div style={{ position: "absolute", left: 30, top: 58, display: "flex", gap: 26, fontFamily: FONT.body, fontSize: 19, color: K.sub }}>
          <span><span style={{ display: "inline-block", width: 15, height: 15, borderRadius: 8, background: K.blue, marginRight: 8, verticalAlign: -2 }} />Uniform GPTQ-W3 (1.449 GB)</span>
          <span><span style={{ display: "inline-block", width: 15, height: 15, borderRadius: 8, background: K.ember, marginRight: 8, verticalAlign: -2 }} />LWRSA (1.473 GB)</span>
        </div>
        <svg width={840} height={490} style={{ position: "absolute", inset: 0 }}>
          {seeds.map((r, i) => {
            const y = 150 + i * 88;
            const at = 50 + i * 60;
            const burn = p(f, at + 40, 90, INOUT);
            const tipX = mix(sx(r.w3), sx(r.lw), burn);
            return (
              <g key={r.s}>
                <Txt x={30} y={y + 9} at={at - 30} weight={700} size={25} font="display">{r.s}</Txt>
                <line x1={170} y1={y} x2={520} y2={y} stroke="rgba(15,17,21,0.07)" strokeWidth={2} />
                <line x1={sx(r.w3)} y1={y} x2={tipX} y2={y} stroke={K.ember} strokeWidth={6} strokeLinecap="round" opacity={burn > 0 ? 1 : 0} />
                {burn > 0 && burn < 1 ? (
                  <>
                    <circle cx={tipX} cy={y} r={13} fill="rgba(255,176,46,0.5)" />
                    <circle cx={tipX} cy={y} r={5.5} fill="#FFF3C4" />
                  </>
                ) : null}
                <Dot x={sx(r.w3)} y={y} r={12} fill={K.blue} at={at} />
                <Dot x={sx(r.lw)} y={y} r={14} fill={K.ember} at={at + 125} />
                <Txt x={sx(r.w3) - 22} y={y + 8} at={at + 10} anchor="end" weight={600} size={21} color={K.blue} font="mono">{r.w3.toFixed(1)}</Txt>
                <Txt x={sx(r.lw) + 24} y={y + 8} at={at + 130} weight={700} size={21} color={K.emberDeep} font="mono">{r.lw.toFixed(1)}</Txt>
                <Txt x={566} y={y + 2} at={at + 150} weight={800} size={23} font="display">{r.d}</Txt>
                <Txt x={566} y={y + 29} at={at + 160} weight={600} size={19} color={r.ok ? K.teal : K.mute}>{r.v}</Txt>
              </g>
            );
          })}
          <AxisB y={410} x0={170} x1={520} ticks={[35, 40, 45, 50, 55, 60]} sx={sx} at={40} label="Macro accuracy (%)" labelDy={58} />
        </svg>
      </Reveal>
      {seeds.map((r, i) => {
        const burn = p(f, 50 + i * 60 + 40, 90, INOUT);
        const tipX = mix(sx(r.w3), sx(r.lw), burn);
        return burn > 0 && burn < 1 ? <Embers key={i} x={110 + tipX - 6} y={290 + 150 + i * 88 - 4} w={12} h={6} n={10} at={0} seed={i + 30} rise={60} size={5} /> : null;
      })}

      {/* B: against equal-memory rivals, seed 42 */}
      <Reveal at={120} kind="tilt" style={{ position: "absolute", left: 980, top: 290, width: 830, height: 490, ...glass(0.5) }}>
        <div style={{ position: "absolute", left: 30, top: 20, fontFamily: FONT.body, fontWeight: 700, fontSize: 23, color: K.ink }}>B · vs equal-memory rivals (seed 42)</div>
        <div style={{ position: "absolute", left: 30, top: 58, fontFamily: FONT.body, fontSize: 19, color: K.sub }}>LWRSA 55.0% minus rival · 95% CI (unpaired)</div>
        <svg width={830} height={490} style={{ position: "absolute", inset: 0 }}>
          {[[104, 134], [164, 218], [248, 302], [332, 410]].map(([a, b]) => <Line key={a} x1={fx(0)} y1={a} x2={fx(0)} y2={b} at={200} color={K.ink} w={3} dash="8 9" />)}
          <Txt x={fx(0) + 10} y={124} at={210} size={18} color={K.sub}>no difference</Txt>
          {rivals.map((r, i) => {
            const y = 180 + i * 84;
            const at = 200 + i * 36;
            const q = p(f, at + 20, 70, SOFT);
            return (
              <g key={r.l}>
                <Txt x={250} y={y + 2} at={at} anchor="end" weight={600} size={22}>{r.l}</Txt>
                <Txt x={250} y={y + 26} at={at} anchor="end" size={18} font="mono" color={K.sub}>{`${r.acc.toFixed(1)}%`}</Txt>
                <line x1={fx(r.m) - (fx(r.m) - fx(r.lo)) * q} y1={y} x2={fx(r.m) + (fx(r.hi) - fx(r.m)) * q} y2={y} stroke={K.ember} strokeWidth={7} strokeLinecap="round" />
                <Dot x={fx(r.m)} y={y} r={14} fill={K.ember} at={at} />
                <Txt x={fx(r.m)} y={y - 24} at={at + 60} anchor="middle" weight={700} size={21} color={K.emberDeep} halo="#FBF8F4">{`${sg(r.m)} [${sg(r.lo)}, ${sg(r.hi)}]`}</Txt>
              </g>
            );
          })}
          <AxisB y={410} x0={270} x1={790} ticks={[-10, -5, 0, 5, 10, 15]} sx={fx} fmt={(v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0")} at={200} label="Difference in macro accuracy (points)" labelDy={58} />
        </svg>
      </Reveal>
      <div style={{ position: "absolute", left: 1420, top: 246, transform: `scale(${mix(2.2, 1, stamp)}) rotate(${mix(-14, -4, stamp)}deg)`, opacity: Math.min(1, stamp * 1.6), transformOrigin: "50% 50%" }}>
        <div style={{ padding: "9px 22px", border: `4px solid ${K.graphite}`, borderRadius: 12, fontFamily: FONT.display, fontWeight: 800, fontSize: 27, letterSpacing: "0.02em", color: K.graphite, background: "rgba(255,255,255,0.88)", boxShadow: "0 0 36px rgba(15,17,21,0.16)" }}>
          ALL 3 INTERVALS CROSS ZERO
        </div>
      </div>

      {/* bottom strip */}
      <div style={{ position: "absolute", left: 110, top: 806, width: 1700, display: "flex", gap: 30 }}>
        <Reveal at={440} kind="rise" style={{ width: 840 }}>
          <div style={{ ...glass(0.62), padding: "12px 24px", display: "flex", alignItems: "center", gap: 20, border: `1.5px solid ${K.ember}` }}>
            <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 50, color: K.emberDeep, letterSpacing: "-0.03em" }}><Count to={7.6} at={450} signed /></div>
            <div style={{ fontFamily: FONT.body, fontSize: 21, lineHeight: 1.3, color: K.ink }}><b>Mean gain over 3 seeds.</b> Seed-level <i>t</i>-interval [−7.5, +22.7]: with only 3 seeds it is not significant.</div>
          </div>
        </Reveal>
        <Reveal at={470} kind="rise" style={{ width: 830 }}>
          <div style={{ ...glass(0.62), padding: "12px 24px", minHeight: 81, boxSizing: "border-box", display: "flex", alignItems: "center", fontFamily: FONT.body, fontSize: 21, lineHeight: 1.3, color: K.ink }}>
            <div><b>Seed noise is large:</b> uniform GPTQ-W3 alone moved <b>+13.0</b> GSM8K points between seeds 42 and 73 (p &lt; .001).</div>
          </div>
        </Reveal>
      </div>
      <Embers x={1440} y={276} w={380} h={6} n={20} at={420} seed={10} rise={140} size={6} />
      <Note at={480}>Seed 42: unpaired CIs from counts · seeds 17 and 73: paired bootstrap · no equal-memory GSM8K difference is significant (p ≥ 0.16)</Note>
    </AbsoluteFill>
  );
};
