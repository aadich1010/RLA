import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0A1128",
          borderRadius: 4,
          border: "1.5px solid #C5A059",
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#C5A059"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3v18" />
          <path d="M5 7h14" />
          <path d="M7 7l-3 7h6l-3-7z" />
          <path d="M17 7l-3 7h6l-3-7z" />
          <path d="M8 21h8" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
