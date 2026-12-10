import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const display = await readFile(join(process.cwd(), "public/fonts/big-shoulders-800.ttf"));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#111214",
          color: "#f5f5f4",
          fontFamily: "Big Shoulders",
          fontSize: 132,
        }}
      >
        M<span style={{ color: "#f97316" }}>.</span>
      </div>
    ),
    { ...size, fonts: [{ name: "Big Shoulders", data: display, style: "normal", weight: 800 }] },
  );
}
