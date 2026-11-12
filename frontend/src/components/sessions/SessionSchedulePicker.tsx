import React, { useMemo, useState, useEffect } from 'react';
import { Clock, AlertCircle } from 'lucide-react';
import {
  formatWIBDate,
  getWIBDateString,
  addMinutesToWIBDateTime,
  calculateMinutesDuration,
} from '../../utils/date';

export interface SessionSchedulePickerProps {
  startsAt: string; // YYYY-MM-DDTHH:mm
  endsAt: string;   // YYYY-MM-DDTHH:mm
  onChange: (startsAt: string, endsAt: string) => void;
  examDurationMinutes?: number;
  className?: string;
}

const PRESET_24H_TIMES = [
  '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
  '10:00', '10:30', '11:00', '11:30', '12:00', '12:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30', '18:00', '18:30',
  '19:00', '19:30', '20:00', '21:00', '22:00', '23:00', '00:00',
];

export const SessionSchedulePicker: React.FC<SessionSchedulePickerProps> = ({
  startsAt,
  endsAt,
  onChange,
  examDurationMinutes,
  className = '',
}) => {
  const todayWIB = useMemo(() => getWIBDateString(0), []);
  const tomorrowWIB = useMemo(() => getWIBDateString(1), []);

  const startDate = startsAt ? startsAt.slice(0, 10) : todayWIB;
  const startTime = startsAt && startsAt.length >= 16 ? startsAt.slice(11, 16) : '08:00';

  const rawEndDate = endsAt ? endsAt.slice(0, 10) : startDate;
  const endTime = endsAt && endsAt.length >= 16 ? endsAt.slice(11, 16) : '09:30';

  const [startTimeInput, setStartTimeInput] = useState(startTime);
  const [endTimeInput, setEndTimeInput] = useState(endTime);

  useEffect(() => {
    setStartTimeInput(startTime);
  }, [startTime]);

  useEffect(() => {
    setEndTimeInput(endTime);
  }, [endTime]);

  const [isMultiDay, setIsMultiDay] = useState(rawEndDate !== startDate);
  const endDate = isMultiDay ? rawEndDate : startDate;

  useEffect(() => {
    setIsMultiDay(rawEndDate !== startDate);
  }, [rawEndDate, startDate]);

  const durationMinutes = useMemo(() => {
    return calculateMinutesDuration(`${startDate}T${startTime}`, `${endDate}T${endTime}`);
  }, [startDate, startTime, endDate, endTime]);

  const isTimeValid = durationMinutes > 0;

  const formattedDateLabel = useMemo(() => {
    try {
      return formatWIBDate(`${startDate}T00:00:00+07:00`);
    } catch {
      return startDate;
    }
  }, [startDate]);

  const formattedEndDateLabel = useMemo(() => {
    try {
      return formatWIBDate(`${endDate}T00:00:00+07:00`);
    } catch {
      return endDate;
    }
  }, [endDate]);

  const handleDateChange = (newDate: string) => {
    if (!newDate) return;
    const targetEndDate = isMultiDay ? endDate : newDate;
    onChange(`${newDate}T${startTime}`, `${targetEndDate}T${endTime}`);
  };

  const handleEndDateChange = (newEndDate: string) => {
    if (!newEndDate) return;
    onChange(`${startDate}T${startTime}`, `${newEndDate}T${endTime}`);
  };

  const handleToggleMultiDay = (checked: boolean) => {
    setIsMultiDay(checked);
    if (!checked) {
      onChange(`${startDate}T${startTime}`, `${startDate}T${endTime}`);
    }
  };

  const sanitize24hTime = (raw: string): string => {
    let clean = raw.replace('.', ':').replace(/[^0-9:]/g, '');
    if (clean.length > 5) clean = clean.slice(0, 5);
    return clean;
  };

  const validateAndNormalize24h = (timeStr: string, fallback: string): string => {
    let clean = sanitize24hTime(timeStr).trim();
    if (!clean) return fallback;

    if (/^\d{1,2}$/.test(clean)) {
      const h = Math.min(23, Math.max(0, parseInt(clean, 10)));
      return `${String(h).padStart(2, '0')}:00`;
    }

    if (clean.includes(':')) {
      const [hStr, mStr] = clean.split(':');
      let h = parseInt(hStr || '0', 10);
      let m = parseInt(mStr || '0', 10);
      if (isNaN(h)) h = 8;
      if (isNaN(m)) m = 0;
      h = Math.min(23, Math.max(0, h));
      m = Math.min(59, Math.max(0, m));
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }

    return fallback;
  };

  const handleStartTimeChange = (newStartTime: string) => {
    if (!newStartTime) return;
    if (durationMinutes > 0) {
      const nextEndISO = addMinutesToWIBDateTime(`${startDate}T${newStartTime}`, durationMinutes);
      if (nextEndISO) {
        const nextEndDate = nextEndISO.slice(0, 10);
        if (nextEndDate !== startDate && !isMultiDay) {
          setIsMultiDay(true);
        }
        onChange(`${startDate}T${newStartTime}`, nextEndISO);
        return;
      }
    }
    onChange(`${startDate}T${newStartTime}`, `${endDate}T${endTime}`);
  };

  const handleEndTimeChange = (newEndTime: string) => {
    if (!newEndTime) return;
    onChange(`${startDate}T${startTime}`, `${endDate}T${newEndTime}`);
  };

  const handleStartTimeInputChange = (val: string) => {
    let clean = sanitize24hTime(val);
    if (clean.length === 2 && !clean.includes(':') && startTimeInput.length < 2) {
      clean = clean + ':';
    }
    setStartTimeInput(clean);
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(clean)) {
      handleStartTimeChange(clean);
    }
  };

  const handleStartTimeInputBlur = () => {
    const normalized = validateAndNormalize24h(startTimeInput, startTime);
    setStartTimeInput(normalized);
    handleStartTimeChange(normalized);
  };

  const handleEndTimeInputChange = (val: string) => {
    let clean = sanitize24hTime(val);
    if (clean.length === 2 && !clean.includes(':') && endTimeInput.length < 2) {
      clean = clean + ':';
    }
    setEndTimeInput(clean);
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(clean)) {
      handleEndTimeChange(clean);
    }
  };

  const handleEndTimeInputBlur = () => {
    const normalized = validateAndNormalize24h(endTimeInput, endTime);
    setEndTimeInput(normalized);
    handleEndTimeChange(normalized);
  };

  const handleApplyDuration = (minutes: number) => {
    const nextEndISO = addMinutesToWIBDateTime(`${startDate}T${startTime}`, minutes);
    if (!nextEndISO) return;
    const nextEndDate = nextEndISO.slice(0, 10);
    if (nextEndDate !== startDate && !isMultiDay) {
      setIsMultiDay(true);
    }
    onChange(`${startDate}T${startTime}`, nextEndISO);
  };

  return (
    <div className={`space-y-3.5 text-left ${className}`}>
      {/* Tanggal */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-bold text-[#24212b]">
            Tanggal <span className="text-[#b63b48]">*</span>
          </label>
          <div className="flex items-center gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => handleDateChange(todayWIB)}
              className={`hover:text-[#583682] cursor-pointer transition ${
                startDate === todayWIB ? 'text-[#583682] font-bold' : 'text-[#706a7c]'
              }`}
            >
              Hari Ini
            </button>
            <span className="text-[#d8cde6]">•</span>
            <button
              type="button"
              onClick={() => handleDateChange(tomorrowWIB)}
              className={`hover:text-[#583682] cursor-pointer transition ${
                startDate === tomorrowWIB ? 'text-[#583682] font-bold' : 'text-[#706a7c]'
              }`}
            >
              Besok
            </button>
          </div>
        </div>
        <input
          type="date"
          value={startDate}
          onChange={(e) => handleDateChange(e.target.value)}
          className="w-full h-10 px-3 bg-white border border-[#cfc9d6] focus:border-[#583682] focus:ring-1 focus:ring-[#583682] rounded-[6px] text-xs font-semibold text-[#24212b] outline-none transition"
          required
        />
        <p className="text-[11px] text-[#706a7c] mt-1">
          {formattedDateLabel}
        </p>
      </div>

      {/* Waktu Mulai & Selesai */}
      <div className="grid grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-bold text-[#24212b] mb-1">
            Jam Mulai <span className="text-[#b63b48]">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              list="schedule-preset-start-times"
              value={startTimeInput}
              onChange={(e) => handleStartTimeInputChange(e.target.value)}
              onBlur={handleStartTimeInputBlur}
              placeholder="08:00"
              maxLength={5}
              className="w-full h-10 pl-3 pr-8 bg-white border border-[#cfc9d6] focus:border-[#583682] focus:ring-1 focus:ring-[#583682] rounded-[6px] text-xs font-bold font-mono text-[#24212b] outline-none transition"
              required
            />
            <Clock className="w-3.5 h-3.5 text-[#8a7f96] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#24212b] mb-1">
            Jam Selesai <span className="text-[#b63b48]">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              list="schedule-preset-end-times"
              value={endTimeInput}
              onChange={(e) => handleEndTimeInputChange(e.target.value)}
              onBlur={handleEndTimeInputBlur}
              placeholder="09:30"
              maxLength={5}
              className={`w-full h-10 pl-3 pr-8 bg-white border ${
                !isTimeValid
                  ? 'border-[#b63b48] ring-1 ring-[#b63b48]'
                  : 'border-[#cfc9d6] focus:border-[#583682] focus:ring-1 focus:ring-[#583682]'
              } rounded-[6px] text-xs font-bold font-mono text-[#24212b] outline-none transition`}
              required
            />
            <Clock className="w-3.5 h-3.5 text-[#8a7f96] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      <datalist id="schedule-preset-start-times">
        {PRESET_24H_TIMES.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>

      <datalist id="schedule-preset-end-times">
        {PRESET_24H_TIMES.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>

      {/* Durasi & Validasi */}
      <div className="flex items-center justify-between text-[11px] pt-0.5">
        {isTimeValid ? (
          <>
            <span className="text-[#706a7c] flex items-center gap-1.5 font-medium">
              <Clock className="w-3.5 h-3.5 text-[#583682]" />
              Durasi: <strong className="text-[#583682]">{durationMinutes} Menit</strong>
            </span>
            {examDurationMinutes && durationMinutes !== examDurationMinutes ? (
              <button
                type="button"
                onClick={() => handleApplyDuration(examDurationMinutes)}
                className="text-[#583682] hover:underline font-semibold cursor-pointer"
              >
                Setel {examDurationMinutes}m
              </button>
            ) : null}
          </>
        ) : (
          <p className="text-[#b63b48] font-medium flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            Jam selesai harus setelah jam mulai.
          </p>
        )}
      </div>

      {/* Lintas Hari (Multi-Day Toggle) */}
      <div className="pt-1">
        <label className="inline-flex items-center gap-2 text-xs text-[#706a7c] cursor-pointer hover:text-[#24212b]">
          <input
            type="checkbox"
            checked={isMultiDay}
            onChange={(e) => handleToggleMultiDay(e.target.checked)}
            className="rounded border-[#cfc9d6] text-[#583682] focus:ring-[#583682]"
          />
          <span>Lintas hari</span>
        </label>

        {isMultiDay && (
          <div className="mt-2 space-y-1">
            <label className="text-xs font-bold text-[#24212b]">
              Tanggal Selesai <span className="text-[#b63b48]">*</span>
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => handleEndDateChange(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-[#cfc9d6] rounded-[6px] text-xs font-semibold text-[#24212b] outline-none"
              required
            />
            <p className="text-[11px] text-[#706a7c]">
              Selesai: {formattedEndDateLabel}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
