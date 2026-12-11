export function parseISODate(isoStr) {
  if (!isoStr) return null;
  if (isoStr.includes('T')) {
    const d = new Date(isoStr);
    return isNaN(d.getTime()) ? null : d;
  }
  const parts = isoStr.split('-');
  if (parts.length !== 3) {
    const d = new Date(isoStr);
    return isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return isNaN(d.getTime()) ? null : d;
}

export function toISODate(dateObj) {
  if (!dateObj || isNaN(dateObj.getTime())) return null;
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISO() {
  return toISODate(new Date());
}

export function addDays(isoStr, days) {
  const date = parseISODate(isoStr);
  if (!date) return null;
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function diffInDays(endStr, startStr) {
  const dEnd = parseISODate(endStr);
  const dStart = parseISODate(startStr);
  if (!dEnd || !dStart) return 0;
  const diffTime = dEnd.getTime() - dStart.getTime();
  return Math.round(diffTime / (1000 * 3600 * 24));
}

export function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  if (!aStart || !aEnd || !bStart || !bEnd) return false;
  return aStart <= bEnd && aEnd >= bStart;
}

export function formatTanggal(isoStr) {
  if (!isoStr) return '';
  const date = parseISODate(isoStr);
  if (!date || isNaN(date.getTime())) return isoStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

// Tanggal ringkas untuk sel tabel: "21 Nov 2026".
export function formatTanggalSingkat(isoStr) {
  if (!isoStr) return '';
  const date = parseISODate(isoStr);
  if (!date || isNaN(date.getTime())) return isoStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

// Rentang tanggal Indonesia: "5 Okt 2026 – 8 Okt 2026".
export function formatTanggalRange(startStr, endStr) {
  const start = formatTanggalSingkat(startStr);
  const end = formatTanggalSingkat(endStr);
  if (!start && !end) return '-';
  if (!end || start === end) return start || end;
  return `${start} s/d ${end}`;
}

// Tanggal + jam: "21 Nov 2026, 14.05".
export function formatTanggalWaktu(isoStr) {
  if (!isoStr) return '-';
  const date = parseISODate(isoStr);
  if (!date || isNaN(date.getTime())) return isoStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

// Rentang periode sewa sebuah rental: diambil dari item paling awal/akhir.
// Tabel rentals tidak menyimpan start_date/end_date (lihat README skema),
// tanggal sewa hidup di rental_items.
export function getRentalPeriod(rental) {
  const items = rental?.items || [];
  const starts = items.map((i) => i.start_date).filter(Boolean).sort();
  const ends = items.map((i) => i.end_date).filter(Boolean).sort();
  return {
    start: starts[0] || null,
    end: ends[ends.length - 1] || null,
  };
}
