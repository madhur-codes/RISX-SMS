import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#090B10",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            width: "116px",
            height: "116px",
            borderRadius: "28px",
            border: "10px solid #4F83FF",
            backgroundColor: "#111622",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "66px",
            fontWeight: 700,
            color: "#F0F4F8",
          }}
        >
          R
        </div>
      </div>
    ),
    { ...size }
  );
}
