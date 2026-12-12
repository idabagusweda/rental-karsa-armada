import { useState, useEffect, useCallback } from "react";
import { useToast } from "../../context/ToastContext";
import AdminLayout from "../../components/AdminLayout";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Skeleton } from "../../components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../components/ui/dialog";
import { ErrorBanner, SuccessBanner } from "../../components/ui/feedback";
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
import { formatTanggalWaktu } from "../../utils/dates";
import {
  getAdminPayments,
  verifyPayment,
  rejectPayment,
} from "../../api/adminService";
import { useProofBlobUrl } from "../../utils/proof";
import {
  Eye,
  RefreshCw,
  CircleAlert,
  ImageOff,
  Check,
  X,
  ZoomIn,
} from "lucide-react";


// Label jenis pembayaran sesuai nilai payment_type di README bagian 6.
const paymentTypeLabels = {
  dp: "DP (30%)",
  settlement: "Pelunasan",
  fine: "Denda",
};

function ProofThumb({ src, alt }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span
        className="flex h-full w-full items-center justify-center text-ink-muted"
        title="Bukti tidak tersedia"
        aria-label="Bukti tidak tersedia"
      >
        <ImageOff className="h-4 w-4" />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className="h-full w-full object-cover"
      onError={() => setFailed(true)}
    />
  );
}

function ProofThumbRow({ paymentId, alt }) {
  const { url, loading, error } = useProofBlobUrl(paymentId, true);

  if (loading || error || !url) {
    return (
      <span
        className="flex h-full w-full items-center justify-center text-ink-muted"
        title={error ? "Bukti tidak tersedia" : "Memuat bukti"}
        aria-label={error ? "Bukti tidak tersedia" : "Memuat bukti"}
      >
        <ImageOff className="h-4 w-4" />
      </span>
    );
  }

  return <img src={url} alt={alt} className="h-full w-full object-cover" />;
}

function VerificationModal({ isOpen, onClose, payment, onSuccess }) {
  const [action, setAction] = useState(null);
  const [rejectionNote, setRejectionNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [proofFailed, setProofFailed] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  // Hooks must run on every render, so fetch before the early return below.
  const { url: proofUrl, loading: proofLoading, error: proofError } =
    useProofBlobUrl(payment?.id, Boolean(payment?.has_proof || payment?.payment_proof));

  useEffect(() => {
    if (isOpen) {
      setAction(null);
      setRejectionNote("");
      setErrorMsg("");
      setIsImageModalOpen(false);
      setProofFailed(false);
    }
  }, [isOpen, payment?.id]);

  if (!isOpen || !payment) return null;

  const bookingCode =
    payment.rental?.booking_code || `RENTAL #${payment.rental_id}`;
  const customerName =
    payment.rental?.user?.name || payment.rental?.user?.email || "Pelanggan";
  const isPending = payment.status === "pending";

  const handleVerify = async () => {
    try {
      setSubmitting(true);
      setErrorMsg("");
      await verifyPayment(payment.id);
      onSuccess?.("Pembayaran berhasil diverifikasi.");
      onClose();
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || "Gagal memverifikasi pembayaran.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionNote.trim()) {
      setErrorMsg("Harap isi alasan penolakan secara spesifik.");
      return;
    }
    try {
      setSubmitting(true);
      setErrorMsg("");
      await rejectPayment(payment.id, rejectionNote.trim());
      onSuccess?.("Pembayaran berhasil ditolak.");
      onClose();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Gagal menolak pembayaran.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2">
              <DialogTitle>Verifikasi Pembayaran</DialogTitle>
              <StatusBadge kind="payment" status={payment.status} />
            </div>
            <DialogDescription>
              {bookingCode} • {customerName}
            </DialogDescription>
          </DialogHeader>

          {errorMsg && <ErrorBanner message={errorMsg} />}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold text-ink-secondary mb-3">
                Informasi Transaksi
              </h3>
              <div className="space-y-0 rounded-xl bg-raised p-4 border border-line">
                <div className="flex justify-between py-2 border-b border-line/60 text-sm">
                  <span className="text-ink-muted">Kode Booking</span>
                  <span className="font-semibold text-ink">{bookingCode}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-line/60 text-sm">
                  <span className="text-ink-muted">Nama Pelanggan</span>
                  <span className="font-semibold text-ink text-right">
                    {customerName}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-line/60 text-sm">
                  <span className="text-ink-muted">Jenis Pembayaran</span>
                  <span className="font-semibold text-ink">
                    {paymentTypeLabels[payment.payment_type] ||
                      payment.payment_type}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-line/60 text-sm">
                  <span className="text-ink-muted">Metode</span>
                  <span className="font-semibold text-ink uppercase">
                    {payment.payment_method}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-line/60 text-sm">
                  <span className="text-ink-muted">Jumlah Dibayar</span>
                  <span className="font-bold text-ink text-base tnum">
                    {formatRupiah(payment.amount)}
                  </span>
                </div>
                <div className="flex justify-between py-2 text-sm">
                  <span className="text-ink-muted">Waktu Kirim</span>
                  <span className="text-ink-secondary tnum">
                    {formatTanggalWaktu(payment.created_at)}
                  </span>
                </div>
              </div>

              {payment.status === "rejected" && payment.rejection_reason && (
                <div className="mt-4 rounded-xl border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
                  <p className="font-semibold">Alasan penolakan</p>
                  <p className="mt-1 text-danger/90">
                    {payment.rejection_reason}
                  </p>
                </div>
              )}

              {isPending && (
                <div className="mt-5">
                  <h3 className="text-sm font-semibold text-ink-secondary mb-3">
                    Tindakan Admin
                  </h3>

                  {action === null && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <Button onClick={() => setAction("verify")}>
                        <Check className="w-4 h-4" />
                        Setujui Pembayaran
                      </Button>
                      <Button
                        variant="outline"
                        className="text-danger border-danger/40 hover:bg-danger-soft"
                        onClick={() => setAction("reject")}
                      >
                        <X className="w-4 h-4" />
                        Tolak Pembayaran
                      </Button>
                    </div>
                  )}

                  {action === "verify" && (
                    <div className="bg-raised border border-line rounded-xl p-4">
                      <p className="text-sm text-ink-secondary mb-3">
                        Konfirmasi verifikasi pembayaran sebesar{" "}
                        <strong className="text-ink tnum">
                          {formatRupiah(payment.amount)}
                        </strong>
                        ? Status invoice akan mengikuti aturan backend.
                      </p>
                      <div className="flex flex-col-reverse sm:flex-row gap-2">
                        <Button
                          variant="secondary"
                          className="flex-1"
                          onClick={() => setAction(null)}
                          disabled={submitting}
                        >
                          Batal
                        </Button>
                        <Button
                          className="flex-1"
                          onClick={handleVerify}
                          loading={submitting}
                        >
                          Ya, Konfirmasi
                        </Button>
                      </div>
                    </div>
                  )}

                  {action === "reject" && (
                    <div className="bg-raised border border-line rounded-xl p-4">
                      <label
                        htmlFor="rejection-note"
                        className="block text-sm font-semibold text-ink mb-2"
                      >
                        Alasan Penolakan
                      </label>
                      <textarea
                        id="rejection-note"
                        value={rejectionNote}
                        onChange={(e) => setRejectionNote(e.target.value)}
                        placeholder="Contoh: nominal transfer tidak sesuai, foto buram…"
                        className="w-full px-3 py-2.5 border border-line bg-card text-ink rounded-lg focus:outline-none focus:ring-1 focus:ring-accent text-sm resize-none placeholder:text-ink-muted mb-3"
                        rows="3"
                        required
                      />
                      <div className="flex flex-col-reverse sm:flex-row gap-2">
                        <Button
                          variant="secondary"
                          className="flex-1"
                          onClick={() => {
                            setAction(null);
                            setRejectionNote("");
                          }}
                          disabled={submitting}
                        >
                          Batal
                        </Button>
                        <Button
                          variant="destructive"
                          className="flex-1"
                          onClick={handleReject}
                          loading={submitting}
                          disabled={!rejectionNote.trim()}
                        >
                          Kirim Penolakan
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold text-ink-secondary mb-3">
                Bukti Pembayaran
              </h3>
              <button
                type="button"
                className="relative flex min-h-64 w-full items-center justify-center overflow-hidden rounded-xl border border-line bg-raised transition-colors hover:border-line-strong group disabled:cursor-default"
                onClick={() => setIsImageModalOpen(true)}
                disabled={!proofUrl || proofFailed || proofError}
                aria-label="Perbesar bukti pembayaran"
              >
                {proofUrl && !proofFailed ? (
                  <img
                    src={proofUrl}
                    alt={`Bukti pembayaran ${bookingCode}`}
                    className="h-auto max-h-[420px] w-full object-contain"
                    onError={() => setProofFailed(true)}
                  />
                ) : (
                  <span className="flex flex-col items-center gap-2 text-sm text-ink-muted">
                    <ImageOff className="h-6 w-6" aria-hidden="true" />
                    {proofLoading
                      ? "Memuat bukti pembayaran..."
                      : proofError
                        ? "Bukti gagal dimuat"
                        : "Bukti tidak tersedia"}
                  </span>
                )}
                {proofUrl && !proofFailed && !proofError && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/30">
                    <span className="rounded-full border border-line bg-card/90 p-3 text-ink opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                      <ZoomIn className="h-5 w-5" />
                    </span>
                  </span>
                )}
              </button>
              <p className="text-xs text-ink-muted text-center mt-2">
                Klik gambar untuk memperbesar tampilan
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {isImageModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          onClick={() => setIsImageModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau bukti pembayaran"
        >
          <button
            onClick={() => setIsImageModalOpen(false)}
            className="absolute top-4 right-4 w-10 h-10 bg-raised text-ink rounded-full flex items-center justify-center hover:bg-line transition-colors"
            aria-label="Tutup pratinjau"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={proofUrl}
            alt="Bukti pembayaran diperbesar"
            className="max-w-full max-h-[90vh] object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}

export default function PaymentVerification() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterStatus, setFilterStatus] = useState("pending");
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const toast = useToast();

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminPayments();
      setPayments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch admin payments:", err);
      setError(
        err.response?.data?.message ||
          "Gagal memuat daftar pembayaran dari server.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const handleOpenReview = (payment) => {
    setSelectedPayment(payment);
    setIsModalOpen(true);
  };

  const handleSuccess = (msg) => {
    toast.success(msg);
    setFeedback(msg);
    fetchPayments();
    setTimeout(() => setFeedback(""), 4000);
  };

  const filteredPayments = payments.filter((p) => {
    if (filterStatus === "all") return true;
    return p.status === filterStatus;
  });

  const pendingCount = payments.filter((p) => p.status === "pending").length;
  const rejectedCount = payments.filter((p) => p.status === "rejected").length;
  const verifiedCount = payments.filter((p) => p.status === "verified").length;

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">
            Verifikasi Pembayaran
          </h1>
          <p className="text-ink-muted mt-1 text-sm">
            Tinjau bukti transfer dan verifikasi pembayaran pelanggan
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={fetchPayments}
          loading={loading}
          className="self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4" />
          Segarkan Data
        </Button>
      </div>

      <SuccessBanner message={feedback} onClose={() => setFeedback("")} />
      <ErrorBanner message={error} onRetry={fetchPayments} />

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center xl:justify-between">
          <p className="text-sm text-ink-muted">
            Verifikasi DP mengubah status pesanan menjadi Disetujui.
          </p>

          <Tabs value={filterStatus} onValueChange={setFilterStatus}>
            <TabsList className="w-full justify-start xl:w-auto">
              {[
                ["pending", pendingCount],
                ["verified", verifiedCount],
                ["rejected", rejectedCount],
                ["all", payments.length],
              ].map(([key, count]) => (
                <TabsTrigger key={key} value={key} className="gap-1.5">
                  {key === "all" ? "Semua" : getStatusLabel("payment", key)}
                  <span
                    className={`min-w-5 rounded-full border px-1.5 text-center text-2xs font-semibold tnum ${
                      filterStatus === key
                        ? "border-line-strong text-ink"
                        : "border-line text-ink-muted"
                    }`}
                  >
                    {count}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {loading ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : (
          <Table className="min-w-[52rem]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4 w-16">Bukti</TableHead>
                <TableHead className="px-3">Kode Booking / Pelanggan</TableHead>
                <TableHead className="px-3">Jenis</TableHead>
                <TableHead className="hidden xl:table-cell px-3">Dikirim</TableHead>
                <TableHead className="text-right px-3">Jumlah</TableHead>
                <TableHead className="px-3">Status</TableHead>
                <TableHead className="sticky right-0 bg-card pr-4 pl-3 text-right">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPayments.map((payment) => {
                const rental = payment.rental || {};
                const bookingCode =
                  rental.booking_code || `ID #${payment.rental_id}`;
                const customerName =
                  rental.user?.name ||
                  rental.user?.email ||
                  `User #${rental.user_id || "-"}`;
                const isPending = payment.status === "pending";

                return (
                  <TableRow key={payment.id}>
                    <TableCell className="pl-4">
                      <button
                        type="button"
                        onClick={() => handleOpenReview(payment)}
                        className="block w-12 h-9 overflow-hidden rounded-md border border-line bg-raised"
                        title="Lihat bukti transfer"
                        aria-label={`Lihat bukti transfer ${bookingCode}`}
                      >
                        {payment.has_proof || payment.payment_proof ? (
                          <ProofThumbRow
                            paymentId={payment.id}
                            alt={`Bukti transfer ${bookingCode}`}
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-ink-muted">
                            <ImageOff className="w-4 h-4" />
                          </span>
                        )}
                      </button>
                    </TableCell>
                    <TableCell>
                      <p className="font-mono text-xs font-semibold text-ink tnum whitespace-nowrap">
                        {bookingCode}
                      </p>
                      <p
                        className="mt-0.5 max-w-44 truncate text-xs text-ink-muted"
                        title={customerName}
                      >
                        {customerName}
                      </p>
                    </TableCell>
                    <TableCell className="px-3 whitespace-nowrap">
                      <span className="text-sm text-ink-secondary">
                        {paymentTypeLabels[payment.payment_type] ||
                          payment.payment_type}
                      </span>
                      <span className="block text-2xs uppercase text-ink-muted font-mono">
                        {payment.payment_method}
                      </span>
                    </TableCell>
                    <TableCell className="hidden xl:table-cell px-3 text-xs text-ink-muted whitespace-nowrap tnum">
                      {formatTanggalWaktu(payment.created_at)}
                    </TableCell>
                    <TableCell className="px-3 text-right whitespace-nowrap">
                      <span className="block text-sm font-semibold text-ink tnum">
                        {formatRupiah(payment.amount)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        kind="payment"
                        status={payment.status}
                        title={payment.rejection_reason || undefined}
                      />
                    </TableCell>
                    <TableCell className="sticky right-0 bg-card pr-4 text-right">
                      <Button
                        size="sm"
                        variant={isPending ? "default" : "secondary"}
                        onClick={() => handleOpenReview(payment)}
                        disableRipple
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {isPending ? "Tinjau" : "Detail"}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        {!loading && filteredPayments.length === 0 && (
          <div className="px-6 py-16 text-center">
            <CircleAlert className="w-10 h-10 mx-auto text-line-strong mb-3" />
            <p className="text-sm font-semibold text-ink-secondary">
              Tidak ada pembayaran pada filter ini
            </p>
            <p className="text-sm text-ink-muted mt-1">
              Pilih tab Semua untuk melihat seluruh riwayat pembayaran.
            </p>
          </div>
        )}
      </Card>

      <VerificationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        payment={selectedPayment}
        onSuccess={handleSuccess}
      />
    </AdminLayout>
  );
}
