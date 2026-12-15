import React from "react";
import { staticFile } from "remotion";

export const COLORS = {
  bg: "#0b0c12",
  bg2: "#11131b",
  slate: "#272e3b",
  slateGlass: "rgba(39, 46, 59, 0.56)",
  ink: "#fff4ee",
  ink2: "rgba(255, 236, 226, 0.78)",
  ink3: "rgba(255, 226, 212, 0.62)",
  ember: "#f42826",
  coral: "#ee6e57",
  coralDeep: "#e05f4f",
  peach: "#f6ae8e",
  cream: "#fecda5",
  mint: "#cee0ba",
  mint2: "#dbebc2",
  line: "rgba(255, 200, 180, 0.16)",
  lineStrong: "rgba(255, 200, 180, 0.28)",
} as const;

export const FONTS = {
  sans: '"GeistPromo", system-ui, -apple-system, sans-serif',
  mono: '"GeistMonoPromo", ui-monospace, SFMono-Regular, monospace',
  serif: '"InstrumentSerifPromo", Georgia, serif',
} as const;

export const PromoFontsStyle: React.FC = () => (
  <style>
    {`
      @font-face {
        font-family: "GeistPromo";
        src: url("${staticFile("fonts/geist-latin-wght-normal.woff2")}") format("woff2");
        font-weight: 100 900;
        font-style: normal;
        font-display: block;
      }
      @font-face {
        font-family: "GeistMonoPromo";
        src: url("${staticFile("fonts/geist-mono-latin-wght-normal.woff2")}") format("woff2");
        font-weight: 100 900;
        font-style: normal;
        font-display: block;
      }
      @font-face {
        font-family: "InstrumentSerifPromo";
        src: url("${staticFile("fonts/instrument-serif-latin-400-italic.woff2")}") format("woff2");
        font-weight: 400;
        font-style: italic;
        font-display: block;
      }
      * {
        box-sizing: border-box;
      }
    `}
  </style>
);

export const OvronStar: React.FC<{
  size?: number;
  split?: number;
  glow?: boolean;
}> = ({ size = 84, split = 0, glow = true }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    style={{
      filter: glow
        ? "drop-shadow(0 0 28px rgba(238, 110, 87, 0.42))"
        : undefined,
      overflow: "visible",
    }}
  >
    <defs>
      <clipPath id="ov-promo-left">
        <rect x="0" y="0" width="50" height="100" />
      </clipPath>
      <clipPath id="ov-promo-upper-left">
        <rect x="0" y="0" width="50" height="50" />
      </clipPath>
      <clipPath id="ov-promo-right">
        <rect x="50" y="0" width="50" height="100" />
      </clipPath>
    </defs>
    <g transform={`translate(${-split}, 0)`}>
      <g clipPath="url(#ov-promo-left)">
        <path
          d="M50 4 L66.8 33.6 L95 50 L66.8 66.4 L50 96 L33.2 66.4 L5 50 L33.2 33.6 Z M50 28 Q51.5 48.5 72 50 Q51.5 51.5 50 72 Q48.5 51.5 28 50 Q48.5 48.5 50 28 Z"
          fill={COLORS.coral}
          fillRule="evenodd"
        />
      </g>
      <g clipPath="url(#ov-promo-upper-left)">
        <path
          d="M50 4 L66.8 33.6 L95 50 L66.8 66.4 L50 96 L33.2 66.4 L5 50 L33.2 33.6 Z M50 28 Q51.5 48.5 72 50 Q51.5 51.5 50 72 Q48.5 51.5 28 50 Q48.5 48.5 50 28 Z"
          fill={COLORS.coralDeep}
          fillRule="evenodd"
        />
      </g>
    </g>
    <g transform={`translate(${split}, 0)`} clipPath="url(#ov-promo-right)">
      <path
        d="M50 4 L66.8 33.6 L95 50 L66.8 66.4 L50 96 L33.2 66.4 L5 50 L33.2 33.6 Z M50 28 Q51.5 48.5 72 50 Q51.5 51.5 50 72 Q48.5 51.5 28 50 Q48.5 48.5 50 28 Z"
        fill={COLORS.peach}
        fillRule="evenodd"
      />
    </g>
    <circle cx="77" cy="22.5" r="5.8" fill={COLORS.mint} />
  </svg>
);
