import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import story from "./story.json";

const common = { component: Film, durationInFrames: Math.round((story.beats * 60 * 60) / story.bpm), fps: 60, defaultProps: { audio: true } };
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Film45" {...common} width={1080} height={1350} />
    <Composition id="Film169" {...common} width={1920} height={1080} />
  </>
);
