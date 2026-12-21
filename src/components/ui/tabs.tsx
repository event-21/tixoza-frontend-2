"use client";

import * as React from "react";
import { cn } from "../../lib/utils";

interface TabsProps {
  children: React.ReactNode;
  defaultValue: string;
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ children, defaultValue, className }) => {
  const [activeTab, setActiveTab] = React.useState(defaultValue);

  return (
    <div className={cn("space-y-2", className)}>
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child as React.ReactElement<any>, { activeTab, setActiveTab });
        }
        return child;
      })}
    </div>
  );
};

export const TabsList: React.FC<any> = ({ children, activeTab, setActiveTab, className }) => {
  return (
    <div
      className={cn(
        "inline-flex h-9 items-center justify-center rounded-lg bg-neutral-100 p-1 text-neutral-500",
        className
      )}
    >
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child as React.ReactElement<any>, { activeTab, setActiveTab });
        }
        return child;
      })}
    </div>
  );
};

export const TabsTrigger: React.FC<any> = ({
  value,
  children,
  activeTab,
  setActiveTab,
  className,
}) => {
  const isActive = activeTab === value;
  return (
    <button
      onClick={() => setActiveTab?.(value)}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium transition-all focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none",
        isActive ? "bg-surface text-neutral-900 shadow-xs" : "hover:text-neutral-900",
        className
      )}
    >
      {children}
    </button>
  );
};

export const TabsContent: React.FC<any> = ({ value, children, activeTab, className }) => {
  if (activeTab !== value) return null;
  return <div className={cn("mt-2 outline-none", className)}>{children}</div>;
};
export default Tabs;
