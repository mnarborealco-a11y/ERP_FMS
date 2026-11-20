'use client';

import type { CompanyRow } from '@/lib/superAdmin';

/** A company's logo, or a coloured initials tile when it has none. */
export function CompanyMark({ c, size = 44 }: { c: Pick<CompanyRow, 'name' | 'logoUrl' | 'colorPrimary'>; size?: number }) {
  if (c.logoUrl) {
    return (
      <div className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1" style={{ width: size * 2, height: size }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary tenant logo URLs */}
        <img src={c.logoUrl} alt={c.name} className="max-h-full max-w-full object-contain" />
      </div>
    );
  }
  const initials = c.name.replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?';
  return (
    <div className="flex shrink-0 items-center justify-center rounded-xl text-sm font-semibold text-white" style={{ width: size, height: size, backgroundColor: c.colorPrimary ?? '#547afd' }}>
      {initials}
    </div>
  );
}
