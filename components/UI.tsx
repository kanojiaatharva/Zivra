
import React from 'react';
import { JobStatus } from '../types';

export const Card: React.FC<{ 
  children: React.ReactNode; 
  className?: string;
  headerTitle?: string;
  headerSubtitle?: string;
}> = ({ children, className = "", headerTitle, headerSubtitle }) => (
  <div className={`nb-card rounded-sm overflow-hidden flex flex-col ${className}`}>
    {headerTitle && (
      <div className="bg-[#FFD400] border-b-[3px] border-black p-4">
        <h4 className="font-black uppercase text-sm leading-tight tracking-tighter">{headerTitle}</h4>
        {headerSubtitle && <p className="text-[10px] font-black uppercase mt-1 opacity-80">{headerSubtitle}</p>}
      </div>
    )}
    <div className="p-5 flex-1 bg-white">
      {children}
    </div>
  </div>
);

export const Button: React.FC<{ 
  children: React.ReactNode; 
  className?: string; 
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
}> = ({ children, className = "", onClick, variant = 'primary', disabled = false }) => {
  const variants = {
    primary: 'bg-[#FFD400] hover:bg-[#e6bf00]',
    secondary: 'bg-white hover:bg-gray-100',
    danger: 'bg-red-500 text-white hover:bg-red-600',
    ghost: 'bg-transparent border-none shadow-none hover:bg-gray-100 p-2'
  };

  const isGhost = variant === 'ghost';

  return (
    <button 
      disabled={disabled}
      onClick={onClick}
      className={`${isGhost ? '' : 'px-5 py-2.5 nb-button rounded-sm font-black uppercase text-[11px] tracking-widest'} transition-all disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

export const Badge: React.FC<{ status: JobStatus | string }> = ({ status }) => {
  const isCompleted = status.toLowerCase() === 'completed' || status.toLowerCase() === 'published';
  const isFailed = status.toLowerCase() === 'failed';
  
  const bgClass = isCompleted ? 'bg-blue-400' : isFailed ? 'bg-red-400' : 'bg-[#FFD400]';

  return (
    <div className={`nb-border border-black flex items-center gap-2 px-3 py-1 bg-white rounded-full nb-shadow-sm`}>
      <div className={`w-3 h-3 rounded-full border-[1.5px] border-black ${bgClass}`}></div>
      <span className="text-[10px] font-black uppercase tracking-wider">{status}</span>
    </div>
  );
};

export const SectionHeader: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => (
  <div className="mb-8">
    <h2 className="text-4xl font-black uppercase tracking-tighter mb-1 drop-shadow-[2px_2px_0px_#FFD400]">{title}</h2>
    {subtitle && <p className="text-sm text-gray-500 font-bold uppercase tracking-tight">{subtitle}</p>}
  </div>
);

export const Table: React.FC<{
  headers: string[];
  children: React.ReactNode;
}> = ({ headers, children }) => (
  <div className="nb-border overflow-hidden rounded-sm">
    <table className="w-full">
      <thead className="bg-[#FFD400] border-b-[3px] border-black">
        <tr>
          {headers.map((h, i) => (
            <th key={i} className="px-5 py-3 text-left text-[11px] font-black uppercase tracking-tighter border-r-[3px] border-black last:border-r-0">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y-[3px] divide-black bg-white">
        {children}
      </tbody>
    </table>
  </div>
);
