import { useEffect, useRef, useState, type ReactNode } from "react";

/*
 * Shows a full desktop-width page (1280px) shrunk to fit its container, so thumbnails
 * use the real desktop layout instead of the mobile one.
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
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setScale(e.contentRect.width / width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div
      ref={box}
      className={`relative w-full overflow-hidden ${className}`}
      style={{ aspectRatio: `${width}/${height}` }}
      aria-hidden="true"
    >
      <div
        className="pointer-events-none absolute left-0 top-0 origin-top-left"
        style={{ width, transform: `scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}
