'use client';

import {
  DUE_DAY_OPTIONS,
  dayOrdinal,
  dueDayFromInput,
  dueDayMonthNote,
} from '@/lib/budget/dueDay';

export function DueDayField({
  value,
  onChange,
  monthParam,
}: {
  value: string;
  onChange: (value: string) => void;
  monthParam: string;
}) {
  const selected = dueDayFromInput(value);
  const dueDay = selected === undefined ? null : selected;
  const note = dueDayMonthNote(dueDay, monthParam);

  return (
    <label className='flex min-w-0 flex-col gap-1 text-[13px] text-[var(--bb-sub)]'>
      Due day
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className='bb-field w-full cursor-pointer'
      >
        <option value=''>No due date</option>
        {DUE_DAY_OPTIONS.map((day) => (
          <option
            key={day}
            value={String(day)}
          >
            {dayOrdinal(day)}
          </option>
        ))}
      </select>
      {note ? (
        <span className='text-[12px] text-[var(--bb-dim)]'>{note}</span>
      ) : null}
    </label>
  );
}
