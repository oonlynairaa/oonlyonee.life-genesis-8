import { useRef, useState, useEffect } from "react";
import type { CSSProperties } from "react";
import { DefaultCaret } from "./DefaultCaret";

// Styles that must match between the textarea and the hidden mirror so the mirror's text
// wraps and lays out identically — letting us read the caret's exact x/y from a marker span.
const COPY = [
  "boxSizing", "width", "height",
  "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
  "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth",
  "fontFamily", "fontSize", "fontWeight", "fontStyle", "fontVariant",
  "letterSpacing", "lineHeight", "textAlign", "textIndent", "textTransform",
  "wordSpacing", "tabSize",
] as const;

// A multi-line <textarea> whose ONLY caret is the breathing DefaultCaret — the one caret used
// across the whole app (native carets are hidden globally in index.css). A hidden mirror div
// replicates the textarea's text layout; a marker span at the cursor gives its exact x/y, and
// the DefaultCaret is drawn there and follows as you type, move, wrap or scroll.
export function CaretTextarea({
  value, onChange, className = "", style, placeholder, ariaLabel, spellCheck = false, autoFocus = false,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  style?: CSSProperties;
  placeholder?: string;
  ariaLabel?: string;
  spellCheck?: boolean;
  autoFocus?: boolean;
}) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const [c, setC] = useState({ x: 0, y: 0, h: 0, show: false });

  const measure = () => {
    const el = ta.current, m = mirror.current;
    if (!el || !m) return;
    if (document.activeElement !== el) { setC(p => (p.show ? { ...p, show: false } : p)); return; }
    const cs = getComputedStyle(el);
    for (const k of COPY) (m.style as unknown as Record<string, string>)[k] = cs[k as keyof CSSStyleDeclaration] as string;
    m.style.whiteSpace = "pre-wrap";
    m.style.wordWrap = "break-word";
    m.style.overflowWrap = "break-word";
    m.style.overflow = "hidden";
    const pos = el.selectionStart ?? el.value.length;
    m.textContent = el.value.slice(0, pos);
    const marker = document.createElement("span");
    marker.textContent = el.value.slice(pos) || ".";   // give the marker a glyph so it has a box
    m.appendChild(marker);
    const x = marker.offsetLeft - el.scrollLeft;
    const y = marker.offsetTop - el.scrollTop;
    m.removeChild(marker);
    const h = (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3);
    setC(p => (p.show && Math.abs(p.x - x) < 0.5 && Math.abs(p.y - y) < 0.5 && p.h === h) ? p : { x, y, h, show: true });
  };

  // remeasure after every render (value / selection state changes) — the guard above keeps it stable
  useEffect(() => { measure(); });

  return (
    <span className="relative block">
      <textarea
        ref={ta}
        value={value}
        onChange={e => onChange(e.target.value)}
        onSelect={measure} onKeyUp={measure} onClick={measure} onFocus={measure} onBlur={measure} onScroll={measure}
        placeholder={placeholder}
        aria-label={ariaLabel}
        spellCheck={spellCheck}
        autoFocus={autoFocus}
        className={className}
        style={style}
      />
      {/* hidden mirror used only to measure the caret position */}
      <div ref={mirror} aria-hidden className="pointer-events-none absolute top-0 left-0 invisible" style={{ zIndex: -1 }} />
      {c.show && (
        <span className="pointer-events-none absolute z-20" style={{ left: c.x, top: c.y }}>
          <DefaultCaret height={`${c.h}px`} />
        </span>
      )}
    </span>
  );
}
