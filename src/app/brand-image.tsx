import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/** Size of the shared link preview (Open Graph and X cards). */
export const BRAND_IMAGE_SIZE = { width: 1200, height: 630 };

/** The Maqady link preview: the wordmark with its orange dot on the cinema-dark background. */
export async function brandImage(): Promise<ImageResponse> {
  const [display, body] = await Promise.all([
    readFile(join(process.cwd(), "public/fonts/big-shoulders-800.ttf")),
    readFile(join(process.cwd(), "public/fonts/instrument-sans-500.ttf")),
  ]);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #17110d 0%, #111214 55%, #2a1405 100%)",
          color: "#f5f5f4",
          fontFamily: "Instrument Sans",
        }}
      >
        <div style={{ display: "flex", fontSize: 26, letterSpacing: 8, color: "#fb923c" }}>
          CAIRO · GIZA · CINEMAS
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "flex-end", fontFamily: "Big Shoulders", fontSize: 220, lineHeight: 0.9, letterSpacing: 6 }}>
            MAQADY
            <span style={{ color: "#f97316" }}>.</span>
          </div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 40, color: "#d6d3d1" }}>
            Find a movie, pick your seats, book in seconds.
          </div>
        </div>
        <div style={{ display: "flex", height: 10, width: 220, background: "#f97316" }} />
      </div>
    ),
    {
      ...BRAND_IMAGE_SIZE,
      fonts: [
        { name: "Big Shoulders", data: display, style: "normal", weight: 800 },
        { name: "Instrument Sans", data: body, style: "normal", weight: 500 },
      ],
    },
  );
}
