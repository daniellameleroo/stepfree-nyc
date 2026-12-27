import { useEffect, useState } from "react";

type TextSize = "default" | "large" | "larger";
const SIZES: { value: TextSize; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "large", label: "Large" },
  { value: "larger", label: "Larger" },
];

// Settings are saved in this browser, so people don't have to set them on every visit
function saved<T extends string>(key: string, fallback: T): T {
  return (localStorage.getItem(key) as T | null) ?? fallback;
}

export default function DisplaySettings() {
  const [textSize, setTextSize] = useState<TextSize>(() => saved("sf-text", "default"));
  // If the computer is already set to "increase contrast", start with high contrast on
  const [highContrast, setHighContrast] = useState(
    () => saved("sf-contrast", window.matchMedia("(prefers-contrast: more)").matches ? "high" : "normal") === "high",
  );

  // The CSS reads these attributes on <html>: html[data-text="large"], html[data-contrast="high"]
  useEffect(() => {
    document.documentElement.dataset.text = textSize;
    localStorage.setItem("sf-text", textSize);
  }, [textSize]);

  useEffect(() => {
    document.documentElement.dataset.contrast = highContrast ? "high" : "normal";
    localStorage.setItem("sf-contrast", highContrast ? "high" : "normal");
  }, [highContrast]);

  return (
    <details className="display-settings">
      <summary>Text and contrast</summary>
      <div className="display-panel">
        <fieldset>
          <legend>Text size</legend>
          {SIZES.map((s) => (
            <label key={s.value} className="choice">
              <input
                type="radio"
                name="text-size"
                value={s.value}
                checked={textSize === s.value}
                onChange={() => setTextSize(s.value)}
              />
              {s.label}
            </label>
          ))}
        </fieldset>
        <label className="choice">
          <input type="checkbox" checked={highContrast} onChange={(e) => setHighContrast(e.target.checked)} />
          High contrast
        </label>
      </div>
    </details>
  );
}
