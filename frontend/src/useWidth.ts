import { useCallback, useEffect, useState } from "react";

// Measures an element's width, so an SVG chart can draw at real pixel size.
// A chart drawn at a fixed width and shrunk to fit a phone shrinks its text too; this keeps text readable.
// It uses a callback ref, so it also works for charts that appear after their data loads.
export function useWidth<T extends HTMLElement>(fallback = 640) {
  const [element, setElement] = useState<T | null>(null);
  const [width, setWidth] = useState(fallback);
  const ref = useCallback((el: T | null) => setElement(el), []);

  useEffect(() => {
    if (!element || typeof ResizeObserver === "undefined") return; // very old browsers and test runs keep the fallback
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width) || fallback));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, fallback]);

  return [ref, width] as const;
}
