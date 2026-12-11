import { formatTanggalSingkat } from "../utils/dates";

export default function DateRange({ start, end, days, className = "" }) {
  if (!start || !end) return null;

  return (
    <span className={className}>
      {formatTanggalSingkat(start)} s/d {formatTanggalSingkat(end)}
      {Number(days) > 0 ? `, ${Number(days)} hari` : ""}
    </span>
  );
}
