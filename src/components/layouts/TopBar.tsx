import React from 'react';
import Link from 'next/link';
import { Phone, Mail } from 'lucide-react';

export function TopBar() {
  return (
    <div className="bg-white border-b border-gray-100">
      <div className="max-w-[1200px] mx-auto px-4 py-2 md:h-11 md:py-0 flex flex-col md:flex-row items-center justify-between text-[14px] text-gray-600 font-medium gap-2 md:gap-0">
        
        {/* Left Links */}
        <div className="flex items-center space-x-4 md:space-x-6">
          <Link href="/about" className="hover:text-primary transition-colors">About</Link>
          <Link href="/doctors" className="hover:text-primary transition-colors">Doctors</Link>
          <Link href="/contact" className="hover:text-primary transition-colors">Contact</Link>
          <Link href="/faq" className="hover:text-primary transition-colors">FAQ</Link>
        </div>
        
        {/* Right Contact Info */}
        <div className="flex items-center space-x-4 md:space-x-8">
          <a href="tel:+880123456789" className="flex items-center hover:text-primary transition-colors">
            <Phone className="w-4 h-4 mr-1 md:mr-2 text-primary" />
            <span>+880 1234 56789</span>
          </a>
          <a href="mailto:support@yourmail.com" className="flex items-center hover:text-primary transition-colors">
            <Mail className="w-4 h-4 mr-1 md:mr-2 text-primary" />
            <span>support@yourmail.com</span>
          </a>
        </div>
        
      </div>
    </div>
  );
}
