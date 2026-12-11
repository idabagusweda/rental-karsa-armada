import { useState, useEffect, useCallback, useMemo } from "react";
import { useToast } from "../../context/ToastContext";
import AdminLayout from "../../components/AdminLayout";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Skeleton } from "../../components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../../components/ui/dialog";
import { ErrorBanner, EmptyState } from "../../components/ui/feedback";
import StatusBadge from "../../components/ui/status-badge";
import { getAdminRentals, handoverRental } from "../../api/adminService";
import { formatRupiah } from "../../utils/format";
import { formatTanggalRange, getRentalPeriod, todayISO } from "../../utils/dates";
import {
  ArrowLeftRight,
  CheckCircle2,
  RefreshCw,
  PackageCheck,
} from "lucide-react";
import VehicleImage from "../../components/VehicleImage";

/*
 * Halaman Serah Terima: antrean rental berstatus approved.
 * Aksi handover memindahkan status Approved -> Active via
 * PUT /api/admin/rentals/{id}/handover (README bagian 7 & 8).
 */
export default function Handover() {
  const toast = useToast();
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminRentals("approved");
      setRentals(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load handover queue:", err);
      setError(
        err.response?.data?.message ||
          "Gagal memuat antrean serah terima dari server.",
      );
    } finally {
      setLoading(false);
    }
  }, [refreshKey]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirmHandover = async () => {
    if (!confirmTarget) return;
    try {
      setProcessingId(confirmTarget.id);
      const res = await handoverRental(confirmTarget.id);
      toast.success(res.message || "Unit berhasil diserahkan kepada pelanggan.");
      setConfirmTarget(null);
      await load();
    } catch (err) {
      console.error("Handover failed:", err);
      toast.error(
        err.response?.data?.message || "Gagal memproses serah terima unit.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  const summary = useMemo(
    () => ({
      invoice: rentals.length,
      unit: rentals.reduce((n, r) => n + (r.items?.length || 0), 0),
      nilai: rentals.reduce((sum, r) => sum + Number(r.grand_total || 0), 0),
    }),
    [rentals],
  );

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Serah Terima Unit
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Antrean invoice berstatus Disetujui yang siap diserahkan ke pelanggan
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

      {/* Ringkasan disembunyikan saat antrean kosong agar tidak ada kartu nol. */}
      {!loading && rentals.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {[
            { label: "Invoice Siap Serah Terima", value: summary.invoice },
            { label: "Unit dalam Antrean", value: summary.unit },
            { label: "Nilai Transaksi Antrean", value: formatRupiah(summary.nilai) },
          ].map((s) => (
            <Card key={s.label} className="p-5">
              <p className="text-[13px] text-ink-muted">{s.label}</p>
              <p className="text-2xl font-bold text-ink mt-1 tnum">{s.value}</p>
            </Card>
          ))}
        </div>
      )}

      <ErrorBanner
        message={error}
        onRetry={() => setRefreshKey((k) => k + 1)}
        className="mb-6"
      />

      {loading ? (
        <div className="space-y-4">
          {[...Array(2)].map((_, i) => (
            <Skeleton key={i} className="h-72 w-full" />
          ))}
        </div>
      ) : rentals.length === 0 ? (
        <Card>
          <EmptyState
            icon={PackageCheck}
            title="Tidak ada invoice yang menunggu serah terima"
            description="Invoice akan muncul di sini setelah pembayaran DP diverifikasi."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {rentals.map((rental) => {
            const period = getRentalPeriod(rental);
            return (
              <Card key={rental.id} className="p-0 overflow-hidden">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-line px-4 py-3.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
                    <span className="font-mono text-[13px] font-semibold text-ink tnum">
                      {rental.booking_code || `#${rental.id}`}
                    </span>
                    <span className="text-[13px] text-ink-secondary truncate">
                      {rental.user?.name ||
                        rental.user?.email ||
                        `User #${rental.user_id}`}
                    </span>
                    <StatusBadge kind="rental" status="approved" size="md" />
                    <span className="text-[12px] text-ink-muted tnum">
                      {formatTanggalRange(period.start, period.end)}
                    </span>
                    {period.start && period.start < todayISO() && (
                      <StatusBadge kind="schedule" status="overdue" />
                    )}
                  </div>
                  <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
                    <span className="text-sm font-semibold text-ink tnum">
                      {formatRupiah(rental.grand_total || 0)}
                    </span>
                    <Button
                      size="sm"
                      onClick={() => setConfirmTarget(rental)}
                      disabled={processingId === rental.id}
                      loading={processingId === rental.id}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      Serah Terima
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4">
                  {(rental.items || []).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-line bg-raised/60 overflow-hidden"
                    >
                      <div className="h-40 bg-raised flex items-center justify-center p-4">
                        <VehicleImage
                          vehicle={item.vehicle || {}}
                          className="max-h-full max-w-full w-auto h-auto object-contain"
                        />
                      </div>
                      <div className="px-4 py-3 border-t border-line">
                        <p className="text-[13px] font-semibold text-ink truncate">
                          {item.vehicle?.name || `Unit #${item.vehicle_id}`}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-1">
                          <span className="text-[11px] text-ink-muted font-mono tnum">
                            {item.vehicle?.license_plate || "-"}
                          </span>
                          <span className="text-[11px] text-ink-muted tnum">
                            {formatTanggalRange(item.start_date, item.end_date)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {!rental.items?.length && (
                    <p className="text-ink-muted text-sm">Tidak ada unit.</p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={confirmTarget !== null}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Konfirmasi Serah Terima Unit</DialogTitle>
            <DialogDescription>
              Pastikan unit diperiksa dan dokumen sewa diserahkan sebelum
              mengonfirmasi. Status invoice akan berubah menjadi Sedang
              berlangsung.
            </DialogDescription>
          </DialogHeader>

          {confirmTarget && (
            <div className="rounded-xl border border-line bg-raised p-4 text-sm space-y-2">
              <div className="flex justify-between gap-3">
                <span className="text-ink-muted">Kode Booking</span>
                <span className="font-mono font-semibold text-ink tnum">
                  {confirmTarget.booking_code || `#${confirmTarget.id}`}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-ink-muted">Pelanggan</span>
                <span className="font-medium text-ink text-right">
                  {confirmTarget.user?.name || `User #${confirmTarget.user_id}`}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-ink-muted shrink-0">Periode</span>
                <span className="text-ink text-right tnum">
                  {formatTanggalRange(
                    getRentalPeriod(confirmTarget).start,
                    getRentalPeriod(confirmTarget).end,
                  )}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-ink-muted shrink-0">Unit</span>
                <div className="text-right">
                  {(confirmTarget.items || []).map((i) => (
                    <p key={i.id} className="text-ink">
                      {i.vehicle?.name || `Unit #${i.vehicle_id}`}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => setConfirmTarget(null)}
              disabled={processingId !== null}
            >
              Batal
            </Button>
            <Button
              onClick={handleConfirmHandover}
              loading={processingId !== null}
            >
              <CheckCircle2 className="w-4 h-4" />
              Ya, Serahkan Unit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
