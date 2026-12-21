import { Calendar } from 'lucide-react';

interface MonthYearPickerProps {
  label: string;
  value: string;
  onChange: (formatted: string) => void;
  allowPresent?: boolean;
  required?: boolean;
}

const MONTHS = [
  { value: '01', label: 'Jan (01)' },
  { value: '02', label: 'Feb (02)' },
  { value: '03', label: 'Mar (03)' },
  { value: '04', label: 'Apr (04)' },
  { value: '05', label: 'May (05)' },
  { value: '06', label: 'Jun (06)' },
  { value: '07', label: 'Jul (07)' },
  { value: '08', label: 'Aug (08)' },
  { value: '09', label: 'Sep (09)' },
  { value: '10', label: 'Oct (10)' },
  { value: '11', label: 'Nov (11)' },
  { value: '12', label: 'Dec (12)' },
];

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 45 }, (_, i) => String(CURRENT_YEAR + 5 - i));

function parseMonthYear(val: string): { month: string; year: string } {
  const trimmed = (val ?? '').trim();
  if (!trimmed || /^present$/i.test(trimmed)) return { month: '', year: '' };

  const slashMatch = trimmed.match(/^(\d{2})\/(\d{4})$/);
  if (slashMatch) return { month: slashMatch[1], year: slashMatch[2] };

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})/);
  if (isoMatch) return { month: isoMatch[2], year: isoMatch[1] };

  const yearMatch = trimmed.match(/^(\d{4})$/);
  if (yearMatch) return { month: '01', year: yearMatch[1] };

  return { month: '', year: '' };
}

const MonthYearPicker = ({
  label,
  value,
  onChange,
  allowPresent = false,
  required = false,
}: MonthYearPickerProps) => {
  const isPresent = allowPresent && (!value || /^present$/i.test(value.trim()));
  const { month, year } = parseMonthYear(value);

  const handleMonthChange = (nextMonth: string) => {
    const nextYear = year || String(CURRENT_YEAR);
    if (!nextMonth) {
      onChange('');
      return;
    }
    onChange(`${nextMonth}/${nextYear}`);
  };

  const handleYearChange = (nextYear: string) => {
    if (!nextYear) {
      onChange('');
      return;
    }
    const nextMonth = month || '01';
    onChange(`${nextMonth}/${nextYear}`);
  };

  return (
    <div className="grid gap-1.5">
      <div className="flex min-h-[20px] items-center justify-between gap-2">
        <label className="field-label !mb-0 flex items-center gap-1.5">
          <Calendar size={12} className="text-slate-400" />
          {label}
        </label>

        {allowPresent && (
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={isPresent}
              onChange={(e) => {
                if (e.target.checked) {
                  onChange('');
                } else {
                  const mm = String(new Date().getMonth() + 1).padStart(2, '0');
                  onChange(`${mm}/${CURRENT_YEAR}`);
                }
              }}
            />
            Present
          </label>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <select
          className="select"
          required={required && !isPresent}
          disabled={isPresent}
          value={isPresent ? '' : month}
          onChange={(e) => handleMonthChange(e.target.value)}
          aria-label={`${label} Month`}
        >
          <option value="">{isPresent ? 'Present' : 'e.g. May (05)'}</option>
          {MONTHS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>

        <select
          className="select"
          required={required && !isPresent}
          disabled={isPresent}
          value={isPresent ? '' : year}
          onChange={(e) => handleYearChange(e.target.value)}
          aria-label={`${label} Year`}
        >
          <option value="">{isPresent ? 'Present' : 'e.g. 2024'}</option>
          {YEARS.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default MonthYearPicker;
