"use client";

import React, { useEffect, useState } from "react";

export function Preloader() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Hide preloader after a short delay to ensure client-side hydration is complete
    // You can adjust the timeout or hook it up to router events if needed
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 600);
    
    return () => clearTimeout(timer);
  }, []);

  // Use a class to animate it out smoothly based on the isLoading state
  return (
    <div className={`preloader ${!isLoading ? 'preloader-deactivate' : ''}`}>
      <div className="loader">
        <div className="loader-outter"></div>
        <div className="loader-inner"></div>

      </div>
    </div>
  );
}
