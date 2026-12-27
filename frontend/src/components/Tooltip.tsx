import { useState, type ReactNode } from "react";

// A small hover label for charts. It only adds detail: every value is also in the text or the data table.
export function useTooltip() {
  const [tip, setTip] = useState<{ x: number; y: number; content: ReactNode } | null>(null);

  function show(event: React.MouseEvent, content: ReactNode) {
    const box = (event.currentTarget as HTMLElement).closest(".has-tooltip")?.getBoundingClientRect();
    if (!box) return;
    setTip({ x: event.clientX - box.left, y: event.clientY - box.top, content });
  }

  const element = tip && (
    <div className="tooltip" style={{ left: tip.x, top: tip.y }} aria-hidden="true">
      {tip.content}
    </div>
  );
  return { show, hide: () => setTip(null), element };
}
