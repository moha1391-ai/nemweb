import { useEffect, useRef, useState, type ReactNode } from "react";

/*
 * Shows a full desktop-width page (1280px) shrunk to fit its container, so thumbnails
 * use the real desktop layout instead of the mobile one.
 *
 * A whole page per thumbnail is heavy: a list of them (the guide's designs) made phones run
 * out of memory and the browser give up on the page. So a preview is only drawn while it is
 * on or near the screen, and only its visible top part is kept.
 */
export function ScaledPreview({
  children,
  width = 1280,
  height = 1000,
  className = "",
}: {
  children: ReactNode;
  width?: number;
  height?: number;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setScale(e.contentRect.width / width));
    ro.observe(el);
    // Without IntersectionObserver (old browsers, tests) everything is drawn as before.
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return () => ro.disconnect();
    }
    const io = new IntersectionObserver(([e]) => e && setNear(e.isIntersecting), { rootMargin: "800px 0px" });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [width]);
  return (
    <div
      ref={box}
      className={`relative w-full overflow-hidden ${className}`}
      style={{ aspectRatio: `${width}/${height}` }}
      aria-hidden="true"
    >
      {near ? (
        <div
          className="pointer-events-none absolute left-0 top-0 origin-top-left overflow-hidden"
          style={{ width, height, transform: `scale(${scale})` }}
        >
          {children}
        </div>
      ) : (
        <div className="absolute inset-0 animate-pulse bg-secondary" />
      )}
    </div>
  );
}
