import { ImageResponse } from "next/og";

export const size = { width: 192, height: 192 };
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
          backgroundColor: "#090B10",
          borderRadius: "44px",
          border: "6px solid #222A3A",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        <div
          style={{
            width: "118px",
            height: "118px",
            borderRadius: "28px",
            border: "10px solid #4F83FF",
            backgroundColor: "#111622",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "68px",
            fontWeight: 700,
            color: "#F0F4F8",
          }}
        >
          R
        </div>
        <div
          style={{
            position: "absolute",
            top: "24px",
            right: "24px",
            width: "24px",
            height: "24px",
            borderRadius: "999px",
            backgroundColor: "#22C55E",
            border: "4px solid #090B10",
          }}
        />
      </div>
    ),
    { ...size }
  );
}
