import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Button } from "../../components/ui/button";
import { ChevronDown, Menu } from "lucide-react";
import { siteNavigation } from "../../config/navigation";

export function WebsiteNavbar() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  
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
        <nav className="hidden md:flex items-center space-x-10 font-medium text-[14px] text-gray-800 h-full">
          {siteNavigation.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path));
            const hasChildren = item.children && item.children.length > 0;
            
            return (
              <div key={item.path} className="relative group h-full flex items-center">
                <Link 
                  href={item.path} 
                  className={`flex items-center gap-1.5 hover:text-primary transition-colors h-full border-b-[3px] ${isActive ? 'text-primary border-primary' : 'border-transparent hover:border-primary'}`}
                >
                  {Icon && <Icon className="w-4 h-4" />}
                  {item.name}
                </Link>
              </div>
            );
          })}
        </nav>
        
        {/* Appointment Button (Desktop) & Mobile Menu */}
        <div className="flex items-center">
          <div className="hidden md:block">
            <Button className="relative z-10 bg-primary text-white px-7 py-5 rounded-[4px] font-medium text-[15px] shadow-none transition-colors border-none before:absolute before:inset-0 before:-z-10 before:bg-[#2C2D3F] before:scale-x-0 before:origin-center before:transition-transform before:duration-300 hover:before:scale-x-100">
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
          <nav className="flex flex-col py-4 px-4 font-medium text-[15px] text-gray-700">
            {siteNavigation.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path));
              const hasChildren = item.children && item.children.length > 0;
              const isDropdownOpen = openDropdown === item.path;
              
              return (
                <div key={item.path} className="border-b border-gray-50 last:border-none">
                  <div className="flex justify-between items-center py-3">
                    <Link 
                      href={item.path} 
                      onClick={() => setIsMobileMenuOpen(false)} 
                      className={`flex items-center gap-2 hover:text-primary transition-colors ${isActive ? 'text-primary' : ''}`}
                    >
                      {Icon && <Icon className="w-5 h-5" />}
                      {item.name}
                    </Link>
                  </div>
                </div>
              );
            })}
            
            <div className="pt-4 mt-2">
              <Button className="relative z-10 w-full bg-primary text-white py-6 rounded-[4px] font-medium text-[15px] shadow-none transition-colors border-none before:absolute before:inset-0 before:-z-10 before:bg-[#2C2D3F] before:scale-x-0 before:origin-center before:transition-transform before:duration-300 hover:before:scale-x-100">
                Appointment
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
