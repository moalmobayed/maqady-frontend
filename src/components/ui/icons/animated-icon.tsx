"use client";

import { forwardRef, useEffect, useId, useImperativeHandle, useMemo, useRef } from "react";
import type { LucideIcon, LucideProps } from "lucide-react";
import { LINE_MD } from "./line-md-data";

/** Jumps an icon's animation to its end and holds it there: the icon sits still, fully drawn. */
export function freezeIcon(svg: SVGSVGElement): void {
  try {
    svg.pauseAnimations();
    svg.setCurrentTime(60);
  } catch {
    // Browsers without SMIL just show the drawn icon.
  }
}

/**
 * Makes a lucide-compatible icon component that draws the named line-md icon. It renders
 * still; IconAnimator plays it once when its control is hovered, focused or tapped.
 */
export function animated(name: string, Fallback: LucideIcon, displayName: string): LucideIcon {
  const body = LINE_MD[name];
  if (!body) return Fallback;

  const Icon = forwardRef<SVGSVGElement, LucideProps>(function AnimatedIcon(
    // `strokeWidth`, `absoluteStrokeWidth` and `color` are lucide props the line-md drawings set themselves.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    { size = 24, className, strokeWidth, absoluteStrokeWidth, color, children, ...rest },
    forwardedRef,
  ) {
    const ref = useRef<SVGSVGElement>(null);
    useImperativeHandle(forwardedRef, () => ref.current as SVGSVGElement);
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
    // Masks and gradients carry ids: make them unique per icon on the page.
    const html = useMemo(
      () =>
        body
          .replace(/id="([^"]+)"/g, (_, id: string) => `id="${id}-${uid}"`)
          .replace(/url\(#([^)]+)\)/g, (_, id: string) => `url(#${id}-${uid})`),
      [uid],
    );

    useEffect(() => {
      if (ref.current) freezeIcon(ref.current);
    }, [html]);

    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        data-maqady-icon={name}
        className={["lucide", className].filter(Boolean).join(" ")}
        {...rest}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  });
  Icon.displayName = displayName;
  return Icon as LucideIcon;
}
