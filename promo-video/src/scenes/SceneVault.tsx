import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { AmbientBackdrop, BrowserFrame } from "../chrome";
import { COLORS, FONTS } from "../theme";

const IDENTICON_CELLS = [
  1, 0, 1, 1, 0,
  0, 1, 1, 0, 1,
  1, 1, 0, 1, 1,
  0, 1, 1, 1, 0,
  1, 0, 1, 0, 1,
];

export const SceneVault: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 105 },
  });

  const unlocked = frame >= 82;
  const verified = frame >= 122;

  const unlockPulse = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 15, stiffness: 130 },
  });

  const progress = interpolate(frame, [24, 80], [0, 100], {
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
            Step 2 — Seal your ML-DSA-65 key locally.
          </div>
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 17,
              color: COLORS.mint,
              padding: "9px 16px",
              borderRadius: 10,
              border: "1px solid rgba(206, 224, 186, 0.35)",
              background: "rgba(206, 224, 186, 0.1)",
            }}
          >
            NIST FIPS 204 · WEB WORKER
          </div>
        </div>

        <BrowserFrame
          url="https://ovron.app/app/vault"
          activeNav="Vault"
          width={1580}
          height={790}
          rotateY={interpolate(frame, [0, 180], [-4, 1.5], { extrapolateRight: "clamp" })}
          rotateX={2.5}
          scale={0.95 + enter * 0.05}
        >
          <div
            style={{
              padding: "36px 40px",
              height: "100%",
              display: "grid",
              gridTemplateColumns: "1.05fr 0.95fr",
              gap: 28,
            }}
          >
            {/* Left: Key generation & encrypted keyfile */}
            <div
              style={{
                borderRadius: 20,
                padding: "30px",
                background: "rgba(39, 46, 59, 0.32)",
                border: `1px solid ${COLORS.line}`,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontFamily: FONTS.mono, fontSize: 14, color: COLORS.ink3 }}>
                    ISOLATED WORKER KEYGEN
                  </span>
                  <span
                    style={{
                      padding: "6px 12px",
                      borderRadius: 999,
                      background: unlocked
                        ? "rgba(206, 224, 186, 0.16)"
                        : "rgba(246, 174, 142, 0.14)",
                      border: `1px solid ${
                        unlocked ? "rgba(206, 224, 186, 0.5)" : "rgba(246, 174, 142, 0.4)"
                      }`,
                      fontFamily: FONTS.mono,
                      fontSize: 13,
                      color: unlocked ? COLORS.mint : COLORS.peach,
                    }}
                  >
                    {unlocked ? "KEY UNLOCKED" : "SEALING KEYPAIR"}
                  </span>
                </div>

                <h2
                  style={{
                    margin: "18px 0 10px",
                    fontFamily: FONTS.sans,
                    fontSize: 34,
                    fontWeight: 600,
                    color: COLORS.ink,
                  }}
                >
                  ML-DSA-65 Keypair Vault
                </h2>
                <p
                  style={{
                    margin: 0,
                    fontFamily: FONTS.sans,
                    fontSize: 18,
                    lineHeight: 1.5,
                    color: COLORS.ink2,
                  }}
                >
                  32-byte CSPRNG seed stays trapped inside the browser worker and exports as an
                  AES-GCM-256 encrypted JSON keyfile.
                </p>
              </div>

              {/* Progress / encryption spec */}
              <div
                style={{
                  padding: "22px",
                  borderRadius: 16,
                  background: "rgba(11, 12, 18, 0.72)",
                  border: `1px solid ${COLORS.line}`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontFamily: FONTS.mono,
                    fontSize: 15,
                    color: COLORS.cream,
                  }}
                >
                  <span>PBKDF2-SHA256 · 600,000 iters</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div
                  style={{
                    height: 8,
                    borderRadius: 999,
                    background: "rgba(255, 244, 238, 0.08)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${progress}%`,
                      height: "100%",
                      borderRadius: 999,
                      background: `linear-gradient(90deg, ${COLORS.coral}, ${COLORS.peach}, ${COLORS.mint})`,
                    }}
                  />
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontFamily: FONTS.mono,
                    fontSize: 14,
                    color: COLORS.ink3,
                  }}
                >
                  <span>Public Key: 1,952 bytes</span>
                  <span>Cipher: AES-256-GCM</span>
                </div>
              </div>

              {/* Action pills */}
              <div style={{ display: "flex", gap: 14 }}>
                <div
                  style={{
                    flex: 1,
                    padding: "14px 18px",
                    borderRadius: 12,
                    background: COLORS.ink,
                    color: COLORS.bg,
                    fontFamily: FONTS.sans,
                    fontSize: 17,
                    fontWeight: 600,
                    textAlign: "center",
                  }}
                >
                  Download .ovron-keyfile.json
                </div>
                <div
                  style={{
                    padding: "14px 20px",
                    borderRadius: 12,
                    border: `1px solid ${COLORS.lineStrong}`,
                    color: COLORS.ink,
                    fontFamily: FONTS.sans,
                    fontSize: 17,
                    fontWeight: 500,
                  }}
                >
                  Lock Vault
                </div>
              </div>
            </div>

            {/* Right: Deterministic Identicon + Sign/Verify */}
            <div
              style={{
                borderRadius: 20,
                padding: "30px",
                background: "rgba(11, 12, 18, 0.72)",
                border: `1px solid ${unlocked ? "rgba(206, 224, 186, 0.36)" : COLORS.line}`,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
                {/* Geometric SVG identicon */}
                <div
                  style={{
                    width: 112,
                    height: 112,
                    borderRadius: 20,
                    padding: 16,
                    background: "rgba(39, 46, 59, 0.52)",
                    border: `1px solid ${COLORS.line}`,
                    display: "grid",
                    gridTemplateColumns: "repeat(5, 1fr)",
                    gap: 4,
                    transform: `scale(${0.92 + unlockPulse * 0.08})`,
                  }}
                >
                  {IDENTICON_CELLS.map((on, idx) => (
                    <div
                      key={idx}
                      style={{
                        borderRadius: 3,
                        background: on
                          ? idx % 3 === 0
                            ? COLORS.mint
                            : COLORS.coral
                          : "rgba(255,244,238,0.06)",
                      }}
                    />
                  ))}
                </div>

                <div>
                  <div style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.ink3 }}>
                    KEY FINGERPRINT
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontFamily: FONTS.mono,
                      fontSize: 24,
                      color: COLORS.ink,
                      letterSpacing: "0.04em",
                    }}
                  >
                    8f2b-4c91-a30e-d774
                  </div>
                  <div style={{ marginTop: 8, fontFamily: FONTS.mono, fontSize: 14, color: COLORS.peach }}>
                    0 bytes transmitted
                  </div>
                </div>
              </div>

              {/* Local Sign & Verify roundtrip */}
              <div
                style={{
                  padding: "22px",
                  borderRadius: 16,
                  background: "rgba(39, 46, 59, 0.34)",
                  border: `1px solid ${COLORS.line}`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                }}
              >
                <div style={{ fontFamily: FONTS.mono, fontSize: 14, color: COLORS.ink3 }}>
                  SIGN &amp; VERIFY TEST
                </div>
                <div
                  style={{
                    padding: "14px 16px",
                    borderRadius: 10,
                    background: "rgba(11, 12, 18, 0.72)",
                    fontFamily: FONTS.mono,
                    fontSize: 15,
                    color: COLORS.cream,
                  }}
                >
                  sig_ml_dsa_65: 3,309 bytes · valid FIPS 204 signature
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontFamily: FONTS.sans, fontSize: 16, color: COLORS.ink2 }}>
                    Signature status
                  </span>
                  <span
                    style={{
                      padding: "8px 16px",
                      borderRadius: 999,
                      background: verified
                        ? "rgba(206, 224, 186, 0.18)"
                        : "rgba(255, 244, 238, 0.08)",
                      border: `1px solid ${
                        verified ? "rgba(206, 224, 186, 0.55)" : COLORS.line
                      }`,
                      fontFamily: FONTS.mono,
                      fontSize: 15,
                      fontWeight: 600,
                      color: verified ? COLORS.mint : COLORS.ink2,
                    }}
                  >
                    {verified ? "VERIFIED ✓" : "VERIFYING..."}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </BrowserFrame>
      </div>
    </AbsoluteFill>
  );
};
