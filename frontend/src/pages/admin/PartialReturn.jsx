import { useState, useEffect, useCallback } from "react";
import AdminLayout from "../../components/AdminLayout";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Skeleton } from "../../components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../../components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../components/ui/dialog";
import { ErrorBanner, SuccessBanner, EmptyState } from "../../components/ui/feedback";
import StatusBadge from "../../components/ui/status-badge";
import { getStatusLabel } from "../../lib/status-dictionary";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../../components/ui/table";
import { formatRupiah } from "../../utils/format";
import {
  formatTanggalRange,
  formatTanggalSingkat,
  formatTanggal,
} from "../../utils/dates";
import { RefreshCw, Undo2 } from "lucide-react";
import {
  getAdminRentals,
  processReturn,
  getAdminReturns,
} from "../../api/adminService";
import VehicleImage from "../../components/VehicleImage";

// Selisih hari antara batas akhir sewa dan tanggal kembali aktual.
function calcLateDays(endDateStr, returnDateStr) {
  if (!endDateStr || !returnDateStr) return 0;
  const end = new Date(endDateStr);
  const ret = new Date(returnDateStr);
  if (Number.isNaN(end.getTime()) || Number.isNaN(ret.getTime())) return 0;
  const diff = Math.ceil((ret - end) / 86400000);
  return Math.max(0, diff);
}

/**
 * Catatan kondisi dianggap "ada kerusakan" hanya bila memuat kata kunci
 * kerusakan. Catatan seperti "Aman, tidak ada kerusakan" tidak dihitung.
 * Ini memperbaiki hitungan lama yang menghitung semua catatan terisi.
 */
const DAMAGE_PATTERN =
  /(rusak|lecet|baret|gores|penyok|pecah|retak|patah|bocor|karat|denda)/i;

function hasDamage(notes) {
  if (!notes) return false;
  // Buang frasa penafian lebih dulu agar "tidak ada kerusakan" / "aman"
  // tidak dihitung sebagai kerusakan.
  const cleaned = notes
    .replace(/tidak ada kerusakan/gi, "")
    .replace(/tidak ada masalah/gi, "")
    .replace(/aman/gi, "");
  return DAMAGE_PATTERN.test(cleaned);
}

function ReturnModal({ isOpen, onClose, rental, onSuccess }) {
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [returnDate, setReturnDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [damageNotes, setDamageNotes] = useState("");
  const [damageFine, setDamageFine] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (rental && rental.items?.length > 0) {
      const activeItems = rental.items.filter((i) => i.status === "active");
      if (activeItems.length > 0) {
        setSelectedItemId(activeItems[0].id);
      }
    }
    if (isOpen) {
      setErrorMsg("");
      setDamageNotes("");
      setDamageFine(0);
      setReturnDate(new Date().toISOString().split("T")[0]);
    }
  }, [rental, isOpen]);

  if (!isOpen || !rental) return null;

  const activeItems = (rental.items || []).filter((i) => i.status === "active");
  const selectedItem =
    activeItems.find((i) => i.id === selectedItemId) || activeItems[0];

  const calculateLateDays = (item) =>
    calcLateDays(item?.end_date, returnDate);

  const lateDays = calculateLateDays(selectedItem);
  const dailyRate = Number(
    selectedItem?.vehicle?.daily_rate || selectedItem?.daily_rate || 0,
  );
  const lateFine = lateDays * dailyRate;
  const totalFineEstimate = lateFine + (Number(damageFine) || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedItem) {
      setErrorMsg("Pilih unit kendaraan yang dikembalikan");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg("");
      const res = await processReturn({
        rentalItemId: selectedItem.id,
        returnDate,
        damageNotes: damageNotes.trim(),
        damageFine: Number(damageFine) || 0,
      });
      onSuccess?.(res.message || "Pengembalian unit berhasil diproses.");
      onClose();
    } catch (err) {
      console.error("Error processing return:", err);
      setErrorMsg(
        err.response?.data?.message || "Gagal memproses pengembalian unit.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Proses Pengembalian Parsial</DialogTitle>
          <DialogDescription>
            {rental.booking_code} • {rental.user?.name || "Pelanggan"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {errorMsg && <ErrorBanner message={errorMsg} />}

          <div>
            <label
              htmlFor="return-date"
              className="block text-sm font-semibold text-ink-secondary mb-2"
            >
              Tanggal Pengembalian Aktual
            </label>
            <input
              id="return-date"
              type="date"
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              max={new Date().toISOString().split("T")[0]}
              className="w-full px-4 py-3 border border-line bg-raised text-ink rounded-xl focus:outline-none focus:ring-1 focus:ring-accent text-sm"
              required
            />
            <p className="text-xs text-ink-muted mt-1">
              Sesuai aturan backend: tanggal pengembalian maksimal hari ini.
            </p>
          </div>

          <div>
            <p className="block text-sm font-semibold text-ink-secondary mb-3">
              Pilih Unit yang Dikembalikan
            </p>
            <div className="space-y-3">
              {activeItems.map((item) => {
                const isSelected = selectedItem?.id === item.id;
                const itemVehicle = item.vehicle || {};
                const itemLateDays = calculateLateDays(item);

                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => setSelectedItemId(item.id)}
                    aria-pressed={isSelected}
                    className={`w-full text-left border rounded-xl p-4 transition-all ${
                      isSelected
                        ? "border-white bg-white/5"
                        : "border-line bg-card hover:border-line-strong"
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-24 h-20 bg-raised rounded-xl overflow-hidden border border-line shrink-0">
                        <VehicleImage
                          vehicle={itemVehicle}
                          className="w-full h-full object-contain p-1"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-ink">
                          {itemVehicle.name || `Kendaraan #${item.vehicle_id}`}
                        </p>
                        <p className="text-xs text-ink-muted font-mono mt-0.5">
                          {itemVehicle.license_plate || item.license_plate || "-"}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-ink-muted">
                          <span>
                            Batas kembali: {formatTanggal(item.end_date)}
                          </span>
                          <span className="font-semibold text-ink-secondary tnum">
                            {formatRupiah(itemVehicle.daily_rate || 0)}/hari
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {itemLateDays > 0 ? (
                          <StatusBadge
                            kind="return"
                            status="late"
                            label={`Terlambat ${itemLateDays} hari`}
                          />
                        ) : (
                          <StatusBadge kind="return" status="ontime" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedItem && (
            <div className="bg-raised rounded-xl p-5 border border-line space-y-4">
              <h3 className="text-sm font-semibold text-ink">
                Pemeriksaan Kondisi & Denda
              </h3>

              <div>
                <label
                  htmlFor="damage-notes"
                  className="block text-xs font-semibold text-ink-secondary mb-1.5"
                >
                  Catatan Kondisi Unit / Kerusakan (opsional)
                </label>
                <textarea
                  id="damage-notes"
                  value={damageNotes}
                  onChange={(e) => setDamageNotes(e.target.value)}
                  placeholder="Contoh: Bodi mulus, bensin full. Atau: bumper depan baret ringan…"
                  className="w-full px-3 py-2 border border-line bg-card text-ink rounded-lg focus:outline-none focus:ring-1 focus:ring-accent text-sm resize-none placeholder:text-ink-muted"
                  rows="2"
                />
              </div>

              <div>
                <label
                  htmlFor="damage-fine"
                  className="block text-xs font-semibold text-ink-secondary mb-1.5"
                >
                  Biaya Kerusakan Tambahan (Rp)
                </label>
                <input
                  id="damage-fine"
                  type="number"
                  min="0"
                  value={damageFine}
                  onChange={(e) => setDamageFine(e.target.value)}
                  className="w-full px-3 py-2 border border-line bg-card text-ink rounded-lg focus:outline-none focus:ring-1 focus:ring-accent text-sm"
                  placeholder="0"
                />
              </div>

              <div className="pt-3 border-t border-line space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-muted">
                    Denda keterlambatan ({lateDays} hari × tarif)
                  </span>
                  <span className="font-semibold text-ink tnum">
                    {formatRupiah(lateFine)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Denda kerusakan</span>
                  <span className="font-semibold text-ink tnum">
                    {formatRupiah(Number(damageFine) || 0)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-line/60 font-bold text-base">
                  <span className="text-ink">Estimasi total denda</span>
                  <span className="text-ink tnum">
                    {formatRupiah(totalFineEstimate)}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-center gap-3 pt-4 border-t border-line">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={submitting}
              className="w-full sm:flex-1"
            >
              Batal
            </Button>
            <Button
              type="submit"
              loading={submitting}
              disabled={!selectedItem}
              className="w-full sm:flex-1"
            >
              Konfirmasi Pengembalian
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function PartialReturn() {
  const [activeTab, setActiveTab] = useState("active");
  const [rentals, setRentals] = useState([]);
  const [returnHistory, setReturnHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRental, setSelectedRental] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [feedback, setFeedback] = useState("");

  const fetchActiveRentals = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [rentalsData, returnsData] = await Promise.all([
        getAdminRentals("active"),
        getAdminReturns(),
      ]);
      setRentals(Array.isArray(rentalsData) ? rentalsData : []);
      setReturnHistory(Array.isArray(returnsData) ? returnsData : []);
    } catch (err) {
      console.error("Failed to fetch returns data:", err);
      setError(err.response?.data?.message || "Gagal memuat data dari server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActiveRentals();
  }, [fetchActiveRentals]);

  const handleReturn = (rental) => {
    setSelectedRental(rental);
    setIsModalOpen(true);
  };

  const handleSuccess = (msg) => {
    setFeedback(msg);
    fetchActiveRentals();
    setTimeout(() => setFeedback(""), 4000);
  };

  const summary = {
    totalFine: returnHistory.reduce(
      (s, r) => s + Number(r.fine_amount || 0),
      0,
    ),
    lateUnits: returnHistory.filter((r) => Number(r.late_days || 0) > 0).length,
    damagedUnits: returnHistory.filter((r) => hasDamage(r.damage_notes)).length,
    activeUnits: rentals.reduce(
      (n, r) => n + (r.items || []).filter((i) => i.status === "active").length,
      0,
    ),
    overdueUnits: rentals.reduce((n, r) => {
      const items = (r.items || []).filter(
        (i) =>
          i.status === "active" &&
          i.end_date &&
          i.end_date.slice(0, 10) < new Date().toISOString().slice(0, 10),
      );
      return n + items.length;
    }, 0),
  };

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">
            Pengembalian Unit
          </h1>
          <p className="text-ink-muted mt-1 text-sm">
            Catat pengembalian bertahap, hitung denda keterlambatan dan
            kerusakan unit
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={fetchActiveRentals}
          loading={loading}
          className="self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4" />
          Segarkan Data
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        {[
          { label: "Unit Sedang Berlangsung", value: summary.activeUnits, tone: "text-ink" },
          {
            label: "Unit Lewat Jadwal",
            value: summary.overdueUnits,
            tone: "text-danger",
          },
          {
            label: "Unit Pernah Terlambat",
            value: summary.lateUnits,
            tone: "text-danger",
          },
          {
            label: "Unit Ada Kerusakan",
            value: summary.damagedUnits,
            tone: "text-warning",
          },
          {
            label: "Total Denda Tercatat",
            value: formatRupiah(summary.totalFine),
            tone: "text-ink",
          },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-[12px] text-ink-muted">{s.label}</p>
            <p className={`text-xl font-bold mt-1 tnum ${s.tone}`}>{s.value}</p>
          </Card>
        ))}
      </div>

      <SuccessBanner message={feedback} onClose={() => setFeedback("")} />
      <ErrorBanner message={error} onRetry={fetchActiveRentals} />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="active">
            {getStatusLabel("rental", "active")}{" "}
            <span className="rounded-full border border-line px-1.5 text-[11px] font-semibold text-ink-muted tnum">
              {summary.activeUnits}
            </span>
          </TabsTrigger>
          <TabsTrigger value="history">
            Riwayat{" "}
            <span className="rounded-full border border-line px-1.5 text-[11px] font-semibold text-ink-muted tnum">
              {returnHistory.length}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active">
          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {rentals.map((rental) => {
                const activeItems = (rental.items || []).filter(
                  (i) => i.status === "active",
                );
                if (activeItems.length === 0) return null;

                return (
                  <Card key={rental.id} className="p-0 overflow-hidden">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-[13px] font-semibold text-ink tnum">
                          {rental.booking_code || `#${rental.id}`}
                        </span>
                        <span className="text-[13px] text-ink-secondary">
                          {rental.user?.name || "-"}
                        </span>
                        <StatusBadge kind="rental" status="active" size="md" />
                      </div>
                      <Button size="sm" onClick={() => handleReturn(rental)}>
                        <Undo2 className="w-3.5 h-3.5" />
                        Proses Pengembalian
                      </Button>
                    </div>

                    <div className="divide-y divide-line">
                      {activeItems.map((item) => {
                        const v = item.vehicle || {};
                        const late = calcLateDays(
                          item.end_date,
                          new Date().toISOString().split("T")[0],
                        );
                        return (
                          <div
                            key={item.id}
                            className="flex items-center gap-3 px-4 py-3"
                          >
                            <div className="w-20 h-14 rounded-xl bg-raised border border-line overflow-hidden shrink-0">
                              <VehicleImage
                                vehicle={v}
                                className="w-full h-full object-contain p-1"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p
                                className="text-[13px] font-semibold text-ink truncate"
                                title={v.name}
                              >
                                {v.name || `Unit #${item.vehicle_id}`}
                              </p>
                              <p className="text-[11px] text-ink-muted font-mono tnum">
                                {v.license_plate || "-"}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-[11px] text-ink-muted tnum">
                                {formatTanggalRange(item.start_date, item.end_date)}
                              </p>
                              {late > 0 ? (
                                <StatusBadge
                                  kind="return"
                                  status="late"
                                  label={`Terlambat ${late} hari`}
                                  className="mt-1"
                                />
                              ) : (
                                <StatusBadge
                                  kind="item"
                                  status="active"
                                  className="mt-1"
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                );
              })}

              {rentals.length === 0 && (
                <Card>
                  <EmptyState
                    icon={Undo2}
                    title="Tidak ada unit sewa aktif"
                    description="Unit akan muncul di sini setelah admin melakukan serah terima invoice yang disetujui."
                  />
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="history">
          <Card className="overflow-hidden p-0">
            {loading ? (
              <div className="p-4 space-y-3">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <Table className="min-w-[900px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">Kode Booking / Pelanggan</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Tanggal Kembali</TableHead>
                    <TableHead>Keterlambatan</TableHead>
                    <TableHead className="text-right">Total Denda</TableHead>
                    <TableHead className="pr-4">Catatan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {returnHistory.map((ret) => {
                    const vehicle = ret.rental_item?.vehicle || {};
                    const rental = ret.rental_item?.rental || {};
                    const late = Number(ret.late_days || 0);
                    return (
                      <TableRow key={ret.id}>
                        <TableCell className="pl-4">
                          <p className="font-mono text-[12px] font-semibold text-ink tnum whitespace-nowrap">
                            {rental.booking_code || `#${ret.rental_item_id}`}
                          </p>
                          <p
                            className="max-w-40 truncate text-[12px] text-ink-muted"
                            title={rental.user?.name}
                          >
                            {rental.user?.name || "-"}
                          </p>
                        </TableCell>
                        <TableCell>
                          <p className="text-[13px] font-semibold text-ink">
                            {vehicle.name || `Unit #${ret.rental_item_id}`}
                          </p>
                          <p className="text-[11px] text-ink-muted font-mono tnum">
                            {vehicle.license_plate || "-"}
                          </p>
                        </TableCell>
                        <TableCell className="text-[13px] text-ink-secondary whitespace-nowrap tnum">
                          {formatTanggalSingkat(ret.return_date)}
                        </TableCell>
                        <TableCell>
                          {late > 0 ? (
                            <StatusBadge
                              kind="return"
                              status="late"
                              label={`Terlambat ${late} hari`}
                            />
                          ) : (
                            <StatusBadge kind="return" status="ontime" />
                          )}
                        </TableCell>
                        <TableCell className="text-right text-[13px] font-semibold tnum whitespace-nowrap">
                          <span
                            className={
                              Number(ret.fine_amount || 0) > 0
                                ? "text-ink"
                                : "text-ink-muted"
                            }
                          >
                            {formatRupiah(ret.fine_amount || 0)}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-56 pr-4">
                          <span
                            className="block truncate text-[12px] text-ink-muted"
                            title={ret.damage_notes || ""}
                          >
                            {ret.damage_notes || "Kondisi baik"}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}

            {!loading && returnHistory.length === 0 && (
              <EmptyState
                icon={Undo2}
                title="Belum ada riwayat pengembalian"
                description="Riwayat muncul setelah unit pada tab Sedang berlangsung diproses pengembaliannya."
              />
            )}
          </Card>
        </TabsContent>
      </Tabs>

      <ReturnModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        rental={selectedRental}
        onSuccess={handleSuccess}
      />
    </AdminLayout>
  );
}
