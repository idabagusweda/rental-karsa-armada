import { cn } from "../../lib/utils";

function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn("animate-pulse rounded-lg bg-raised", className)}
      {...props}
    />
  );
}

export { Skeleton };
