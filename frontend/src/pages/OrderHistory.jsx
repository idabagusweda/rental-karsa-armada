import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  Download,
  Eye,
  Inbox,
  Search,
  Star,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import client from '../api/client';
import { handleApiError } from '../utils/apiError';
import { formatRupiah } from '../utils/format';
import {
  formatTanggalSingkat,
  formatTanggalWaktu,
  todayISO,
} from '../utils/dates';
import { createReview } from '../api/vehicleService';
import { openProofInNewTab } from '../utils/proof';
import { DP_RATE } from '../data/addons';
import VehicleImage from '../components/VehicleImage';
import { useToast } from '../context/ToastContext';
import { cn } from '../lib/utils';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input, Label, Textarea } from '../components/ui/input';
import { Skeleton } from '../components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { EmptyState, ErrorBanner } from '../components/ui/feedback';
import StatusBadge from '../components/ui/status-badge';
import StarRating from '../components/ui/star-rating';
import PageContainer from '../components/PageContainer';
import { getStatusLabel } from '../lib/status-dictionary';

const PAYMENT_TYPE_LABELS = {
  dp: 'DP',
  settlement: 'Pelunasan',
  fine: 'Denda',
};

const TAB_CONFIG = [
  { id: 'all', label: 'Semua' },
  { id: 'pending', label: getStatusLabel('rental', 'pending') },
  { id: 'approved', label: getStatusLabel('rental', 'approved') },
  { id: 'active', label: getStatusLabel('rental', 'active') },
  { id: 'completed', label: getStatusLabel('rental', 'completed') },
  { id: 'cancelled', label: getStatusLabel('rental', 'cancelled') },
];

function getLatestRejectedPayment(payments) {
  return [...payments]
    .filter((payment) => payment.status === 'rejected')
    .sort(
      (a, b) =>
        new Date(b.updated_at || b.created_at).getTime() -
        new Date(a.updated_at || a.created_at).getTime(),
    )[0];
}

function getRentalTotals(rental) {
  const payments = rental.payments || [];
  const returns = (rental.items || []).flatMap((item) => item.returns || []);

  const verifiedPayments = payments.filter(
    (payment) => payment.status === 'verified',
  );
  const verifiedBase = verifiedPayments
    .filter((payment) =>
      ['dp', 'settlement'].includes(payment.payment_type),
    )
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const verifiedFine = verifiedPayments
    .filter((payment) => payment.payment_type === 'fine')
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const totalVerified = verifiedPayments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0,
  );

  const totalFine = returns.reduce(
    (sum, record) => sum + Number(record.fine_amount || 0),
    0,
  );
  const unpaidFine = Math.max(0, totalFine - verifiedFine);
  const grandTotal = Number(rental.grand_total || 0);
  const sisaSewa = Math.max(0, grandTotal - verifiedBase);

  return {
    grandTotal,
    totalFine,
    unpaidFine,
    totalVerified,
    sisaSewa,
    outstanding: sisaSewa + unpaidFine,
    totalTagihan: grandTotal + unpaidFine,
  };
}

function getPaymentAmount(rental, paymentType, totals) {
  if (paymentType === 'dp') {
    return Math.round(totals.grandTotal * DP_RATE);
  }
  if (paymentType === 'settlement') {
    return totals.sisaSewa || Math.round(totals.grandTotal * (1 - DP_RATE));
  }
  return totals.unpaidFine || totals.totalFine;
}

function getPrimaryAction(rental, totals) {
  const payments = rental.payments || [];

  // Pesanan batal tidak punya kewajiban bayar lagi.
  if (rental.status === 'cancelled') return null;

  if (payments.some((payment) => payment.status === 'pending')) {
    return {
      kind: 'waiting',
      label: 'Menunggu verifikasi',
      disabled: true,
    };
  }

  if (totals.unpaidFine > 0) {
    return {
      kind: 'payment',
      paymentType: 'fine',
      amount: totals.unpaidFine,
      label: `Bayar Denda ${formatRupiah(totals.unpaidFine)}`,
    };
  }

  const rejected = getLatestRejectedPayment(payments);
  if (rejected) {
    return {
      kind: 'payment',
      paymentType: rejected.payment_type,
      amount: Number(rejected.amount || 0),
      label: `Unggah ulang bukti ${PAYMENT_TYPE_LABELS[rejected.payment_type] || 'pembayaran'}`,
      rejected: true,
    };
  }

  const verifiedDp = payments.some(
    (payment) =>
      payment.payment_type === 'dp' && payment.status === 'verified',
  );
  const hasSettlement = payments.some(
    (payment) =>
      payment.payment_type === 'settlement' && payment.status === 'verified',
  );

  if (rental.status === 'pending' && !verifiedDp) {
    const amount = getPaymentAmount(rental, 'dp', totals);
    return {
      kind: 'payment',
      paymentType: 'dp',
      amount,
      label: `Bayar DP ${formatRupiah(amount)}`,
    };
  }

  if (totals.sisaSewa > 0 && !hasSettlement) {
    return {
      kind: 'payment',
      paymentType: 'settlement',
      amount: totals.sisaSewa,
      label: `Bayar Pelunasan ${formatRupiah(totals.sisaSewa)}`,
    };
  }

  return null;
}

function getStatusMessage(rental, totals) {
  const payments = rental.payments || [];
  const rejected = getLatestRejectedPayment(payments);
  if (rejected) {
    const label = PAYMENT_TYPE_LABELS[rejected.payment_type] || 'pembayaran';
    return {
      text: `Pembayaran ${label} ditolak. Alasan: ${rejected.rejection_reason || 'tidak disebutkan admin'}. Unggah bukti baru untuk melanjutkan.`,
    };
  }

  if (rental.status === 'pending') {
    return {
      text: payments.some((payment) => payment.payment_type === 'dp')
        ? 'Menunggu admin memverifikasi pembayaran DP Anda.'
        : 'Selesaikan pembayaran DP agar pesanan dapat diverifikasi admin.',
    };
  }

  if (rental.status === 'approved') {
    const starts = (rental.items || [])
      .map((item) => item.start_date)
      .filter(Boolean)
      .sort();
    const start = starts[0];
    const late = start && start < todayISO();
    return {
      text: start
        ? late
          ? `Jadwal pengambilan ${formatTanggalSingkat(start)} sudah lewat. Hubungi admin untuk penjadwalan ulang serah terima unit.`
          : `DP terverifikasi. Unit siap diambil pada tanggal mulai sewa, ${formatTanggalSingkat(start)}.`
        : 'DP terverifikasi. Unit siap diambil pada tanggal mulai sewa.',
    };
  }

  if (rental.status === 'active') {
    return {
      text: 'Kembalikan unit sesuai tanggal selesai agar tidak terkena denda.',
    };
  }

  if (rental.status === 'completed') {
    return {
      text:
        totals?.outstanding > 0
          ? `Sewa selesai, tetapi masih ada sisa tagihan ${formatRupiah(totals.outstanding)}. Selesaikan pembayaran agar pesanan lunas.`
          : 'Sewa selesai. Terima kasih sudah menyewa.',
    };
  }

  if (rental.status === 'cancelled') {
    return { text: 'Pesanan ini dibatalkan.' };
  }

  return { text: '' };
}

function PageIntro() {
  return (
    <header className="mb-8">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-muted"
      >
        <Link to="/" className="transition-colors hover:text-ink">
          Beranda
        </Link>
        <span aria-hidden="true" className="text-line-strong">
          /
        </span>
        <span className="font-semibold text-ink">Riwayat Sewa</span>
      </nav>
      <h1 className="mt-3 text-h1 font-extrabold tracking-tight text-ink">
        Riwayat Sewa
      </h1>
      <p className="mt-2 max-w-xl text-sm text-ink-secondary">
        Pantau status pesanan, pembayaran, dan pengembalian unit.
      </p>
    </header>
  );
}

function ReviewModal({ isOpen, onClose, item, onSuccess }) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setRating(5);
      setHoverRating(0);
      setComment('');
      setErrorMsg('');
    }
  }, [isOpen]);

  const vehicleName = item?.vehicle?.name || 'Kendaraan';

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!rating || rating < 1 || rating > 5) {
      setErrorMsg('Pilih rating 1 sampai 5 bintang.');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg('');
      await createReview({
        rentalItemId: item.id,
        rating,
        comment,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'Gagal mengirim ulasan. Coba lagi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Beri ulasan kendaraan</DialogTitle>
          <DialogDescription>{vehicleName}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <ErrorBanner message={errorMsg} />

          <div>
            <Label>Penilaian bintang</Label>
            <div className="flex flex-wrap items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = (hoverRating || rating) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="rounded-md p-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:p-1"
                    aria-label={`Beri ${star} bintang`}
                  >
                    <Star
                      className={cn(
                        'h-7 w-7',
                        filled ? 'text-ink' : 'text-line-strong',
                      )}
                      fill={filled ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
              <span className="ml-1 text-sm font-semibold text-ink tnum">
                {hoverRating || rating}/5
              </span>
            </div>
          </div>

          <div>
            <Label htmlFor="review-comment">
              Pengalaman Anda (opsional)
            </Label>
            <Textarea
              id="review-comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Ceritakan kondisi kendaraan, kenyamanan, atau pelayanan yang Anda terima."
              rows="3"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Kirim ulasan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AdditionalPaymentModal({
  isOpen,
  onClose,
  rental,
  paymentType,
  defaultAmount,
  onSuccess,
}) {
  const [paymentMethod, setPaymentMethod] = useState('transfer');
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPaymentMethod('transfer');
      setProofFile(null);
      setProofPreview(null);
      setErrorMsg('');
    }
  }, [isOpen, paymentType]);

  useEffect(() => {
    return () => {
      if (proofPreview) URL.revokeObjectURL(proofPreview);
    };
  }, [proofPreview]);

  const title =
    paymentType === 'settlement'
      ? 'Pelunasan biaya sewa'
      : paymentType === 'fine'
        ? 'Pembayaran denda'
        : 'Pembayaran DP';

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setProofFile(file);
    setProofPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!rental) return;
    if (!proofFile && paymentMethod !== 'cash') {
      setErrorMsg('Lampirkan bukti pembayaran terlebih dahulu.');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg('');

      const formData = new FormData();
      formData.append('rental_id', rental.id);
      formData.append('payment_type', paymentType);
      formData.append('payment_method', paymentMethod);
      formData.append('amount', defaultAmount);
      if (proofFile) formData.append('payment_proof', proofFile);

      await client.post('/api/payments', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      onSuccess?.(title);
      onClose();
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          'Gagal mengirim pembayaran. Periksa berkas lalu coba lagi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="font-mono">
            {rental?.booking_code || '-'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <ErrorBanner message={errorMsg} />

          <div>
            <Label>Nominal pembayaran</Label>
            <p className="rounded-xl border border-line bg-raised px-4 py-3 font-mono text-2xl font-extrabold text-ink tnum">
              {formatRupiah(defaultAmount)}
            </p>
          </div>

          <div>
            <Label>Metode pembayaran</Label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'transfer', label: 'Transfer bank' },
                { id: 'qris', label: 'QRIS' },
              ].map((method) => (
                <Button
                  key={method.id}
                  type="button"
                  variant="secondary"
                  onClick={() => setPaymentMethod(method.id)}
                  className={cn(
                    'justify-center',
                    paymentMethod === method.id
                      ? 'border-accent/70 bg-accent/10 text-ink'
                      : 'text-ink-secondary',
                  )}
                >
                  {method.label}
                </Button>
              ))}
            </div>
          </div>

          {paymentMethod === 'transfer' && (
            <div className="rounded-xl border border-line bg-raised/60 p-4 text-xs">
              <p className="font-semibold text-ink">Rekening BCA Rental Karsa</p>
              <p className="mt-1 select-all font-mono text-base font-bold text-ink">
                8410-9281-2291
              </p>
              <p className="mt-0.5 text-ink-muted">
                a.n. PT Rental Karsa Mobilitas Indonesia
              </p>
            </div>
          )}

          <div>
            <Label htmlFor="payment-proof">Unggah bukti transfer</Label>
            <Input
              id="payment-proof"
              type="file"
              accept="image/*,.pdf"
              onChange={handleFileChange}
              className="h-auto cursor-pointer py-2 text-xs file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-black hover:file:bg-accent-hover"
              required={paymentMethod !== 'cash'}
            />
            {proofPreview && (
              <div className="mt-3 flex h-32 items-center justify-center overflow-hidden rounded-xl border border-line bg-raised">
                <img
                  src={proofPreview}
                  alt="Pratinjau bukti pembayaran"
                  className="max-h-full max-w-full object-contain p-2"
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              <UploadCloud className="h-4 w-4" />
              Kirim bukti
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function UnitRow({ item, onOpenReview }) {
  const vehicleName = item.vehicle?.name || 'Kendaraan';
  const licensePlate = item.vehicle?.license_plate;
  const addons = item.addons || [];
  const addonTotal = addons.reduce(
    (sum, addon) => sum + Number(addon.price || 0),
    0,
  );
  const rentTotal = Math.max(0, Number(item.subtotal || 0) - addonTotal);
  const returnRecord = [...(item.returns || [])].sort(
    (a, b) =>
      new Date(b.return_date).getTime() - new Date(a.return_date).getTime(),
  )[0];

  const lateDays = Number(returnRecord?.late_days || 0);
  const damageNotes = returnRecord?.damage_notes;
  const hasReview = Boolean(item.review?.rating);

  return (
    <div className="py-5 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex min-w-0 flex-1 gap-4">
          <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-raised sm:h-24 sm:w-32">
            <VehicleImage
              vehicle={item.vehicle}
              className="h-full w-full object-contain p-1.5"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold leading-snug text-ink">
                {vehicleName}
              </h3>
              <StatusBadge
                kind="item"
                status={item.status}
              />
            </div>

            {licensePlate && (
              <p className="mt-0.5 font-mono text-xs text-ink-muted">
                {licensePlate}
              </p>
            )}

            <p className="mt-1 text-sm text-ink-secondary tnum">
              {formatTanggalSingkat(item.start_date)} s/d{' '}
              {formatTanggalSingkat(item.end_date)}, {item.total_days} hari
            </p>

            {item.status === 'returned' && returnRecord?.return_date && (
              <p className="mt-0.5 text-xs text-ink-muted tnum">
                Kembali {formatTanggalSingkat(returnRecord.return_date)}
              </p>
            )}

            {lateDays > 0 && (
              <div className="mt-2">
                <StatusBadge
                  kind="return"
                  status="late"
                  label={`Terlambat ${lateDays} hari`}
                />
              </div>
            )}

            {addons.length > 0 && (
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                Add on:{' '}
                {addons
                  .map(
                    (addon) =>
                      `${addon.addon_name}, ${formatRupiah(addon.price)}`,
                  )
                  .join('; ')}
              </p>
            )}

            {damageNotes && (
              <div className="mt-2 flex items-start gap-2 text-xs text-ink-secondary">
                <span>Catatan pengembalian: {damageNotes}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 sm:min-w-36 sm:flex-col sm:items-end sm:text-right">
          <div>
            <p className="text-lg font-extrabold text-ink tnum">
              {formatRupiah(item.subtotal)}
            </p>
            {addonTotal > 0 && (
              <p className="mt-0.5 text-xs leading-4 text-ink-muted tnum">
                Sewa {formatRupiah(rentTotal)}
                <br />
                Add on {formatRupiah(addonTotal)}
              </p>
            )}
          </div>

          {item.status === 'returned' &&
            (hasReview ? (
              <StarRating
                rating={Number(item.review.rating)}
                size="sm"
                showValue
                decimals={0}
              />
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onOpenReview(item)}
                className="px-2 text-ink-secondary"
              >
                Beri ulasan
              </Button>
            ))}
        </div>
      </div>
    </div>
  );
}

function PaymentHistory({ rental }) {
  const payments = [...(rental.payments || [])].sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );

  return (
    <section aria-labelledby={`payments-${rental.id}`} className="min-w-0">
      <h3
        id={`payments-${rental.id}`}
        className="text-sm font-semibold text-ink"
      >
        Riwayat pembayaran
      </h3>

      {payments.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">Belum ada pembayaran.</p>
      ) : (
        <div className="mt-3 divide-y divide-line/70">
          {payments.map((payment) => (
            <div key={payment.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-semibold text-ink">
                      {PAYMENT_TYPE_LABELS[payment.payment_type] ||
                        payment.payment_type}
                    </span>
                    <span className="text-sm text-ink-secondary tnum">
                      {formatRupiah(payment.amount)}
                    </span>
                    <StatusBadge
                      kind="payment"
                      status={payment.status}
                    />
                  </div>
                  <p className="mt-1 text-xs text-ink-muted tnum">
                    {formatTanggalWaktu(payment.created_at)}
                  </p>
                  {payment.status === 'rejected' &&
                    payment.rejection_reason && (
                      <p className="mt-1 text-xs text-ink-muted">
                        Alasan: {payment.rejection_reason}
                      </p>
                    )}
                </div>

                {payment.has_proof && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="self-start px-2 text-ink-secondary"
                    onClick={() => openProofInNewTab(payment.id).catch(() => {})}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Lihat bukti transfer
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function CostSummary({ totals, status }) {
  const unpaid = status === 'completed' && totals.outstanding > 0;

  return (
    <section
      aria-label="Ringkasan biaya"
      className="w-full text-sm lg:ml-auto lg:max-w-sm"
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-ink-muted">Total sewa</span>
          <span className="flex items-center gap-2">
            {unpaid && (
              <StatusBadge tone="warning" label="Belum lunas" />
            )}
            <span className="font-semibold text-ink tnum">
              {formatRupiah(totals.grandTotal)}
            </span>
          </span>
        </div>

        {totals.unpaidFine > 0 && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink-muted">Denda</span>
            <span className="font-semibold text-ink tnum">
              {formatRupiah(totals.unpaidFine)}
            </span>
          </div>
        )}

        {totals.unpaidFine > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
            <span className="font-semibold text-ink">Total</span>
            <span className="font-bold text-ink tnum">
              {formatRupiah(totals.totalTagihan)}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <span className="text-ink-muted">Sudah dibayar</span>
          <span className="text-ink-secondary tnum">
            {formatRupiah(totals.totalVerified)}
          </span>
        </div>

        <div className="flex items-end justify-between gap-3 border-t border-line pt-2">
          <span className="text-sm font-semibold text-ink">Sisa tagihan</span>
          <span className="text-2xl font-extrabold leading-none text-ink tnum">
            {formatRupiah(totals.outstanding)}
          </span>
        </div>
      </div>
    </section>
  );
}

function RentalCard({
  rental,
  onDownloadInvoice,
  invoiceDownloading,
  onOpenPayment,
  onOpenReview,
  onRequestCancel,
  highlighted = false,
}) {
  const totals = getRentalTotals(rental);
  const statusMessage = getStatusMessage(rental, totals);
  const action = getPrimaryAction(rental, totals);

  return (
    <Card
      id={`rental-${rental.id}`}
      className={`scroll-mt-24 overflow-hidden p-0 transition-shadow ${
        highlighted ? 'ring-2 ring-white/70' : ''
      }`}
    >
      <div className="space-y-5 p-5 sm:p-6 md:p-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs text-ink-muted">Kode booking</p>
            <p className="mt-0.5 break-words font-mono text-base font-bold tracking-tight text-ink sm:text-lg">
              {rental.booking_code}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Dipesan {formatTanggalWaktu(rental.created_at)}
            </p>
          </div>

          <div className="shrink-0 sm:pt-1">
            <StatusBadge
              kind="rental"
              status={rental.status}
              size="md"
            />
          </div>
        </div>

        {statusMessage.text && (
          <div className="break-words rounded-xl bg-raised/60 px-4 py-3 text-sm text-ink-secondary">
            {statusMessage.text}
          </div>
        )}

        <div className="divide-y divide-line">
          {(rental.items || []).map((item) => (
            <UnitRow
              key={item.id}
              item={item}
              onOpenReview={onOpenReview}
            />
          ))}
        </div>

        {rental.notes && (
          <p className="text-sm leading-relaxed text-ink-secondary">
            Catatan: {rental.notes}
          </p>
        )}
      </div>

      <div className="border-t border-line p-5 sm:p-6 md:p-7">
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
          <PaymentHistory rental={rental} />
          <CostSummary totals={totals} status={rental.status} />
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-line pt-5 sm:flex-row sm:flex-wrap sm:justify-end">
          <Button
            variant="secondary"
            onClick={() => onDownloadInvoice(rental)}
            loading={invoiceDownloading}
            disabled={invoiceDownloading}
            aria-label={`Unduh invoice ${rental.booking_code}`}
            className="w-full sm:w-auto"
          >
            <Download className="h-4 w-4" />
            Unduh Invoice
          </Button>

          {action && (
            <Button
              variant={action.disabled ? 'secondary' : 'default'}
              onClick={() =>
                !action.disabled &&
                onOpenPayment(
                  rental,
                  action.paymentType,
                  action.amount,
                )
              }
              disabled={action.disabled}
              className="w-full sm:w-auto"
            >
              {action.label}
            </Button>
          )}

          {rental.status === 'pending' && (
            <Button
              variant="ghost"
              onClick={() => onRequestCancel(rental)}
              className="w-full text-danger hover:bg-danger-soft hover:text-danger sm:w-auto"
            >
              Batalkan Pesanan
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

function OrderHistorySkeleton() {
  return (
    <div className="space-y-5">
      {[0, 1].map((index) => (
        <Card key={index} className="p-5 sm:p-6 md:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-6 w-44" />
              <Skeleton className="h-3 w-36" />
            </div>
            <Skeleton className="h-6 w-32 rounded-full" />
          </div>
          <Skeleton className="mt-5 h-11 w-full rounded-xl" />
          <div className="mt-5 space-y-5">
            {[0, 1].map((row) => (
              <div key={row} className="flex gap-4">
                <Skeleton className="h-20 w-24 shrink-0 rounded-xl sm:h-24 sm:w-32" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-3 w-56" />
                  <Skeleton className="h-3 w-40" />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 grid gap-6 border-t border-line pt-5 lg:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-8 w-40 lg:ml-auto" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export default function OrderHistory() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  // Deep link from in-app notifications: /rentals?rental=123
  const focusedRentalId = searchParams.get('rental');
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const [reviewItem, setReviewItem] = useState(null);
  const [paymentState, setPaymentState] = useState({
    rental: null,
    type: 'settlement',
    amount: 0,
  });
  const [invoiceDownloadingId, setInvoiceDownloadingId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);

  const fetchRentals = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      const response = await client.get('/api/rentals', {
        params: { per_page: 50 },
      });
      const data = response.data?.data || response.data;
      setRentals(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      if (!silent) setError(handleApiError(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRentals();
  }, [fetchRentals]);

  // When arriving from a notification, reveal that rental even if it is
  // hidden behind the active status filter, then scroll it into view.
  useEffect(() => {
    if (!focusedRentalId || loading) return;
    const target = document.getElementById(`rental-${focusedRentalId}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusedRentalId, loading, rentals]);

  useEffect(() => {
    const handleFocus = () => fetchRentals({ silent: true });
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchRentals]);

  const counts = useMemo(() => {
    return {
      all: rentals.length,
      pending: rentals.filter((rental) => rental.status === 'pending').length,
      approved: rentals.filter((rental) => rental.status === 'approved')
        .length,
      active: rentals.filter((rental) => rental.status === 'active').length,
      completed: rentals.filter((rental) => rental.status === 'completed')
        .length,
      cancelled: rentals.filter((rental) => rental.status === 'cancelled')
        .length,
    };
  }, [rentals]);

  const processedRentals = useMemo(() => {
    let result = rentals;

    if (activeFilter !== 'all') {
      result = result.filter((rental) => rental.status === activeFilter);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter((rental) => {
        const matchesCode = rental.booking_code
          ?.toLowerCase()
          .includes(query);
        const matchesVehicle = (rental.items || []).some((item) => {
          const name = item.vehicle?.name?.toLowerCase() || '';
          const plate = item.vehicle?.license_plate?.toLowerCase() || '';
          return name.includes(query) || plate.includes(query);
        });
        return matchesCode || matchesVehicle;
      });
    }

    return [...result].sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return sortBy === 'newest' ? dateB - dateA : dateA - dateB;
    });
  }, [rentals, activeFilter, searchQuery, sortBy]);

  // A notification may deep-link to a rental that the current status filter
  // would hide, so append it (once) and keep the filter applied to the rest.
  const visibleRentals = useMemo(() => {
    if (!focusedRentalId) return processedRentals;

    const alreadyVisible = processedRentals.some(
      (rental) => String(rental.id) === String(focusedRentalId),
    );
    if (alreadyVisible) return processedRentals;

    const focused = rentals.find(
      (rental) => String(rental.id) === String(focusedRentalId),
    );

    return focused ? [focused, ...processedRentals] : processedRentals;
  }, [processedRentals, rentals, focusedRentalId]);

  const handlePaymentSuccess = async (title) => {
    toast.success(`${title} berhasil dikirim dan menunggu verifikasi.`);
    await fetchRentals({ silent: true });
  };

  const handleReviewSuccess = async () => {
    toast.success('Ulasan berhasil dikirim. Terima kasih.');
    await fetchRentals({ silent: true });
  };

  const handleDownloadInvoice = async (rental) => {
    if (invoiceDownloadingId) return;

    setInvoiceDownloadingId(rental.id);
    try {
      const response = await client.get(`/api/rentals/${rental.id}/invoice`, {
        responseType: 'blob',
      });
      const disposition = response.headers['content-disposition'] || '';
      const match = disposition.match(/filename="?([^";]+)"?/i);
      const filename = match?.[1] || `Invoice_${rental.booking_code}.pdf`;
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(`Invoice ${rental.booking_code} berhasil diunduh.`);
    } catch (err) {
      const status = err.response?.status;
      if (status === 403) {
        toast.error('Anda tidak memiliki akses ke invoice ini.');
      } else if (status === 404) {
        toast.error('Invoice tidak ditemukan. Muat ulang halaman lalu coba lagi.');
      } else {
        toast.error(handleApiError(err));
      }
    } finally {
      setInvoiceDownloadingId(null);
    }
  };

  const handleCancelConfirmed = async () => {
    if (!cancelTarget) return;

    try {
      setCancelLoading(true);
      await client.put(`/api/rentals/${cancelTarget.id}/cancel`);
      toast.success('Pesanan berhasil dibatalkan.');
      setCancelTarget(null);
      await fetchRentals({ silent: true });
    } catch (err) {
      toast.error(handleApiError(err));
    } finally {
      setCancelLoading(false);
    }
  };

  const renderEmptyState = () => {
    if (searchQuery.trim()) {
      return (
        <Card>
          <EmptyState
            icon={Search}
            title="Tidak ada pesanan yang cocok"
            description="Coba kata kunci lain atau hapus pencarian untuk melihat semua pesanan."
            action={
              <Button
                variant="secondary"
                onClick={() => setSearchQuery('')}
              >
                Hapus pencarian
              </Button>
            }
          />
        </Card>
      );
    }

    const emptyCopy = {
      all: {
        icon: Inbox,
        title: 'Belum ada pesanan',
        description:
          'Pesan kendaraan pertama Anda lewat Katalog Armada. Pesanan akan muncul di sini setelah checkout.',
        action: (
          <Button asChild>
            <Link to="/vehicles">Jelajahi Katalog Armada</Link>
          </Button>
        ),
      },
      pending: {
        icon: Inbox,
        title: 'Tidak ada pesanan menunggu persetujuan',
        description:
          'Pesanan baru tampil di sini setelah checkout dan bukti pembayaran DP diunggah.',
        action: (
          <Button asChild variant="secondary">
            <Link to="/vehicles">Lihat armada tersedia</Link>
          </Button>
        ),
      },
      approved: {
        icon: CalendarDays,
        title: 'Tidak ada pesanan disetujui',
        description:
          'Setelah admin memverifikasi DP, pesanan tampil di sini dan siap diambil sesuai tanggal mulai sewa.',
        action: (
          <Button asChild variant="secondary">
            <Link to="/vehicles">Lihat armada tersedia</Link>
          </Button>
        ),
      },
      active: {
        icon: CalendarDays,
        title: 'Tidak ada sewa berlangsung',
        description:
          'Unit yang sudah diserahkan admin akan tampil di sini sampai seluruh unit dikembalikan.',
        action: (
          <Button asChild variant="secondary">
            <Link to="/vehicles">Lihat armada tersedia</Link>
          </Button>
        ),
      },
      completed: {
        icon: CheckCircle2,
        title: 'Belum ada sewa selesai',
        description:
          'Riwayat sewa tersimpan di sini setelah seluruh unit dikembalikan.',
        action: (
          <Button asChild variant="secondary">
            <Link to="/vehicles">Sewa kendaraan lagi</Link>
          </Button>
        ),
      },
      cancelled: {
        icon: XCircle,
        title: 'Tidak ada pesanan dibatalkan',
        description:
          'Pesanan yang Anda batalkan sebelum diverifikasi admin akan muncul di tab ini.',
        action: (
          <Button asChild variant="secondary">
            <Link to="/vehicles">Lihat armada tersedia</Link>
          </Button>
        ),
      },
    };

    const copy = emptyCopy[activeFilter] || emptyCopy.all;

    return (
      <Card>
        <EmptyState {...copy} />
      </Card>
    );
  };

  return (
    <PageContainer className="py-8 md:py-10">
      <PageIntro />

      {loading ? (
        <>
          <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center">
            <Skeleton className="h-10 w-full md:max-w-md" />
            <Skeleton className="h-10 w-full md:ml-auto md:w-56" />
          </div>
          <Skeleton className="mb-6 h-12 w-full" />
          <OrderHistorySkeleton />
        </>
      ) : error ? (
        <ErrorBanner
          message={error}
          onRetry={() => fetchRentals()}
          className="mb-0"
        />
      ) : (
        <>
          <div className="mb-6 space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative min-w-0 flex-1 md:max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Cari kode booking, kendaraan, atau plat nomor"
                  aria-label="Cari pesanan"
                  className="pl-9"
                />
              </div>

              <div className="flex items-center gap-2 md:ml-auto">
                <span className="shrink-0 text-sm font-semibold text-ink-muted">
                  Urutkan
                </span>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger
                    aria-label="Urutkan pesanan"
                    className="w-full min-w-0 md:w-44"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Terbaru</SelectItem>
                    <SelectItem value="oldest">Terlama</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Filter status pesanan"
              className="scroll-x -mb-px flex gap-1 border-b border-line pb-0.5"
            >
              {TAB_CONFIG.map((tab) => {
                const active = activeFilter === tab.id;
                const count = counts[tab.id] || 0;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveFilter(tab.id)}
                    className={cn(
                      'flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent',
                      active
                        ? 'border-accent text-ink'
                        : 'border-transparent text-ink-muted hover:text-ink',
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        'min-w-5 rounded-full border px-1.5 py-0.5 text-2xs font-semibold tnum',
                        active
                          ? 'border-line-strong text-ink'
                          : 'border-line text-ink-muted',
                        count === 0 && 'opacity-50',
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {visibleRentals.length === 0 ? (
            <div className="mt-5">{renderEmptyState()}</div>
          ) : (
            <div className="mt-5 space-y-5">
              {visibleRentals.map((rental) => (
                <RentalCard
                  key={rental.id}
                  rental={rental}
                  highlighted={String(rental.id) === focusedRentalId}
                  onDownloadInvoice={handleDownloadInvoice}
                  invoiceDownloading={invoiceDownloadingId === rental.id}
                  onOpenPayment={(target, type, amount) =>
                    setPaymentState({ rental: target, type, amount })
                  }
                  onOpenReview={setReviewItem}
                  onRequestCancel={setCancelTarget}
                />
              ))}
            </div>
          )}
        </>
      )}

      <ReviewModal
        isOpen={Boolean(reviewItem)}
        onClose={() => setReviewItem(null)}
        item={reviewItem}
        onSuccess={handleReviewSuccess}
      />

      <AdditionalPaymentModal
        isOpen={Boolean(paymentState.rental)}
        onClose={() =>
          setPaymentState({ rental: null, type: 'settlement', amount: 0 })
        }
        rental={paymentState.rental}
        paymentType={paymentState.type}
        defaultAmount={paymentState.amount}
        onSuccess={handlePaymentSuccess}
      />

      <AlertDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open && !cancelLoading) setCancelTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Batalkan pesanan?</AlertDialogTitle>
            <AlertDialogDescription>
              Pesanan {cancelTarget?.booking_code || ''} akan dibatalkan
              permanen. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="secondary" disabled={cancelLoading}>
                Jangan batalkan
              </Button>
            </AlertDialogCancel>
            <Button
              variant="outline"
              loading={cancelLoading}
              onClick={handleCancelConfirmed}
              className="border-danger/40 text-danger hover:bg-danger-soft hover:text-danger"
            >
              Ya, batalkan pesanan
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}
