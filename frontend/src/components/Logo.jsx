import { Link } from "react-router-dom";
import { cn } from "../lib/utils";

/**
 * Logo Rental Karsa memakai aset yang sama dengan Navbar pelanggan agar
 * identitas visual konsisten. Ukuran menyesuaikan konteks (sidebar penuh,
 * sidebar ciut, atau header halaman).
 *
 * `variant="sidebar"` memakai mark putih khusus latar gelap dashboard admin;
 * `variant="default"` memakai logo berwarna untuk halaman publik.
 */
export default function Logo({ to = "/", className, imgClassName, compact = false, variant = "default" }) {
  const isSidebar = variant === "sidebar";
  return (
    <Link
      to={to}
      aria-label="Beranda Rental Karsa"
      className={cn("inline-flex items-center shrink-0", className)}
    >
      <img
        src={
          isSidebar
            ? "/images/logo/rental-karsa-logo-sidebar.png"
            : "/images/logo/rental-karsa-logo.png"
        }
        alt="Rental Karsa"
        className={cn(
          "w-auto object-contain",
          isSidebar ? (compact ? "h-8" : "h-10") : compact ? "h-5" : "h-11",
          imgClassName,
        )}
      />
    </Link>
  );
}
