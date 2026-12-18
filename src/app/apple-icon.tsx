import { ImageResponse } from "next/og";

// Home screen icon for iPhone and iPad: the design of ./icon.svg on a full square
// (iOS rounds the corners itself).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#2D5016" }}>
        <svg width="180" height="180" viewBox="0 0 48 48">
          <path d="M8 38L20 18L26 27L31 21L41 38Z" fill="#FAFAF8" />
          <circle cx="32" cy="13" r="4" fill="#C9A961" />
        </svg>
      </div>
    ),
    size,
  );
}
