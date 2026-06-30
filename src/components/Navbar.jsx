import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Switch from '../DarkModeToggle';
import { LayoutDashboard, Menu, X } from 'lucide-react';

const Navbar = () => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 shadow-sm">
      <div className="container mx-auto px-4 lg:px-6">
        <div className="flex h-16 items-center justify-between">
          
          {/* Logo / Brand — SVG wordmark, no external image dependency */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform duration-300">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent">
                CivicLens
              </span>
            </Link>
          </div>

          {/* Desktop Navigation Links & Top Actions */}
          <div className="flex items-center gap-4">
            <nav className="hidden lg:flex items-center gap-2">
              <Link
                to="/user/dashboard"
                className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl transition duration-300 ${
                  location.pathname.includes('dashboard') || location.pathname === '/'
                    ? 'text-[#00C853] bg-slate-100 dark:bg-white/10'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#00C853] hover:bg-slate-50'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
            </nav>

            {/* Top Right Actions: Dark Mode Switch & Mobile Menu */}
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-905 border border-slate-200 dark:border-slate-800 shadow-sm">
                <Switch />
              </div>

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden flex items-center justify-center w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-905 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 transition-colors duration-300"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5 text-emerald-600" />
                ) : (
                  <Menu className="h-5 w-5 text-emerald-600" />
                )}
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Mobile Navigation Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden absolute top-16 left-0 w-full bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-4 px-6 shadow-xl flex flex-col gap-3">
          <Link
            to="/user/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 py-2.5 text-slate-700 dark:text-slate-300 font-bold"
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Dashboard</span>
          </Link>
        </div>
      )}
    </header>
  );
};

export default Navbar;