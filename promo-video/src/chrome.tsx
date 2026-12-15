import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, FONTS, OvronStar } from "./theme";

export const TRANSITION_FRAMES = 12;

export const Crossfade: React.FC<{
  children: React.ReactNode;
  duration: number;
  fadeIn?: boolean;
  fadeOut?: boolean;
}> = ({ children, duration, fadeIn = true, fadeOut = true }) => {
  const frame = useCurrentFrame();
  const inOp = fadeIn
    ? interpolate(frame, [0, TRANSITION_FRAMES], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;
  const outOp = fadeOut
    ? interpolate(frame, [duration - TRANSITION_FRAMES, duration], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;
  return (
    <AbsoluteFill style={{ opacity: Math.min(inOp, outOp) }}>
      {children}
    </AbsoluteFill>
  );
};

export const MetallicOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const pos = interpolate(frame, [0, TRANSITION_FRAMES], [-20, 120], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `linear-gradient(
          105deg,
          transparent ${pos - 14}%,
          rgba(255, 244, 238, 0) ${pos - 9}%,
          rgba(246, 174, 142, 0.16) ${pos - 5}%,
          rgba(254, 205, 165, 0.45) ${pos - 2}%,
          rgba(255, 244, 238, 0.8) ${pos}%,
          rgba(246, 174, 142, 0.45) ${pos + 2}%,
          rgba(238, 110, 87, 0.15) ${pos + 5}%,
          rgba(255, 244, 238, 0) ${pos + 9}%,
          transparent ${pos + 14}%
        )`,
        pointerEvents: "none",
        zIndex: 100,
      }}
    />
  );
};

export const AmbientBackdrop: React.FC<{ variant?: "ember" | "slate" | "cta" }> = ({
  variant = "slate",
}) => {
  const frame = useCurrentFrame();
  const driftX = Math.sin(frame * 0.015) * 40;
  const driftY = Math.cos(frame * 0.012) * 28;

  const emberOpacity = variant === "ember" ? 0.34 : variant === "cta" ? 0.28 : 0.18;

  return (
    <AbsoluteFill
      style={{
        background: COLORS.bg,
        overflow: "hidden",
      }}
    >
      {/* Subtle architectural dark grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(255,200,180,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,200,180,0.035) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage:
            "radial-gradient(ellipse 85% 75% at 50% 50%, black 25%, transparent 100%)",
        }}
      />

      {/* Coral radial light */}
      <div
        style={{
          position: "absolute",
          width: 1100,
          height: 1100,
          borderRadius: "50%",
          top: -320 + driftY,
          left: -200 + driftX,
          background: `radial-gradient(circle, rgba(238, 110, 87, ${emberOpacity}) 0%, rgba(238, 110, 87, 0.06) 45%, transparent 72%)`,
          filter: "blur(30px)",
        }}
      />

      {/* Peach secondary light */}
      <div
        style={{
          position: "absolute",
          width: 950,
          height: 950,
          borderRadius: "50%",
          bottom: -340 - driftY,
          right: -140 - driftX,
          background: `radial-gradient(circle, rgba(246, 174, 142, ${emberOpacity * 0.8}) 0%, rgba(39, 46, 59, 0.25) 48%, transparent 72%)`,
          filter: "blur(40px)",
        }}
      />
    </AbsoluteFill>
  );
};

export const BrowserFrame: React.FC<{
  url: string;
  activeNav?: "Overview" | "Scanner" | "Vault" | "Anchor" | "Inspector" | null;
  width?: number;
  height?: number;
  rotateX?: number;
  rotateY?: number;
  scale?: number;
  translateY?: number;
  children: React.ReactNode;
}> = ({
  url,
  activeNav,
  width = 1480,
  height = 810,
  rotateX = 0,
  rotateY = 0,
  scale = 1,
  translateY = 0,
  children,
}) => {
  const navItems: Array<{ label: NonNullable<typeof activeNav>; dot: string }> = [
    { label: "Overview", dot: COLORS.ink3 },
    { label: "Scanner", dot: COLORS.coral },
    { label: "Vault", dot: COLORS.mint },
    { label: "Anchor", dot: COLORS.peach },
    { label: "Inspector", dot: COLORS.cream },
  ];

  return (
    <div
      style={{
        width,
        height,
        borderRadius: 24,
        background: "rgba(17, 19, 27, 0.94)",
        border: `1px solid ${COLORS.lineStrong}`,
        boxShadow:
          "0 44px 110px rgba(0, 0, 0, 0.68), 0 0 0 1px rgba(255, 244, 238, 0.04) inset",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        transform: `perspective(1300px) translateY(${translateY}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${scale})`,
        transformStyle: "preserve-3d",
      }}
    >
      {/* Top chrome bar */}
      <div
        style={{
          height: 54,
          padding: "0 22px",
          borderBottom: `1px solid ${COLORS.line}`,
          background: "rgba(39, 46, 59, 0.42)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#ff5f56" }} />
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#ffbd2e" }} />
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#27c93f" }} />
        </div>
        <div
          style={{
            padding: "7px 26px",
            borderRadius: 999,
            background: "rgba(11, 12, 18, 0.65)",
            border: `1px solid ${COLORS.line}`,
            fontFamily: FONTS.mono,
            fontSize: 15,
            color: COLORS.ink2,
          }}
        >
          {url}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontFamily: FONTS.mono,
            fontSize: 13,
            color: COLORS.mint,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: COLORS.mint,
              boxShadow: `0 0 10px ${COLORS.mint}`,
            }}
          />
          <span>MAINNET</span>
        </div>
      </div>

      {/* App body */}
      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
        {activeNav ? (
          <div
            style={{
              width: 245,
              borderRight: `1px solid ${COLORS.line}`,
              background: "rgba(17, 19, 27, 0.72)",
              padding: "24px 18px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              flexShrink: 0,
            }}
          >
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "4px 8px 24px",
                }}
              >
                <OvronStar size={30} glow={false} />
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 22,
                    fontWeight: 600,
                    color: COLORS.ink,
                    letterSpacing: "-0.02em",
                  }}
                >
                  Ovron
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {navItems.map((item) => {
                  const active = item.label === activeNav;
                  return (
                    <div
                      key={item.label}
                      style={{
                        padding: "12px 14px",
                        borderRadius: 11,
                        background: active ? "rgba(238, 110, 87, 0.16)" : "transparent",
                        border: `1px solid ${active ? "rgba(238, 110, 87, 0.42)" : "transparent"}`,
                        display: "flex",
                        alignItems: "center",
                        gap: 11,
                        fontFamily: FONTS.sans,
                        fontSize: 16,
                        fontWeight: active ? 600 : 500,
                        color: active ? COLORS.ink : COLORS.ink2,
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: active ? COLORS.coral : item.dot,
                        }}
                      />
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                padding: "14px 14px",
                borderRadius: 14,
                background: "rgba(39, 46, 59, 0.42)",
                border: `1px solid ${COLORS.line}`,
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  color: COLORS.ink3,
                  letterSpacing: "0.08em",
                  marginBottom: 8,
                }}
              >
                LOCAL SESSION
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontFamily: FONTS.sans,
                  fontSize: 14,
                  color: COLORS.mint,
                  fontWeight: 500,
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    background: COLORS.mint,
                  }}
                />
                <span>ML-DSA-65 active</span>
              </div>
            </div>
          </div>
        ) : null}

        <div style={{ flex: 1, minWidth: 0, position: "relative" }}>{children}</div>
      </div>
    </div>
  );
};
