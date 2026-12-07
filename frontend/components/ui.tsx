/** Small presentational primitives shared across screens. */
import React from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideIcon } from 'lucide-react';
import { displayGroup, spokenGroup, type Tone } from '@/lib/format';

const toneClasses: Record<Tone, string> = {
  safe: 'bg-safe-wash text-safe',
  wait: 'bg-wait-wash text-wait',
  error: 'bg-blood-wash text-blood',
  info: 'bg-info-wash text-info',
  neutral: 'bg-sunken text-ink-2',
  blood: 'bg-blood-wash text-blood',
};

const toneIcon: Partial<Record<Tone, LucideIcon>> = {
  safe: CheckCircle2,
  wait: AlertTriangle,
  error: XCircle,
  info: Info,
};

/** Word + colour + icon. Never colour alone. */
export function StatusPill({ tone, children, icon = true, className = '' }: { tone: Tone; children: React.ReactNode; icon?: boolean; className?: string }) {
  const Icon = icon ? toneIcon[tone] : undefined;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${toneClasses[tone]} ${className}`}>
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
      {children}
    </span>
  );
}

/** Inline message. `alert` role for errors so screen readers announce them. */
export function Notice({ tone = 'info', title, children, action, className = '' }: {
  tone?: Tone; title?: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode; className?: string;
}) {
  const Icon = toneIcon[tone] ?? Info;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-card px-4 py-3 flex gap-3 ${toneClasses[tone]} ${className}`}>
      <Icon className="h-5 w-5 flex-none mt-0.5" aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={title ? 'mt-0.5 text-ink-2' : 'text-ink-2'}>{children}</div>}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}

export function BloodTag({ group, size = 'md' }: { group: string; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'h-7 min-w-[2.25rem] text-sm', md: 'h-9 min-w-[2.75rem] text-base', lg: 'h-14 min-w-[4rem] text-xl' };
  return (
    <span className={`inline-flex items-center justify-center rounded-control bg-blood-wash text-blood font-bold px-1.5 tabular-nums ${sizes[size]}`}>
      <span aria-hidden>{displayGroup(group)}</span>
      <span className="sr-only">{spokenGroup(group)}</span>
    </span>
  );
}

/** One muted line that says where data came from. */
export function Provenance({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-ink-3 mt-1">{children}</p>;
}

/** Visible marker for anything simulated. */
export function SimulatedTag({ label = 'Simulated' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-wait-wash text-wait text-xs font-bold pr-2.5 overflow-hidden whitespace-nowrap">
      <span className="sim-tape h-5 w-3 flex-none" aria-hidden />
      {label}
    </span>
  );
}

export function TestDataTag() {
  return (
    <span className="inline-flex items-center rounded-full border border-line-strong px-2 text-[12px] leading-5 font-bold text-ink-3">
      Test record
    </span>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`animate-shimmer rounded-control bg-sunken ${className}`} />;
}

export function EmptyState({ icon: Icon, title, children, action }: {
  icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode;
}) {
  return (
    <div className="rounded-card border border-dashed border-line-strong px-5 py-8 text-center">
      <Icon className="mx-auto h-7 w-7 text-ink-3" aria-hidden />
      <p className="mt-3 font-bold text-ink">{title}</p>
      {children && <div className="mt-1 text-sm text-ink-2 max-w-md mx-auto">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SectionHeading({ id, title, meta, children }: { id?: string; title: string; meta?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 mb-3">
      <div>
        <h2 id={id} className="text-lg font-bold text-ink">{title}</h2>
        {meta && <p className="text-sm text-ink-3">{meta}</p>}
      </div>
      {children}
    </div>
  );
}

export function PageHeader({ title, lead, children }: { title: string; lead?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mb-6 md:mb-8">
      <h1 className="text-xl md:text-2xl font-bold text-ink tracking-tight">{title}</h1>
      {lead && <p className="mt-2 text-base text-ink-2 max-w-2xl">{lead}</p>}
      {children}
    </header>
  );
}
