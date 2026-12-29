export function OnboardingErrorBanner({ message }: { message: string }) {
  return (
    <div
      role='alert'
      className='rounded-[var(--bb-radius)] border border-[color-mix(in_srgb,var(--bb-danger)_35%,var(--bb-line))] bg-[color-mix(in_srgb,var(--bb-danger)_8%,var(--bb-surface))] px-3.5 py-2.5 text-[13px] leading-snug text-[var(--bb-danger)]'
    >
      {message}
    </div>
  );
}