import { useRef, useState, useEffect } from "react";
import type { CSSProperties } from "react";
import { DefaultCaret } from "./DefaultCaret";

// One shared canvas to measure text width in the input's exact font.
let _ctx: CanvasRenderingContext2D | null = null;
function mctx() {
  if (!_ctx) _ctx = document.createElement("canvas").getContext("2d");
  return _ctx!;
}

// A text input whose only caret is the breathing DefaultCaret, positioned at the
// text-insertion point. The native caret is hidden globally (index.css); this renders
// the DefaultCaret at the measured x of the cursor and follows it as you type/move.
export function CaretInput({
  value, onChange, className = "", style, wrapperClassName = "relative inline-block", wrapperStyle, ariaLabel, placeholder, onKeyDown,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  style?: CSSProperties;
  wrapperClassName?: string;
  wrapperStyle?: CSSProperties;
  ariaLabel?: string;
  placeholder?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [c, setC] = useState({ x: 0, h: 0, show: false });

  const measure = () => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement !== el) { setC(p => (p.show ? { ...p, show: false } : p)); return; }
    const cs = getComputedStyle(el);
    const ctx = mctx();
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const pos = el.selectionStart ?? el.value.length;
    const before = ctx.measureText(el.value.slice(0, pos)).width;
    const total = ctx.measureText(el.value).width;
    const padL = parseFloat(cs.paddingLeft) || 0;
    const padR = parseFloat(cs.paddingRight) || 0;
    const cw = el.clientWidth - padL - padR;
    const centered = cs.textAlign === "center" || cs.textAlign === "-webkit-center";
    const x = (centered ? padL + Math.max(0, (cw - total) / 2) + before : padL + before) - el.scrollLeft;
    const h = parseFloat(cs.fontSize) * 1.15;
    setC(p => (p.show && Math.abs(p.x - x) < 0.5 && p.h === h) ? p : { x, h, show: true });
  };

  useEffect(() => { measure(); }, [value]);

  return (
    <span className={wrapperClassName} style={wrapperStyle}>
      <input
        ref={ref}
        value={value}
        onChange={e => onChange(e.target.value)}
        onSelect={measure}
        onKeyDown={onKeyDown}
        onKeyUp={measure}
        onClick={measure}
        onFocus={measure}
        onBlur={measure}
        onScroll={measure}
        aria-label={ariaLabel}
        placeholder={placeholder}
        className={className}
        style={style}
      />
      {c.show && (
        <span className="pointer-events-none absolute z-20" style={{ left: c.x, top: "50%", transform: "translateY(-50%)" }}>
          <DefaultCaret height={`${c.h}px`} />
        </span>
      )}
    </span>
  );
}
