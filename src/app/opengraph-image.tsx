import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "StudyStreak Tracker — Grow your streak like code";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CELLS = [
  "#ebedf0", "#c9f2d4", "#9be9a8", "#6bd685", "#40c463", "#2da44e", "#228b3e", "#1b7031", "#14532d", "#2da44e",
  "#9be9a8", "#40c463", "#2da44e", "#1b7031", "#14532d", "#6bd685", "#ebedf0", "#40c463", "#2da44e", "#14532d",
  "#40c463", "#2da44e", "#14532d", "#9be9a8", "#6bd685", "#2da44e", "#1b7031", "#14532d", "#40c463", "#2da44e",
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#fafafa",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                width: "36px",
                height: "36px",
                padding: "4px",
                gap: "4px",
                backgroundColor: "#ffffff",
                border: "2px solid #d8dee4",
                borderRadius: "6px",
              }}
            >
              <div style={{ width: "10px", height: "10px", backgroundColor: "#9be9a8", borderRadius: "2px" }} />
              <div style={{ width: "10px", height: "10px", backgroundColor: "#40c463", borderRadius: "2px" }} />
              <div style={{ width: "10px", height: "10px", backgroundColor: "#30a14e", borderRadius: "2px" }} />
              <div style={{ width: "10px", height: "10px", backgroundColor: "#14532d", borderRadius: "2px" }} />
            </div>
            <span style={{ fontSize: "28px", fontWeight: 700, color: "#171717", letterSpacing: "-0.03em" }}>
              studystreak
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 16px",
              backgroundColor: "#ffffff",
              border: "1.5px solid #d8dee4",
              borderRadius: "6px",
              fontSize: "18px",
              color: "#525252",
            }}
          >
            <div style={{ width: "10px", height: "10px", borderRadius: "2px", backgroundColor: "#2da44e" }} />
            <span>AI voice · weighted grid · living plants</span>
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 700,
              color: "#171717",
              lineHeight: 1.06,
              letterSpacing: "-0.035em",
            }}
          >
            Log your day.
          </div>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 700,
              color: "#2da44e",
              lineHeight: 1.06,
              letterSpacing: "-0.035em",
            }}
          >
            Grow your streak.
          </div>
        </div>

        {/* Bottom Contribution Wall Preview */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "14px",
            backgroundColor: "#ffffff",
            border: "1.5px solid #d8dee4",
            borderRadius: "10px",
            padding: "24px",
          }}
        >
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {CELLS.map((bg, i) => (
              <div
                key={i}
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "4px",
                  backgroundColor: bg,
                  border: "1px solid rgba(27,31,35,0.08)",
                }}
              />
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "16px", color: "#737373" }}>
            <span>Study · Work · Fitness · Personal</span>
            <span>studystreak-tracker-mauve.vercel.app</span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
