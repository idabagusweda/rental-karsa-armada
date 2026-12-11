import { Check } from "lucide-react";
import { cn } from "../lib/utils";

const STEPS = [
  { id: 1, label: "Keranjang" },
  { id: 2, label: "Checkout" },
  { id: 3, label: "Selesai" },
];

export default function CheckoutProgress({ active = 1 }) {
  return (
    <ol
      aria-label="Tahap pemesanan"
      className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-2 text-xs font-semibold"
    >
      {STEPS.map((step, index) => {
        const isActive = step.id === active;
        const isDone = step.id < active;

        return (
          <li
            key={step.id}
            className="flex items-center gap-2"
            aria-current={isActive ? "step" : undefined}
          >
            <span
              className={cn(
                "flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold tnum",
                isActive && "border-accent bg-accent text-black",
                isDone && "border-line-strong bg-raised text-ink",
                !isActive && !isDone && "border-line text-ink-muted",
              )}
              aria-hidden="true"
            >
              {isDone ? <Check className="h-3 w-3" strokeWidth={3} /> : step.id}
            </span>
            <span className={isActive ? "text-ink" : "text-ink-muted"}>
              {step.label}
            </span>
            {index < STEPS.length - 1 && (
              <span className="text-line-strong" aria-hidden="true">
                /
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
