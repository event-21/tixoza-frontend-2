"use client";

import React, { useEffect, useState } from "react";
import { ReduxProvider } from "../../providers/ReduxProvider";
import { QueryProvider } from "../../providers/QueryProvider";
import { useAppSelector } from "../../store/hooks";
import Link from "next/link";
import { Button } from "../../components/ui/button";

function WebsiteNavbar() {
  const user = useAppSelector((state) => state.auth.user);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const siteSettings = useAppSelector((state) => state.settings);

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-neutral-200">
      <div className="max-w-[1200px] mx-auto px-4 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="font-bold text-neutral-800 text-lg tracking-tight hover:opacity-95 transition-opacity">
          {siteSettings.siteName}
        </Link>

        {/* Navigation links */}
        <nav className="hidden md:flex items-center space-x-6 text-sm font-medium text-neutral-600">
          <Link href="/about" className="hover:text-neutral-900 transition-colors">About</Link>
          <Link href="/services" className="hover:text-neutral-900 transition-colors">Services</Link>
          <Link href="/doctors" className="hover:text-neutral-900 transition-colors">Doctors</Link>
          <Link href="/blogs" className="hover:text-neutral-900 transition-colors">Blogs</Link>
          <Link href="/careers" className="hover:text-neutral-900 transition-colors">Careers</Link>
          <Link href="/faq" className="hover:text-neutral-900 transition-colors">FAQ</Link>
          <Link href="/contact" className="hover:text-neutral-900 transition-colors">Contact</Link>
        </nav>

        {/* Auth status actions */}
        <div className="flex items-center space-x-3">
          {isAuthenticated ? (
            <Link href="/admin/dashboard">
              <Button size="sm">Go to Dashboard</Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link href="/register" className="hidden sm:inline-block">
                <Button size="sm">Get Started</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function WebsiteFooter() {
  const siteSettings = useAppSelector((state) => state.settings);
  return (
    <footer className="bg-white border-t border-neutral-200 py-10 mt-auto">
      <div className="max-w-[1200px] mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-3">
          <span className="font-bold text-neutral-800 text-base">{siteSettings.siteName}</span>
          <p className="text-xs text-neutral-400 max-w-sm">
            {siteSettings.seoDescription}
          </p>
        </div>
        <div className="space-y-2 text-xs text-neutral-500">
          <span className="font-semibold text-neutral-800 text-xs block mb-1">Contact Details</span>
          <p>Email: {siteSettings.contactEmail}</p>
          <p>Phone: {siteSettings.contactPhone}</p>
        </div>
        <div className="text-xs text-neutral-400">
          <p className="md:text-right">© {new Date().getFullYear()} {siteSettings.siteName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ReduxProvider>
      <QueryProvider>
        <div className="flex flex-col min-h-screen bg-neutral-50/20">
          <WebsiteNavbar />
          <main className="flex-1">{children}</main>
          <WebsiteFooter />
        </div>
      </QueryProvider>
    </ReduxProvider>
  );
}
