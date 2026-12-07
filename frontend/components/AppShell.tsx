'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ClipboardCheck, Droplet, HeartHandshake, MapPin, ScrollText, ServerCrash, WifiOff } from 'lucide-react';
import { useApp } from './AppProviders';
import { SimulatedTag } from './ui';

const NAV = [
  { href: '/', label: 'Need blood', short: 'Need blood', icon: Droplet },
  { href: '/ask', label: 'Can they donate?', short: 'Can donate?', icon: ClipboardCheck },
  { href: '/nearby', label: 'Nearby', short: 'Nearby', icon: MapPin },
  { href: '/donor', label: "I'm a donor", short: 'Donor', icon: HeartHandshake },
  { href: '/activity', label: 'Alert log', short: 'Alert log', icon: ScrollText },
] as const;

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8 flex-none" aria-hidden>
      <rect width="32" height="32" rx="7" fill="var(--blood-fill)" />
      <path d="M16 5.5c-4.2 5.6-7 9.6-7 13.2a7 7 0 0 0 14 0c0-3.6-2.8-7.6-7-13.2Z" fill="#fff" />
      <path d="M12.6 20.5h6.8" stroke="var(--blood-fill)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function ModeBadge() {
  const { status, server } = useApp();
  if (server === 'down' || !status) return null;
  if (status.notification_mode === 'sandbox') {
    return <span title="Alerts are written to the log only. No SMS is sent."><SimulatedTag label="Alerts simulated" /></span>;
  }
  if (status.notification_delivery !== 'delivered') {
    return <SimulatedTag label="Live mode · delivery off" />;
  }
  return <span className="rounded-full bg-blood-wash text-blood text-xs font-bold px-2.5 py-0.5">Live alerts</span>;
}

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const { server, online, status, refreshStatus } = useApp();

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] btn-primary">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 bg-paper border-b border-line">
        <div className="mx-auto max-w-page px-4 md:px-6 h-14 flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 rounded-control -ml-1 px-1 py-1" aria-label="O-Negative home">
            <Logo />
            <span className="text-lg font-bold tracking-tight text-ink">O-Negative</span>
          </Link>

          <nav aria-label="Main" className="hidden lg:flex items-center gap-1 ml-6">
            {NAV.map(item => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3 py-2 rounded-control text-sm font-bold transition-colors duration-fast ${
                    active ? 'bg-blood-wash text-blood' : 'text-ink-2 hover:bg-sunken hover:text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <ModeBadge />
          </div>
        </div>
      </header>

      {!online && (
        <div role="status" className="bg-ink text-paper">
          <div className="mx-auto max-w-page px-4 md:px-6 py-2 text-sm flex items-center gap-2">
            <WifiOff className="h-4 w-4 flex-none" aria-hidden />
            You&apos;re offline. Saved blood bank numbers still work; searching and alerts need a connection.
          </div>
        </div>
      )}
      {online && server === 'down' && (
        <div role="alert" className="bg-blood-wash text-blood border-b border-line">
          <div className="mx-auto max-w-page px-4 md:px-6 py-2 text-sm flex flex-wrap items-center gap-x-3 gap-y-1">
            <ServerCrash className="h-4 w-4 flex-none" aria-hidden />
            <span className="font-bold">Can&apos;t reach the O-Negative server.</span>
            <span className="text-ink-2">In an emergency call <a className="font-bold underline" href="tel:112">112</a> or an ambulance on <a className="font-bold underline" href="tel:108">108</a>.</span>
            <button type="button" onClick={refreshStatus} className="underline font-bold ml-auto min-h-[32px]">Retry</button>
          </div>
        </div>
      )}

      <main id="main" tabIndex={-1} className="flex-1 w-full mx-auto max-w-page px-4 md:px-6 pt-6 md:pt-10 pb-28 lg:pb-16 focus:outline-none">
        {children}
      </main>

      <footer className="border-t border-line mb-[68px] lg:mb-0">
        <div className="mx-auto max-w-page px-4 md:px-6 py-6 grid gap-2 text-xs text-ink-3 md:flex md:items-start md:justify-between md:gap-8">
          <p className="md:whitespace-nowrap">
            <span className="font-bold text-ink-2">Life-threatening emergency?</span> Call{' '}
            <a href="tel:112" className="font-bold text-ink underline">112</a> · Ambulance{' '}
            <a href="tel:108" className="font-bold text-ink underline">108</a>
          </p>
          <p className="md:text-right md:max-w-xl">
            Decision support, not medical advice. Final eligibility is decided by the blood bank&apos;s doctor.
            {status?.donor_data === 'test_data' && ' Donor records in this prototype are test data.'}
          </p>
        </div>
      </footer>

      <nav aria-label="Main" className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-line pb-[env(safe-area-inset-bottom)]">
        <ul className="grid grid-cols-5">
          {NAV.map(item => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center gap-0.5 h-[68px] text-[12px] leading-4 font-bold ${
                    active ? 'text-blood' : 'text-ink-3'
                  }`}
                >
                  <span className={`flex items-center justify-center h-7 w-12 rounded-full ${active ? 'bg-blood-wash' : ''}`}>
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  {item.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
