import { KeyRound, Wrench } from "lucide-react";

/**
 * Satu kamus label status untuk admin dan pelanggan.
 * Nilai status mengikuti README bagian 6; hanya tampilan yang diterjemahkan.
 * Biru (info) hanya dipakai untuk rental approved.
 */
const ENTRIES = {
  vehicle: {
    available: { label: "Tersedia", tone: "success" },
    rented: {
      label: "Disewa",
      tone: "warning",
      customerLabel: "Sedang disewa",
      icon: KeyRound,
    },
    maintenance: {
      label: "Perawatan",
      tone: "neutral",
      customerLabel: "Dalam perawatan",
      icon: Wrench,
    },
  },
  rental: {
    pending: { label: "Menunggu persetujuan", tone: "warning" },
    approved: { label: "Disetujui", tone: "info" },
    active: { label: "Sedang berlangsung", tone: "success" },
    completed: { label: "Selesai", tone: "neutral" },
    cancelled: { label: "Dibatalkan", tone: "danger" },
  },
  item: {
    pending: { label: "Belum diambil", tone: "neutral" },
    active: { label: "Sedang berjalan", tone: "success" },
    returned: { label: "Dikembalikan", tone: "neutral" },
  },
  payment: {
    pending: { label: "Menunggu", tone: "warning" },
    verified: { label: "Terverifikasi", tone: "success" },
    rejected: { label: "Ditolak", tone: "danger" },
  },
  addon: {
    active: { label: "Aktif", tone: "success" },
    inactive: { label: "Nonaktif", tone: "neutral" },
  },
  return: {
    ontime: { label: "Tepat waktu", tone: "success" },
    late: { label: "Terlambat", tone: "danger" },
  },
  schedule: {
    today: { label: "Jatuh tempo hari ini", tone: "warning" },
    overdue: { label: "Lewat jadwal", tone: "danger" },
  },
};

// Alias lama (customer/admin) dipertahankan agar pemakai yang sudah ada aman.
export const STATUS_DICTIONARY = Object.fromEntries(
  Object.entries(ENTRIES).map(([kind, statuses]) => [
    kind,
    Object.fromEntries(
      Object.entries(statuses).map(([status, entry]) => [
        status,
        {
          ...entry,
          customerLabel: entry.customerLabel ?? entry.label,
          adminLabel: entry.label,
          customerTone: entry.customerTone ?? entry.tone,
          adminTone: entry.tone,
        },
      ]),
    ),
  ]),
);

export function getStatusEntry(kind, status) {
  return STATUS_DICTIONARY[kind]?.[status];
}

export function getStatusLabel(kind, status) {
  return getStatusEntry(kind, status)?.label || status || "-";
}
