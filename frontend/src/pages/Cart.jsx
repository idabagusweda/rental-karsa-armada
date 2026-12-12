import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatRupiah } from '../utils/format';
import { revalidateCart } from '../utils/cartValidator';
import { getAddons } from '../api/addonService';
import { calculateAddonLineTotal } from '../utils/cartAddons';
import { buildCartLine, summarizeLines, getItemDays } from '../utils/pricing';
import { Checkbox } from '../components/ui/checkbox';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../components/ui/alert-dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../components/ui/tooltip';
import { ChevronDown, Trash2 } from 'lucide-react';
import VehicleImage from '../components/VehicleImage';
import EmptyState from '../components/EmptyState';
import PageContainer from '../components/PageContainer';
import CheckoutProgress from '../components/CheckoutProgress';
import DateRange from '../components/DateRange';
import OrderSummary from '../components/OrderSummary';

const CART_ERRORS_KEY = 'rental_karsa_cart_errors';

function readCartErrors() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_ERRORS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isAddonSelected(item, addonId) {
  return (item.addons || []).some(addon => String(addon.addon_id) === String(addonId));
}

export default function Cart() {
  const { items, addItem, removeItem, updateItem, clearCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [validating, setValidating] = useState(false);
  const [invalidItems, setInvalidItems] = useState([]);
  const [freshData, setFreshData] = useState(new Map());
  const [cartErrors, setCartErrors] = useState(readCartErrors);
  const [addonCatalog, setAddonCatalog] = useState([]);
  const [addonsLoading, setAddonsLoading] = useState(true);
  const [addonsError, setAddonsError] = useState(null);
  const [addonsReload, setAddonsReload] = useState(0);
  const [openAddons, setOpenAddons] = useState(() => new Set());

  const cartSignature = items
    .map(item => [
      item.cart_item_id,
      item.vehicle_id,
      item.start_date,
      item.end_date,
      (item.addons || []).map(addon => `${addon.addon_id ?? addon.addon_name}:${addon.quantity ?? 1}`).join('|'),
    ].join(':'))
    .join(',');

  const itemsRef = useRef(items);
  itemsRef.current = items;

  const persistFreshData = useCallback((freshMap) => {
    freshMap.forEach((vehicle, vehicleId) => {
      const item = itemsRef.current.find(it => String(it.vehicle_id) === String(vehicleId));
      if (!item || !vehicle) return;
      const updates = {};
      if (Number(vehicle.daily_rate) !== Number(item.daily_rate)) {
        updates.daily_rate = Number(vehicle.daily_rate);
      }
      if (vehicle.name && vehicle.name !== item.name) {
        updates.name = vehicle.name;
      }
      if (vehicle.image_url !== undefined && vehicle.image_url !== item.image_url) {
        updates.image_url = vehicle.image_url;
      }
      if (Object.keys(updates).length > 0) {
        updateItemRef.current(item.cart_item_id, updates);
      }
    });
  }, []);

  const updateItemRef = useRef(updateItem);
  updateItemRef.current = updateItem;

  useEffect(() => {
    if (items.length === 0) return;

    setValidating(true);
    revalidateCart(items)
      .then(result => {
        setInvalidItems(result.invalidItems);
        setFreshData(result.freshData);
        persistFreshData(result.freshData);
      })
      .catch(err => {
        console.error('Cart revalidation failed:', err);
      })
      .finally(() => {
        setValidating(false);
      });
  }, [cartSignature, persistFreshData]);

  useEffect(() => {
    let ignore = false;
    setAddonsLoading(true);
    setAddonsError(null);
    getAddons()
      .then(data => {
        if (!ignore) setAddonCatalog(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        if (!ignore) setAddonsError(err.response?.data?.message || 'Katalog layanan tambahan gagal dimuat.');
      })
      .finally(() => {
        if (!ignore) setAddonsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [addonsReload]);

  const saveCartErrors = (next) => {
    setCartErrors(next);
    if (next.length > 0) {
      localStorage.setItem(CART_ERRORS_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(CART_ERRORS_KEY);
    }
  };

  const toggleAddon = (item, addon) => {
    const days = getItemDays(item);
    const selected = isAddonSelected(item, addon.id);
    const remaining = (item.addons || []).filter(
      selectedAddon => String(selectedAddon.addon_id) !== String(addon.id),
    );

    const nextAddons = selected
      ? remaining
      : [
          ...remaining,
          {
            addon_id: addon.id,
            addon_name: addon.name,
            quantity: 1,
            unit_price: Number(addon.price || 0),
            price_type: addon.price_type,
            price: calculateAddonLineTotal(addon, 1, days),
          },
        ];

    updateItem(item.cart_item_id, { addons: nextAddons });
  };

  const removeUnavailableAddon = (item, addonToRemove) => {
    const remaining = (item.addons || []).filter(addon => !(
      addon.unavailable
      && addon.addon_name === addonToRemove.addon_name
      && Number(addon.quantity) === Number(addonToRemove.quantity)
    ));
    updateItem(item.cart_item_id, { addons: remaining });
  };

  const toggleAddonPanel = (cartItemId) => {
    setOpenAddons(prev => {
      const next = new Set(prev);
      if (next.has(cartItemId)) {
        next.delete(cartItemId);
      } else {
        next.add(cartItemId);
      }
      return next;
    });
  };

  const handleRemoveItem = (item) => {
    removeItem(item);
    saveCartErrors(cartErrors.filter(error => String(error.vehicle_id) !== String(item.vehicle_id)));
    toast.addToast(`${item.name} dihapus dari keranjang.`, 'info', 6000, {
      label: 'Urungkan',
      onClick: () => addItem(item),
    });
  };

  const handleClearCart = () => {
    clearCart();
    saveCartErrors([]);
    toast.info('Keranjang dikosongkan.');
  };

  const displayItems = items.map(item => {
    const fresh = freshData.get(item.vehicle_id);
    const merged = {
      ...item,
      name: fresh?.name || item.name,
      image_url: fresh?.image_url ?? item.image_url,
      daily_rate: fresh?.daily_rate ?? item.daily_rate,
    };
    return { item, merged, line: buildCartLine(merged, addonsLoading ? null : addonCatalog) };
  });

  const lines = displayItems.map(entry => entry.line);
  const summary = summarizeLines(lines);

  const getItemError = (item) =>
    invalidItems.find(inv => inv.item.cart_item_id === item.cart_item_id)?.error
    || cartErrors.find(error => String(error.vehicle_id) === String(item.vehicle_id))?.message;

  const hasInvalidItems = invalidItems.length > 0 || cartErrors.length > 0;
  const hasUnavailableAddons = lines.some(line => (line.addons || []).some(addon => addon.unavailable));
  const canCheckout = !validating && !addonsLoading && !hasInvalidItems && !hasUnavailableAddons;
  const helper = validating
    ? 'Memeriksa ketersediaan kendaraan...'
    : hasInvalidItems
      ? 'Hapus item bermasalah untuk melanjutkan.'
      : hasUnavailableAddons
        ? 'Hapus layanan tambahan yang sudah tidak aktif untuk melanjutkan.'
        : null;

  if (items.length === 0) {
    return (
      <PageContainer className="min-h-[60vh] py-8">
        <EmptyState
          icon="cart"
          title="Keranjang Anda Kosong"
          message="Anda belum memilih kendaraan apa pun untuk disewa. Silakan jelajahi katalog kami."
          ctaText="Jelajahi Armada"
          ctaLink="/vehicles"
        />
      </PageContainer>
    );
  }

  return (
    <TooltipProvider>
      <PageContainer className="py-6 pb-28 md:py-10 lg:pb-10">
        <CheckoutProgress active={1} />

        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-h1 font-extrabold tracking-tight text-white">Keranjang Sewa</h1>
            <p className="mt-1 font-medium text-ink-muted">
              {items.length} kendaraan di keranjang.
            </p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                type="button"
                className="min-h-11 self-start rounded-lg px-3 text-sm font-semibold text-ink-muted transition-colors hover:bg-raised hover:text-ink sm:self-auto"
              >
                Kosongkan Keranjang
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Kosongkan keranjang?</AlertDialogTitle>
                <AlertDialogDescription>
                  Semua kendaraan dan layanan tambahan di keranjang akan dihapus.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Batal</AlertDialogCancel>
                <AlertDialogAction onClick={handleClearCart}>Kosongkan</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
          <div className="flex flex-col gap-4 md:col-span-2">
            {validating && (
              <div className="flex items-center gap-2 rounded-xl border border-line bg-card px-4 py-3 text-sm text-ink-secondary" role="status">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink-muted border-t-transparent" aria-hidden="true" />
                Memeriksa ketersediaan dan harga...
              </div>
            )}

            {displayItems.map(({ item, merged, line }) => {
              const itemError = getItemError(item);
              const isInvalid = Boolean(itemError);
              const selectedAddons = (line.addons || []).filter(addon => !addon.unavailable);
              const selectedAddonsCost = selectedAddons.reduce((sum, addon) => sum + Number(addon.price || 0), 0);
              const isAddonOpen = openAddons.has(item.cart_item_id);
              const priceChanged = Number(merged.daily_rate) !== Number(item.daily_rate);

              return (
                <article
                  key={item.cart_item_id}
                  className={`flex min-h-40 gap-3 rounded-3xl border bg-card p-3 transition-colors sm:gap-5 sm:p-4 ${
                    isInvalid ? 'border-warning/60' : 'border-line'
                  }`}
                >
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-raised sm:h-28 sm:w-40">
                    <VehicleImage vehicle={merged} className="absolute inset-0 h-full w-full object-contain p-2" />
                    {isInvalid && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-bold text-warning">
                        Tidak tersedia
                      </div>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className={`min-w-0 text-base font-extrabold leading-snug sm:text-lg ${isInvalid ? 'text-ink-muted line-through' : 'text-white'}`}>
                        {merged.name}
                      </h2>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item)}
                            className="min-h-11 min-w-11 shrink-0 rounded-lg p-2 text-ink-muted transition-colors hover:bg-raised hover:text-ink"
                            aria-label="Hapus dari keranjang"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>Hapus dari keranjang</TooltipContent>
                      </Tooltip>
                    </div>
                    <DateRange
                      start={merged.start_date}
                      end={merged.end_date}
                      days={line.days}
                      className="mt-1 block text-xs font-medium text-ink-muted sm:text-sm"
                    />

                    {itemError && (
                      <p className="mt-2 rounded-lg bg-warning-soft px-2.5 py-2 text-xs font-semibold text-warning" role="alert">
                        {itemError}
                      </p>
                    )}

                    <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-2">
                      <div className="min-w-0">
                        <p className="text-xs text-ink-secondary tnum sm:whitespace-nowrap sm:text-sm">
                          {formatRupiah(line.dailyRate)} x {line.days} hari
                        </p>
                        {priceChanged && !isInvalid && (
                          <p className="mt-0.5 text-xs font-semibold text-info">Harga diperbarui</p>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="block text-3xs font-bold uppercase tracking-wider text-ink-muted">Subtotal sewa</span>
                        <span className={`block text-base font-extrabold tnum sm:text-lg ${isInvalid ? 'text-ink-muted line-through' : 'text-white'}`}>
                          {formatRupiah(line.rentalSubtotal)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-1 border-t border-line pt-1">
                      <button
                        type="button"
                        onClick={() => toggleAddonPanel(item.cart_item_id)}
                        aria-expanded={isAddonOpen}
                        aria-controls={`addons-${item.cart_item_id}`}
                        className="flex min-h-11 sm:min-h-9 w-full items-center justify-between gap-3 rounded-lg text-left text-xs text-ink-secondary transition-colors hover:text-ink sm:text-sm"
                      >
                        <span className="font-semibold">
                          {selectedAddons.length > 0
                            ? `${selectedAddons.length} layanan dipilih`
                            : 'Layanan tambahan'}
                        </span>
                        <span className="flex items-center gap-2">
                          {selectedAddonsCost > 0 && (
                            <span className="font-bold text-ink tnum">{formatRupiah(selectedAddonsCost)}</span>
                          )}
                          <ChevronDown
                            className={`h-4 w-4 transition-transform ${isAddonOpen ? 'rotate-180' : ''}`}
                            aria-hidden="true"
                          />
                        </span>
                      </button>

                      {isAddonOpen && (
                        <div id={`addons-${item.cart_item_id}`} className="pb-1 pt-1">
                          {addonsLoading && <p className="py-2 text-xs text-ink-muted">Memuat layanan tambahan...</p>}
                          {addonsError && (
                            <div className="flex flex-wrap items-center gap-2 py-2" role="alert">
                              <p className="text-xs text-danger">{addonsError}</p>
                              <button
                                type="button"
                                onClick={() => setAddonsReload(value => value + 1)}
                                className="min-h-11 sm:min-h-9 rounded-lg border border-line px-3 text-xs font-semibold text-ink"
                              >
                                Coba lagi
                              </button>
                            </div>
                          )}
                          {!addonsLoading && !addonsError && addonCatalog.length === 0 && (
                            <p className="py-2 text-xs text-ink-muted">Tidak ada layanan tambahan aktif.</p>
                          )}
                          <div className="divide-y divide-line">
                            {addonCatalog.map(addon => (
                              <label
                                key={addon.id}
                                className="flex cursor-pointer items-start justify-between gap-3 py-3"
                              >
                                <span className="flex min-w-0 items-start gap-3">
                                  <Checkbox
                                    checked={isAddonSelected(item, addon.id)}
                                    onCheckedChange={() => toggleAddon(item, addon)}
                                    className="mt-0.5"
                                    aria-label={`${addon.name} untuk ${merged.name}`}
                                  />
                                  <span className="min-w-0">
                                    <span className="block text-sm font-semibold text-white">{addon.name}</span>
                                    <span className="mt-0.5 block text-xs text-ink-muted">{addon.description}</span>
                                    <span className="mt-1 block text-xs font-medium text-ink-secondary tnum">
                                      {formatRupiah(addon.price)} {addon.price_type === 'per_day' ? 'per hari' : 'sekali sewa'}
                                    </span>
                                  </span>
                                </span>
                              </label>
                            ))}
                          </div>

                          {(line.addons || []).filter(addon => addon.unavailable).map((addon, addonIndex) => (
                            <div key={`legacy-${addonIndex}`} className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-ink-secondary">
                                  {addon.addon_name} x {addon.quantity}
                                </p>
                                <p className="text-xs text-ink-muted">Layanan lama sudah tidak tersedia.</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeUnavailableAddon(item, addon)}
                                className="min-h-11 sm:min-h-9 shrink-0 rounded-lg px-2 text-xs font-bold text-white underline underline-offset-2"
                              >
                                Hapus
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="md:col-span-1">
            <OrderSummary
              lines={lines}
              summary={summary}
              actionLabel="Lanjutkan ke Pembayaran DP"
              actionType="button"
              onAction={() => navigate('/checkout')}
              actionDisabled={!canCheckout}
              helper={helper}
              footnote="Anda hanya perlu membayar DP sebesar 30% untuk mengamankan pesanan."
            />
          </div>
        </div>
      </PageContainer>
    </TooltipProvider>
  );
}
