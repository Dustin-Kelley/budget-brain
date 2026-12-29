import { SettingsCard } from './SettingsSection';

function PreferenceRow({
  label,
  value,
  hint,
  last,
}: {
  label: string;
  value: string;
  hint?: string;
  last?: boolean;
}) {
  return (
    <div
      className={
        last
          ? 'flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between'
          : 'flex flex-col gap-2 border-b border-[var(--bb-line-2)] py-3.5 sm:flex-row sm:items-center sm:justify-between'
      }
    >
      <div className='min-w-0'>
        <div className='text-[14px] font-medium text-[var(--bb-text)]'>{label}</div>
        {hint ? (
          <div className='mt-0.5 text-[12.5px] text-[var(--bb-dim)]'>{hint}</div>
        ) : null}
      </div>
      <span className='bb-settings-pill shrink-0'>{value}</span>
    </div>
  );
}

export function PreferencesPanel() {
  return (
    <SettingsCard>
      <PreferenceRow
        label='Currency'
        value='US dollar ($)'
      />
      <PreferenceRow
        label='Month starts on'
        value='The 1st'
      />
      <PreferenceRow
        label='Budget period'
        hint='Used across Plan, Overview, and reports.'
        value='Calendar month'
        last
      />
      <p className='mt-1 border-t border-[var(--bb-line-2)] pt-3 text-[12.5px] leading-relaxed text-[var(--bb-dim)]'>
        Editing currency and period rules is not available yet. Your household always uses the
        values above.
      </p>
    </SettingsCard>
  );
}