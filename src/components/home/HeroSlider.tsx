"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const slides = [
  {
    id: 1,
    bgImage: '/img/slider.jpg',
    title: 'We Provide Medical Services That You Can Trust!',
    titleHighlight: ['Medical', 'Trust!'],
    description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Mauris sed nisl pellentesque, faucibus libero eu, gravida quam.',
    primaryButton: { text: 'Get Appointment', href: '/appointment' },
    secondaryButton: { text: 'Learn More', href: '/about' }
  },
  {
    id: 2,
    bgImage: '/img/slider2.jpg',
    title: 'We Provide Medical Services That You Can Trust!',
    titleHighlight: ['Medical', 'Trust!'],
    description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Mauris sed nisl pellentesque, faucibus libero eu, gravida quam.',
    primaryButton: { text: 'Get Appointment', href: '/appointment' },
    secondaryButton: { text: 'About Us', href: '/about' }
  },
  {
    id: 3,
    bgImage: '/img/slider3.jpg',
    title: 'We Provide Medical Services That You Can Trust!',
    titleHighlight: ['Medical', 'Trust!'],
    description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Mauris sed nisl pellentesque, faucibus libero eu, gravida quam.',
    primaryButton: { text: 'Get Appointment', href: '/appointment' },
    secondaryButton: { text: 'Contact Now', href: '/contact' }
  }
];

export function HeroSlider() {
  const [currentSlide, setCurrentSlide] = useState(0);

  // Auto-advance slides
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative h-[600px] w-full overflow-hidden bg-gray-50 group">
      {slides.map((slide, index) => {
        // Splitting the title to apply highlight spans
        const titleParts = slide.title.split(new RegExp(`(${slide.titleHighlight.join('|')})`, 'g'));

        return (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out bg-cover bg-right md:bg-center bg-no-repeat ${
              index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
            style={{
              backgroundImage: `url(${slide.bgImage})`,
            }}
          >
            <div className="max-w-[1200px] mx-auto px-4 h-full flex items-center">
              <div className="w-full lg:w-7/12">
                <div className="mt-12 md:mt-[120px]">
                  <h1 className="text-[#2C2D3F] text-[28px] md:text-[38px] leading-[36px] md:leading-[42px] font-bold m-0 p-0">
                    {titleParts.map((part, i) => 
                      slide.titleHighlight.includes(part) ? (
                        <span key={i} className="text-primary">{part}</span>
                      ) : (
                        <span key={i}>{part}</span>
                      )
                    )}
                  </h1>
                  <p className="text-[#2C2D3F] mt-4 md:mt-[27px] font-normal leading-[24px] text-[14px] md:text-base">
                    {slide.description}
                  </p>
                  <div className="mt-6 md:mt-[30px] flex flex-col sm:flex-row gap-[10px]">
                    <Button 
                      render={<Link href={slide.primaryButton.href} />}
                      nativeButton={false}
                      className="relative z-10 w-full sm:w-auto bg-primary text-white h-[50px] px-8 rounded-[4px] font-medium text-[14px] shadow-none overflow-hidden transition-colors border-none before:absolute before:inset-0 before:-z-10 before:bg-[#2C2D3F] before:scale-x-0 before:origin-center before:transition-transform before:duration-300 hover:before:scale-x-100 cursor-pointer"
                    >
                      {slide.primaryButton.text}
                    </Button>
                    <Button 
                      render={<Link href={slide.secondaryButton.href} />}
                      nativeButton={false}
                      className="relative z-10 w-full sm:w-auto bg-[#2C2D3F] text-white h-[50px] px-8 rounded-[4px] font-medium text-[14px] shadow-none overflow-hidden transition-colors border-none before:absolute before:inset-0 before:-z-10 before:bg-primary before:scale-x-0 before:origin-center before:transition-transform before:duration-300 hover:before:scale-x-100 cursor-pointer"
                    >
                      {slide.secondaryButton.text}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Navigation arrows */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between px-4 md:px-12 z-20 w-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
        <button 
          onClick={() => setCurrentSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1))}
          className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center bg-white hover:bg-primary text-[#2C2D3F] hover:text-white rounded-[4px] transition-colors pointer-events-auto shadow-md cursor-pointer"
          aria-label="Previous slide"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </button>
        <button 
          onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
          className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center bg-white hover:bg-primary text-[#2C2D3F] hover:text-white rounded-[4px] transition-colors pointer-events-auto shadow-md cursor-pointer"
          aria-label="Next slide"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
        </button>
      </div>
    </div>
  );
}
