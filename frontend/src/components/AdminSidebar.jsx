import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Car,
  Puzzle,
  ReceiptText,
  ArrowLeftRight,
  Undo2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { cn } from "../lib/utils";
import Logo from "./Logo";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "./ui/sheet";

const navItems = [
  { path: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { path: "/admin/vehicles", label: "Kelola Armada", Icon: Car },
  { path: "/admin/handover", label: "Serah Terima", Icon: ArrowLeftRight },
  { path: "/admin/payments", label: "Verifikasi Pembayaran", Icon: ReceiptText },
  { path: "/admin/returns", label: "Pengembalian", Icon: Undo2 },
  { path: "/admin/addons", label: "Master Add-on", Icon: Puzzle },
];

function SidebarBody({ collapsed, onToggleCollapse, onNavigate }) {
  const location = useLocation();
  const { user, logout } = useAuth();

  const isActive = (path) => {
    if (path === "/admin") return location.pathname === "/admin";
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <div
        className={cn(
          "flex h-[72px] shrink-0 items-center gap-2 border-b border-line px-4",
          collapsed && "justify-center px-1",
        )}
      >
        <Logo
          compact={collapsed}
          variant={collapsed ? "sidebar" : "default"}
        />
        {!collapsed && onToggleCollapse && (
          <button
            onClick={() => onToggleCollapse(true)}
            className="ml-auto rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-raised hover:text-ink"
            title="Ciutkan sidebar"
            aria-label="Ciutkan sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>
      {collapsed && onToggleCollapse && (
        <button
          onClick={() => onToggleCollapse(false)}
          className="mx-auto mt-2 rounded-lg p-2 text-ink-muted transition-colors hover:bg-raised hover:text-ink"
          title="Perluas sidebar"
          aria-label="Perluas sidebar"
        >
          <PanelLeftOpen className="h-5 w-5" />
        </button>
      )}

      <nav
        className={cn(
          "flex-1 overflow-y-auto py-4",
          collapsed ? "px-2.5" : "px-3",
        )}
        aria-label="Navigasi Admin"
      >
        {!collapsed && (
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Menu Utama
          </p>
        )}
        <ul className="space-y-1">
          {navItems.map(({ path, label, Icon }) => {
            const active = isActive(path);
            return (
              <li key={path}>
                <Link
                  to={path}
                  onClick={onNavigate}
                  title={collapsed ? label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-3 rounded-lg text-sm transition-colors",
                    collapsed ? "justify-center px-0 py-2.5" : "px-3 py-2.5",
                    active
                      ? "bg-white/10 font-semibold text-white"
                      : "font-medium text-ink-secondary hover:bg-raised hover:text-ink",
                  )}
                >
                  {active && (
                    <span
                      className="absolute left-1 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-white"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div
        className={cn(
          "shrink-0 border-t border-line p-3",
          collapsed && "px-2.5",
        )}
      >
        <div
          className={cn(
            "flex items-center gap-3 rounded-lg bg-raised px-3 py-2.5",
            collapsed && "justify-center px-0",
          )}
          title={collapsed ? user?.name || "Admin" : undefined}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-black">
            {user?.name?.charAt(0)?.toUpperCase() || "A"}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {user?.name || "Admin"}
              </p>
              <p className="truncate text-xs text-ink-muted">
                {user?.email || "admin@rental.com"}
              </p>
            </div>
          )}
        </div>
        <button
          onClick={logout}
          title="Keluar"
          className={cn(
            "mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger",
            collapsed && "justify-center px-0",
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && "Keluar"}
        </button>
      </div>
    </>
  );
}

export default function AdminSidebar({
  collapsed = false,
  onCollapsedChange,
  mobileOpen = false,
  onMobileOpenChange,
}) {
  const setCollapsed = onCollapsedChange ?? (() => {});
  const isControlled = onCollapsedChange !== undefined;
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const isCollapsed = isControlled ? collapsed : internalCollapsed;
  const toggleCollapsed = (value) => {
    if (isControlled) setCollapsed(value);
    else setInternalCollapsed(value);
  };

  return (
    <>
      <aside
        className={cn(
          "fixed bottom-0 left-0 top-0 z-40 hidden flex-col border-r border-line bg-card transition-[width] duration-200 lg:flex",
          isCollapsed ? "w-[72px]" : "w-64",
        )}
      >
        <SidebarBody
          collapsed={isCollapsed}
          onToggleCollapse={toggleCollapsed}
        />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent side="left" className="w-64 max-w-[20rem] p-0">
          <SheetTitle className="sr-only">Menu Admin</SheetTitle>
          <SheetDescription className="sr-only">
            Navigasi halaman pengelola rental
          </SheetDescription>
          <SidebarBody
            collapsed={false}
            onNavigate={() => onMobileOpenChange?.(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
