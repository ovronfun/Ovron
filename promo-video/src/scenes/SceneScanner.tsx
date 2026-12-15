import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { AmbientBackdrop, BrowserFrame } from "../chrome";
import { COLORS, FONTS } from "../theme";

const WALLETS = [
  { name: "MetaMask", net: "EVM", icon: "wallets/metamask.svg", status: "Connected" },
  { name: "Phantom", net: "Solana", icon: "wallets/phantom.svg", status: "Connected" },
  { name: "Solflare", net: "Solana", icon: "wallets/solflare.svg", status: "Ready" },
  { name: "Backpack", net: "Solana", icon: "wallets/backpack.svg", status: "Ready" },
  { name: "Keplr", net: "Cosmos", icon: "wallets/keplr.svg", status: "Connected" },
];

const SCAN_ROWS = [
  { chain: "Ethereum", detail: "EOA · Nonce 42 · Key recoverable", tone: "exposed", dot: "#ee6e57", delay: 28 },
  { chain: "Base", detail: "EOA · Nonce 0 · Not yet exposed", tone: "safe", dot: "#cee0ba", delay: 38 },
  { chain: "Arbitrum One", detail: "EOA · Nonce 14 · Key recoverable", tone: "exposed", dot: "#f6ae8e", delay: 48 },
  { chain: "Robinhood Chain", detail: "EOA · Nonce 32 · Key recoverable", tone: "exposed", dot: "#cee0ba", delay: 58 },
  { chain: "Solana Mainnet", detail: "Ed25519 pubkey public on chain", tone: "exposed", dot: "#f6ae8e", delay: 68 },
  { chain: "Cosmos Hub", detail: "Pubkey on-chain · Sequence 9", tone: "exposed", dot: "#cee0ba", delay: 78 },
];

export const SceneScanner: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const frameIn = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 110 },
  });

  const sweepX = interpolate(frame, [28, 72], [-15, 115], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const score = Math.round(
    interpolate(frame, [45, 115], [100, 68], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );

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
        {/* Top title */}
        <div
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 46,
              fontWeight: 600,
              letterSpacing: "-0.03em",
              color: COLORS.ink,
            }}
          >
            Step 1 — Scan real exposure across chains.
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            {WALLETS.map((w, idx) => {
              const pop = spring({
                frame: Math.max(0, frame - idx * 5),
                fps,
                config: { damping: 16, stiffness: 140 },
              });
              return (
                <div
                  key={w.name}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 999,
                    background: COLORS.slateGlass,
                    border: `1px solid ${COLORS.line}`,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    transform: `scale(${pop})`,
                    opacity: pop,
                  }}
                >
                  <Img
                    src={staticFile(w.icon)}
                    alt={w.name}
                    style={{ width: 22, height: 22, borderRadius: 5 }}
                  />
                  <span style={{ fontFamily: FONTS.sans, fontSize: 15, color: COLORS.ink }}>
                    {w.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <BrowserFrame
          url="https://ovron.app/app/scan"
          activeNav="Scanner"
          width={1580}
          height={790}
          rotateY={interpolate(frame, [0, 190], [3, -2], { extrapolateRight: "clamp" })}
          rotateX={2}
          scale={0.95 + frameIn * 0.05}
        >
          <div
            style={{
              padding: "32px 36px",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              gap: 24,
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Radar sweep bar */}
            {frame >= 26 && frame <= 78 ? (
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: `${sweepX}%`,
                  width: 140,
                  background:
                    "linear-gradient(90deg, transparent, rgba(238, 110, 87, 0.16), transparent)",
                  pointerEvents: "none",
                }}
              />
            ) : null}

            {/* Input bar + live exposure score */}
            <div style={{ display: "flex", gap: 20, alignItems: "stretch" }}>
              <div
                style={{
                  flex: 1,
                  padding: "18px 22px",
                  borderRadius: 16,
                  background: "rgba(39, 46, 59, 0.4)",
                  border: `1px solid ${COLORS.line}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.ink3 }}>
                    AUTO-DETECTED MULTI-CHAIN TARGET
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontFamily: FONTS.mono,
                      fontSize: 22,
                      color: COLORS.ink,
                    }}
                  >
                    0xf7674b89...CCaA45Ca · EVM / Solana / Cosmos
                  </div>
                </div>
                <div
                  style={{
                    padding: "12px 24px",
                    borderRadius: 12,
                    background: COLORS.ink,
                    color: COLORS.bg,
                    fontFamily: FONTS.sans,
                    fontSize: 17,
                    fontWeight: 600,
                  }}
                >
                  Scanning live RPCs
                </div>
              </div>

              <div
                style={{
                  width: 260,
                  padding: "16px 22px",
                  borderRadius: 16,
                  background: "rgba(238, 110, 87, 0.14)",
                  border: "1px solid rgba(238, 110, 87, 0.42)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                }}
              >
                <div style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.peach }}>
                  PROTECTION SCORE
                </div>
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 42,
                    fontWeight: 600,
                    color: COLORS.ink,
                  }}
                >
                  {score}/100
                </div>
              </div>
            </div>

            {/* Chain scan matrix */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 16,
                flex: 1,
              }}
            >
              {SCAN_ROWS.map((row) => {
                const rowSpring = spring({
                  frame: Math.max(0, frame - row.delay),
                  fps,
                  config: { damping: 17, stiffness: 125 },
                });
                const isSafe = row.tone === "safe";
                return (
                  <div
                    key={row.chain}
                    style={{
                      padding: "20px 22px",
                      borderRadius: 16,
                      background: "rgba(39, 46, 59, 0.3)",
                      border: `1px solid ${COLORS.line}`,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      opacity: rowSpring,
                      transform: `translateY(${(1 - rowSpring) * 18}px)`,
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: "50%",
                            background: row.dot,
                          }}
                        />
                        <span
                          style={{
                            fontFamily: FONTS.sans,
                            fontSize: 21,
                            fontWeight: 600,
                            color: COLORS.ink,
                          }}
                        >
                          {row.chain}
                        </span>
                      </div>
                      <div
                        style={{
                          marginTop: 8,
                          fontFamily: FONTS.mono,
                          fontSize: 15,
                          color: COLORS.ink2,
                        }}
                      >
                        {row.detail}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: "8px 14px",
                        borderRadius: 999,
                        fontFamily: FONTS.mono,
                        fontSize: 14,
                        fontWeight: 500,
                        background: isSafe
                          ? "rgba(206, 224, 186, 0.15)"
                          : "rgba(238, 110, 87, 0.16)",
                        border: `1px solid ${
                          isSafe ? "rgba(206, 224, 186, 0.45)" : "rgba(238, 110, 87, 0.45)"
                        }`,
                        color: isSafe ? COLORS.mint : COLORS.coral,
                      }}
                    >
                      {isSafe ? "Not yet exposed" : "Public key exposed"}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </BrowserFrame>
      </div>
    </AbsoluteFill>
  );
};
