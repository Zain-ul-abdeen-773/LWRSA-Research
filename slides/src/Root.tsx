import React from "react";
import { Composition } from "remotion";
import { Clip, Cover, clipDur } from "./v2/Clip";
import { V2 } from "./v2/registry";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="v2-cover" component={Cover} durationInFrames={1} fps={60} width={1920} height={1080} />
      {V2.map((s, i) => (
        <Composition key={s.id} id={s.id} component={() => <Clip spec={s} index={i + 1} />} durationInFrames={clipDur(s)} fps={60} width={1920} height={1080} />
      ))}
    </>
  );
};
