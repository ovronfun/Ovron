import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AmbientBackdrop, BrowserFrame } from "../chrome";
import { COLORS, FONTS, OvronStar } from "../theme";

const ANCHOR_LINES = [
  "{",
  '  "v": 1,',
  '  "algo": "ML-DSA-65",',
  '  "standard": "NIST FIPS 204",',
  '  "pk_bytes": 1952,',
  '  "commitment": "0x9c4e1b7d...a0c71a17f",',
  '  "chain": "eip155:1",',
  '  "keys_on_device": true',
  "}",
];

const SERIES_POINTS = [
  [40, 128],
  [120, 112],
  [200, 118],
  [280, 92],
  [360, 76],
  [440, 82],
  [520, 56],
  [600, 42],
  [680, 34],
] as const;

export const SceneLanding: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 105 },
  });

  const tiltY = interpolate(frame, [0, 180], [-7, 2], {
    extrapolateRight: "clamp",
  });
  const tiltX = interpolate(frame, [0, 180], [4.5, 1], {
    extrapolateRight: "clamp",
  });

  const visibleChars = Math.floor(
    interpolate(frame, [26, 130], [0, ANCHOR_LINES.join("\n").length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );

  const chartProgress = interpolate(frame, [18, 110], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const statFactor = interpolate(frame, [28, 72], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const pathD = SERIES_POINTS.map(
    ([x, y], i) => `${i === 0 ? "M" : "L"} ${x} ${y}`,
  ).join(" ");

  return (
    <AbsoluteFill>
      <AmbientBackdrop variant="slate" />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          height: "100%",
          padding: "44px 90px 48px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Header caption */}
        <div
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            opacity: enter,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 44,
              fontWeight: 600,
              letterSpacing: "-0.03em",
              color: COLORS.ink,
            }}
          >
            Built like a modern security console.
          </div>
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 18,
              color: COLORS.peach,
              padding: "9px 16px",
              borderRadius: 10,
              border: `1px solid ${COLORS.line}`,
              background: "rgba(39, 46, 59, 0.45)",
            }}
          >
            ZERO SERVER CUSTODY
          </div>
        </div>

        {/* 3D Browser Showcase */}
        <BrowserFrame
          url="https://ovron.app"
          width={1580}
          height={790}
          rotateX={tiltX}
          rotateY={tiltY}
          scale={0.94 + enter * 0.06}
        >
          <div
            style={{
              padding: "36px 48px",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              background:
                "linear-gradient(180deg, rgba(11,12,18,0.85) 0%, rgba(17,19,27,0.96) 100%)",
            }}
          >
            {/* Simulated landing nav */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <OvronStar size={32} glow={false} />
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 24,
                    fontWeight: 600,
                    color: COLORS.ink,
                  }}
                >
                  Ovron
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  gap: 28,
                  padding: "10px 22px",
                  borderRadius: 12,
                  background: COLORS.slateGlass,
                  border: `1px solid ${COLORS.line}`,
                  fontFamily: FONTS.sans,
                  fontSize: 16,
                  color: COLORS.ink2,
                }}
              >
                <span>Product</span>
                <span>Ecosystems</span>
                <span>Resources</span>
              </div>
              <div
                style={{
                  padding: "11px 22px",
                  borderRadius: 10,
                  background: COLORS.ink,
                  color: COLORS.bg,
                  fontFamily: FONTS.sans,
                  fontSize: 16,
                  fontWeight: 600,
                }}
              >
                Launch App
              </div>
            </div>

            {/* 4-cell metric grid from Statement */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                border: `1px solid ${COLORS.line}`,
                borderRadius: 18,
                overflow: "hidden",
                background: "rgba(39, 46, 59, 0.28)",
              }}
            >
              {[
                {
                  val: `ML-DSA-${Math.round(65 * statFactor)}`,
                  sub: "NIST FIPS 204 security cat. 3",
                },
                {
                  val: `${Math.max(1, Math.round(3 * statFactor))}`,
                  sub: "EVM, Solana & Cosmos ecosystems",
                },
                {
                  val: "0 bytes",
                  sub: "of private key ever leave device",
                },
                {
                  val: "1 tx",
                  sub: "to anchor post-quantum proof",
                },
              ].map((cell, idx) => (
                <div
                  key={cell.sub}
                  style={{
                    padding: "24px 26px",
                    borderLeft: idx > 0 ? `1px solid ${COLORS.line}` : undefined,
                  }}
                >
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 36,
                      fontWeight: 600,
                      color: COLORS.ink,
                    }}
                  >
                    {cell.val}
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      fontFamily: FONTS.sans,
                      fontSize: 16,
                      color: COLORS.ink2,
                    }}
                  >
                    {cell.sub}
                  </div>
                </div>
              ))}
            </div>

            {/* Split bottom: live chart + live JSON terminal */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1.15fr 0.85fr",
                gap: 28,
                height: 390,
              }}
            >
              <div
                style={{
                  borderRadius: 18,
                  padding: "26px 28px",
                  border: `1px solid ${COLORS.line}`,
                  background: "rgba(39, 46, 59, 0.26)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 22,
                      fontWeight: 600,
                      color: COLORS.ink,
                    }}
                  >
                    Live Exposure Index
                  </span>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 16,
                      color: COLORS.mint,
                      padding: "6px 12px",
                      borderRadius: 8,
                      background: "rgba(206, 224, 186, 0.12)",
                    }}
                  >
                    ACTIVE PROTECTION
                  </span>
                </div>

                <svg width="100%" height="190" viewBox="0 0 720 160">
                  <defs>
                    <linearGradient id="ov-line-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor={COLORS.coral} />
                      <stop offset="60%" stopColor={COLORS.peach} />
                      <stop offset="100%" stopColor={COLORS.mint} />
                    </linearGradient>
                  </defs>
                  <path
                    d={pathD}
                    fill="none"
                    stroke="url(#ov-line-grad)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray="820"
                    strokeDashoffset={820 * (1 - chartProgress)}
                  />
                  {SERIES_POINTS.map(([cx, cy], idx) => (
                    <circle
                      key={cx}
                      cx={cx}
                      cy={cy}
                      r={idx === SERIES_POINTS.length - 1 ? 6 : 4}
                      fill={idx === SERIES_POINTS.length - 1 ? COLORS.mint : COLORS.cream}
                      opacity={chartProgress > idx / SERIES_POINTS.length ? 1 : 0}
                    />
                  ))}
                </svg>

                <div
                  style={{
                    display: "flex",
                    gap: 16,
                    fontFamily: FONTS.mono,
                    fontSize: 15,
                    color: COLORS.ink3,
                  }}
                >
                  <span>ETH · Base · Arbitrum · Optimism · Robinhood · Solana · Cosmos</span>
                </div>
              </div>

              <div
                style={{
                  borderRadius: 18,
                  padding: "24px 26px",
                  border: `1px solid ${COLORS.line}`,
                  background: "rgba(11, 12, 18, 0.84)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontFamily: FONTS.mono,
                    fontSize: 15,
                    color: COLORS.ink3,
                  }}
                >
                  <span>ovron.anchor.json</span>
                  <span style={{ color: COLORS.mint }}>sealed</span>
                </div>
                <pre
                  style={{
                    margin: 0,
                    fontFamily: FONTS.mono,
                    fontSize: 18,
                    lineHeight: 1.55,
                    color: COLORS.cream,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {ANCHOR_LINES.join("\n").slice(0, visibleChars)}
                  <span style={{ color: COLORS.coral }}>▌</span>
                </pre>
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 14,
                    color: COLORS.ink3,
                  }}
                >
                  keccak256(&quot;ovron:anchor:v1&quot; || pk || addr || caip2)
                </div>
              </div>
            </div>
          </div>
        </BrowserFrame>
      </div>
    </AbsoluteFill>
  );
};
