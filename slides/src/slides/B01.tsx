import React from "react";
import { C, F, Reveal, Slide } from "../kit";
import { R } from "../data";

const order = ["fp16", "p1", "gptq4", "awq4", "rtn4", "g64", "fl", "rnd", "lw42", "lw17", "lw73", "lwawq", "w3", "w3s17", "w3s73", "rtn3", "awq3"];

export const B01: React.FC = () => (
  <Slide n={16} backup tag="Backup · all 17 test runs" headline="All test results (accuracy %, 300 GSM8K + 100 MATH-500)" hsize={52}>
    <div style={{ position: "absolute", left: 120, top: 240, width: 1680 }}>
      <div style={{ display: "flex", fontSize: 24, fontWeight: 700, color: C.sub, borderBottom: `3px solid ${C.ink}`, paddingBottom: 8, fontFamily: F.sans }}>
        <div style={{ width: 520 }}>Configuration</div>
        {["Memory (GB)", "GSM8K", "MATH-500", "Macro", "Unfinished", "Dev KL"].map((h) => (
          <div key={h} style={{ flex: 1, textAlign: "right" }}>{h}</div>
        ))}
      </div>
      {order.map((k, i) => {
        const r = R[k];
        const lw = k.startsWith("lw");
        return (
          <Reveal key={k} delay={10 + i * 3} kind="left" dist={20}>
            <div style={{ display: "flex", fontSize: 26, padding: "5px 0", borderBottom: `1px solid ${C.grid}`, color: lw ? C.orangeText : C.ink, fontWeight: lw ? 700 : 500, fontVariantNumeric: "tabular-nums" }}>
              <div style={{ width: 520 }}>{r.name}</div>
              <div style={{ flex: 1, textAlign: "right" }}>{r.gb.toFixed(3)}</div>
              <div style={{ flex: 1, textAlign: "right" }}>{r.gsm.toFixed(1)}</div>
              <div style={{ flex: 1, textAlign: "right" }}>{r.math.toFixed(1)}</div>
              <div style={{ flex: 1, textAlign: "right" }}>{r.avg.toFixed(1)}</div>
              <div style={{ flex: 1, textAlign: "right" }}>{r.noans.toFixed(1)}%</div>
              <div style={{ flex: 1, textAlign: "right" }}>{r.devkl ? r.devkl.toFixed(4) : "—"}</div>
            </div>
          </Reveal>
        );
      })}
    </div>
  </Slide>
);
