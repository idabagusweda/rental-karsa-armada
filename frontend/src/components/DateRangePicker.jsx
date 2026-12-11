import { useState } from 'react';
import { parseISODate, toISODate, rangesOverlap, todayISO, formatTanggal } from '../utils/dates';

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1; // 0 is Monday, 6 is Sunday
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
const DAY_NAMES = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export default function DateRangePicker({ bookedRanges = [], value, onChange, minDate = todayISO() }) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = minDate ? parseISODate(minDate) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [hoverDate, setHoverDate] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const prevMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };
  const nextMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const minD = parseISODate(minDate);
  const minMonthStart = minD ? new Date(minD.getFullYear(), minD.getMonth(), 1) : null;
  const isPrevDisabled = minMonthStart && currentMonth <= minMonthStart;

  const isDateBooked = (iso) => {
    return bookedRanges.some(r => r.start_date <= iso && r.end_date >= iso);
  };

  const checkOverlap = (startIso, endIso) => {
    return bookedRanges.some(r => rangesOverlap(startIso, endIso, r.start_date, r.end_date));
  };

  const handleDateClick = (iso) => {
    if (isDateBooked(iso) || iso < minDate) return;

    if (!value?.start || (value.start && value.end)) {
      onChange({ start: iso, end: null });
      setErrorMsg(null);
    } else {
      if (iso <= value.start) {
        onChange({ start: iso, end: null });
        setErrorMsg(null);
      } else {
        if (checkOverlap(value.start, iso)) {
          setErrorMsg("Rentang ini mencakup tanggal yang sudah dipesan. Pilih rentang lain.");
          onChange({ start: iso, end: null });
        } else {
          onChange({ start: value.start, end: iso });
          setErrorMsg(null);
        }
      }
    }
  };

  const clearSelection = () => {
    onChange({ start: null, end: null });
    setErrorMsg(null);
  };

  const renderMonth = (monthOffset) => {
    const year = currentMonth.getFullYear();
    let month = currentMonth.getMonth() + monthOffset;
    let actualYear = year;
    if (month > 11) {
      month -= 12;
      actualYear += 1;
    }
    
    const daysInMonth = getDaysInMonth(actualYear, month);
    const firstDay = getFirstDayOfMonth(actualYear, month);
    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(actualYear, month, i));
    }

    return (
      <div className="flex-1 w-full" key={monthOffset}>
        <div className="text-center font-bold text-white mb-4">{MONTH_NAMES[month]} {actualYear}</div>
        <div className="grid grid-cols-7 gap-1 text-center mb-2">
          {DAY_NAMES.map(d => (
            <div key={d} className="text-xs font-semibold text-gray-500 py-1">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((d, idx) => {
            if (!d) return <div key={`empty-${idx}`} className="p-2" />;
            const iso = toISODate(d);
            const isBooked = isDateBooked(iso);
            const isPast = iso < minDate;
            const isDisabled = isBooked || isPast;
            
            let isSelected = false;
            let isStart = false;
            let isEnd = false;
            let isInRange = false;

            if (value?.start === iso) { isSelected = true; isStart = true; }
            if (value?.end === iso) { isSelected = true; isEnd = true; }
            if (value?.start && value?.end && iso > value.start && iso < value.end) {
              isInRange = true;
            }
            if (value?.start && !value?.end && hoverDate && iso > value.start && iso <= hoverDate) {
              isInRange = true;
            }

            const baseClass = "w-full aspect-square flex items-center justify-center rounded-lg text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-white";
            let stateClass = "text-gray-300 hover:bg-zinc-800 cursor-pointer font-medium";

            if (isDisabled) {
              stateClass = isBooked 
                ? "text-gray-600 bg-zinc-800/50 line-through cursor-not-allowed" 
                : "text-gray-700 cursor-not-allowed";
            } else if (isStart || isEnd) {
              stateClass = "bg-white text-black font-bold";
            } else if (isInRange) {
              stateClass = "bg-zinc-800 text-white font-semibold";
            }
            
            const isToday = iso === todayISO();
            if (isToday && !isSelected && !isInRange && !isDisabled) {
              stateClass += " border border-white text-white";
            }

            const ariaLabel = `${d.getDate()} ${MONTH_NAMES[month]} ${actualYear}${isDisabled ? (isBooked ? ' Sudah dipesan' : ' Tidak tersedia') : ''}`;

            return (
              <button
                key={iso}
                type="button"
                onClick={() => handleDateClick(iso)}
                onMouseEnter={() => !isDisabled && setHoverDate(iso)}
                onMouseLeave={() => setHoverDate(null)}
                disabled={isDisabled}
                aria-disabled={isDisabled}
                aria-label={ariaLabel}
                className={`${baseClass} ${stateClass}`}
              >
                {d.getDate()}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex gap-4 flex-1">
          <div className="flex-1">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Tanggal mulai</div>
            <div className="font-semibold text-white">{value?.start ? formatTanggal(value.start) : 'Belum dipilih'}</div>
          </div>
          <div className="w-px bg-zinc-700" />
          <div className="flex-1">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Tanggal selesai</div>
            <div className="font-semibold text-white">{value?.end ? formatTanggal(value.end) : 'Belum dipilih'}</div>
          </div>
        </div>
        {(value?.start || value?.end) && (
          <button 
            type="button"
            onClick={clearSelection}
            className="text-sm font-semibold text-zinc-400 hover:text-white underline transition-colors"
          >
            Hapus pilihan
          </button>
        )}
      </div>

      {errorMsg && (
        <div role="alert" aria-live="assertive" className="mb-4 p-3 rounded-xl bg-amber-950/40 border border-amber-800/50 text-amber-200 text-sm font-medium flex items-start gap-2">
          <svg className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          {errorMsg}
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <button 
          type="button" 
          onClick={prevMonth} 
          disabled={isPrevDisabled}
          aria-label="Bulan sebelumnya"
          className="p-2 text-gray-400 hover:bg-zinc-800 rounded-full disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <button 
          type="button" 
          onClick={nextMonth}
          aria-label="Bulan berikutnya"
          className="p-2 text-gray-400 hover:bg-zinc-800 rounded-full transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {renderMonth(0)}
        <div className="hidden lg:block">
          {renderMonth(1)}
        </div>
      </div>

      <div className="mt-6 flex items-center gap-4 text-xs font-medium text-gray-400 border-t border-zinc-800 pt-4">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-white" />
          <span>Terpilih</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full border border-zinc-500 bg-zinc-900" />
          <span>Hari ini</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-zinc-800 line-through text-gray-500 flex items-center justify-center border border-zinc-700">
          </div>
          <span>Sudah dipesan</span>
        </div>
      </div>
      <p className="mt-4 text-[10px] text-gray-500 font-medium">* Ketersediaan tanggal akan diperiksa saat checkout.</p>
    </div>
  );
}
