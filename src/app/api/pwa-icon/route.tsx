import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

export function GET(req: NextRequest) {
  const raw = Number(req.nextUrl.searchParams.get("size") || "512");
  const size = raw === 192 ? 192 : 512;
  const iconSize = Math.round(size * 0.62);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#ffffff",
        }}
      >
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M20.5 3.5 C12.2 3.5 6.2 8.4 5.6 16.2 C13.4 16.2 20.5 11.6 20.5 3.5 Z"
            fill="#2da44e"
            stroke="#14532d"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M4 20.5 C7.6 15.8 12.2 11.4 17.4 7.2"
            stroke="#14532d"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M10.5 13.8 L10 9.6 M14 10.6 L13.7 7.4"
            stroke="#14532d"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.65"
          />
        </svg>
      </div>
    ),
    { width: size, height: size }
  );
}
