import React from "react";
import { Link } from "react-router-dom";
import logoF from "../assets/logo.png";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 py-8 mt-auto">
      <div className="container mx-auto px-4 lg:px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          
          {/* Logo / Brand */}
          <div className="flex items-center gap-3">
            <img src={logoF} alt="CivicLens Logo" className="h-8 w-auto" />
            <span className="text-lg font-bold text-gray-800 dark:text-gray-100">
              CivicLens
            </span>
          </div>

          {/* Simple Link Options */}
          <div className="flex gap-6 text-sm font-medium text-gray-600 dark:text-gray-400">
            <Link to="/" className="hover:text-green-600 dark:hover:text-green-400 transition-colors">
              Home
            </Link>
            <Link to="/login" className="hover:text-green-600 dark:hover:text-green-400 transition-colors">
              Login
            </Link>
          </div>

          {/* Copyright */}
          <div className="text-sm text-gray-500 dark:text-gray-500">
            &copy; {currentYear} CivicLens. All rights reserved.
          </div>

        </div>
      </div>
    </footer>
  );
};

export default Footer;
