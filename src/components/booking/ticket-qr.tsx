"use client";

import { create } from "qrcode";

/**
 * The ticket's QR code, drawn as an SVG from the signed payload the API issued
 * (`MQ1.<reference>.<version>.<signature>`); the gate scanner reads exactly this text.
 */
export function TicketQr({ payload, label, className }: { payload: string; label: string; className?: string }) {
  const matrix = create(payload, { errorCorrectionLevel: "M" }).modules;
  const size = matrix.size;
  let path = "";
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      if (matrix.get(row, column)) path += `M${column} ${row}h1v1h-1z`;
    }
  }
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`-2 -2 ${size + 4} ${size + 4}`}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect x={-2} y={-2} width={size + 4} height={size + 4} fill="#FFFFFF" />
      <path d={path} fill="#0D0B0A" />
    </svg>
  );
}
