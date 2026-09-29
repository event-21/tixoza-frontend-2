"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";

export function WebsiteFooter() {
  return (
    <footer className="w-full mt-auto font-['Roboto']">
      {/* Main Footer Band in bg-pink-100 */}
      <div className="w-full bg-pink-100 py-12 xl:py-14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
            
            {/* Left Column: Brand, Tagline & Social Icons */}
            <div className="md:col-span-5 lg:col-span-5 flex flex-col items-start">
              {/* TixOza Logo */}
              <Link href="/" className="inline-flex items-center hover:opacity-90 transition-opacity">
                <Image
                  src="/logo.svg"
                  alt="TixOza"
                  width={130}
                  height={33}
                  className="h-[33px] w-auto object-contain"
                />
              </Link>

              {/* Tagline */}
              <p className="w-full max-w-[280px] mt-4 text-black text-sm font-normal font-['Roboto'] leading-relaxed">
                Your gateway to unforgettable experiences, Discover, book and enjoy the best events around you.
              </p>

              {/* Social Media Icons */}
              <div className="flex items-center space-x-3 mt-6">
                {/* Instagram */}
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="size-12 rounded-full bg-neutral-50 border border-red-950 flex items-center justify-center text-pink-950 hover:bg-pink-950 hover:text-white transition-all shadow-2xs"
                >
                  <svg className="size-6 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>

                {/* Facebook */}
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="size-12 rounded-full bg-neutral-50 border border-red-950 flex items-center justify-center text-pink-950 hover:bg-pink-950 hover:text-white transition-all shadow-2xs"
                >
                  <svg className="size-7 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>

                {/* X (Twitter) */}
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                  className="size-12 rounded-full bg-neutral-50 border border-red-950 flex items-center justify-center text-pink-950 hover:bg-pink-950 hover:text-white transition-all shadow-2xs"
                >
                  <svg className="size-6 fill-current" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>

                {/* YouTube */}
                <a
                  href="https://youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="size-12 rounded-full bg-neutral-50 border border-red-950 flex items-center justify-center text-pink-950 hover:bg-pink-950 hover:text-white transition-all shadow-2xs"
                >
                  <svg className="size-6 fill-current" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Right 3 Columns */}
            <div className="md:col-span-7 lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
              
              {/* Company */}
              <div>
                <div className="text-pink-950 text-base font-bold font-['Roboto'] mb-4">
                  Company
                </div>
                <div className="flex flex-col space-y-2.5">
                  <Link href="/about" className="text-neutral-500 text-sm font-normal font-['Roboto'] hover:text-pink-950">
                    About Us
                  </Link>
                  <Link href="/careers" className="text-neutral-500 text-sm font-normal font-['Roboto'] hover:text-pink-950">
                    Careers
                  </Link>
                  <div className="relative inline-flex flex-col items-start">
                    <Link href="/blog" className="text-pink-950 text-sm font-normal font-['Roboto']">
                      Blog
                    </Link>
                    <div className="w-4 h-0 outline outline-1 outline-offset-[-0.50px] outline-pink-950 mt-0.5" />
                  </div>
                  <Link href="/press" className="text-neutral-500 text-sm font-normal font-['Roboto'] hover:text-pink-950">
                    Press
                  </Link>
                </div>
              </div>

              {/* Support */}
              <div>
                <div className="text-pink-950 text-base font-bold font-['Roboto'] mb-4">
                  Support
                </div>
                <div className="flex flex-col space-y-2.5">
                  <Link href="/help" className="text-neutral-500 text-sm font-normal font-['Roboto'] hover:text-pink-950">
                    Help Center
                  </Link>
                  <Link href="/faq" className="text-neutral-500 text-sm font-normal font-['Roboto'] hover:text-pink-950">
                    FAQs
                  </Link>
                  <Link href="/terms" className="text-neutral-500 text-sm font-normal font-['Roboto'] hover:text-pink-950">
                    Terms &amp; Conditions
                  </Link>
                  <Link href="/privacy" className="text-neutral-500 text-sm font-normal font-['Roboto'] hover:text-pink-950">
                    Privacy Policy
                  </Link>
                </div>
              </div>

              {/* Categories */}
              <div>
                <div className="text-pink-950 text-base font-bold font-['Roboto'] mb-4">
                  Categories
                </div>
                <div className="flex flex-col space-y-2.5">
                  <Link href="/movies" className="text-neutral-500 text-sm font-normal font-['Roboto'] hover:text-pink-950">
                    Movies
                  </Link>
                  <Link href="/sports" className="text-neutral-500 text-sm font-normal font-['Roboto'] hover:text-pink-950">
                    Sports
                  </Link>
                  <Link href="/plays" className="text-neutral-500 text-sm font-normal font-['Roboto'] hover:text-pink-950">
                    Plays
                  </Link>
                  <Link href="/activities" className="text-neutral-500 text-sm font-normal font-['Roboto'] hover:text-pink-950">
                    Activities
                  </Link>
                </div>
              </div>

            </div>

          </div>
        </div>
      </div>

      {/* Sub-footer Bar in bg-pink-950 */}
      <div className="w-full h-12 bg-pink-950 flex items-center justify-center">
        <div className="text-center">
          <span className="text-white text-sm font-normal font-['Roboto']">@ 2025 </span>
          <span className="text-white text-sm font-extrabold font-['Roboto']">TixOza</span>
          <span className="text-white text-sm font-normal font-['Roboto']">, All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
