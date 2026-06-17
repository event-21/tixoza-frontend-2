"use client";
import Link from "next/link";
import { Send, ChevronRight } from "lucide-react";

export function WebsiteFooter() {
  return (
    <footer className="bg-primary text-white pt-16 mt-auto">
      <div className="max-w-[1200px] mx-auto px-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-16">
        
        {/* About Us */}
        <div>
          <h3 className="text-[20px] font-semibold mb-10 relative pb-5 text-white capitalize">
            About Us
            <span className="absolute bottom-0 left-0 w-[50px] h-[3px] bg-white"></span>
          </h3>
          <p className="text-[14px] text-white mb-6 leading-relaxed">
            Lorem ipsum dolor sit ame consectetur adipisicing elit do eiusmod tempor incididunt ut labore dolore magna.
          </p>
          <div className="flex space-x-[10px] mt-[30px]">
            <a href="#" className="w-[34px] h-[34px] rounded-full border border-white flex items-center justify-center text-white hover:bg-white hover:text-primary transition-all duration-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>
            </a>
            <a href="#" className="w-[34px] h-[34px] rounded-full border border-white flex items-center justify-center text-white hover:bg-white hover:text-primary transition-all duration-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path></svg>
            </a>
            <a href="#" className="w-[34px] h-[34px] rounded-full border border-white flex items-center justify-center text-white hover:bg-white hover:text-primary transition-all duration-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>
            </a>
            <a href="#" className="w-[34px] h-[34px] rounded-full border border-white flex items-center justify-center text-white hover:bg-white hover:text-primary transition-all duration-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
            </a>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="text-[20px] font-semibold mb-10 relative pb-5 text-white capitalize">
            Quick Links
            <span className="absolute bottom-0 left-0 w-[50px] h-[3px] bg-white"></span>
          </h3>
          <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-[14px] text-white">
            <Link href="/" className="flex items-center transition-all duration-400 hover:pl-[10px]"><ChevronRight className="w-3.5 h-3.5 mr-[10px]" />Home</Link>
            <Link href="/consulting" className="flex items-center transition-all duration-400 hover:pl-[10px]"><ChevronRight className="w-3.5 h-3.5 mr-[10px]" />Consuling</Link>
            <Link href="/about" className="flex items-center transition-all duration-400 hover:pl-[10px]"><ChevronRight className="w-3.5 h-3.5 mr-[10px]" />About Us</Link>
            <Link href="/finance" className="flex items-center transition-all duration-400 hover:pl-[10px]"><ChevronRight className="w-3.5 h-3.5 mr-[10px]" />Finance</Link>
            <Link href="/services" className="flex items-center transition-all duration-400 hover:pl-[10px]"><ChevronRight className="w-3.5 h-3.5 mr-[10px]" />Services</Link>
            <Link href="/testimonials" className="flex items-center transition-all duration-400 hover:pl-[10px]"><ChevronRight className="w-3.5 h-3.5 mr-[10px]" />Testimonials</Link>
            <Link href="/cases" className="flex items-center transition-all duration-400 hover:pl-[10px]"><ChevronRight className="w-3.5 h-3.5 mr-[10px]" />Our Cases</Link>
            <Link href="/faq" className="flex items-center transition-all duration-400 hover:pl-[10px]"><ChevronRight className="w-3.5 h-3.5 mr-[10px]" />FAQ</Link>
            <Link href="/links" className="flex items-center transition-all duration-400 hover:pl-[10px]"><ChevronRight className="w-3.5 h-3.5 mr-[10px]" />Other Links</Link>
            <Link href="/contact" className="flex items-center transition-all duration-400 hover:pl-[10px]"><ChevronRight className="w-3.5 h-3.5 mr-[10px]" />Contact Us</Link>
          </div>
        </div>

        {/* Open Hours */}
        <div>
          <h3 className="text-[20px] font-semibold mb-10 relative pb-5 text-white capitalize">
            Open Hours
            <span className="absolute bottom-0 left-0 w-[50px] h-[3px] bg-white"></span>
          </h3>
          <p className="text-[14px] text-white mb-[15px] leading-relaxed">
            Lorem ipsum dolor sit ame consectetur adipisicing elit do eiusmod tempor incididunt.
          </p>
          <ul className="text-[14px] text-white space-y-[10px]">
            <li className="flex justify-between w-full"><span>Monday - Friday</span> <span>8.00-20.00</span></li>
            <li className="flex justify-between w-full"><span>Saturday</span> <span>9.00-18.30</span></li>
            <li className="flex justify-between w-full"><span>Monday - Thusday</span> <span>9.00-15.00</span></li>
          </ul>
        </div>

        {/* Newsletter */}
        <div>
          <h3 className="text-[20px] font-semibold mb-10 relative pb-5 text-white capitalize">
            Newsletter
            <span className="absolute bottom-0 left-0 w-[50px] h-[3px] bg-white"></span>
          </h3>
          <p className="text-[14px] text-white mb-6 leading-relaxed">
            subscribe to our newsletter to get allour news in your inbox.. Lorem ipsum dolor sit amet, consectetur adipisicing elit,
          </p>
          <form className="relative mt-5">
            <input 
              type="email" 
              placeholder="Email Address" 
              className="bg-transparent border border-white h-[50px] leading-[50px] w-full px-[18px] text-white rounded-[5px] outline-none placeholder-white"
              required
            />
            <button type="submit" className="absolute right-0 top-0 h-[50px] w-[50px] bg-white text-primary rounded-r-[5px] flex items-center justify-center transition-all duration-400 hover:bg-[#2C2D3F] hover:text-white cursor-pointer">
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
        
      </div>
      
      {/* Copyright Bar */}
      <div className="bg-primary border-t border-white/20 py-5 text-center text-[14px] text-white">
        <p>Designed and Developed by <a href="#" className="text-white hover:underline font-medium">WpthemesGrid</a></p>
      </div>
    </footer>
  );
}
