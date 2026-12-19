import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, F, prog, Reveal, EASE_IN_OUT, usePop } from "../kit";
import { SENS_REASONING, PROMOTED_S42 } from "../data";

const Bar: React.FC<{ i: number; v: number }> = ({ i, v }) => {
  const frame = useCurrentFrame();
  const grow = usePop(30 + i * 2.2, 13);
  const hot = PROMOTED_S42.includes(i);
  const turn = hot ? prog(frame, 120 + PROMOTED_S42.indexOf(i) * 8, 16) : 0;
  const liftRaw = usePop(120 + Math.max(0, PROMOTED_S42.indexOf(i)) * 8, 9);
  const lift = hot ? liftRaw : 0;
  const H = 520;
  return (
    <div style={{ width: 22, height: H, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center" }}>
      <div
        style={{
          width: 22,
          height: Math.max(0, v * H * grow),
          borderRadius: 6,
          background: turn > 0 ? C.orange : "#9DB8E3",
          opacity: hot ? 1 : 1 - 0.35 * prog(frame, 120, 20),
          transform: `translateY(${-lift * 26}px)`,
          boxShadow: hot && turn > 0.5 ? `0 10px 30px rgba(224,86,27,${0.35 * turn})` : "none",
        }}
      />
    </div>
  );
};

export const S01: React.FC = () => {
  const frame = useCurrentFrame();
  const wipe = prog(frame, 0, 14, EASE_IN_OUT);
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: F.sans, color: C.ink }}>
      <div
        style={{
          position: "absolute",
          left: -200 + Math.sin(frame / 40) * 30,
          bottom: -360,
          width: 900,
          height: 900,
          borderRadius: 450,
          background: "radial-gradient(circle, rgba(35,100,200,0.10), rgba(35,100,200,0) 70%)",
        }}
      />
      <div style={{ position: "absolute", left: 120, top: 120, width: 1020 }}>
        <Reveal delay={8} kind="left">
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 54, height: 6, borderRadius: 3, background: C.orange }} />
            <span style={{ fontFamily: F.mono, fontSize: 24, fontWeight: 600, letterSpacing: 3, color: C.orangeText }}>
              CS 493 · COMPLEX COMPUTING PROBLEM
            </span>
          </div>
        </Reveal>
        <div style={{ marginTop: 36 }}>
          <Reveal delay={14} kind="blur" dur={26}>
            <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 92, lineHeight: 1.04, letterSpacing: -2.5 }}>
              Layer-Wise Reasoning-Sensitivity Allocation
            </div>
          </Reveal>
        </div>
        <Reveal delay={30} kind="up" style={{ marginTop: 34 }}>
          <div style={{ fontSize: 36, lineHeight: 1.35, color: C.sub, width: 980 }}>
            Low-bit quantization of DeepSeek-R1-Distill-Qwen-1.5B, and why a{" "}
            <span style={{ color: C.orangeText, fontWeight: 700 }}>better proxy did not mean better reasoning</span>
          </div>
        </Reveal>
        <div style={{ marginTop: 70, display: "flex", gap: 18, flexWrap: "wrap" }}>
          {["Omer Khan · 2023578", "Muhammad Umar · 2023535", "Zain Ul Abdeen · 2023773"].map((t, i) => (
            <Reveal key={t} delay={48 + i * 6} kind="pop">
              <div
                style={{
                  padding: "14px 26px",
                  borderRadius: 999,
                  background: C.card,
                  border: `2px solid ${C.grid}`,
                  fontSize: 28,
                  fontWeight: 600,
                }}
              >
                {t}
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={70} kind="fade" style={{ marginTop: 34 }}>
          <div style={{ fontSize: 26, color: C.sub }}>
            Faculty of Computer Science &amp; Engineering, GIKI · Instructor: Dr. M. Omer Bin Saeed · December 2026
          </div>
        </Reveal>
      </div>
      {/* right: the 28 blocks */}
      <div style={{ position: "absolute", right: 120, top: 220, width: 640 }}>
        <div style={{ display: "flex", gap: 0.8, justifyContent: "space-between", alignItems: "flex-end" }}>
          {SENS_REASONING.map((v, i) => (
            <Bar key={i} i={i} v={v} />
          ))}
        </div>
        <div style={{ height: 3, background: C.ink, marginTop: 6, transform: `scaleX(${prog(frame, 22, 30)})`, transformOrigin: "left" }} />
        <Reveal delay={90} kind="up" style={{ marginTop: 22 }}>
          <div style={{ fontSize: 26, color: C.sub, lineHeight: 1.4 }}>
            28 decoder blocks, height = 3-bit damage on reasoning traces.{" "}
            <span style={{ color: C.orangeText, fontWeight: 700 }}>Orange: the 4 blocks LWRSA keeps at 4-bit.</span>
          </div>
        </Reveal>
      </div>
      <div
        style={{ position: "absolute", top: 0, bottom: 0, left: `${wipe * 100}%`, right: 0, background: C.ink }}
      />
    </AbsoluteFill>
  );
};
