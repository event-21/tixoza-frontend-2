"use client";

import * as React from "react";
import { cn } from "../../lib/utils";

interface DropdownMenuProps {
  children: React.ReactNode;
}

export const DropdownMenu: React.FC<DropdownMenuProps> = ({ children }) => {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child as React.ReactElement<any>, { open, setOpen });
        }
        return child;
      })}
    </div>
  );
};

export const DropdownMenuTrigger: React.FC<any> = ({ children, open, setOpen, asChild }) => {
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen?.(!open);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<any>, {
      onClick: handleClick,
    });
  }

  return (
    <button
      onClick={handleClick}
      className="inline-flex justify-center items-center cursor-pointer focus:outline-none"
    >
      {children}
    </button>
  );
};

export const DropdownMenuContent: React.FC<any> = ({
  children,
  open,
  setOpen,
  className,
  align = "right",
}) => {
  if (!open) return null;

  return (
    <div
      className={cn(
        "absolute z-[300] mt-2 w-56 rounded-md border border-neutral-200 bg-surface p-1 shadow-md focus:outline-none animate-in fade-in-0 zoom-in-95 duration-100",
        align === "right" || align === "end" ? "right-0 origin-top-right" : "left-0 origin-top-left",
        className
      )}
      onClick={() => setOpen?.(false)}
    >
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child as React.ReactElement<any>, { setOpen });
        }
        return child;
      })}
    </div>
  );
};

export const DropdownMenuItem: React.FC<any> = ({ children, className, onClick, setOpen, ...props }) => {
  const handleItemClick = (e: React.MouseEvent) => {
    onClick?.(e);
    setOpen?.(false);
  };

  return (
    <button
      onClick={handleItemClick}
      className={cn(
        "flex w-full cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus:bg-neutral-100 focus:text-neutral-900 disabled:pointer-events-none disabled:opacity-50 text-left text-neutral-700",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export const DropdownMenuLabel: React.FC<any> = ({ children, className }) => {
  return (
    <div className={cn("px-2 py-1.5 text-xs font-semibold text-neutral-500", className)}>
      {children}
    </div>
  );
};

export const DropdownMenuSeparator: React.FC<any> = ({ className }) => {
  return <div className={cn("-mx-1 my-1 h-px bg-neutral-200", className)} />;
};
export default DropdownMenu;
