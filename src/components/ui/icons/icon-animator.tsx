"use client";

import { useEffect } from "react";
import { freezeIcon } from "./animated-icon";

const HOST = 'a,button,[role="tab"],[role="radio"],[role="checkbox"],[role="switch"],[role="menuitem"],label,summary';
const ICON = "svg[data-maqady-icon]";
const PLAY_MS = 1700;
const busy = new WeakSet<SVGSVGElement>();

function play(svg: SVGSVGElement, force = false) {
  if (busy.has(svg) && !force) return;
  busy.add(svg);
  try {
    svg.setCurrentTime(0);
    svg.unpauseAnimations();
  } catch {
    busy.delete(svg);
    return;
  }
  setTimeout(() => {
    freezeIcon(svg);
    busy.delete(svg);
  }, PLAY_MS);
}

function iconsFor(target: EventTarget | null): SVGSVGElement[] {
  if (!(target instanceof Element)) return [];
  const host = target.closest(HOST);
  if (host) return Array.from(host.querySelectorAll<SVGSVGElement>(ICON)).slice(0, 2);
  const own = target.closest<SVGSVGElement>(ICON);
  return own ? [own] : [];
}

/**
 * The design system's icon motion: an animated icon sits still until the control it belongs
 * to is hovered, focused or tapped, then plays once. Mounted once in the root layout.
 * Honours prefers-reduced-motion.
 */
export function IconAnimator() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    function onOver(event: PointerEvent) {
      if (reduce.matches) return;
      const icons = iconsFor(event.target);
      if (icons.length === 0) return;
      const host = (event.target as Element).closest(HOST) ?? (event.target as Element);
      if (event.relatedTarget instanceof Node && host.contains(event.relatedTarget)) return;
      icons.forEach((icon) => play(icon));
    }
    function onFocus(event: FocusEvent) {
      if (reduce.matches) return;
      iconsFor(event.target).slice(0, 1).forEach((icon) => play(icon));
    }
    function onDown(event: PointerEvent) {
      if (reduce.matches) return;
      iconsFor(event.target).slice(0, 1).forEach((icon) => play(icon, true));
    }
    document.addEventListener("pointerover", onOver, true);
    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("pointerdown", onDown, true);
    return () => {
      document.removeEventListener("pointerover", onOver, true);
      document.removeEventListener("focusin", onFocus, true);
      document.removeEventListener("pointerdown", onDown, true);
    };
  }, []);
  return null;
}
