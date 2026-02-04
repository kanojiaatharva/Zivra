'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  PlusCircle, 
  ListChecks,
  Package, 
  Settings, 
  CreditCard, 
  FlaskConical,
  LogOut,
  Box,
  Wallet
} from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();

  const links = [
    { href: '/', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/create', label: 'New Generation', icon: PlusCircle },
    { href: '/jobs', label: 'Jobs', icon: ListChecks },
    { href: '/products', label: 'Products', icon: Package },
    { href: '/billing', label: 'Billing & Wallet', icon: CreditCard },
    { href: '/web-lab', label: 'Testing', icon: FlaskConical },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-white border-r border-neutral-200 h-screen fixed left-0 top-0 flex flex-col z-10">
      <div className="h-16 flex items-center px-6 border-b border-neutral-200">
        <div className="flex items-center gap-2 text-neutral-900">
          <Box size={24} strokeWidth={2.5} />
          <span className="font-bold text-xl tracking-tight text-neutral-900">Arc Studio</span>
        </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        <div className="space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link 
                key={link.href} 
                href={link.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-neutral-50 text-neutral-900' 
                    : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                }`}
              >
                <Icon size={18} />
                {link.label}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-neutral-200">
        <div className="flex items-center gap-3 px-3 py-3 rounded-lg bg-neutral-50 border border-neutral-200 mb-2">
          <div className="h-8 w-8 bg-white border border-neutral-200 rounded-full flex items-center justify-center text-neutral-900 font-bold text-xs">
            Z
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-neutral-900 truncate">Zara Official</div>
            <div className="text-xs text-neutral-500 truncate">0x123...456</div>
          </div>
        </div>
        <button className="flex w-full items-center gap-3 px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-50 rounded-lg transition-colors">
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}

