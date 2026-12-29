import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type SettingsSectionProps = {
  kicker: string;
  title?: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
};

export function SettingsSection({
  kicker,
  title,
  description,
  children,
  className,
  id,
}: SettingsSectionProps) {
  return (
    <section
      id={id}
      className={cn('flex flex-col gap-3', className)}
    >
      <div className='flex flex-col gap-1'>
        <div className='bb-kicker'>{kicker}</div>
        {title ? (
          <h2 className='text-[17px] font-semibold tracking-[-0.02em] text-[var(--bb-text)]'>
            {title}
          </h2>
        ) : null}
        {description ? (
          <div className='max-w-[58ch] text-[13.5px] leading-relaxed text-[var(--bb-sub)]'>
            {description}
          </div>
        ) : null}
      </div>
      {children}
    </section>
  );
}

type SettingsCardProps = {
  children: ReactNode;
  className?: string;
};

export function SettingsCard({ children, className }: SettingsCardProps) {
  return (
    <div className={cn('bb-card px-4 py-4 sm:px-6 sm:py-5', className)}>{children}</div>
  );
}

type SettingsCardIntroProps = {
  title: string;
  description?: ReactNode;
  className?: string;
};

export function SettingsCardIntro({
  title,
  description,
  className,
}: SettingsCardIntroProps) {
  return (
    <div className={cn('mb-4 flex flex-col gap-1', className)}>
      <h3 className='text-[15px] font-semibold tracking-[-0.02em] text-[var(--bb-text)]'>
        {title}
      </h3>
      {description ? (
        <p className='text-[13px] leading-relaxed text-[var(--bb-sub)]'>{description}</p>
      ) : null}
    </div>
  );
}