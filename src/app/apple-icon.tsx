import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0A1128",
          borderRadius: 28,
          border: "6px solid #C5A059",
        }}
      >
        <svg
          width="96"
          height="96"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#C5A059"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3v18" />
          <path d="M5 7h14" />
          <path d="M7 7l-3 7h6l-3-7z" />
          <path d="M17 7l-3 7h6l-3-7z" />
          <path d="M8 21h8" />
        </svg>
        <div
          style={{
            marginTop: 8,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: "0.22em",
            color: "#FAF9F6",
            fontFamily: "Georgia, serif",
          }}
        >
          RLA
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
