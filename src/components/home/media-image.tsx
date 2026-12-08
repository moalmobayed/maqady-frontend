"use client";

import { useState } from "react";
import type { ImageAsset } from "@/lib/home/types";

type MediaImageProps = {
  image?: ImageAsset | null;
  src?: string | null;
  alt: string;
  className: string;
  preferredVariant?: string;
  fallbackLabel?: string;
  decorative?: boolean;
  fit?: "cover" | "contain";
  priority?: boolean;
};

function getImageSource(
  image: ImageAsset | null | undefined,
  preferredVariant: string,
): string | null {
  if (!image) return null;

  const variant =
    image.variants.find((item) => item.name === preferredVariant) ??
    image.variants[image.variants.length - 1];
  if (!variant) return null;

  return getRemoteImageSource(variant.url);
}

function getRemoteImageSource(source: string | null | undefined): string | null {
  if (!source) return null;

  try {
    const url = new URL(source);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function MediaImage({
  image,
  src,
  alt,
  className,
  preferredVariant = "medium",
  fallbackLabel = "Image unavailable",
  decorative = false,
  fit = "cover",
  priority = false,
}: MediaImageProps) {
  const source =
    getRemoteImageSource(src) ?? getImageSource(image, preferredVariant);
  const [failedSource, setFailedSource] = useState<string | null>(null);

  return (
    <div
      className={`relative isolate overflow-hidden bg-surface-elevated [container-type:inline-size] ${className}`}
    >
      {source && failedSource !== source ? (
        <>
          {/* The API image CDN is not yet fixed, so remotePatterns cannot be narrowly configured. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={source}
            alt={decorative ? "" : alt}
            aria-hidden={decorative}
            className={`absolute inset-0 h-full w-full object-${fit}`}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            onError={() => setFailedSource(source)}
          />
        </>
      ) : (
        <div
          role={decorative ? undefined : "img"}
          aria-label={decorative ? undefined : alt || fallbackLabel}
          aria-hidden={decorative}
          className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-surface-elevated via-muted to-background px-2 text-center"
        >
          <span
            aria-hidden="true"
            className="font-cinema-display whitespace-nowrap text-[clamp(0.625rem,14cqw,2rem)] font-semibold uppercase tracking-[0.12em] text-white"
          >
            MAQADY<span className="text-primary">.</span>
          </span>
        </div>
      )}
    </div>
  );
}
