import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Button } from "../../components/ui/button";
import { ChevronDown, Menu } from "lucide-react";

export function WebsiteNavbar() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  return (
    <header className="bg-white sticky top-0 z-50 shadow-sm border-b border-gray-100">
      <div className="max-w-[1200px] mx-auto px-4 h-20 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center">
          <Image 
            src="/logo.png" 
            alt="Logo" 
            width={155} 
            height={45} 
            className="h-10 w-auto object-contain" 
            priority
          />
        </Link>
        
        {/* Navigation */}
        <nav className="hidden md:flex items-center space-x-10 font-medium text-[14px] text-gray-700 h-full">
          <Link href="/" className={`flex items-center hover:text-primary transition-colors h-full border-b-2 ${pathname === '/' ? 'text-primary border-primary' : 'border-transparent hover:border-primary'}`}>
            Home 
          </Link>
          <Link href="/doctors" className="flex items-center hover:text-primary transition-colors h-full border-b-2 border-transparent hover:border-primary">
            Doctors
          </Link>
          <Link href="/services" className="flex items-center hover:text-primary transition-colors h-full border-b-2 border-transparent hover:border-primary">
            Services
          </Link>
          <Link href="/pages" className="flex items-center hover:text-primary transition-colors h-full border-b-2 border-transparent hover:border-primary">
            Pages 
          </Link>
          <Link href="/blogs" className="flex items-center hover:text-primary transition-colors h-full border-b-2 border-transparent hover:border-primary">
            Blogs 
          </Link>
          <Link href="/contact" className="hover:text-primary transition-colors h-full flex items-center border-b-2 border-transparent hover:border-primary">
            Contact Us
          </Link>
        </nav>
        
        {/* Appointment Button (Desktop) & Mobile Menu */}
        <div className="flex items-center">
          <div className="hidden md:block">
            <Button className="bg-primary hover:bg-primary-dark text-white px-7 py-5 rounded-[4px] font-medium text-[15px] shadow-none transition-colors">
              Appointment
            </Button>
          </div>
          
          {/* Mobile Menu Button */}
          <button 
            className="md:hidden text-primary p-2"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            <Menu className="w-8 h-8" />
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 absolute w-full left-0 shadow-lg">
          <nav className="flex flex-col py-4 px-4 space-y-4 font-medium text-[15px] text-gray-700">
            <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className={`hover:text-primary transition-colors ${pathname === '/' ? 'text-primary' : ''}`}>
              Home
            </Link>
            <Link href="/doctors" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-primary transition-colors">
              Doctors
            </Link>
            <Link href="/services" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-primary transition-colors">
              Services
            </Link>
            <Link href="/pages" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-primary transition-colors">
              Pages
            </Link>
            <Link href="/blogs" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-primary transition-colors">
              Blogs
            </Link>
            <Link href="/contact" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-primary transition-colors">
              Contact Us
            </Link>
            
            <div className="pt-4 border-t border-gray-100">
              <Button className="w-full bg-primary hover:bg-primary-dark text-white py-6 rounded-[4px] font-medium text-[15px] shadow-none transition-colors">
                Appointment
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
