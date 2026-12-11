import { useCallback, useEffect, useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import { Button } from "../../components/ui/button";
import { Skeleton } from "../../components/ui/skeleton";
import StatusBadge from "../../components/ui/status-badge";
import Switch from "../../components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../../components/ui/dialog";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../../components/ui/table";
import { ErrorBanner, SuccessBanner, EmptyState } from "../../components/ui/feedback";
import { Plus, RefreshCw, Pencil, Trash2, Puzzle } from "lucide-react";
import ConfirmDialog from "../../components/ConfirmDialog";
import {
  createAdminAddon,
  deleteAdminAddon,
  getAdminAddons,
  updateAdminAddon,
  updateAdminAddonStatus,
} from "../../api/adminService";
import { formatRupiah } from "../../utils/format";

const emptyForm = {
  name: "",
  description: "",
  price: "",
  price_type: "per_day",
  is_active: true,
};

function getErrorMessage(error) {
  const validation = error.response?.data?.errors;
  if (validation) return Object.values(validation).flat().join(" ");
  return (
    error.response?.data?.message || "Terjadi kesalahan. Silakan coba kembali."
  );
}

export default function AdminAddons() {
  const [addons, setAddons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddon, setEditingAddon] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [feedback, setFeedback] = useState("");
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    type: null,
    addon: null,
    loading: false,
  });

  const loadAddons = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await getAdminAddons();
      setAddons(Array.isArray(data) ? data : []);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAddons();
  }, [loadAddons]);

  const openCreate = () => {
    setEditingAddon(null);
    setForm(emptyForm);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (addon) => {
    setEditingAddon(addon);
    setForm({
      name: addon.name || "",
      description: addon.description || "",
      price: String(addon.price ?? ""),
      price_type: addon.price_type || "per_day",
      is_active: Boolean(addon.is_active),
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price: Number(form.price),
      price_type: form.price_type,
      is_active: Boolean(form.is_active),
    };

    try {
      if (editingAddon) {
        await updateAdminAddon(editingAddon.id, payload);
        setFeedback("Data add-on berhasil diperbarui.");
      } else {
        await createAdminAddon(payload);
        setFeedback("Add-on baru berhasil ditambahkan.");
      }
      setModalOpen(false);
      await loadAddons();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = (addon) => {
    setConfirmState({ isOpen: true, type: "toggle", addon, loading: false });
  };

  const handleDelete = (addon) => {
    setConfirmState({ isOpen: true, type: "delete", addon, loading: false });
  };

  const closeConfirm = () =>
    setConfirmState({ isOpen: false, type: null, addon: null, loading: false });

  const handleConfirmAction = async () => {
    const { type, addon } = confirmState;
    if (!type || !addon) return;

    setConfirmState((prev) => ({ ...prev, loading: true }));
    const nextStatus = type === "delete" ? false : !addon.is_active;

    try {
      if (type === "toggle") {
        await updateAdminAddonStatus(addon.id, nextStatus);
        setAddons((current) =>
          current.map((item) =>
            item.id === addon.id ? { ...item, is_active: nextStatus } : item,
          ),
        );
        setFeedback(
          nextStatus
            ? "Add-on berhasil diaktifkan."
            : "Add-on berhasil dinonaktifkan.",
        );
      } else {
        await deleteAdminAddon(addon.id);
        setAddons((current) =>
          current.map((item) =>
            item.id === addon.id ? { ...item, is_active: false } : item,
          ),
        );
        setFeedback(
          "Add-on berhasil dihapus dari katalog. Histori transaksi lama tetap aman.",
        );
      }
      closeConfirm();
    } catch (error) {
      setLoadError(getErrorMessage(error));
      closeConfirm();
    }
  };

  const confirmIsActivate =
    confirmState.type === "toggle" && confirmState.addon && !confirmState.addon.is_active;

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">
            Master Add-on
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Kelola layanan tambahan yang dapat dipilih pelanggan saat checkout.
          </p>
        </div>
        <Button size="sm" onClick={openCreate} className="self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          Tambah Add-on
        </Button>
      </div>

      <SuccessBanner message={feedback} onClose={() => setFeedback("")} />
      <ErrorBanner message={loadError} onRetry={loadAddons} />

      <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-ink">Daftar Add-on</h2>
            <p className="text-[12px] text-ink-muted mt-0.5">
              {addons.length} data katalog
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={loadAddons}
            loading={loading}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Segarkan
          </Button>
        </div>

        {loading ? (
          <div className="p-4 space-y-3">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : addons.length === 0 ? (
          <EmptyState
            icon={Puzzle}
            title="Belum ada add-on"
            description="Tambahkan katalog pertama agar muncul sebagai pilihan saat pelanggan checkout."
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-4 h-4" />
                Tambah Add-on
              </Button>
            }
          />
        ) : (
          <Table className="min-w-[860px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Add-on</TableHead>
                <TableHead>Harga</TableHead>
                <TableHead>Tipe Harga</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="sticky right-0 bg-card pr-4 text-right">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {addons.map((addon) => (
                <TableRow key={addon.id}>
                  <TableCell className="pl-4 max-w-md">
                    <p className="font-semibold text-ink">{addon.name}</p>
                    <p className="mt-0.5 text-[12px] text-ink-muted line-clamp-2">
                      {addon.description || "Tidak ada deskripsi."}
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-[13px] font-semibold text-ink tnum">
                    {formatRupiah(addon.price)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-[13px] text-ink-secondary">
                    {addon.price_type === "per_day" ? "Per hari" : "Sekali sewa"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      kind="addon"
                      status={addon.is_active ? "active" : "inactive"}
                    />
                  </TableCell>
                  <TableCell className="sticky right-0 bg-card pr-4">
                    <div className="flex items-center justify-end gap-1">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disableRipple
                              onClick={() => openEdit(addon)}
                              aria-label={`Edit ${addon.name}`}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Edit add-on</TooltipContent>
                        </Tooltip>

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Switch
                              checked={Boolean(addon.is_active)}
                              onCheckedChange={() => handleToggleStatus(addon)}
                              aria-label={
                                addon.is_active
                                  ? `Nonaktifkan ${addon.name}`
                                  : `Aktifkan ${addon.name}`
                              }
                            />
                          </TooltipTrigger>
                          <TooltipContent>
                            {addon.is_active ? "Nonaktifkan" : "Aktifkan"}
                          </TooltipContent>
                        </Tooltip>

                        {addon.is_active && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disableRipple
                                onClick={() => handleDelete(addon)}
                                aria-label={`Hapus ${addon.name}`}
                                className="hover:text-danger hover:bg-danger-soft"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Hapus add-on</TooltipContent>
                          </Tooltip>
                        )}
                      </TooltipProvider>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog
        open={modalOpen}
        onOpenChange={(open) => !open && !saving && setModalOpen(false)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingAddon ? "Edit Add-on" : "Tambah Add-on"}
            </DialogTitle>
            <DialogDescription>
              Harga dan status katalog tersimpan di database.
            </DialogDescription>
          </DialogHeader>

          {formError && <ErrorBanner message={formError} className="mb-0" />}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink-secondary">
                Nama Add-on
              </span>
              <input
                required
                maxLength={255}
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                className="w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm text-ink outline-none focus:border-accent"
                placeholder="Contoh: Jasa Driver"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink-secondary">
                Deskripsi
              </span>
              <textarea
                rows={3}
                maxLength={2000}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                className="w-full resize-y rounded-xl border border-line bg-bg px-4 py-3 text-sm text-ink outline-none focus:border-accent"
                placeholder="Penjelasan singkat layanan tambahan"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-ink-secondary">
                  Harga (Rp)
                </span>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      price: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm text-ink outline-none focus:border-accent"
                  placeholder="150000"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-ink-secondary">
                  Tipe Harga
                </span>
                <select
                  value={form.price_type}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      price_type: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm text-ink outline-none focus:border-accent"
                >
                  <option value="per_day">Per hari</option>
                  <option value="one_time">Sekali sewa</option>
                </select>
              </label>
            </div>
            <label className="flex items-center gap-3 rounded-xl border border-line bg-bg p-3 text-sm text-ink-secondary">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    is_active: event.target.checked,
                  }))
                }
                className="h-4 w-4 accent-white"
              />
              Tampilkan sebagai add-on aktif untuk customer
            </label>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={() => setModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" loading={saving}>
                {editingAddon ? "Simpan Perubahan" : "Tambah Add-on"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        isOpen={confirmState.isOpen}
        onClose={closeConfirm}
        onConfirm={handleConfirmAction}
        loading={confirmState.loading}
        title={
          confirmState.type === "delete"
            ? `Hapus Add-on "${confirmState.addon?.name}"`
            : confirmIsActivate
              ? `Aktifkan Add-on "${confirmState.addon?.name}"`
              : `Nonaktifkan Add-on "${confirmState.addon?.name}"`
        }
        message={
          confirmState.type === "delete"
            ? "Add-on akan dihapus dari katalog customer, tetapi histori transaksi tetap disimpan. Lanjutkan?"
            : confirmIsActivate
              ? "Add-on akan kembali tampil sebagai pilihan saat pelanggan checkout. Lanjutkan?"
              : "Histori transaksi tidak akan dihapus. Add-on hanya disembunyikan dari customer. Lanjutkan?"
        }
        confirmLabel={
          confirmState.type === "delete"
            ? "Ya, Hapus"
            : confirmIsActivate
              ? "Ya, Aktifkan"
              : "Ya, Nonaktifkan"
        }
        confirmStyle={
          confirmState.type === "delete"
            ? "danger"
            : confirmIsActivate
              ? "primary"
              : "warning"
        }
      />
    </AdminLayout>
  );
}
