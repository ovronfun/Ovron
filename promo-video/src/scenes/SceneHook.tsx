import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AmbientBackdrop } from "../chrome";
import { COLORS, FONTS, OvronStar } from "../theme";

export const SceneHook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pillScale = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const headlineIn = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 115 },
  });

  const subIn = spring({
    frame: Math.max(0, frame - 26),
    fps,
    config: { damping: 18, stiffness: 110 },
  });

  const starSpring = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 14, stiffness: 95, mass: 1.1 },
  });

  const splitBreath = 2.5 + Math.sin(frame * 0.06) * 2.5;
  const ringExpand = interpolate(frame, [20, 145], [0.85, 1.35], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ringOpacity = interpolate(frame, [20, 50, 145], [0, 0.35, 0.08], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <AmbientBackdrop variant="ember" />

      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          padding: "90px 110px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 64,
        }}
      >
        {/* Left editorial typography */}
        <div style={{ flex: 1, maxWidth: 980 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 18px",
              borderRadius: 999,
              background: COLORS.slateGlass,
              border: `1px solid ${COLORS.line}`,
              transform: `scale(${pillScale})`,
              opacity: pillScale,
              marginBottom: 34,
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                background: COLORS.mint,
                boxShadow: `0 0 12px ${COLORS.mint}`,
              }}
            />
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 16,
                letterSpacing: "0.08em",
                color: COLORS.ink2,
              }}
            >
              OVRON · POST-QUANTUM AUTHORITY LAYER
            </span>
          </div>

          <h1
            style={{
              margin: 0,
              fontFamily: FONTS.sans,
              fontSize: 104,
              fontWeight: 600,
              lineHeight: 0.96,
              letterSpacing: "-0.04em",
              color: COLORS.ink,
              opacity: headlineIn,
              transform: `translateY(${(1 - headlineIn) * 34}px)`,
            }}
          >
            Sign past the{" "}
            <span
              style={{
                fontFamily: FONTS.serif,
                fontStyle: "italic",
                fontWeight: 400,
                background: `linear-gradient(125deg, ${COLORS.coral} 0%, ${COLORS.peach} 52%, ${COLORS.cream} 100%)`,
                WebkitBackgroundClip: "text",
                color: "transparent",
              }}
            >
              Horizon.
            </span>
          </h1>

          <p
            style={{
              margin: "34px 0 0",
              fontFamily: FONTS.sans,
              fontSize: 34,
              lineHeight: 1.4,
              color: COLORS.ink2,
              maxWidth: 760,
              opacity: subIn,
              transform: `translateY(${(1 - subIn) * 24}px)`,
            }}
          >
            Scan classical-key exposure, generate NIST FIPS 204 keys in your browser, and anchor
            cryptographic proof on mainnet.
          </p>

          {/* Architectural ecosystem strip */}
          <div
            style={{
              display: "flex",
              gap: 16,
              marginTop: 42,
              opacity: subIn,
              transform: `translateY(${(1 - subIn) * 18}px)`,
            }}
          >
            {[
              { label: "EVM Mainnets", color: COLORS.coral },
              { label: "Solana", color: COLORS.peach },
              { label: "Cosmos Hub", color: COLORS.mint },
            ].map((tag) => (
              <div
                key={tag.label}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "11px 18px",
                  borderRadius: 12,
                  background: "rgba(39, 46, 59, 0.36)",
                  border: `1px solid ${COLORS.line}`,
                  fontFamily: FONTS.mono,
                  fontSize: 17,
                  color: COLORS.ink,
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: tag.color,
                  }}
                />
                <span>{tag.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right geometric split-star emblem */}
        <div
          style={{
            width: 520,
            height: 520,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            transform: `scale(${0.72 + starSpring * 0.28})`,
            opacity: starSpring,
          }}
        >
          <div
            style={{
              position: "absolute",
              width: 440,
              height: 440,
              borderRadius: "50%",
              border: `1px solid rgba(246, 174, 142, ${ringOpacity})`,
              transform: `scale(${ringExpand})`,
            }}
          />
          <div
            style={{
              position: "absolute",
              width: 340,
              height: 340,
              borderRadius: "50%",
              background:
                "radial-gradient(circle, rgba(238, 110, 87, 0.22) 0%, rgba(246, 174, 142, 0.08) 55%, transparent 75%)",
            }}
          />
          <OvronStar size={330} split={splitBreath} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
