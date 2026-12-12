import { useState } from "react";
import { Menu } from "lucide-react";
import AdminSidebar from "./AdminSidebar";
import Logo from "./Logo";
import { cn } from "../lib/utils";

/*
 * Layout bersama seluruh halaman admin. Area utama fluid: sidebar satu-satunya
 * lebar tetap, konten mengisi sisa dan dibatasi 1920px agar tetap terbaca.
 */
export default function AdminLayout({ children, maxWidth = "max-w-[120rem]" }) {
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 1280,
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-bg text-ink">
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-card px-[var(--container-gutter)] lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-raised hover:text-ink"
          aria-label="Buka menu admin"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Logo compact variant="sidebar" />
      </header>

      <AdminSidebar
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
      />

      <main
        className={cn(
          "min-w-0 flex-1 pt-14 transition-[margin] duration-200 lg:pt-0",
          collapsed ? "lg:ml-[72px]" : "lg:ml-64",
        )}
      >
        <div className={cn("mx-auto w-full px-[clamp(1rem,2vw,2.5rem)] py-4 sm:py-5 md:py-8", maxWidth)}>
          {children}
        </div>
      </main>
    </div>
  );
}
