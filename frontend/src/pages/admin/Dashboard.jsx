import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../../components/AdminLayout";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Skeleton } from "../../components/ui/skeleton";
import { ErrorBanner } from "../../components/ui/feedback";
import StatusBadge from "../../components/ui/status-badge";
import { getStatusLabel } from "../../lib/status-dictionary";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "../../components/ui/tooltip";
import {
  getAdminRentals,
  getAdminPayments,
} from "../../api/adminService";
import { formatRupiah } from "../../utils/format";
import { formatTanggalWaktu } from "../../utils/dates";
import {
  ReceiptText,
  ArrowLeftRight,
  AlarmClock,
  RefreshCw,
  TrendingUp,
  CircleCheck,
} from "lucide-react";

/*
 * Dashboard admin berpusat pada tindakan (action-centric):
 * Row 1 kartu aksi -> Row 2 strip status rental -> Row 3 pendapatan +
 * grafik -> Row 4 armada. Semua angka dari data aktual backend.
 */

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

/* ------------------------------------------------------------------
 * Strip status rental (README bagian 7: lifecycle rental)
 * Satu angka per status, tanpa badge duplikat.
 * ------------------------------------------------------------------ */
function RentalStatusStrip({ rentals, loading }) {
  const statuses = ["pending", "approved", "active", "completed", "cancelled"];
  const counts = useMemo(() => {
    const c = {};
    rentals.forEach((r) => {
      c[r.status] = (c[r.status] || 0) + 1;
    });
    return c;
  }, [rentals]);

  if (loading) {
    return <Skeleton className="h-20 w-full" />;
  }

  return (
    <section aria-label="Ringkasan status rental">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {statuses.map((key) => (
          <Card key={key} className="px-4 py-3.5">
            <p className="text-[12px] text-ink-muted">
              {getStatusLabel("rental", key)}
            </p>
            <p className="mt-0.5 text-2xl font-bold text-ink tnum">
              {counts[key] || 0}
            </p>
          </Card>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------
 * Kartu aksi: hal yang butuh tindakan admin. Sorotan memakai putih
 * (aksen utama), bukan biru.
 * ------------------------------------------------------------------ */
function ActionCards({ pendingPayments, approvedRentals, overdueItems }) {
  const actions = [
    {
      label: "Verifikasi Pembayaran",
      desc: "Bukti transfer menunggu ditinjau",
      count: pendingPayments,
      href: "/admin/payments",
      Icon: ReceiptText,
    },
    {
      label: "Serah Terima Unit",
      desc: "Invoice disetujui siap diambil pelanggan",
      count: approvedRentals,
      href: "/admin/handover",
      Icon: ArrowLeftRight,
    },
    {
      label: "Unit Lewat Jadwal",
      desc: "Melewati batas tanggal pengembalian",
      count: overdueItems,
      href: "/admin/returns",
      Icon: AlarmClock,
    },
  ];

  return (
    <section aria-label="Tindakan yang memerlukan perhatian">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {actions.map(({ label, desc, count, href, Icon }) => {
          const highlight = count > 0;
          return (
            <Link key={label} to={href} className="group">
              <Card
                className={
                  highlight
                    ? "p-5 border-white/30 bg-card hover:border-white/60 transition-colors h-full"
                    : "p-5 hover:border-line-strong transition-colors h-full"
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      highlight
                        ? "bg-white text-black"
                        : "bg-raised text-ink-muted"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span
                    className={`text-3xl font-bold leading-none tnum ${
                      highlight ? "text-ink" : "text-ink-secondary"
                    }`}
                  >
                    {count}
                  </span>
                </div>
                <p
                  className={`mt-3.5 text-sm font-semibold ${
                    highlight ? "text-ink" : "text-ink-secondary"
                  }`}
                >
                  {label}
                </p>
                <p className="text-[12px] text-ink-muted mt-0.5">{desc}</p>
                <p className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-ink-secondary group-hover:text-ink">
                  {highlight ? "Tindak lanjuti" : "Buka halaman"}
                </p>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------
 * Pendapatan per payment_type (dp, settlement, fine) — hanya
 * berstatus verified. Bar komposisi memakai putih dengan opacity
 * berbeda, bukan warna dekoratif.
 * ------------------------------------------------------------------ */
function RevenueBreakdown({ payments }) {
  const verified = payments.filter((p) => p.status === "verified");
  const byType = {
    dp: verified
      .filter((p) => p.payment_type === "dp")
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    settlement: verified
      .filter((p) => p.payment_type === "settlement")
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    fine: verified
      .filter((p) => p.payment_type === "fine")
      .reduce((s, p) => s + Number(p.amount || 0), 0),
  };
  const total = byType.dp + byType.settlement + byType.fine;

  const rows = [
    { key: "dp", label: "Uang Muka (DP)", value: byType.dp, opacity: "bg-white" },
    { key: "settlement", label: "Pelunasan", value: byType.settlement, opacity: "bg-white/55" },
    { key: "fine", label: "Denda terbayar", value: byType.fine, opacity: "bg-white/25" },
  ];

  return (
    <Card className="p-5 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink">Pendapatan Terverifikasi</h2>
          <p className="text-[12px] text-ink-muted mt-0.5">
            Berdasarkan tipe pembayaran (DP / pelunasan / denda)
          </p>
        </div>
        <TrendingUp className="w-4.5 h-4.5 text-ink-muted" width={18} height={18} />
      </div>

      <p className="text-3xl font-bold text-ink mt-4 tnum">{formatRupiah(total)}</p>

      <div className="mt-4 space-y-3">
        {rows.map((r) => {
          const pct = total > 0 ? Math.round((r.value / total) * 100) : 0;
          return (
            <div key={r.key}>
              <div className="flex items-center justify-between text-[12px] mb-1">
                <span className="text-ink-secondary font-medium">{r.label}</span>
                <span className="text-ink-muted tnum">
                  {formatRupiah(r.value)} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-raised overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${r.opacity}`}
                  style={{ width: `${total > 0 ? Math.max(pct, 2) : 0}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {total === 0 && (
        <p className="text-[12px] text-ink-muted mt-4">
          Belum ada pembayaran terverifikasi. Verifikasi bukti transfer di menu
          Verifikasi Pembayaran.
        </p>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------
 * Grafik pendapatan bulanan: skala 0..maks jujur, label nilai,
 * tooltip hover, serta empty state.
 * ------------------------------------------------------------------ */
function MonthlyRevenueChart({ payments }) {
  const chart = useMemo(() => {
    const now = new Date();
    const buckets = [];
    const byMonth = {};
    payments.forEach((p) => {
      if (p.status !== "verified") return;
      const d = new Date(p.created_at || p.payment_date);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      byMonth[key] = (byMonth[key] || 0) + Number(p.amount || 0);
    });
    const keys = Object.keys(byMonth).sort();
    if (keys.length === 0) return { bars: [], empty: true, max: 0 };

    // Rentang adaptif: dari bulan berdata pertama sampai bulan ini,
    // minimal 4 bulan supaya grafik tetap terbaca.
    const [fy, fm] = keys[0].split("-").map(Number);
    const start = new Date(fy, fm - 1, 1);
    let span =
      (now.getFullYear() - start.getFullYear()) * 12 +
      (now.getMonth() - start.getMonth()) +
      1;
    if (span < 4) {
      start.setMonth(start.getMonth() - (4 - span));
      span = 4;
    }
    for (let i = 0; i < span; i++) {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      buckets.push({
        key,
        label: `${MONTHS_SHORT[d.getMonth()]}${d.getFullYear() !== now.getFullYear() ? ` '${String(d.getFullYear()).slice(2)}` : ""}`,
        total: byMonth[key] || 0,
      });
    }
    const max = Math.max(...buckets.map((b) => b.total), 1);
    return { bars: buckets, empty: false, max };
  }, [payments]);

  const lastIdx = chart.bars.length - 1;
  const dense = chart.bars.length > 8;

  return (
    <Card className="p-5 h-full flex flex-col" data-purpose="performance-report">
      <div>
        <h2 className="text-base font-semibold text-ink">Pendapatan Bulanan</h2>
        <p className="text-[12px] text-ink-muted mt-0.5">
          Pembayaran terverifikasi per bulan
        </p>
      </div>

      {chart.empty ? (
        <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
          <TrendingUp className="w-8 h-8 text-line-strong mb-2" aria-hidden="true" />
          <p className="text-sm font-medium text-ink-secondary">
            Belum ada data pendapatan
          </p>
          <p className="text-[12px] text-ink-muted mt-1">
            Grafik muncul setelah ada pembayaran yang diverifikasi.
          </p>
        </div>
      ) : (
        <>
          <div className="relative mt-4 flex-1">
            {/* Garis bantu skala: maksimum dan tengah */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
              {[1, 0.5, 0].map((ratio) => (
                <div key={ratio} className="flex items-center gap-2">
                  <span className="w-12 shrink-0 text-right text-[10px] text-ink-muted tnum">
                    {ratio === 1 ? formatRupiah(chart.max) : ratio === 0.5 ? formatRupiah(Math.round(chart.max / 2)) : "Rp0"}
                  </span>
                  <span className="h-px flex-1 bg-line" />
                </div>
              ))}
            </div>

            <div
              className="relative flex items-end gap-1.5 sm:gap-2 h-48 pl-14 pr-0.5"
              role="img"
              aria-label="Grafik batang pendapatan terverifikasi per bulan"
            >
              {chart.bars.map((b, i) => {
                const hPct = (b.total / chart.max) * 100;
                const isLast = i === lastIdx;
                return (
                  <TooltipProvider key={b.key}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="flex-1 h-full flex flex-col items-center justify-end min-w-0 cursor-default">
                          <span className="mb-1 text-[10px] font-semibold text-ink-secondary tnum whitespace-nowrap">
                            {b.total > 0 && (!dense || isLast)
                              ? new Intl.NumberFormat("id-ID", {
                                  notation: "compact",
                                  maximumFractionDigits: 1,
                                }).format(b.total)
                              : ""}
                          </span>
                          <div
                            className={`w-full max-w-14 mx-auto rounded-t-md transition-all duration-300 ${
                              isLast
                                ? "bg-white"
                                : b.total > 0
                                  ? "bg-white/45 hover:bg-white/65"
                                  : "bg-raised"
                            }`}
                            style={{
                              height: `${b.total > 0 ? Math.max(hPct, 4) : 2}%`,
                            }}
                          />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <span className="font-semibold tnum">{formatRupiah(b.total)}</span>
                        <span className="text-ink-muted ml-1.5">{b.label}</span>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                );
              })}
            </div>
          </div>
          <div className="flex gap-1.5 sm:gap-2 pl-14 pr-0.5 mt-2">
            {chart.bars.map((b, i) => (
              <span
                key={b.key}
                className={`flex-1 truncate text-center text-[10px] sm:text-[11px] ${
                  i === lastIdx ? "font-semibold text-ink" : "text-ink-muted"
                }`}
              >
                {!dense || i % 2 === 0 || i === lastIdx ? b.label : ""}
              </span>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------
 * Panel armada: ringkasan status + unit butuh perhatian.
 * ------------------------------------------------------------------ */
function FleetPanel({ vehicles, overdueUnits, loading }) {
  const counts = useMemo(() => {
    const c = { available: 0, rented: 0, maintenance: 0 };
    vehicles.forEach((v) => {
      if (v.status in c) c[v.status] += 1;
    });
    return c;
  }, [vehicles]);

  const overdueOnly = overdueUnits.filter(
    (u) => u.rental?.status === "active" && u.status === "active",
  );
  const overdueItems = overdueOnly.filter((i) => !i._dueToday && i._overdue);
  const dueTodayItems = overdueOnly.filter((i) => i._dueToday);
  const maintenanceItems = vehicles
    .filter((v) => v.status === "maintenance")
    .slice(0, 3);

  if (loading) {
    return <Skeleton className="h-72 w-full" />;
  }

  return (
    <Card className="flex h-full flex-col p-5" data-purpose="fleet-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">Ringkasan Armada</h2>
          <p className="mt-0.5 text-[12px] text-ink-muted">
            {vehicles.length} unit terdaftar
          </p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/admin/vehicles">Kelola Armada</Link>
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {["available", "rented", "maintenance"].map((key) => (
          <div
            key={key}
            className="rounded-xl border border-line bg-raised px-3 py-2.5"
          >
            <StatusBadge kind="vehicle" status={key} />
            <p className="mt-1.5 text-lg font-bold text-ink tnum">
              {counts[key]}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 flex-1">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          Butuh Perhatian
        </p>

        {overdueItems.length === 0 && dueTodayItems.length === 0 ? (
          <p className="flex items-center gap-2 py-3 text-[12px] text-ink-muted">
            <CircleCheck className="h-4 w-4 text-success" aria-hidden="true" />
            Tidak ada unit yang jatuh tempo hari ini atau terlambat.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {overdueItems.slice(0, 4).map((item) => (
              <AttentionRow
                key={item.id}
                item={item}
                status="overdue"
                tone="border-danger/30 bg-danger-soft"
              />
            ))}
            {dueTodayItems.slice(0, 3).map((item) => (
              <AttentionRow
                key={item.id}
                item={item}
                status="today"
                tone="border-warning/30 bg-warning-soft"
              />
            ))}
          </div>
        )}

        {maintenanceItems.length > 0 && (
          <div className="mt-3 flex flex-col gap-2">
            {maintenanceItems.map((v) => (
              <div
                key={v.id}
                className="flex min-w-0 items-center gap-3 rounded-lg border border-line bg-raised px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate text-[13px] font-medium text-ink-secondary"
                    title={v.name}
                  >
                    {v.name}
                  </p>
                </div>
                <StatusBadge kind="vehicle" status="maintenance" />
                <Link
                  to="/admin/vehicles"
                  className="shrink-0 text-[12px] font-semibold text-ink hover:underline"
                >
                  Kelola Armada
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

function AttentionRow({ item, status, tone }) {
  const name = item.vehicle?.name || `Unit #${item.vehicle_id}`;
  const code = item.rental?.booking_code;
  const customer = item.rental?.user?.name;
  const meta = [code, customer].filter(Boolean).join(" · ");

  return (
    <div
      className={`flex min-w-0 flex-wrap items-center gap-3 rounded-lg border px-3 py-2 ${tone}`}
    >
      <div className="min-w-[10rem] flex-1">
        <p className="truncate text-[13px] font-medium text-ink" title={name}>
          {name}
        </p>
        {meta && (
          <p className="truncate text-[11px] text-ink-muted" title={meta}>
            {meta}
          </p>
        )}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-3">
        <StatusBadge kind="schedule" status={status} />
        <Link
          to="/admin/returns"
          className="shrink-0 text-[12px] font-semibold text-ink hover:underline"
        >
          Pengembalian
        </Link>
      </div>
    </div>
  );
}

/* ================================================================== */

export default function Dashboard() {
  const [rentals, setRentals] = useState([]);
  const [payments, setPayments] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastUpdated, setLastUpdated] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [rentalData, paymentData] = await Promise.all([
        getAdminRentals(),
        getAdminPayments(),
      ]);
      setRentals(Array.isArray(rentalData) ? rentalData : []);
      setPayments(Array.isArray(paymentData) ? paymentData : []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
      setError(
        err.response?.data?.message || "Gagal memuat ringkasan dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }, [refreshKey]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    let ignore = false;
    import("../../api/vehicleService").then(({ getVehicles }) =>
      getVehicles()
        .then((data) => {
          if (!ignore) setVehicles(Array.isArray(data) ? data : []);
        })
        .catch(() => {
          if (!ignore) setVehicles([]);
        }),
    );
    return () => {
      ignore = true;
    };
  }, [refreshKey]);

  // --- Kalkulasi dari data aktual ---
  const pendingPayments = payments.filter((p) => p.status === "pending").length;
  const approvedRentals = rentals.filter((r) => r.status === "approved").length;

  // Unit aktif melewati end_date / jatuh tempo hari ini
  const todayStr = new Date().toISOString().split("T")[0];
  const overdueUnits = useMemo(() => {
    const items = [];
    rentals.forEach((r) => {
      (r.items || []).forEach((i) => {
        if (i.status !== "active") return;
        if (r.status !== "active") return;
        const end = i.end_date;
        if (!end) return;
        const diffDays = Math.round(
          (new Date(todayStr) - new Date(end)) / 86400000,
        );
        if (diffDays > 0) {
          items.push({
            ...i,
            rental: r,
            _overdue: true,
            _overdueDays: diffDays,
          });
        } else if (diffDays === 0) {
          items.push({ ...i, rental: r, _dueToday: true });
        }
      });
    });
    return items;
  }, [rentals, todayStr]);

  const overdueCount = overdueUnits.filter((u) => u._overdue).length;

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Dashboard Admin
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            {lastUpdated
              ? `Terakhir diperbarui ${formatTanggalWaktu(lastUpdated.toISOString())}`
              : "Memuat ringkasan terbaru…"}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setRefreshKey((k) => k + 1)}
          loading={loading}
          className="self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4" />
          Segarkan Data
        </Button>
      </div>

      <ErrorBanner
        message={error}
        onRetry={() => setRefreshKey((k) => k + 1)}
        className="mb-6"
      />

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      ) : (
        <div className="space-y-5">
          <ActionCards
            pendingPayments={pendingPayments}
            approvedRentals={approvedRentals}
            overdueItems={overdueCount}
          />
          <RentalStatusStrip rentals={rentals} loading={loading} />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <RevenueBreakdown payments={payments} />
            <MonthlyRevenueChart payments={payments} />
          </div>
          <FleetPanel
            vehicles={vehicles}
            overdueUnits={overdueUnits}
            loading={false}
          />
        </div>
      )}
    </AdminLayout>
  );
}
