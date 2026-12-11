import * as React from "react";
import { cn } from "../../lib/utils";

/**
 * Switch ringan berbasis tombol native agar tidak menambah dependensi.
 */
const Switch = React.forwardRef(
  (
    { checked = false, onCheckedChange, disabled = false, className, ...props },
    ref,
  ) => (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "border-success/40 bg-success/30" : "border-line bg-raised",
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          "h-3.5 w-3.5 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-[18px]" : "translate-x-[3px]",
        )}
        aria-hidden="true"
      />
    </button>
  ),
);
Switch.displayName = "Switch";

export default Switch;
