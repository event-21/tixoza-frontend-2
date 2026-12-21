import React from "react";
import Link from "next/link";
import Image from "next/image";

interface TixozaLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  href?: string;
}

export function TixozaLogo({ className = "", size = "md", href = "/" }: TixozaLogoProps) {
  const dimensions = {
    sm: { width: 100, height: 26, className: "h-6 w-auto" },
    md: { width: 130, height: 33, className: "h-8 w-auto" },
    lg: { width: 160, height: 41, className: "h-10 w-auto" },
  }[size];

  // Two files: the wine "TIX ZA" letters vanish on a dark page, so dark mode shows a light-lettered copy.
  const logoImage = (
    <>
      <Image
        src="/logo.svg"
        alt="TixOza Logo"
        width={dimensions.width}
        height={dimensions.height}
        className={`${dimensions.className} object-contain ${className} dark:hidden`}
        priority
      />
      <Image
        src="/logo-dark.svg"
        alt="TixOza Logo"
        width={dimensions.width}
        height={dimensions.height}
        className={`${dimensions.className} object-contain ${className} hidden dark:inline`}
      />
    </>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center hover:opacity-90 transition-opacity">
        {logoImage}
      </Link>
    );
  }

  return logoImage;
}
