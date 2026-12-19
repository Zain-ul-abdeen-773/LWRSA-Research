import React from "react";
import { C, Card, DrawLine, Eyebrow, PopDot, Reveal, scale, Slide, T } from "../kit";

export const S06: React.FC = () => {
  const sx = scale(1.42, 1.74, 70, 1020);
  const Y = 220;
  return (
    <Slide
      n={6}
      tag="Experimental design"
      headline="Fair test: every rival gets ^exactly 1.473 GB, and no test question touched any choice"
      note="B1 = AWQ-W4, the pre-registered baseline from Assignment 1 · P1 = pre-registered 4-bit + 8-bit variant"
    >
      <div style={{ position: "absolute", left: 120, top: 330 }}>
        <Eyebrow delay={14}>Weight memory of every model tested</Eyebrow>
      </div>
      <svg style={{ position: "absolute", left: 80, top: 380 }} width={1100} height={520}>
        <DrawLine x1={70} y1={Y} x2={1020} y2={Y} delay={18} dur={26} width={3} />
        {[1.45, 1.5, 1.55, 1.6, 1.65, 1.7].map((v, i) => (
          <g key={v}>
            <DrawLine x1={sx(v)} y1={Y} x2={sx(v)} y2={Y + 12} delay={24 + i * 2} />
            <T x={sx(v)} y={Y + 46} delay={24 + i * 2} anchor="middle" color={C.sub}>{v.toFixed(2)}</T>
          </g>
        ))}
        <T x={545} y={Y + 96} delay={34} anchor="middle" weight={600}>Weight memory (GB)</T>
        {/* uniform W3 */}
        <PopDot x={sx(1.449)} y={Y} color={C.blue} delay={40} />
        <DrawLine x1={sx(1.449)} y1={Y - 18} x2={sx(1.449)} y2={Y - 120} delay={44} stroke={C.blue} />
        <T x={sx(1.449) - 10} y={Y - 136} delay={48} color={C.blue} weight={700}>GPTQ-W3: 1.449</T>
        {/* B* */}
        <PopDot x={sx(1.473)} y={Y} r={18} color={C.orange} delay={56} />
        <DrawLine x1={sx(1.473)} y1={Y + 20} x2={sx(1.473)} y2={Y + 140} delay={60} stroke={C.orange} width={3} />
        {/* W4 */}
        <PopDot x={sx(1.614)} y={Y} color={C.grey} delay={100} />
        <DrawLine x1={sx(1.614)} y1={Y - 18} x2={sx(1.614)} y2={Y - 120} delay={104} stroke={C.grey} />
        <T x={sx(1.614) - 10} y={Y - 168} delay={108} weight={700}>GPTQ-W4 · AWQ-W4 (B1)</T>
        <T x={sx(1.614) - 10} y={Y - 136} delay={110} color={C.sub}>1.614</T>
        {/* P1 */}
        <PopDot x={sx(1.709)} y={Y} color={C.ink} delay={116} />
        <DrawLine x1={sx(1.709)} y1={Y + 20} x2={sx(1.709)} y2={Y + 120} delay={118} stroke={C.ink} />
        <T x={sx(1.709)} y={Y + 152} delay={122} anchor="end" weight={700}>P1: 1.709</T>
      </svg>
      <Reveal delay={66} kind="up" style={{ position: "absolute", left: 120, top: 740, width: 760 }}>
        <Card accent={C.orange} style={{ padding: "18px 28px" }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: C.orangeText }}>B* = bpw(3, 64) = 3.297 bits / weight = 1.473 GB</div>
          <div style={{ fontSize: 26, color: C.ink, marginTop: 6, lineHeight: 1.35 }}>
            LWRSA (4 blocks → 4-bit) · Random 4 blocks · First/Last 4 blocks · GPTQ-W3 with group 64
          </div>
        </Card>
      </Reveal>
      <div style={{ position: "absolute", left: 1250, top: 330, width: 550, display: "flex", flexDirection: "column", gap: 14 }}>
        <Eyebrow delay={70}>Data hygiene</Eyebrow>
        {[
          ["288 training problems", "144 GSM8K + 144 MATH train splits", C.ink],
          ["256 → calibration & profiling", "GPTQ / AWQ calibration, LWRSA scores", C.ink],
          ["32 → dev split", "Used only to pick the LWRSA variant", C.orangeText],
          ["400 test questions, untouched", "300 GSM8K + 100 MATH-500", C.blue],
        ].map(([h, t, c], i) => (
          <Reveal key={h} delay={78 + i * 9} kind="right">
            <Card style={{ padding: "14px 24px" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: c }}>{h}</div>
              <div style={{ fontSize: 24, color: C.sub, marginTop: 2 }}>{t}</div>
            </Card>
          </Reveal>
        ))}
        <Reveal delay={120} kind="fade">
          <div style={{ fontSize: 24, color: C.sub, lineHeight: 1.4, marginTop: 4 }}>
            Metrics: accuracy (Math-Verify) · paired bootstrap, 10,000 resamples · exact McNemar · 3 calibration seeds
          </div>
        </Reveal>
      </div>
    </Slide>
  );
};
