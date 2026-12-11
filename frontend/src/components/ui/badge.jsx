import * as React from "react";
import { cn } from "../../lib/utils";

const Badge = React.forwardRef(
  ({ className, tone = "neutral", ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        {
          neutral: "bg-transparent text-ink-secondary border border-line",
          success: "bg-success-soft text-success border border-success/30",
          warning: "bg-warning-soft text-warning border border-warning/30",
          danger: "bg-danger-soft text-danger border border-danger/30",
          info: "bg-info-soft text-info border border-info/30",
          accent: "bg-accent-soft text-accent border border-accent/30",
        }[tone],
        className,
      )}
      {...props}
    />
  ),
);
Badge.displayName = "Badge";

export { Badge };
