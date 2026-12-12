import { useState, useEffect, useRef } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import client from '../api/client';
import { handleApiError, parseCheckoutErrors } from '../utils/apiError';
import { revalidateCart } from '../utils/cartValidator';
import { formatRupiah } from '../utils/format';
import { getAddons } from '../api/addonService';
import { resolveCartAddons } from '../utils/cartAddons';
import { buildCartLine, buildServerLine, summarizeLines, getItemDays } from '../utils/pricing';
import { DP_RATE } from '../data/addons';
import { BANK_ACCOUNTS, QRIS_IMAGE_URL } from '../data/bankAccounts';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import PageContainer from '../components/PageContainer';
import CheckoutProgress from '../components/CheckoutProgress';
import OrderSummary from '../components/OrderSummary';
import { Check, Copy, FileText, Upload, X } from 'lucide-react';

const PENDING_PAYMENT_KEY = 'pending_payment';
const CART_ERRORS_KEY = 'rental_karsa_cart_errors';

// Only offer methods that are actually configured. A method whose channel
// is missing would show a placeholder the customer cannot use.
const PAYMENT_METHODS = [
  BANK_ACCOUNTS.length > 0 && {
    id: 'transfer',
    label: 'Transfer Bank',
    description: BANK_ACCOUNTS.map((bank) => bank.bank.replace(/^Bank\s+/i, '')).join(', '),
  },
  QRIS_IMAGE_URL && { id: 'qris', label: 'QRIS', description: 'Gopay, OVO, Dana' },
  { id: 'cash', label: 'Tunai', description: 'Bayar di tempat' },
].filter(Boolean);

const ALLOWED_PROOF_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX_PROOF_SIZE = 5 * 1024 * 1024;

function formatFileSize(bytes) {
  if (bytes >= MAX_PROOF_SIZE) return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function Checkout() {
  const { items, clearCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [addonCatalog, setAddonCatalog] = useState([]);
  const [addonCatalogLoading, setAddonCatalogLoading] = useState(true);
  const [error, setError] = useState(null);
  const [priceNotice, setPriceNotice] = useState(null);

  const [validating, setValidating] = useState(false);
  const [checkoutErrors, setCheckoutErrors] = useState([]);

  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]?.id ?? 'cash');
  const [proofFile, setProofFile] = useState(null);
  const [proofError, setProofError] = useState(null);
  const [proofPreview, setProofPreview] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);

  // Dibaca sinkron supaya refresh halaman pembayaran tidak langsung
  // terlempar ke keranjang sebelum efek pemuatan berjalan.
  const [pendingPayment, setPendingPayment] = useState(() => {
    try {
      const stored = localStorage.getItem(PENDING_PAYMENT_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      localStorage.removeItem(PENDING_PAYMENT_KEY);
      return null;
    }
  });
  const [rentalData, setRentalData] = useState(null);
  const [loadingRental, setLoadingRental] = useState(false);

  const submitGuardRef = useRef(false);
  const proofInputRef = useRef(null);

  useEffect(() => {
    let ignore = false;
    getAddons()
      .then(data => {
        if (!ignore) setAddonCatalog(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        console.error('Gagal memuat katalog layanan tambahan:', err);
      })
      .finally(() => {
        if (!ignore) setAddonCatalogLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem(PENDING_PAYMENT_KEY);
    if (!stored) return;

    try {
      const parsed = JSON.parse(stored);
      setPendingPayment(parsed);
      setLoadingRental(true);
      client.get(`/api/rentals/${parsed.rentalId}`)
        .then(res => {
          setRentalData(res.data.data || res.data);
        })
        .catch(err => {
          setError('Gagal memuat data pesanan: ' + handleApiError(err));
        })
        .finally(() => {
          setLoadingRental(false);
        });
    } catch {
      localStorage.removeItem(PENDING_PAYMENT_KEY);
    }
  }, []);

  useEffect(() => {
    if (pendingPayment || items.length === 0) return;

    setValidating(true);
    revalidateCart(items)
      .then(result => {
        if (!result.valid) {
          const errorMsg = result.invalidItems
            .map(inv => `${inv.item.name}: ${inv.error}`)
            .join('; ');
          setError('Beberapa item tidak valid. ' + errorMsg + ' Silakan perbarui keranjang Anda.');
        }
      })
      .catch(err => {
        console.error('Checkout revalidation failed:', err);
      })
      .finally(() => {
        setValidating(false);
      });
  }, [items.length, pendingPayment]);

  useEffect(() => {
    if (!proofFile || !proofFile.type.startsWith('image/')) {
      setProofPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(proofFile);
    setProofPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [proofFile]);

  if (items.length === 0 && !pendingPayment) {
    return <Navigate to="/cart" replace />;
  }

  const estimateLines = items.map(item => buildCartLine(item, addonCatalogLoading ? null : addonCatalog));
  const pendingLines = pendingPayment
    ? (Array.isArray(rentalData?.items) && rentalData.items.length > 0
        ? rentalData.items.map(buildServerLine)
        : (pendingPayment.lines || []))
    : [];
  const lines = pendingPayment ? pendingLines : estimateLines;
  const summary = summarizeLines(
    lines,
    pendingPayment ? (rentalData?.grand_total ?? pendingPayment.grandTotal) : undefined,
  );
  const bookingCode = rentalData?.booking_code || pendingPayment?.bookingCode;
  const needsProof = paymentMethod !== 'cash';
  const hasAddons = items.some(item => (item.addons || []).length > 0);
  const proofMissing = needsProof && !proofFile;
  const hasBlockingItemError = checkoutErrors.some(entry => entry.itemIndex != null);
  const canSubmit = !loading
    && !validating
    && !proofMissing
    && !hasBlockingItemError
    && !(addonCatalogLoading && hasAddons);

  const copyText = async (text, message) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(message);
    } catch {
      toast.error('Gagal menyalin. Silakan salin manual.');
    }
  };

  const handleCopyAmount = async () => {
    await copyText(String(Math.round(summary.dp)), 'Nominal DP disalin.');
    setCopiedAmount(true);
    setTimeout(() => setCopiedAmount(false), 2000);
  };

  const validateProof = (file) => {
    if (!ALLOWED_PROOF_TYPES.includes(file.type)) {
      setProofError('Format bukti pembayaran harus JPG, PNG, atau PDF.');
      return false;
    }
    if (file.size > MAX_PROOF_SIZE) {
      setProofError('Ukuran bukti pembayaran maksimal 5 MB.');
      return false;
    }
    setProofError(null);
    return true;
  };

  const handleProofChange = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) return;
    if (validateProof(file)) setProofFile(file);
    event.target.value = '';
  };

  const handleProofDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0] || null;
    if (file && validateProof(file)) setProofFile(file);
  };

  const clearProof = () => {
    setProofFile(null);
    setProofError(null);
  };

  const handleCancelOrder = async () => {
    if (!pendingPayment?.rentalId) return;
    if (!window.confirm('Yakin ingin membatalkan pesanan ini?')) return;

    setLoading(true);
    setError(null);
    try {
      await client.put(`/api/rentals/${pendingPayment.rentalId}/cancel`);
      localStorage.removeItem(PENDING_PAYMENT_KEY);
      setPendingPayment(null);
      toast.info('Pesanan dibatalkan.');
      navigate('/vehicles');
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const helper = proofMissing
    ? 'Unggah bukti pembayaran untuk melanjutkan.'
    : (addonCatalogLoading && hasAddons)
      ? 'Memuat layanan tambahan...'
      : hasBlockingItemError
        ? 'Perbaiki item bermasalah di keranjang.'
        : null;

  const handleCheckout = async (event) => {
    event.preventDefault();
    if (submitGuardRef.current) return;

    setError(null);
    setCheckoutErrors([]);

    if (!pendingPayment) {
      const invalidItem = items.find(item => getItemDays(item) < 1);
      if (invalidItem) {
        setError(`Kendaraan "${invalidItem.name}": tanggal selesai harus setelah tanggal mulai.`);
        return;
      }
    }

    if (needsProof && !proofFile) {
      setError('Unggah bukti pembayaran untuk melanjutkan.');
      return;
    }

    submitGuardRef.current = true;
    setLoading(true);

    try {
      let rentalId = pendingPayment?.rentalId;
      let grandTotal = Number(rentalData?.grand_total ?? pendingPayment?.grandTotal ?? 0);

      if (!rentalId) {
        if (addonCatalogLoading && hasAddons) {
          throw new Error('Katalog layanan tambahan masih dimuat. Mohon tunggu beberapa saat lalu coba lagi.');
        }
        if (addonCatalog.length === 0 && hasAddons) {
          throw new Error('Katalog layanan tambahan tidak tersedia. Muat ulang halaman, atau hapus layanan tambahan dari keranjang.');
        }

        const payloadItems = items.map(item => {
          const payload = {
            vehicle_id: item.vehicle_id,
            start_date: item.start_date,
            end_date: item.end_date,
          };

          if (Array.isArray(item.addons) && item.addons.length > 0) {
            const selectedAddons = resolveCartAddons(
              item.addons,
              addonCatalog,
              getItemDays(item),
            );
            const unavailableAddon = selectedAddons.find(addon => addon.unavailable || !addon.addon_id);
            if (unavailableAddon) {
              throw new Error(`Layanan tambahan "${unavailableAddon.addon_name}" sudah tidak aktif. Hapus dari keranjang sebelum checkout.`);
            }

            payload.addons = selectedAddons.map(addon => ({
              addon_id: Number(addon.addon_id),
              quantity: Math.max(1, Math.floor(Number(addon.quantity) || 1)),
            }));
          }

          return payload;
        });

        const rentalRes = await client.post('/api/rentals/checkout', {
          items: payloadItems,
          notes: notes.trim(),
        });

        const rental = rentalRes.data?.rental || rentalRes.data?.data || rentalRes.data;
        rentalId = rental.id;
        grandTotal = Number(rental.grand_total ?? rentalRes.data?.grand_total);

        if (!rentalId) {
          throw new Error('Gagal mendapatkan ID pesanan dari server.');
        }
        if (!Number.isFinite(grandTotal) || grandTotal < 0) {
          throw new Error('Total pesanan dari server tidak valid. Silakan ulangi checkout.');
        }

        const ownEstimate = summarizeLines(estimateLines).grandTotal;
        if (Math.abs(grandTotal - ownEstimate) > 0.5) {
          setPriceNotice(
            `Total akhir dari server ${formatRupiah(grandTotal)} berbeda dari estimasi ${formatRupiah(ownEstimate)}. Nilai server yang dipakai.`,
          );
        }

        clearCart();
        localStorage.removeItem(CART_ERRORS_KEY);

        const pending = { rentalId, grandTotal, bookingCode: rental.booking_code, lines: estimateLines };
        localStorage.setItem(PENDING_PAYMENT_KEY, JSON.stringify(pending));
        setPendingPayment(pending);

        try {
          const rentalDataRes = await client.get(`/api/rentals/${rentalId}`);
          setRentalData(rentalDataRes.data.data || rentalDataRes.data);
        } catch (err) {
          console.error('Gagal memuat rincian pesanan:', err);
        }
      }

      const dpAmount = Math.ceil(grandTotal * DP_RATE);
      const formData = new FormData();
      formData.append('rental_id', rentalId);
      formData.append('payment_type', 'dp');
      formData.append('payment_method', paymentMethod);
      formData.append('amount', dpAmount);
      if (proofFile) formData.append('payment_proof', proofFile);

      await client.post('/api/payments', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      localStorage.removeItem(PENDING_PAYMENT_KEY);
      localStorage.removeItem(CART_ERRORS_KEY);
      toast.success('Pembayaran DP berhasil dikirim. Pesanan Anda sedang diproses.');
      navigate('/rentals');
    } catch (err) {
      const parsedErrors = parseCheckoutErrors(err, items);
      if (parsedErrors.length > 0) {
        setCheckoutErrors(parsedErrors);
        const marked = parsedErrors
          .filter(entry => entry.itemIndex != null && items[entry.itemIndex])
          .map(entry => ({ vehicle_id: items[entry.itemIndex].vehicle_id, message: entry.error }));
        if (marked.length > 0) {
          localStorage.setItem(CART_ERRORS_KEY, JSON.stringify(marked));
        }
        const errorMsg = parsedErrors.map(entry => `${entry.itemName}: ${entry.error}`).join('; ');
        setError(errorMsg);
        toast.error('Checkout gagal. Periksa kendaraan yang Anda pilih.');
      } else {
        const errMsg = handleApiError(err);
        setError(errMsg);
        toast.error(errMsg);
      }
    } finally {
      setLoading(false);
      submitGuardRef.current = false;
    }
  };

  if (loadingRental) {
    return (
      <PageContainer className="py-10">
        <div className="mb-6 h-5 w-56 animate-pulse rounded bg-raised" />
        <div className="mb-8 h-10 w-1/3 animate-pulse rounded bg-raised" />
        <div className="flex flex-col gap-8 md:flex-row">
          <div className="w-full space-y-6 md:w-2/3">
            <div className="h-64 animate-pulse rounded-3xl bg-card" />
            <div className="h-80 animate-pulse rounded-3xl bg-card" />
          </div>
          <div className="w-full md:w-1/3">
            <div className="h-96 animate-pulse rounded-3xl bg-card" />
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="py-6 pb-28 md:py-10 lg:pb-10">
      <CheckoutProgress active={2} />

      <div className="mb-6">
        {!pendingPayment && (
          <Link
            to="/cart"
            className="inline-flex min-h-11 sm:min-h-9 items-center text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
          >
            Kembali ke keranjang
          </Link>
        )}
        <h1 className="mt-2 text-h1 font-extrabold tracking-tight text-white">
          {pendingPayment ? 'Pembayaran DP' : 'Checkout'}
        </h1>
        <p className="mt-1 font-medium text-ink-muted">
          {pendingPayment
            ? 'Selesaikan pembayaran DP untuk mengonfirmasi pesanan Anda.'
            : 'Periksa pesanan, pilih metode pembayaran, lalu selesaikan pembayaran DP.'}
        </p>
      </div>

      {pendingPayment && (
        <div className="mb-6 rounded-2xl border border-warning/50 bg-warning-soft p-4" role="alert">
          <p className="font-bold text-warning">
            Pesanan {bookingCode || `#${pendingPayment.rentalId}`} sudah dibuat, bukti pembayaran belum terkirim.
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            Pesanan tersimpan di Riwayat Sewa. Unggah bukti lalu kirim ulang tanpa membuat pesanan baru.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link
              to="/rentals"
              className="inline-flex min-h-11 sm:min-h-9 items-center rounded-lg bg-white px-3 text-sm font-semibold text-black"
            >
              Riwayat Sewa
            </Link>
            <button
              type="button"
              onClick={handleCancelOrder}
              disabled={loading}
              className="min-h-11 sm:min-h-9 rounded-lg px-3 text-sm font-semibold text-ink-secondary underline underline-offset-2 transition-colors hover:text-white disabled:opacity-50"
            >
              Batalkan Pesanan
            </button>
          </div>
        </div>
      )}

      {priceNotice && (
        <div className="mb-6 rounded-xl border border-info/40 bg-info-soft p-4 text-sm font-medium text-ink-secondary" role="status">
          {priceNotice}
        </div>
      )}

      {error && (
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-danger/40 bg-danger-soft p-4 text-sm font-medium text-ink" role="alert" aria-live="assertive">
          <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-danger" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleCheckout} className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
        <div className="flex flex-col gap-6 md:col-span-2">
          <section className="rounded-3xl border border-line bg-card p-5 md:p-6">
            <h2 className="text-xl font-bold text-white">Metode Pembayaran</h2>
            <RadioGroup
              value={paymentMethod}
              onValueChange={setPaymentMethod}
              className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3"
              aria-label="Metode pembayaran DP"
            >
              {PAYMENT_METHODS.map(method => {
                const selected = paymentMethod === method.id;
                return (
                  <label
                    key={method.id}
                    htmlFor={`payment-method-${method.id}`}
                    className={`flex min-h-24 cursor-pointer flex-col justify-between rounded-2xl border p-4 transition-colors ${
                      selected
                        ? 'border-white bg-raised ring-1 ring-white'
                        : 'border-line hover:border-line-strong hover:bg-raised/60'
                    }`}
                  >
                    <RadioGroupItem
                      value={method.id}
                      id={`payment-method-${method.id}`}
                      className="sr-only"
                    />
                    <span className="flex items-start justify-between gap-2">
                      <span>
                        <span className="block text-base font-bold text-white">{method.label}</span>
                        <span className="mt-0.5 block text-xs text-ink-muted">{method.description}</span>
                      </span>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          selected ? 'border-white bg-white text-black' : 'border-line-strong text-transparent'
                        }`}
                        aria-hidden="true"
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                    </span>
                  </label>
                );
              })}
            </RadioGroup>
          </section>

          <section className="rounded-3xl border border-line bg-card p-5 md:p-6">
            <h2 className="text-xl font-bold text-white">Instruksi Pembayaran</h2>

            <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  DP dibayar sekarang (30%)
                </p>
                <p className="mt-1 text-3xl font-extrabold text-white tnum">{formatRupiah(summary.dp)}</p>
              </div>
              <button
                type="button"
                onClick={handleCopyAmount}
                className="inline-flex min-h-11 sm:min-h-10 items-center gap-2 rounded-xl border border-line-strong px-3 text-sm font-semibold text-ink transition-colors hover:bg-raised"
              >
                {copiedAmount ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                {copiedAmount ? 'Tersalin' : 'Salin nominal'}
              </button>
            </div>

            {paymentMethod === 'transfer' && (
              <div className="mt-5 border-t border-line pt-4">
                <p className="text-sm font-semibold text-ink-secondary">
                  Transfer ke salah satu rekening berikut.
                </p>
                <ul className="mt-2 divide-y divide-line">
                  {BANK_ACCOUNTS.map(bank => (
                    <li key={bank.id} className="flex items-start justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">{bank.bank}</p>
                        <p className="font-mono text-base font-bold tracking-wide text-white">
                          {bank.accountNumber}
                        </p>
                        <p className="text-xs text-ink-muted">a.n. {bank.accountName}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(bank.accountNumber, `Nomor rekening ${bank.bank} disalin.`)}
                        className="min-h-11 sm:min-h-10 shrink-0 rounded-lg border border-line-strong px-3 text-xs font-bold text-ink transition-colors hover:bg-raised"
                      >
                        Salin
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {paymentMethod === 'qris' && (
              <div className="mt-5 border-t border-line pt-4">
                <p className="text-sm font-semibold text-ink-secondary">
                  Pindai QRIS berikut, lalu unggah bukti pembayaran.
                </p>
                <div className="mt-3 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                  <img
                    src={QRIS_IMAGE_URL}
                    alt="Kode QRIS pembayaran Rental Karsa"
                    className="h-40 w-40 rounded-xl border border-line bg-white object-contain p-2"
                  />
                  <p className="text-xs font-medium text-ink-muted">
                    Gopay, OVO, Dana, LinkAja, ShopeePay. Pastikan nominal sesuai DP yang tertera.
                  </p>
                </div>
              </div>
            )}

            {paymentMethod === 'transfer' && BANK_ACCOUNTS.length === 0 && (
              <p className="mt-5 border-t border-line pt-4 text-sm text-danger" role="alert">
                Rekening transfer belum dikonfigurasi. Hubungi admin Rental Karsa.
              </p>
            )}

            {paymentMethod === 'cash' && (
              <p className="mt-5 border-t border-line pt-4 text-sm text-ink-secondary">
                Pembayaran tunai dilakukan saat pengambilan unit.
              </p>
            )}

            {needsProof && (
              <div className="mt-5 border-t border-line pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-white">Bukti pembayaran</p>
                  <span className="rounded bg-raised px-2 py-0.5 text-3xs font-bold uppercase tracking-wide text-ink-secondary">
                    Wajib
                  </span>
                </div>

                <input
                  ref={proofInputRef}
                  id="payment_proof"
                  name="payment_proof"
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={handleProofChange}
                  className="sr-only"
                />

                {proofFile ? (
                  <div className="mt-2 flex items-center gap-3 rounded-xl border border-line bg-raised/50 p-3">
                    {proofPreview ? (
                      <img
                        src={proofPreview}
                        alt="Pratinjau bukti pembayaran"
                        className="h-16 w-16 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-raised text-ink-secondary">
                        <FileText className="h-7 w-7" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{proofFile.name}</p>
                      <p className="text-xs text-ink-muted">{formatFileSize(proofFile.size)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => proofInputRef.current?.click()}
                      className="min-h-11 sm:min-h-9 shrink-0 rounded-lg border border-line-strong px-2.5 text-xs font-bold text-ink transition-colors hover:bg-raised"
                    >
                      Ganti
                    </button>
                    <button
                      type="button"
                      onClick={clearProof}
                      className="flex min-h-11 sm:min-h-9 min-w-11 sm:min-w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-raised hover:text-ink"
                      aria-label="Hapus bukti pembayaran"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => proofInputRef.current?.click()}
                    onDragOver={event => {
                      event.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleProofDrop}
                    className={`mt-2 flex min-h-32 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                      dragActive ? 'border-white bg-raised' : 'border-line-strong bg-raised/40 hover:border-white'
                    }`}
                  >
                    <Upload className="h-6 w-6 text-ink-secondary" aria-hidden="true" />
                    <span className="mt-2 text-sm font-semibold text-white">Klik atau seret file ke sini</span>
                    <span className="mt-0.5 text-xs text-ink-muted">JPG, PNG, atau PDF, maksimal 5 MB</span>
                  </button>
                )}

                {proofError && (
                  <p className="mt-2 text-xs font-semibold text-danger" role="alert">
                    {proofError}
                  </p>
                )}
              </div>
            )}
          </section>

          {!pendingPayment && (
            <section className="rounded-2xl border border-line bg-card p-4">
              <label htmlFor="checkout-notes" className="text-sm font-semibold text-white">
                Catatan tambahan <span className="font-normal text-ink-muted">(opsional)</span>
              </label>
              <textarea
                id="checkout-notes"
                value={notes}
                onChange={event => setNotes(event.target.value)}
                rows="2"
                placeholder="Misal: minta mobil diantar ke bandara."
                className="mt-2 w-full rounded-xl border border-line bg-raised p-3 text-sm text-white placeholder:text-ink-muted focus:border-white focus:outline-none"
              />
            </section>
          )}
        </div>

        <div className="md:col-span-1">
          <OrderSummary
            lines={lines}
            summary={summary}
            actionLabel={pendingPayment ? 'Kirim ulang bukti' : 'Konfirmasi Pesanan'}
            actionType="submit"
            actionDisabled={!canSubmit}
            actionLoading={loading}
            helper={helper}
          />
        </div>
      </form>
    </PageContainer>
  );
}
