import { Badge } from "./badge";
import { cn } from "../../lib/utils";
import { getStatusEntry } from "../../lib/status-dictionary";

/**
 * Satu tampilan status: pil bergaris, latar tipis, teks berwarna.
 * size "sm" untuk tabel, "md" untuk kartu.
 */
export default function StatusBadge({
  kind,
  status,
  label,
  tone,
  size = "sm",
  className,
  ...props
}) {
  const entry = getStatusEntry(kind, status) || {};

  return (
    <Badge
      tone={tone || entry.tone || "neutral"}
      className={cn(
        "shrink-0",
        size === "md" ? "px-3 py-1 text-[13px]" : "text-xs",
        className,
      )}
      {...props}
    >
      {label || entry.label || status || "-"}
    </Badge>
  );
}
