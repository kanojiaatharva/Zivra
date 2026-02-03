
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  PlusCircle, 
  Briefcase, 
  ShoppingBag, 
  Wallet, 
  Settings as SettingsIcon, 
  Info, 
  LogOut, 
  Search, 
  Bell, 
  RefreshCcw,
  FlaskConical,
  Store,
  ChevronRight,
  X
} from 'lucide-react';
import { CURRENCY_SYMBOL } from '../constants';

interface LayoutProps {
  children: React.ReactNode;
}

const Sidebar = () => {
  const location = useLocation();
  const menuItems = [
    { name: 'DASHBOARD', icon: LayoutDashboard, path: '/' },
    { name: 'NEW GENERATION', icon: PlusCircle, path: '/new' },
    { name: 'JOBS', icon: Briefcase, path: '/jobs' },
    { name: 'PRODUCTS', icon: ShoppingBag, path: '/products' },
    { name: 'BILLING & WALLET', icon: Wallet, path: '/billing' },
    { name: 'TESTING', icon: FlaskConical, path: '/testing' },
    { name: 'STOREFRONT', icon: Store, path: '/storefront' },
    { name: 'ABOUT', icon: Info, path: '/about' },
    { name: 'SETTINGS', icon: SettingsIcon, path: '/settings' },
  ];

  return (
    <aside className="fixed left-0 top-0 h-screen w-[260px] bg-[#FDFCF8] border-r-[4px] border-black flex flex-col z-50">
      <div className="p-6 border-b-[4px] border-black">
        <h1 className="text-2xl font-black tracking-tighter leading-none">ARC STUDIO</h1>
        <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mt-1">Merchant</p>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 space-y-1 px-3 custom-scrollbar">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 border-[3px] transition-all rounded-md font-black text-xs tracking-wider ${
                isActive 
                  ? 'bg-[#FFD400] border-black nb-shadow-sm translate-x-1' 
                  : 'bg-white border-black hover:bg-gray-100 mb-1'
              }`}
            >
              <item.icon size={18} strokeWidth={isActive ? 3 : 2.5} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 space-y-3 bg-[#FDFCF8] border-t-[4px] border-black">
        <div className="bg-white nb-border p-3 rounded-md nb-shadow-sm">
          <div className="flex justify-between items-center mb-1">
            <span className="text-[9px] font-black uppercase tracking-tighter text-gray-500">Test Wallet</span>
            <button className="nb-border p-1 bg-white hover:bg-gray-100 transition-colors">
              <RefreshCcw size={14} className="text-black" />
            </button>
          </div>
          <p className="text-md font-black leading-none">{CURRENCY_SYMBOL} 4,720.00</p>
        </div>

        <Link to="/logout" className="flex items-center gap-3 w-full px-4 py-3 bg-white nb-border rounded-md font-black text-xs hover:bg-gray-100 transition-all">
          <LogOut size={18} strokeWidth={3} />
          LOGOUT
        </Link>
      </div>
    </aside>
  );
};

const TopBar = () => {
  const location = useLocation();
  const path = location.pathname.substring(1).toUpperCase() || 'DASHBOARD';

  return (
    <div className="fixed top-0 right-0 left-[260px] h-20 bg-[#FDFCF8] border-b-[4px] border-black px-6 flex items-center justify-between z-40">
      <div className="flex items-center gap-4">
        <div className="flex items-center bg-white nb-border px-3 py-2 rounded-sm gap-2">
          <div className="nb-border p-0.5"><X size={16} strokeWidth={3} /></div>
          <div className="text-[11px] font-black flex items-center gap-2">
            <span className="text-gray-400">HOME</span>
            <ChevronRight size={14} className="text-gray-400" />
            <span className="text-black">{path}</span>
          </div>
        </div>

        <div className="relative ml-4">
          <div className="bg-white nb-border flex items-center px-4 py-2 w-[350px]">
            <Search className="text-gray-400 mr-2" size={18} strokeWidth={3} />
            <input 
              type="text" 
              placeholder="SEARCH..." 
              className="bg-transparent focus:outline-none text-[11px] font-black w-full"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="bg-white nb-border p-2 hover:bg-gray-100">
          <Bell size={18} strokeWidth={3} />
        </button>

        <div className="bg-black text-[#FFD400] nb-border border-black px-4 py-2 rounded-sm flex items-center gap-2">
          <RefreshCcw size={14} className="rotate-90" />
          <span className="text-[11px] font-black">INR {CURRENCY_SYMBOL} 4,720.00 <span className="opacity-70">MAINNET-NODE</span></span>
        </div>

        <div className="bg-white nb-border px-4 py-1.5 rounded-sm flex items-center gap-3 border-black">
          <div className="w-8 h-8 bg-black text-white rounded-sm flex items-center justify-center font-black text-xs">TE</div>
          <div className="text-[10px]">
            <p className="font-black leading-tight">Test Merchant</p>
            <p className="text-gray-400 font-bold">TEST <span className="inline-block translate-y-0.5">▼</span></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-[#FDFCF8]">
      <Sidebar />
      <TopBar />
      <main className="ml-[260px] pt-28 pb-12 px-10">
        {children}
      </main>
    </div>
  );
};
