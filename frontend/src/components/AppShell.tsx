'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

function RailIcon({
  glyph,
  label,
  active,
  href,
  onClick,
}: {
  glyph: string;
  label: string;
  active?: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const className = `flex h-8 w-8 items-center justify-center rounded-md text-sm transition ${
    active ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
  }`;
  if (href) {
    return (
      <Link href={href} title={label} className={className}>
        {glyph}
      </Link>
    );
  }
  return (
    <button onClick={onClick} title={label} className={className}>
      {glyph}
    </button>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { logout } = useAuth();
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-1">
      <aside className="flex w-12 flex-col items-center gap-3 bg-slate-900 py-3">
        <div className="mb-1 h-6 w-6 rounded bg-indigo-500" />

        <RailIcon glyph="📄" label="Purchase Orders" active={pathname === '/'} href="/" />
        <RailIcon glyph="🏷" label="SKU Master" active={pathname?.startsWith('/sku-master')} href="/sku-master" />

        <div className="flex-1" />
        <RailIcon glyph="⏻" label="Log out" onClick={logout} />
      </aside>
      <div className="flex flex-1 flex-col overflow-hidden">{children}</div>
    </div>
  );
}
