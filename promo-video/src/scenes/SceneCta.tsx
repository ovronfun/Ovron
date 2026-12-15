import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AmbientBackdrop } from "../chrome";
import { COLORS, FONTS, OvronStar } from "../theme";

export const SceneCta: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardIn = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 105 },
  });

  const btnTap = interpolate(frame, [70, 76, 84], [1, 0.95, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const glowPulse = 0.35 + 0.15 * Math.sin(frame * 0.08);
  const fadeOutEnd = interpolate(frame, [138, 168], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ opacity: fadeOutEnd }}>
      <AmbientBackdrop variant="cta" />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "80px 120px",
        }}
      >
        <div
          style={{
            width: 1220,
            padding: "76px 84px",
            borderRadius: 34,
            background: "rgba(39, 46, 59, 0.44)",
            border: `1px solid ${COLORS.lineStrong}`,
            boxShadow: `0 44px 120px rgba(0,0,0,0.65), 0 0 90px rgba(238, 110, 87, ${glowPulse * 0.35})`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            transform: `scale(${0.92 + cardIn * 0.08})`,
            opacity: cardIn,
          }}
        >
          <OvronStar size={96} split={2} />

          <h2
            style={{
              margin: "34px 0 0",
              fontFamily: FONTS.sans,
              fontSize: 82,
              fontWeight: 600,
              lineHeight: 1.0,
              letterSpacing: "-0.035em",
              color: COLORS.ink,
            }}
          >
            Seal Your Keys{" "}
            <span
              style={{
                fontFamily: FONTS.serif,
                fontStyle: "italic",
                fontWeight: 400,
                color: COLORS.peach,
              }}
            >
              Before
            </span>{" "}
            Q-Day.
          </h2>

          <p
            style={{
              margin: "24px 0 0",
              fontFamily: FONTS.sans,
              fontSize: 29,
              color: COLORS.ink2,
              maxWidth: 760,
              lineHeight: 1.4,
            }}
          >
            Scan any address, generate an ML-DSA-65 keypair locally, and anchor proof across EVM,
            Solana, and Cosmos Hub.
          </p>

          <div
            style={{
              marginTop: 46,
              display: "flex",
              alignItems: "center",
              gap: 20,
              transform: `scale(${btnTap})`,
            }}
          >
            <div
              style={{
                padding: "20px 44px",
                borderRadius: 16,
                background: COLORS.ink,
                color: COLORS.bg,
                fontFamily: FONTS.sans,
                fontSize: 24,
                fontWeight: 600,
                boxShadow: "0 18px 46px rgba(255, 244, 238, 0.2)",
              }}
            >
              Launch App · ovron.app
            </div>
            <div
              style={{
                padding: "20px 32px",
                borderRadius: 16,
                border: `1px solid ${COLORS.lineStrong}`,
                background: "rgba(11, 12, 18, 0.55)",
                color: COLORS.ink,
                fontFamily: FONTS.mono,
                fontSize: 20,
              }}
            >
              ovron.app/app/scan
            </div>
          </div>

          <div
            style={{
              marginTop: 34,
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontFamily: FONTS.mono,
              fontSize: 16,
              color: COLORS.mint,
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: COLORS.mint,
              }}
            />
            <span>KEYS STAY ON DEVICE · MAINNET READY · NIST FIPS 204</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
