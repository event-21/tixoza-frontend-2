"use client";

import React from 'react';
import Link from 'next/link';
import { Ambulance, Stethoscope, Clock, ArrowRight } from 'lucide-react';

const scheduleData = [
  {
    id: 1,
    subtitle: 'Lorem Amet',
    title: 'Emergency Cases',
    description: 'Lorem ipsum sit amet consectetur adipiscing elit. Vivamus et erat in lacus convallis sodales.',
    icon: Ambulance,
    link: '#',
    type: 'basic',
  },
  {
    id: 2,
    subtitle: 'Fusce Porttitor',
    title: 'Doctors Timetable',
    description: 'Lorem ipsum sit amet consectetur adipiscing elit. Vivamus et erat in lacus convallis sodales.',
    icon: Stethoscope,
    link: '#',
    type: 'basic',
  },
  {
    id: 3,
    subtitle: 'Donec luctus',
    title: 'Opening Hours',
    icon: Clock,
    link: '#',
    type: 'timetable',
    timetable: [
      { day: 'Monday - Friday', time: '8.00-20.00' },
      { day: 'Saturday', time: '9.00-18.30' },
      { day: 'Monday - Thusday', time: '9.00-15.00' },
    ]
  }
];

export function ScheduleArea() {
  return (
    <section className="h-[230px] m-0 p-0 bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="relative -translate-y-1/2 z-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {scheduleData.map((item) => {
              const Icon = item.icon;
              return (
                <div 
                  key={item.id} 
                  className="relative h-full text-left z-30 rounded-[5px] bg-primary transition-transform duration-300 ease-out hover:-translate-y-2 before:absolute before:-z-10 before:content-[''] before:-bottom-[10px] before:left-0 before:right-0 before:mx-auto before:w-[80%] before:h-[90%] before:bg-primary before:opacity-0 before:blur-[10px] before:transition-all before:duration-300 before:ease-out hover:before:opacity-80"
                >
                  <div className="overflow-hidden relative p-[30px] z-20 h-full">
                    <div className="absolute right-[-25px] bottom-[-30px] -z-10 opacity-20 transition-all duration-300 ease-out">
                      <Icon size={110} color="#fff" strokeWidth={1} />
                    </div>
                    
                    <div className="text-white">
                      <span className="block text-white text-sm mb-1">{item.subtitle}</span>
                      <h4 className="text-[20px] font-semibold inline-block capitalize text-white mt-[13px] mb-4">
                        {item.title}
                      </h4>
                      
                      {item.type === 'basic' && (
                        <p className="text-white mt-[22px] leading-relaxed">
                          {item.description}
                        </p>
                      )}

                      {item.type === 'timetable' && item.timetable && (
                        <ul className="overflow-hidden mt-[17px]">
                          {item.timetable.map((timeItem, index) => (
                            <li key={index} className="block w-full mb-[8px] last:mb-0 text-[14px]">
                              {timeItem.day} 
                              <span className="inline-block float-right">{timeItem.time}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      <Link 
                        href={item.link} 
                        className="text-white mt-[25px] font-medium inline-flex items-center relative after:absolute after:content-[''] after:left-0 after:bottom-0 after:h-[1px] after:w-0 after:bg-white after:transition-all after:duration-300 after:ease-out hover:after:w-full"
                      >
                        LEARN MORE <ArrowRight className="ml-[10px]" size={16} />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
