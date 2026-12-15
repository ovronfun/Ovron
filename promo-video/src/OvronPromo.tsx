import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { Crossfade, MetallicOverlay, TRANSITION_FRAMES } from "./chrome";
import { SceneAnchorInspect } from "./scenes/SceneAnchorInspect";
import { SceneCta } from "./scenes/SceneCta";
import { SceneHook } from "./scenes/SceneHook";
import { SceneLanding } from "./scenes/SceneLanding";
import { SceneScanner } from "./scenes/SceneScanner";
import { SceneVault } from "./scenes/SceneVault";
import { COLORS, PromoFontsStyle } from "./theme";

const T = TRANSITION_FRAMES; // 12 frames = 0.4s

const D = {
  hook: 162,
  landing: 192,
  scanner: 204,
  vault: 192,
  anchor: 192,
  cta: 168,
} as const;

const S = {
  hook: 0,
  landing: D.hook - T, // 150 (5.0s)
  scanner: D.hook - T + D.landing - T, // 330 (11.0s)
  vault: D.hook - T + D.landing - T + D.scanner - T, // 522 (17.4s)
  anchor: D.hook - T + D.landing - T + D.scanner - T + D.vault - T, // 702 (23.4s)
  cta: D.hook - T + D.landing - T + D.scanner - T + D.vault - T + D.anchor - T, // 882 (29.4s) -> ends 1050 (35.0s)
} as const;

export const TOTAL_PROMO_FRAMES = S.cta + D.cta; // 1050 frames = 35.0s @ 30fps

export const OvronPromo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <PromoFontsStyle />
      <Audio src={staticFile("audio/promo-audio.mp3")} />

      <Sequence from={S.hook} durationInFrames={D.hook} premountFor={20}>
        <Crossfade duration={D.hook} fadeIn={false}>
          <SceneHook />
        </Crossfade>
      </Sequence>

      <Sequence from={S.landing} durationInFrames={D.landing} premountFor={20}>
        <Crossfade duration={D.landing}>
          <SceneLanding />
        </Crossfade>
      </Sequence>

      <Sequence from={S.scanner} durationInFrames={D.scanner} premountFor={20}>
        <Crossfade duration={D.scanner}>
          <SceneScanner />
        </Crossfade>
      </Sequence>

      <Sequence from={S.vault} durationInFrames={D.vault} premountFor={20}>
        <Crossfade duration={D.vault}>
          <SceneVault />
        </Crossfade>
      </Sequence>

      <Sequence from={S.anchor} durationInFrames={D.anchor} premountFor={20}>
        <Crossfade duration={D.anchor}>
          <SceneAnchorInspect />
        </Crossfade>
      </Sequence>

      <Sequence from={S.cta} durationInFrames={D.cta} premountFor={20}>
        <Crossfade duration={D.cta} fadeOut={false}>
          <SceneCta />
        </Crossfade>
      </Sequence>

      {/* Metallic light sweep on every scene join */}
      {[S.landing, S.scanner, S.vault, S.anchor, S.cta].map((joinFrame) => (
        <Sequence
          key={joinFrame}
          from={joinFrame}
          durationInFrames={T}
        >
          <MetallicOverlay />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
