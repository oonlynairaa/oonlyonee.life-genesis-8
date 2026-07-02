import { motion } from "framer-motion";

// The one and only caret used across the app: a purple accent bar that breathes.
// Native text carets are hidden globally (see index.css); render this wherever a
// caret should appear. `height` scales it to the surrounding text.
export function DefaultCaret({ className = "", height = "1em", width = "0.11em" }: { className?: string; height?: string; width?: string }) {
  return (
    <motion.span
      aria-hidden
      className={`inline-block rounded-full bg-primary align-middle ${className}`}
      style={{ height, width }}
      animate={{ opacity: [0.25, 1, 0.25] }}
      transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}
