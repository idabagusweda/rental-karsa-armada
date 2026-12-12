import { useState, useEffect, useCallback } from "react";
import AdminLayout from "../../components/AdminLayout";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Skeleton } from "../../components/ui/skeleton";
import StatusBadge from "../../components/ui/status-badge";
import { getStatusLabel } from "../../lib/status-dictionary";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "../../components/ui/tabs";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "../../components/ui/select";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../../components/ui/table";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "../../components/ui/alert-dialog";
import { FolderCog, Plus, Pencil, Trash2, Search, CircleAlert } from "lucide-react";
import { formatRupiah } from "../../utils/format";
import { getVehicles, getCategories } from "../../api/vehicleService";
import {
  createAdminVehicle,
  updateAdminVehicle,
  deleteAdminVehicle,
  getAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
} from "../../api/adminService";
import VehicleImage from "../../components/VehicleImage";
import { useToast } from "../../context/ToastContext";

function VehicleModal({ isOpen, onClose, vehicle, categories, onSuccess }) {
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [dailyRate, setDailyRate] = useState("");
  const [status, setStatus] = useState("available");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (vehicle) {
      setName(vehicle.name || "");
      setCategoryId(vehicle.category_id || vehicle.category?.id || "");
      setLicensePlate(vehicle.license_plate || "");
      setDailyRate(vehicle.daily_rate || "");
      setStatus(
        vehicle.status === "rented"
          ? "available"
          : vehicle.status || "available",
      );
      setImagePreview(null);
      setImageFile(null);
    } else {
      setName("");
      setCategoryId(categories[0]?.id || "");
      setLicensePlate("");
      setDailyRate("");
      setStatus("available");
      setImageFile(null);
      setImagePreview(null);
    }
    setErrorMsg("");
  }, [vehicle, categories, isOpen]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setErrorMsg("");

      const formData = new FormData();
      formData.append("name", name);
      formData.append("category_id", categoryId);
      formData.append("license_plate", licensePlate.trim().toUpperCase());
      formData.append("daily_rate", dailyRate);
      formData.append("status", status);

      if (imageFile) {
        formData.append("image", imageFile);
      }

      if (vehicle) {
        await updateAdminVehicle(vehicle.id, formData);
        onSuccess?.("Data kendaraan berhasil diperbarui.");
      } else {
        await createAdminVehicle(formData);
        onSuccess?.("Kendaraan baru berhasil ditambahkan.");
      }
      onClose();
    } catch (err) {
      console.error("Error saving vehicle:", err);
      const msg =
        err.response?.data?.message ||
        Object.values(err.response?.data?.errors || {})[0]?.[0] ||
        "Gagal menyimpan kendaraan.";
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-card rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto border border-line"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-card border-b border-line px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
          <h2 className="text-xl font-bold text-ink">
            {vehicle ? "Edit Kendaraan" : "Tambah Kendaraan Baru"}
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-raised flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
            aria-label="Tutup"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {errorMsg && (
            <div className="mb-6 p-4 rounded-xl bg-danger-soft border border-danger/40 text-danger text-sm flex items-start gap-2" role="alert" aria-live="assertive">
              <svg className="w-5 h-5 shrink-0 text-danger mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="font-semibold">{errorMsg}</span>
            </div>
          )}

          <div className="space-y-5">
            <div>
              <label
                htmlFor="vehicle-name"
                className="block text-xs font-semibold text-ink-secondary mb-1.5 uppercase"
              >
                Nama Kendaraan
              </label>
              <input
                id="vehicle-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 border border-line bg-raised text-ink rounded-xl focus:outline-none focus:ring-1 focus:ring-accent text-sm"
                placeholder="Contoh: Toyota All New Avanza"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="category"
                  className="block text-xs font-semibold text-ink-secondary mb-1.5 uppercase"
                >
                  Kategori
                </label>
                <select
                  id="category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-4 py-2.5 border border-line bg-raised text-ink rounded-xl focus:outline-none focus:ring-1 focus:ring-accent text-sm"
                  required
                >
                  <option value="">Pilih Kategori</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="license-plate"
                  className="block text-xs font-semibold text-ink-secondary mb-1.5 uppercase"
                >
                  Plat Nomor
                </label>
                <input
                  id="license-plate"
                  type="text"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  className="w-full px-4 py-2.5 border border-line bg-raised text-ink rounded-xl focus:outline-none focus:ring-1 focus:ring-accent text-sm font-mono uppercase"
                  placeholder="DK 1234 AB"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="daily-rate"
                  className="block text-xs font-semibold text-ink-secondary mb-1.5 uppercase"
                >
                  Tarif Harian (Rp)
                </label>
                <input
                  id="daily-rate"
                  type="number"
                  value={dailyRate}
                  onChange={(e) => setDailyRate(e.target.value)}
                  className="w-full px-4 py-2.5 border border-line bg-raised text-ink rounded-xl focus:outline-none focus:ring-1 focus:ring-accent text-sm"
                  placeholder="350000"
                  min="0"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="status"
                  className="block text-xs font-semibold text-ink-secondary mb-1.5 uppercase"
                >
                  Status Awal
                </label>
                <select
                  id="status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-4 py-2.5 border border-line bg-raised text-ink rounded-xl focus:outline-none focus:ring-1 focus:ring-accent text-sm"
                  required
                >
                  <option value="available">Tersedia (Available)</option>
                  <option value="maintenance">Maintenance</option>
                </select>
                <p className="text-3xs text-ink-muted mt-1">
                  Status Disewa diatur otomatis oleh sistem serah terima.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="vehicle-image"
                className="block text-xs font-semibold text-ink-secondary mb-1.5 uppercase"
              >
                Foto Kendaraan
              </label>
              <input
                id="vehicle-image"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="w-full px-3 py-2 border border-line bg-raised text-ink rounded-xl focus:outline-none focus:ring-1 focus:ring-accent text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-accent file:text-black hover:file:bg-accent-hover file:cursor-pointer"
              />
              {imagePreview && (
                <div className="mt-3 relative rounded-xl overflow-hidden border border-line w-full h-36 bg-raised flex items-center justify-center">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="max-h-full max-w-full object-contain p-2"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 mt-8 pt-6 border-t border-line">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={submitting}
              className="flex-1"
            >
              Batal
            </Button>
            <Button
              type="submit"
              loading={submitting}
              className="flex-1"
            >
              {vehicle ? "Simpan Perubahan" : "Tambah Armada"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CategoryManageModal({ isOpen, onClose, onSuccess }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingCat, setEditingCat] = useState(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);

  const loadCats = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAdminCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadCats();
      resetForm();
    }
  }, [isOpen, loadCats]);

  const resetForm = () => {
    setEditingCat(null);
    setName("");
    setSlug("");
    setDescription("");
    setErrorMsg("");
  };

  const handleStartEdit = (cat) => {
    setEditingCat(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || "");
    setErrorMsg("");
  };

  const handleNameChange = (e) => {
    const val = e.target.value;
    setName(val);
    if (!editingCat) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, ""),
      );
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setErrorMsg("");
      const payload = { name, slug, description };
      if (editingCat) {
        await updateAdminCategory(editingCat.id, payload);
      } else {
        await createAdminCategory(payload);
      }
      resetForm();
      await loadCats();
      onSuccess?.("Kategori berhasil disimpan.");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Gagal menyimpan kategori.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (cat) => setPendingDelete(cat);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      setErrorMsg("");
      await deleteAdminCategory(pendingDelete.id);
      setPendingDelete(null);
      await loadCats();
      onSuccess?.("Kategori berhasil dihapus.");
    } catch (err) {
      setPendingDelete(null);
      setErrorMsg(
        err.response?.data?.message ||
          "Kategori tidak dapat dihapus karena masih digunakan kendaraan.",
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-card rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-line"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-card border-b border-line px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
          <h2 className="text-xl font-bold text-ink">
            Kelola Kategori Kendaraan
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-raised flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="p-6">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-danger-soft border border-danger/40 text-danger text-xs flex items-start gap-2" role="alert" aria-live="assertive">
              <svg className="w-4 h-4 shrink-0 text-danger mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="font-semibold">{errorMsg}</span>
            </div>
          )}

          {/* Form Create / Edit */}
          <form
            onSubmit={handleSave}
            className="mb-6 bg-raised p-4 rounded-xl border border-line"
          >
            <h3 className="text-sm font-semibold text-ink mb-3">
              {editingCat
                ? `Edit Kategori: ${editingCat.name}`
                : "+ Tambah Kategori Baru"}
            </h3>
            <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-2xs font-semibold text-ink-muted uppercase mb-1">
                  Nama Kategori
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={handleNameChange}
                  className="w-full px-3 py-2 bg-card border border-line rounded-lg text-ink text-xs focus:ring-1 focus:ring-accent outline-none"
                  placeholder="Contoh: City Car"
                  required
                />
              </div>
              <div>
                <label className="block text-2xs font-semibold text-ink-muted uppercase mb-1">
                  Slug URL
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full px-3 py-2 bg-card border border-line rounded-lg text-ink text-xs focus:ring-1 focus:ring-accent outline-none font-mono"
                  placeholder="city-car"
                  required
                />
              </div>
            </div>
            <div className="mb-3">
              <label className="block text-2xs font-semibold text-ink-muted uppercase mb-1">
                Deskripsi (Opsional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 bg-card border border-line rounded-lg text-ink text-xs focus:ring-1 focus:ring-accent outline-none"
                placeholder="Deskripsi singkat kategori armada..."
              />
            </div>
            <div className="flex gap-2 justify-end">
              {editingCat && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={resetForm}
                >
                  Batal Edit
                </Button>
              )}
              <Button type="submit" size="sm" loading={submitting}>
                {editingCat ? "Perbarui Kategori" : "Simpan Kategori"}
              </Button>
            </div>
          </form>

          {/* List Kategori */}
          <div>
            <h3 className="text-xs font-semibold text-ink-muted uppercase mb-2">
              Daftar Kategori Saat Ini ({categories.length})
            </h3>
            <div className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-card">
              {loading && (
                <p className="p-4 text-center text-xs text-ink-muted">
                  Memuat data kategori...
                </p>
              )}
              {!loading &&
                categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-3 flex items-center justify-between hover:bg-raised/40 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-bold text-ink">{cat.name}</p>
                      <p className="text-xs font-mono text-ink-muted">
                        slug: {cat.slug}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        disableRipple
                        onClick={() => handleStartEdit(cat)}
                        aria-label={`Edit kategori ${cat.name}`}
                        title="Edit kategori"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disableRipple
                        onClick={() => handleDelete(cat)}
                        className="hover:text-danger hover:bg-danger-soft"
                        aria-label={`Hapus kategori ${cat.name}`}
                        title="Hapus kategori"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus kategori?</AlertDialogTitle>
            <AlertDialogDescription>
              Kategori <strong className="text-ink">{pendingDelete?.name}</strong>{" "}
              akan dihapus permanen. Sistem menolak penghapusan bila kategori
              masih dipakai unit armada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction variant="danger" onClick={confirmDelete}>
              Ya, Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function DeleteConfirmModal({ isOpen, onClose, onConfirm, vehicle, deleting }) {
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus unit armada?</AlertDialogTitle>
          <AlertDialogDescription>
            {vehicle ? (
              <>
                Unit <strong className="text-ink">{vehicle.name}</strong> (
                {vehicle.license_plate}) akan dihapus dari daftar armada.
                Penghapusan bersifat soft delete dan ditolak sistem bila unit
                masih terkait sewa aktif.
              </>
            ) : (
              "Unit akan dihapus dari daftar armada."
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
          <AlertDialogAction
            variant="danger"
            disabled={deleting}
            onClick={(e) => {
              e.preventDefault();
              onConfirm(vehicle.id);
            }}
          >
            {deleting ? "Menghapus..." : "Ya, Hapus"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function VehicleManagement() {
  const toast = useToast();
  const [vehicles, setVehicles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [vData, cData] = await Promise.all([
        getVehicles(),
        getCategories(),
      ]);
      setVehicles(Array.isArray(vData) ? vData : []);
      setCategories(Array.isArray(cData) ? cData : []);
    } catch (err) {
      console.error("Error fetching admin vehicles:", err);
      setError(
        err.response?.data?.message || "Gagal memuat data armada dari server.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleEdit = (vehicle) => {
    setSelectedVehicle(vehicle);
    setIsModalOpen(true);
  };

  const handleDelete = async (vehicleId) => {
    try {
      setDeleting(true);
      const res = await deleteAdminVehicle(vehicleId);
      setFeedback(res.message || "Kendaraan berhasil dihapus.");
      setIsDeleteModalOpen(false);
      await loadData();
      setTimeout(() => setFeedback(""), 4000);
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Gagal menghapus kendaraan. Pastikan tidak ada sewa aktif.",
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleAddNew = () => {
    setSelectedVehicle(null);
    setIsModalOpen(true);
  };

  const handleSuccessFeedback = (msg) => {
    toast.success(msg);
    setFeedback(msg);
    loadData();
    setTimeout(() => setFeedback(""), 4000);
  };

  const statusCounts = {
    all: vehicles.length,
    available: vehicles.filter((v) => v.status === "available").length,
    rented: vehicles.filter((v) => v.status === "rented").length,
    maintenance: vehicles.filter((v) => v.status === "maintenance").length,
  };

  const filteredVehicles = vehicles.filter((v) => {
    const matchesStatus = filterStatus === "all" || v.status === filterStatus;
    const catId = v.category_id || v.category?.id;
    const matchesCategory =
      filterCategory === "all" || String(catId) === String(filterCategory);
    const q = searchQuery.toLowerCase();
    const nameMatch = (v.name || "").toLowerCase().includes(q);
    const plateMatch = (v.license_plate || "").toLowerCase().includes(q);
    return matchesStatus && matchesCategory && (nameMatch || plateMatch);
  });

  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageVehicles = filteredVehicles.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  useEffect(() => {
    setPage(1);
  }, [filterStatus, filterCategory, searchQuery]);

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">
            Kelola Armada
          </h1>
          <p className="text-ink-muted mt-1 text-sm">
            Manajemen master data armada sewa dan kategori kendaraan
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsCatModalOpen(true)}
          >
            <FolderCog className="w-4 h-4" />
            Kelola Kategori
          </Button>
          <Button size="sm" onClick={handleAddNew}>
            <Plus className="w-4 h-4" />
            Tambah Kendaraan
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-success/40 bg-success-soft px-4 py-3 text-sm font-medium text-success"
        >
          <span>{feedback}</span>
          <button
            onClick={() => setFeedback("")}
            className="text-xs font-semibold hover:opacity-80"
          >
            Tutup
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          <div className="flex items-center gap-2">
            <CircleAlert className="w-5 h-5 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
          <button
            onClick={loadData}
            className="underline text-xs font-semibold hover:opacity-80"
          >
            Coba Lagi
          </button>
        </div>
      )}

      <Card className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-col sm:flex-row gap-2.5 w-full xl:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <Input
                type="text"
                placeholder="Cari nama atau plat nomor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Semua Kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Kategori</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Tabs value={filterStatus} onValueChange={setFilterStatus}>
            <TabsList className="w-full justify-start xl:w-auto">
              {["all", "available", "rented", "maintenance"].map((key) => (
                <TabsTrigger key={key} value={key} className="gap-1.5">
                  {key === "all" ? "Semua" : getStatusLabel("vehicle", key)}
                  <span
                    className={`min-w-5 rounded-full border px-1.5 text-center text-2xs font-semibold tnum ${
                      filterStatus === key
                        ? "border-line-strong text-ink"
                        : "border-line text-ink-muted"
                    }`}
                  >
                    {statusCounts[key]}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>


            <Table className="min-w-[52rem]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Unit Kendaraan</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Plat Nomor</TableHead>
                  <TableHead className="text-right">Tarif/Hari</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="sticky right-0 bg-card pr-4 text-right">
                    Aksi
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading &&
                  [...Array(4)].map((_, i) => (
                    <TableRow key={i} className="hover:bg-transparent">
                      <TableCell colSpan={6} className="px-4 py-3">
                        <Skeleton className="h-10 w-full" />
                      </TableCell>
                    </TableRow>
                  ))}

                {!loading &&
                  pageVehicles.map((vehicle) => (
                    <TableRow key={vehicle.id}>
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-16 rounded-xl bg-raised border border-line overflow-hidden shrink-0">
                            <VehicleImage
                              vehicle={vehicle}
                              className="w-full h-full object-contain p-1"
                            />
                          </div>
                          <div className="min-w-0">
                            <p
                              className="text-sm font-semibold text-ink truncate max-w-52"
                              title={vehicle.name}
                            >
                              {vehicle.name}
                            </p>
                            <p className="text-2xs text-ink-muted font-mono tnum">
                              #{vehicle.id}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-ink-secondary">
                        {vehicle.category_name || vehicle.category?.name || "-"}
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-sm font-semibold text-ink tnum">
                          {vehicle.license_plate || "-"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-sm font-semibold text-ink tnum whitespace-nowrap">
                        {formatRupiah(vehicle.daily_rate || 0)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          kind="vehicle"
                          status={vehicle.status}
                        />
                      </TableCell>
                      <TableCell className="sticky right-0 bg-card pr-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            disableRipple
                            onClick={() => handleEdit(vehicle)}
                            aria-label="Edit kendaraan"
                            title="Edit data kendaraan"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            disableRipple
                            onClick={() => {
                              setSelectedVehicle(vehicle);
                              setIsDeleteModalOpen(true);
                            }}
                            className="hover:text-danger hover:bg-danger-soft"
                            aria-label="Hapus kendaraan"
                            title="Hapus kendaraan (soft delete)"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>

            {!loading && filteredVehicles.length === 0 && (
              <div className="px-6 py-16 text-center">
                <Search className="w-10 h-10 mx-auto text-line-strong mb-3" />
                <p className="text-sm font-semibold text-ink-secondary">
                  Tidak ada unit yang cocok
                </p>
                <p className="text-sm text-ink-muted mt-1">
                  Ubah kata kunci pencarian atau pilih filter status dan
                  kategori lain.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    setSearchQuery("");
                    setFilterStatus("all");
                    setFilterCategory("all");
                  }}
                >
                  Reset Filter
                </Button>
              </div>
            )}

            {!loading && filteredVehicles.length > 0 && (
              <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 sm:flex-row">
                <p className="text-xs text-ink-muted tnum">
                  Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredVehicles.length)} dari{" "}
                  {filteredVehicles.length} unit
                </p>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage === 1}
                  >
                    Sebelumnya
                  </Button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(
                      (n) =>
                        totalPages <= 5 ||
                        Math.abs(n - safePage) <= 1 ||
                        n === 1 ||
                        n === totalPages,
                    )
                    .map((n) => (
                      <Button
                        key={n}
                        size="sm"
                        variant={n === safePage ? "primary" : "secondary"}
                        onClick={() => setPage(n)}
                        className="w-8 px-0 tnum"
                        aria-current={n === safePage ? "page" : undefined}
                      >
                        {n}
                      </Button>
                    ))}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage === totalPages}
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>
            )}
      </Card>

      <VehicleModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        vehicle={selectedVehicle}
        categories={categories}
        onSuccess={handleSuccessFeedback}
      />

      <CategoryManageModal
        isOpen={isCatModalOpen}
        onClose={() => setIsCatModalOpen(false)}
        onSuccess={handleSuccessFeedback}
      />

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDelete}
        vehicle={selectedVehicle}
        deleting={deleting}
      />
    </AdminLayout>
  );
}