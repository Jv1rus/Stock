
import React, { useState, useEffect, useRef } from 'react';
import type { View } from '../types';
import { DashboardIcon, ProductIcon, OrderIcon, ReportIcon, AlertIcon, PurchaseIcon } from './icons';

interface SidebarProps {
  activeView: View;
  setActiveView: (view: View) => void;
  lowStockCount: number;
}

// NavItem removed — navigation labels moved into the logo dropdown to avoid duplicates

export const Sidebar: React.FC<SidebarProps> = ({ activeView, setActiveView, lowStockCount }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const handleNav = (view: View) => {
    setActiveView(view);
    setMenuOpen(false);
  };

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!wrapperRef.current) return;
      if (wrapperRef.current.contains(e.target as Node)) return;
      setMenuOpen(false);
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  return (
    <aside className="w-20 md:w-64 bg-blue-900 text-white flex flex-col">
      <div ref={wrapperRef} className="flex items-center justify-center relative h-28 border-b border-blue-800">
        <button onClick={() => setMenuOpen(prev => !prev)} aria-haspopup="true" aria-expanded={menuOpen} className="p-2 focus:outline-none">
          <img src="/assets/oga-DYXtje37.png" alt="OgaStock" className="h-20 w-20 object-contain" />
        </button>
        {menuOpen && (
          <div className="fixed top-0 left-0 h-screen w-20 md:w-64 bg-blue-800 rounded-r-md shadow-lg z-50 overflow-auto">
            <ul className="py-2">
              <li>
                <button onClick={() => handleNav('dashboard')} className="w-full text-left px-6 py-4 hover:bg-blue-700 flex items-center text-xl font-semibold"><DashboardIcon className="w-7 h-7 mr-4"/>Dashboard</button>
              </li>
              <li>
                <button onClick={() => handleNav('purchases')} className="w-full text-left px-6 py-4 hover:bg-blue-700 flex items-center text-xl font-semibold"><PurchaseIcon className="w-7 h-7 mr-4"/>Purchases</button>
              </li>
              <li>
                <button onClick={() => handleNav('sales')} className="w-full text-left px-6 py-4 hover:bg-blue-700 flex items-center text-xl font-semibold"><OrderIcon className="w-7 h-7 mr-4"/>Sales</button>
              </li>
              <li>
                <button onClick={() => handleNav('products')} className="w-full text-left px-6 py-4 hover:bg-blue-700 flex items-center text-xl font-semibold"><ProductIcon className="w-7 h-7 mr-4"/>Products</button>
              </li>
              <li>
                <button onClick={() => handleNav('reports')} className="w-full text-left px-6 py-4 hover:bg-blue-700 flex items-center text-xl font-semibold"><ReportIcon className="w-7 h-7 mr-4"/>Reports</button>
              </li>
            </ul>
          </div>
        )}
      </div>
      <nav className="flex-1 p-4">
        {/* Main nav icons/buttons removed — navigation is available via the logo dropdown to avoid duplicate labels */}
        <div className="w-full h-full" />
      </nav>
      <div className="p-4 border-t border-blue-800">
        <div className="bg-blue-800 p-4 rounded-lg text-center">
          <AlertIcon className="w-8 h-8 mx-auto mb-2 text-yellow-400" />
          <p className="font-bold text-lg">{lowStockCount} Items Low on Stock</p>
          <p className="text-sm text-gray-300">Check the products page for details.</p>
        </div>
      </div>
    </aside>
  );
};