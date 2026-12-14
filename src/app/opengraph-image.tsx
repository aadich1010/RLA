import { ImageResponse } from "next/og";

export const alt =
  "Rehmat Law Associates — Advocates & Corporate Legal Consultants in Lahore, Pakistan";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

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
          padding: "56px 68px",
          background:
            "linear-gradient(135deg, #0A1128 0%, #0F172A 60%, #162242 100%)",
          color: "#FAF9F6",
          fontFamily: "Georgia, serif",
          border: "8px solid #0A1128",
          boxSizing: "border-box",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid rgba(197, 160, 89, 0.35)",
            paddingBottom: "28px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <div
              style={{
                width: "68px",
                height: "68px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "6px",
                border: "2px solid #C5A059",
                background: "#0F172A",
              }}
            >
              <svg
                width="38"
                height="38"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#C5A059"
                strokeWidth="1.8"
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
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "28px",
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "#FAF9F6",
                }}
              >
                Rehmat Law Associates
              </span>
              <span
                style={{
                  fontSize: "14px",
                  letterSpacing: "0.24em",
                  textTransform: "uppercase",
                  color: "#C5A059",
                  marginTop: "6px",
                  fontFamily: "sans-serif",
                }}
              >
                Advocates &amp; Corporate Legal Consultants
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 18px",
              borderRadius: "4px",
              border: "1px solid rgba(197, 160, 89, 0.5)",
              background: "rgba(197, 160, 89, 0.12)",
              color: "#C5A059",
              fontSize: "14px",
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              fontFamily: "sans-serif",
            }}
          >
            Lahore • Pakistan
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            marginTop: "24px",
          }}
        >
          <span
            style={{
              fontSize: "52px",
              fontWeight: 600,
              lineHeight: 1.15,
              color: "#FAF9F6",
              maxWidth: "960px",
            }}
          >
            Strategic Legal Counsel. Unwavering Commitment to Justice.
          </span>
          <span
            style={{
              fontSize: "22px",
              lineHeight: 1.45,
              color: "rgba(250, 249, 246, 0.78)",
              maxWidth: "900px",
              fontFamily: "sans-serif",
            }}
          >
            Constitutional Litigation • Corporate &amp; Commercial Advisory •
            Civil &amp; Property Disputes • Taxation • Live Case Tracking
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(197, 160, 89, 0.35)",
            paddingTop: "22px",
            fontSize: "15px",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#C5A059",
            fontFamily: "sans-serif",
          }}
        >
          <span>Lahore High Court</span>
          <span>•</span>
          <span>Supreme Court of Pakistan</span>
          <span>•</span>
          <span>District &amp; Sessions Courts</span>
          <span>•</span>
          <span>FBR / ATIR / SECP</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
