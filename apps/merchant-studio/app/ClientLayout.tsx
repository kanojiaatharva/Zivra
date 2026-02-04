'use client';

import { AdminAppShell } from './components/AdminAppShell';
import { usePathname } from 'next/navigation';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith('/login')) {
    return <div className="min-h-screen bg-amber-50 p-3 md:p-6">{children}</div>;
  }
  return (
    <AdminAppShell>{children}</AdminAppShell>
  );
}

