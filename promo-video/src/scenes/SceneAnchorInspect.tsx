import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AmbientBackdrop, BrowserFrame } from "../chrome";
import { COLORS, FONTS } from "../theme";

export const SceneAnchorInspect: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 105 },
  });

  const activeStep = frame < 35 ? 1 : frame < 60 ? 2 : frame < 85 ? 3 : 4;
  const edgeProgress = interpolate(frame, [95, 165], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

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
            Step 3 — Anchor proof &amp; inspect contracts.
          </div>
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 17,
              color: COLORS.cream,
              padding: "9px 16px",
              borderRadius: 10,
              border: `1px solid ${COLORS.line}`,
              background: COLORS.slateGlass,
            }}
          >
            EVM · SOLANA · COSMOS HUB
          </div>
        </div>

        {/* Dual-panel layered composition */}
        <div
          style={{
            width: "100%",
            flex: 1,
            marginTop: 24,
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 28,
            alignItems: "center",
          }}
        >
          {/* Left Panel: /app/anchor */}
          <BrowserFrame
            url="https://ovron.app/app/anchor"
            width={840}
            height={750}
            rotateY={4}
            rotateX={2}
            scale={0.95 + enter * 0.05}
          >
            <div
              style={{
                padding: "32px",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.ink3 }}>
                  MAINNET ANCHOR FLOW
                </div>
                <div
                  style={{
                    marginTop: 10,
                    fontFamily: FONTS.sans,
                    fontSize: 30,
                    fontWeight: 600,
                    color: COLORS.ink,
                  }}
                >
                  One transaction. Verifiable proof.
                </div>
              </div>

              {/* 4-step pipeline */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
                {[
                  "1. Choose network",
                  "2. Review",
                  "3. Sign in wallet",
                  "4. Confirmed ✓",
                ].map((label, idx) => {
                  const done = activeStep >= idx + 1;
                  return (
                    <div
                      key={label}
                      style={{
                        padding: "14px 16px",
                        borderRadius: 12,
                        background: done
                          ? idx === 3
                            ? "rgba(206, 224, 186, 0.18)"
                            : "rgba(238, 110, 87, 0.16)"
                          : "rgba(39, 46, 59, 0.28)",
                        border: `1px solid ${
                          done
                            ? idx === 3
                              ? "rgba(206, 224, 186, 0.55)"
                              : "rgba(238, 110, 87, 0.45)"
                            : COLORS.line
                        }`,
                        fontFamily: FONTS.mono,
                        fontSize: 15,
                        color: done ? (idx === 3 ? COLORS.mint : COLORS.ink) : COLORS.ink3,
                      }}
                    >
                      {label}
                    </div>
                  );
                })}
              </div>

              {/* Confirmed receipt box */}
              <div
                style={{
                  padding: "24px",
                  borderRadius: 16,
                  background: "rgba(11, 12, 18, 0.82)",
                  border: `1px solid ${activeStep >= 4 ? "rgba(206, 224, 186, 0.45)" : COLORS.line}`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontFamily: FONTS.sans, fontSize: 19, fontWeight: 600, color: COLORS.ink }}>
                    Anchor Receipt
                  </span>
                  <span style={{ fontFamily: FONTS.mono, fontSize: 14, color: COLORS.mint }}>
                    ovron-anchor.json
                  </span>
                </div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.ink2 }}>
                  Commitment: 0x9c4e1b7d...a0c71a17f
                </div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.peach }}>
                  Tx Hash: 0x7b91e04c...22d84f01
                </div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 14, color: COLORS.ink3 }}>
                  Base · Solana · Cosmos ADR-36 &amp; MsgSend verified
                </div>
              </div>
            </div>
          </BrowserFrame>

          {/* Right Panel: /app/inspect */}
          <BrowserFrame
            url="https://ovron.app/app/inspect"
            width={840}
            height={750}
            rotateY={-4}
            rotateX={2}
            scale={0.95 + enter * 0.05}
          >
            <div
              style={{
                padding: "32px",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.ink3 }}>
                  CONTRACT AUTHORITY GRAPH
                </div>
                <div
                  style={{
                    marginTop: 10,
                    fontFamily: FONTS.sans,
                    fontSize: 30,
                    fontWeight: 600,
                    color: COLORS.ink,
                  }}
                >
                  Trace every upgrade &amp; owner key.
                </div>
              </div>

              {/* Clean SVG + card authority hierarchy */}
              <div
                style={{
                  position: "relative",
                  height: 390,
                  borderRadius: 16,
                  background: "rgba(11, 12, 18, 0.78)",
                  border: `1px solid ${COLORS.line}`,
                  overflow: "hidden",
                }}
              >
                <svg
                  width="776"
                  height="390"
                  viewBox="0 0 776 390"
                  style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
                >
                  <path
                    d="M 184 114 C 184 195, 215 195, 240 195"
                    fill="none"
                    stroke={COLORS.coral}
                    strokeWidth="3"
                    strokeDasharray="8 6"
                    strokeDashoffset={-frame * 1.4}
                    opacity={edgeProgress}
                  />
                  <path
                    d="M 388 232 C 388 295, 420 304, 444 304"
                    fill="none"
                    stroke={COLORS.mint}
                    strokeWidth="3"
                    strokeDasharray="8 6"
                    strokeDashoffset={-frame * 1.4}
                    opacity={edgeProgress}
                  />
                </svg>

                {[
                  { title: "EIP-1967 Proxy", sub: "Target contract", badge: "PROXY", color: COLORS.cream, left: 28, top: 30 },
                  { title: "Safe Multisig (2/3)", sub: "Admin & owner signer", badge: "EXPOSED SIGNER", color: COLORS.coral, left: 236, top: 154 },
                  { title: "Hardware EOA", sub: "Nonce 0 · Sealed key", badge: "SAFE", color: COLORS.mint, left: 444, top: 274 },
                ].map((node) => (
                  <div
                    key={node.title}
                    style={{
                      position: "absolute",
                      left: node.left,
                      top: node.top,
                      width: 308,
                      padding: "14px 18px",
                      borderRadius: 14,
                      background: "rgba(39, 46, 59, 0.92)",
                      border: `1px solid ${node.color}`,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      zIndex: 2,
                    }}
                  >
                    <div>
                      <div style={{ fontFamily: FONTS.sans, fontSize: 17, fontWeight: 600, color: COLORS.ink }}>
                        {node.title}
                      </div>
                      <div style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.ink2 }}>
                        {node.sub}
                      </div>
                    </div>
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 11,
                        padding: "5px 9px",
                        borderRadius: 999,
                        background: "rgba(11, 12, 18, 0.7)",
                        color: node.color,
                      }}
                    >
                      {node.badge}
                    </span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  color: COLORS.ink2,
                }}
              >
                Detects owner(), Safe getOwners(), AccessControl &amp; EIP-1967 slots automatically
              </div>
            </div>
          </BrowserFrame>
        </div>
      </div>
    </AbsoluteFill>
  );
};
