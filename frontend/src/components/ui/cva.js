// Tiny class-variants helper (API mirip cva) tanpa dependensi tambahan
// di luar class-variance-authority.
import { cva } from "class-variance-authority";
import { cn } from "../../lib/utils";

export { cva };

export function classNames(...inputs) {
  return cn(...inputs);
}
