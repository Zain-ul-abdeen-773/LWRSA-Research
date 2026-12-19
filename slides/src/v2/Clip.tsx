import React from "react";
import { AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Backdrop } from "./fx";
import { NewLayer, Overlay, TDUR, TType, contentStart } from "./transitions";
import { FONT, K } from "./theme";

export type Spec = {
  id: string;
  C: React.FC;
  t: TType;
  len: number; // frames of the slide's own animation after it starts (incl. hold)
  burnMap?: string;
  origin?: [number, number];
  hue?: "ember" | "blue" | "mix";
};

export const clipDur = (s: Spec) => contentStart(s.t) + s.len;

/** One slide clip: previous slide's last frame -> transition -> this slide's animation. */
export const Clip: React.FC<{ spec: Spec; index: number }> = ({ spec, index }) => {
  const f = useCurrentFrame();
  const td = TDUR[spec.t];
  const q = Math.min(1, f / td);
  const prev = staticFile(`v2/prev/${String(index - 1).padStart(2, "0")}.png`);
  const C = spec.C;
  return (
    <AbsoluteFill style={{ background: K.paper, overflow: "hidden" }}>
      <NewLayer type={spec.t} q={q}>
        <Backdrop seed={index} hue={spec.hue} />
        <Sequence from={contentStart(spec.t)} layout="absolute-fill">
          <C />
        </Sequence>
      </NewLayer>
      {/* make Remotion wait until the CSS-background images are loaded and decoded */}
      <Img src={prev} style={{ position: "absolute", width: 4, height: 4, opacity: 0.001, left: 0, top: 0 }} />
      <Img src={staticFile("v2/grain.png")} style={{ position: "absolute", width: 4, height: 4, opacity: 0.001, left: 4, top: 0 }} />
      {f < td ? <Overlay type={spec.t} q={q} prev={prev} burnMap={spec.burnMap} seed={index} origin={spec.origin} /> : null}
    </AbsoluteFill>
  );
};

/** The blank sheet the title slide burns away from. */
export const Cover: React.FC = () => (
  <AbsoluteFill>
    <Backdrop seed={0} hue="ember" />
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ fontFamily: FONT.mono, fontSize: 24, letterSpacing: "0.4em", color: K.mute }}>CS 493 · SCIENTIFIC COMMUNICATION</div>
      <div style={{ fontFamily: FONT.accent, fontStyle: "italic", fontSize: 54, color: K.ink, marginTop: 18 }}>Group CCP talk</div>
    </AbsoluteFill>
  </AbsoluteFill>
);
