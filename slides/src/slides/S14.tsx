import React from "react";
import { useCurrentFrame } from "remotion";
import { C, Card, F, prog, Reveal, Slide } from "../kit";

const Mark: React.FC<{ ok: boolean | null; delay: number }> = ({ ok, delay }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, delay, 14);
  const col = ok === true ? C.teal : ok === false ? C.orangeText : C.sub;
  return (
    <svg width={40} height={40} style={{ flexShrink: 0 }}>
      <circle cx={20} cy={20} r={18} fill="none" stroke={col} strokeWidth={3} opacity={p} />
      {ok === true ? <path d="M11 21 L18 28 L30 13" fill="none" stroke={col} strokeWidth={4} strokeDasharray={30} strokeDashoffset={30 * (1 - p)} strokeLinecap="round" /> : null}
      {ok === false ? <path d="M13 13 L27 27 M27 13 L13 27" fill="none" stroke={col} strokeWidth={4} strokeDasharray={40} strokeDashoffset={40 * (1 - p)} strokeLinecap="round" /> : null}
      {ok === null ? <path d="M12 20 L28 20" stroke={col} strokeWidth={4} strokeDasharray={16} strokeDashoffset={16 * (1 - p)} strokeLinecap="round" /> : null}
    </svg>
  );
};

const cols: { h: string; c: string; ok: boolean | null; items: string[] }[] = [
  { h: "Supported (CI above zero)", c: C.teal, ok: true, items: ["Reasoning sensitivity is uneven and stable across seeds", "LWRSA beats uniform 3-bit: +3.5 pooled", "LWRSA rescues AWQ-W3: +22.0"] },
  { h: "Not supported", c: C.orangeText, ok: false, items: ["Beating equal-memory controls: lost by 8.5–12.5", "P1 beating AWQ-W4 (B1): inconclusive, +0.8", "Lower KL means higher accuracy at equal memory"] },
  { h: "Boundaries of the claim", c: C.sub, ok: null, items: ["Greedy decoding, 2,048 / 4,096-token caps", "300 + 100 questions: MATH CIs about ±10 points", "One 1.5B model; controls at seed 42 only", "Simulated quantization: memory, not speed"] },
];

export const S14: React.FC = () => (
  <Slide
    n={14}
    tag="Limitations · scope of claims"
    headline="What our evidence ^supports, what it does ^not, and where it stops"
    note="FP16 MATH-500 here is 61.0% vs 83.9% on the model card (sampling, 32k tokens): only within-study comparisons are valid"
  >
    <div style={{ position: "absolute", left: 120, top: 330, width: 1680, display: "flex", gap: 28 }}>
      {cols.map((col, i) => (
        <Reveal key={col.h} delay={16 + i * 14} kind="up" style={{ flex: 1 }}>
          <Card accent={i === 0 ? C.teal : i === 1 ? C.orange : undefined} style={{ height: 500 }}>
            <div style={{ fontFamily: F.serif, fontSize: 36, fontWeight: 600, color: col.c }}>{col.h}</div>
            <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 22 }}>
              {col.items.map((t, j) => (
                <Reveal key={t} delay={34 + i * 14 + j * 8} kind="left" dist={20}>
                  <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                    <Mark ok={col.ok} delay={40 + i * 14 + j * 8} />
                    <div style={{ fontSize: 28, lineHeight: 1.3 }}>{t}</div>
                  </div>
                </Reveal>
              ))}
            </div>
          </Card>
        </Reveal>
      ))}
    </div>
  </Slide>
);
