import { ImageResponse } from "next/og";

export const alt = "RISX-SMS — Instant Virtual Numbers & SMS OTPs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#090B10",
          color: "#F0F4F8",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "14px",
                border: "3px solid #4F83FF",
                backgroundColor: "#111622",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 600,
                color: "#4F83FF",
              }}
            >
              R
            </div>
            <span style={{ fontSize: "28px", fontWeight: 600, letterSpacing: "-0.02em" }}>
              RISX-SMS
            </span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "10px 18px",
              borderRadius: "999px",
              border: "1px solid #222A3A",
              backgroundColor: "#111622",
              fontSize: "18px",
              color: "#9AA5B8",
            }}
          >
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "999px",
                backgroundColor: "#22C55E",
              }}
            />
            180+ Countries · 2,900+ Apps
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "900px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 600,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            Virtual phone numbers for instant SMS OTPs
          </div>
          <div
            style={{
              fontSize: "26px",
              lineHeight: 1.4,
              color: "#9AA5B8",
            }}
          >
            Real SIM routing, Telegram bot alerts, developer API, and automatic full refunds when
            no SMS arrives.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "24px",
            borderTop: "1px solid #1C2332",
            paddingTop: "28px",
            fontSize: "20px",
            color: "#9AA5B8",
          }}
        >
          <span style={{ color: "#4F83FF", fontWeight: 600 }}>risxsms.vercel.app</span>
          <span>•</span>
          <span>WhatsApp, Telegram, Google, Instagram &amp; more</span>
          <span>•</span>
          <span>UPI &amp; Crypto top-ups</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
