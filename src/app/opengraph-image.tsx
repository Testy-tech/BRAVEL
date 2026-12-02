import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";

export const alt = `${siteConfig.name}: ${siteConfig.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#151515";
const PAPER = "#f6f5f1";

/** Social card (Open Graph + Twitter). Rendered at build time with the brand fonts. */
export default async function OpengraphImage() {
  const fonts = join(process.cwd(), "public/fonts");
  const [halMatex, protoMono] = await Promise.all([
    readFile(join(fonts, "HALMatex-Regular.ttf")),
    readFile(join(fonts, "ProtoMono-Medium.ttf")),
  ]);

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: PAPER, color: INK, fontFamily: "HAL" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: "56px 64px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <svg width="52" height="52" viewBox="0 0 32 32">
              <circle cx="16" cy="16" r="13.25" fill="none" stroke={INK} strokeWidth="3.5" />
              <path d="M8.5 13.5h15M16 9.5v13" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
              <path d="M8.5 13.5 6.75 18.5h3.5L8.5 13.5ZM23.5 13.5l-1.75 5h3.5l-1.75-5Z" fill={INK} />
            </svg>
            <span style={{ fontSize: 44, letterSpacing: -1.5 }}>{siteConfig.name}</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: "Proto", fontSize: 20, letterSpacing: 3, color: "#555" }}>
              NIGERIA · LAGOS STATE
            </span>
            <span style={{ fontSize: 84, lineHeight: 1, letterSpacing: -4, marginTop: 20 }}>Ask the law anything.</span>
            <span style={{ fontSize: 84, lineHeight: 1, letterSpacing: -4 }}>Meet the lawyer</span>
            <span style={{ fontSize: 84, lineHeight: 1, letterSpacing: -4 }}>who knows it.</span>
          </div>

          <span style={{ fontFamily: "Proto", fontSize: 18, letterSpacing: 2.5, color: "#555" }}>
            STATUTES · JUDGMENTS · VERIFIED LAWYERS
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", width: 300, borderLeft: `2px solid ${INK}` }}>
          <div style={{ display: "flex", height: 210, background: "#d4f25a", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontFamily: "Proto", fontSize: 120 }}>§</span>
          </div>
          <div style={{ display: "flex", height: 210, background: "#2a35ff", alignItems: "center", justifyContent: "center" }}>
            <svg width="110" height="110" viewBox="0 0 24 24" fill="none" stroke={PAPER} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20V4.5M5 11.5l7-7 7 7" />
            </svg>
          </div>
          <div style={{ display: "flex", flex: 1 }}>
            <div style={{ display: "flex", flex: 1, background: "#ff5b3a" }} />
            <div style={{ display: "flex", flex: 1, background: "#b9a8f4" }} />
            <div style={{ display: "flex", flex: 1, background: "#1f2b6b" }} />
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "HAL", data: halMatex, weight: 500, style: "normal" },
        { name: "Proto", data: protoMono, weight: 500, style: "normal" },
      ],
    },
  );
}
