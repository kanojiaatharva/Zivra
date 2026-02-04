'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  LayoutGrid,
  Briefcase,
  Package,
  Wallet,
  Coins,
  Info,
  FlaskConical,
  TestTube,
  Store,
  Settings,
  Search,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  User,
  Bell,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { cn } from '../lib/cn';
import { ensureDefaultTestSession, getSession, switchToTestSession } from '../lib/authSession';
import { apiGet } from '../lib/api';

type NavItem = {
  id: string;
  label: string;
  icon: React.ReactNode;
  href: string;
  external?: boolean;
  badge?: string;
  activeMatch?: (pathname: string) => boolean;
};

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <Home className="h-4 w-4" />, href: '/', activeMatch: (p) => p === '/' },
  { id: 'create', label: 'New Generation', icon: <LayoutGrid className="h-4 w-4" />, href: '/create' },
  { id: 'jobs', label: 'Jobs', icon: <Briefcase className="h-4 w-4" />, href: '/jobs', activeMatch: (p) => p.startsWith('/jobs') },
  { id: 'products', label: 'Products', icon: <Package className="h-4 w-4" />, href: '/products', activeMatch: (p) => p.startsWith('/products') },
  { id: 'billing', label: 'Billing & Wallet', icon: <Wallet className="h-4 w-4" />, href: '/billing' },
  { id: 'testing', label: 'Testing', icon: <FlaskConical className="h-4 w-4" />, href: '/web-lab', activeMatch: (p) => p.startsWith('/web-lab') },
  { id: 'storefront', label: 'Storefront', icon: <Store className="h-4 w-4" />, href: 'https://storefront-arc.vercel.app', external: true },
  { id: 'about', label: 'About', icon: <Info className="h-4 w-4" />, href: '/about' },
  { id: 'settings', label: 'Settings', icon: <Settings className="h-4 w-4" />, href: '/settings' },
];

function titleFromPath(pathname: string) {
  const match =
    navItems.find((i) => i.activeMatch?.(pathname)) ??
    navItems.find((i) => i.href === pathname) ??
    (pathname.startsWith('/jobs/') ? { label: 'Job' } : null) ??
    (pathname.startsWith('/products/') ? { label: 'Product' } : null);
  return match?.label ?? 'Arc Studio';
}

function breadcrumbFromPath(pathname: string): Array<{ label: string; href?: string }> {
  if (pathname === '/') return [{ label: 'Home' }, { label: 'Dashboard' }];
  if (pathname.startsWith('/jobs/')) return [{ label: 'Home', href: '/' }, { label: 'Jobs', href: '/jobs' }, { label: 'Details' }];
  if (pathname.startsWith('/products/'))
    return [{ label: 'Home', href: '/' }, { label: 'Products', href: '/products' }, { label: 'Details' }];
  const top = navItems.find((i) => i.activeMatch?.(pathname) || i.href === pathname);
  return [{ label: 'Home', href: '/' }, { label: top?.label ?? 'Page' }];
}

export function AdminAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [sessionName, setSessionName] = useState('Zara');
  const [sessionMode, setSessionMode] = useState<'test' | 'web3'>('test');

  const [testPayerUsdc, setTestPayerUsdc] = useState<number | null>(null);
  const [testPayerSymbol, setTestPayerSymbol] = useState('USDC');
  const [loadingTestPayer, setLoadingTestPayer] = useState(false);
  const [testPayerError, setTestPayerError] = useState('');

  const loadTestPayerBalance = async () => {
    setTestPayerError('');
    setLoadingTestPayer(true);
    try {
      const data = await apiGet<any>('/api/web3-lab/test-payer/balance');
      const amount = Number(data?.usdc?.amount ?? data?.usdc?.balance ?? data?.amount ?? NaN);
      const symbol = String(data?.usdc?.symbol ?? 'USDC');
      setTestPayerSymbol(symbol);
      setTestPayerUsdc(Number.isFinite(amount) ? amount : null);
    } catch (e) {
      setTestPayerUsdc(null);
      setTestPayerError(e instanceof Error ? e.message : 'Failed to load balance');
    } finally {
      setLoadingTestPayer(false);
    }
  };

  useEffect(() => {
    // Desktop: open by default. Mobile: closed.
    const handleResize = () => setIsOpen(window.innerWidth >= 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    ensureDefaultTestSession();
    const s = getSession();
    if (s) {
      setSessionName(s.displayName);
      setSessionMode(s.mode);
    }
    const onStorage = () => {
      const next = getSession();
      if (next) {
        setSessionName(next.displayName);
        setSessionMode(next.mode);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (sessionMode !== 'test') return;
    void loadTestPayerBalance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionMode]);

  useEffect(() => {
    const stored = typeof window === 'undefined' ? null : window.localStorage.getItem('ms_sidebar_collapsed');
    if (stored === '1') setIsCollapsed(true);
  }, []);

  const activeId = useMemo(() => {
    const hit =
      navItems.find((i) => i.activeMatch?.(pathname)) ??
      navItems.find((i) => i.href === pathname) ??
      (pathname.startsWith('/jobs') ? navItems.find((i) => i.id === 'jobs') : undefined) ??
      (pathname.startsWith('/products') ? navItems.find((i) => i.id === 'products') : undefined);
    return hit?.id ?? 'dashboard';
  }, [pathname]);

  const title = useMemo(() => titleFromPath(pathname), [pathname]);
  const crumbs = useMemo(() => breadcrumbFromPath(pathname), [pathname]);

  const toggleSidebar = () => setIsOpen((v) => !v);
  const toggleCollapse = () => {
    setIsCollapsed((v) => {
      const next = !v;
      try {
        window.localStorage.setItem('ms_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <div className="flex h-screen bg-amber-50 overflow-hidden">
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-40 h-full bg-white border-r-[3px] border-black transition-all duration-300 lg:static lg:z-auto lg:flex',
          'flex flex-col',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          isCollapsed ? 'w-20' : 'w-64'
        )}
      >
        {/* Sidebar Header (reduced yellow: mostly white) */}
        <div className="p-4 border-b-[3px] border-black bg-white">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-lg font-black text-black tracking-tight">
                {isCollapsed ? 'AS' : 'ARC STUDIO'}
              </h1>
              {!isCollapsed && <div className="text-xs font-bold text-black/60">MERCHANT</div>}
            </div>
            {/* Mobile close button */}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="lg:hidden inline-flex items-center justify-center size-8 border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4 text-black" />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className={cn('flex-1 p-3 space-y-2 overflow-y-auto overscroll-contain', isCollapsed ? 'px-3' : '')}>
          {navItems.map((item) => {
            const isActive = activeId === item.id;
            const isStorefront = item.id === 'storefront';
            const klass = cn(
              'flex items-center gap-2 px-3 py-2 font-bold text-xs border-[3px] border-black transition-all',
              'shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px]',
              isCollapsed ? 'justify-center px-3' : '',
              // Jobs-like: active yellow, hover pink
              isStorefront
                ? 'bg-gradient-to-r from-white to-pink-100 text-black hover:to-pink-200'
                : isActive
                  ? 'bg-yellow-300 text-black'
                  : 'bg-white text-black hover:bg-pink-100'
            );

            const content = (
              <>
                <span className={cn('flex items-center justify-center', isActive ? 'text-black' : 'text-black')}>
                  {item.icon}
                </span>
                {!isCollapsed && <span className="truncate">{item.label.toUpperCase()}</span>}
              </>
            );

            if (item.external) {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => window.innerWidth < 1024 && setIsOpen(false)}
                  title={isCollapsed ? item.label : undefined}
                  className={klass}
                >
                  {content}
                </a>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => window.innerWidth < 1024 && setIsOpen(false)}
                title={isCollapsed ? item.label : undefined}
                className={klass}
              >
                {content}
              </Link>
            );
          })}
        </nav>

        {/* Footer: Test balance + logout */}
        <div className="p-3 border-t-[3px] border-black bg-white space-y-3">
          {sessionMode === 'test' && (
            <div
              className={cn(
                'border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]',
                isCollapsed ? 'p-2 flex justify-center' : 'p-2.5'
              )}
              title={testPayerError ? testPayerError : undefined}
            >
              {isCollapsed ? (
                <button
                  type="button"
                  onClick={loadTestPayerBalance}
                  disabled={loadingTestPayer}
                  className="p-1 disabled:opacity-60"
                  aria-label="Refresh test payer balance"
                >
                  <Coins className="h-5 w-5 text-black" />
                </button>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] font-black text-black/60 tracking-widest">TEST USDC</div>
                    <div className="text-xs font-black text-black tabular-nums">
                      {testPayerUsdc == null ? '—' : testPayerUsdc.toFixed(2)} {testPayerSymbol}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={loadTestPayerBalance}
                    disabled={loadingTestPayer}
                    className="inline-flex items-center justify-center size-8 border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all disabled:opacity-60"
                    aria-label="Refresh test payer balance"
                    title="Refresh balance"
                  >
                    <RefreshCw className={cn('h-4 w-4 text-black', loadingTestPayer ? 'animate-spin' : '')} />
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            className={cn(
              'flex items-center gap-2 px-3 py-2 w-full font-bold text-xs border-[3px] border-black bg-white text-black transition-all',
              'shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px]',
              isCollapsed ? 'justify-center px-3' : ''
            )}
            title={isCollapsed ? 'Logout' : undefined}
            type="button"
            onClick={() => switchToTestSession()}
          >
            <LogOut className="h-5 w-5 flex-shrink-0" />
            {!isCollapsed && <span>LOGOUT</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navbar (reduced yellow: mostly white, black accents) */}
        <header className="bg-white border-b-[3px] border-black p-3 shadow-[0px_3px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex items-center justify-between gap-4">
            {/* Left */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                className="lg:hidden inline-flex items-center justify-center size-9 border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
                onClick={toggleSidebar}
                aria-label="Open sidebar"
              >
                <Menu className="h-5 w-5 text-black" />
              </button>

              <button
                type="button"
                className="hidden lg:inline-flex items-center justify-center size-9 border-[3px] border-black bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
                onClick={toggleCollapse}
                aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {isCollapsed ? <ChevronRight className="h-5 w-5 text-black" /> : <X className="h-5 w-5 text-black" />}
              </button>

              {/* Breadcrumbs */}
              <div className="hidden md:flex items-center gap-2 text-[11px] font-black min-w-0">
                {crumbs.map((c, idx) => (
                  <React.Fragment key={`${c.label}-${idx}`}>
                    {idx > 0 && <ChevronRight className="w-4 h-4 text-black" />}
                    {c.href ? (
                      <Link href={c.href} className={cn('truncate hover:underline', idx === crumbs.length - 1 ? 'text-black' : 'text-black/60')}>
                        {c.label.toUpperCase()}
                      </Link>
                    ) : (
                      <span className={cn('truncate', idx === crumbs.length - 1 ? 'text-black' : 'text-black/60')}>
                        {c.label.toUpperCase()}
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Center Search */}
            <div className="flex-1 max-w-md hidden sm:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                <input
                  type="search"
                  placeholder="SEARCH..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm border-[3px] border-black bg-white font-bold placeholder:text-black/40 outline-none shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] focus:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] transition-all"
                />
              </div>
            </div>

            {/* Right */}
            <div className="flex items-center gap-3">
              <button
                className="inline-flex items-center justify-center size-9 border-[3px] border-black bg-white text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all"
                aria-label="Notifications"
                type="button"
              >
                <Bell className="h-4 w-4" />
              </button>

              {/* Balance Pill + Refresh (explicit refresh control) */}
              {sessionMode === 'test' && (
                <div
                  className={cn(
                    'hidden sm:flex items-center gap-2 px-2.5 py-1.5 bg-black text-yellow-300 border-[3px] border-black font-black text-[11px] shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]',
                    testPayerError ? 'opacity-90' : ''
                  )}
                  title={testPayerError ? testPayerError : undefined}
                >
                  <Coins className="h-4 w-4" />
                  <span className="uppercase">USDC</span>
                  <span className="tabular-nums">{testPayerUsdc == null ? '—' : testPayerUsdc.toFixed(2)}</span>
                  <span className="uppercase">{testPayerSymbol}</span>
                  <button
                    type="button"
                    onClick={loadTestPayerBalance}
                    disabled={loadingTestPayer}
                    className="ml-1 inline-flex items-center justify-center size-6 border-2 border-yellow-300 text-yellow-300 hover:bg-yellow-300 hover:text-black transition-colors disabled:opacity-60"
                    aria-label="Refresh balance"
                    title="Refresh balance"
                  >
                    <RefreshCw className={cn('h-3.5 w-3.5', loadingTestPayer ? 'animate-spin' : '')} />
                  </button>
                </div>
              )}

              {/* Profile */}
              <div className="relative">
                <button
                  className="flex items-center gap-2 border-[3px] border-black bg-white hover:bg-pink-100 font-bold shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] px-2.5 py-1.5 transition-all hover:shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[-1px] hover:translate-y-[-1px]"
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  aria-expanded={profileOpen}
                >
                  <div className="h-7 w-7 border-2 border-black bg-black text-yellow-300 font-black flex items-center justify-center text-xs">
                    {sessionName.substring(0, 2).toUpperCase()}
                  </div>
                  <span className="hidden md:inline text-sm font-black text-black">{sessionName}</span>
                  <span className="hidden md:inline text-xs text-black/60 font-bold">
                    {sessionMode === 'test' ? 'TEST' : 'WEB3'}
                  </span>
                  <ChevronDown className="h-4 w-4 text-black" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-56 border-[3px] border-black bg-white shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] overflow-hidden z-50">
                    <div className="px-4 py-3 border-b-[3px] border-black bg-yellow-300">
                      <div className="text-sm font-black text-black truncate">{sessionName}</div>
                      <div className="text-xs font-bold text-black/60">
                        MERCHANT • {sessionMode === 'test' ? 'TEST MODE' : 'WEB3 CONNECTED'}
                      </div>
                    </div>
                    <div className="p-1">
                      <Link
                        href="/login"
                        className="flex items-center gap-2 px-3 py-2 text-sm font-bold text-black hover:bg-pink-100"
                        onClick={() => setProfileOpen(false)}
                      >
                        <User className="h-4 w-4" /> SWITCH ACCOUNT
                      </Link>
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 px-3 py-2 text-sm font-bold text-black hover:bg-pink-100"
                        onClick={() => {
                          setProfileOpen(false);
                          switchToTestSession();
                        }}
                      >
                        <LogOut className="h-4 w-4" /> LOGOUT
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto overscroll-contain bg-amber-50 p-3 md:p-6">{children}</main>
      </div>
    </div>
  );
}

