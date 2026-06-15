"use client";

import React from "react";
import { useAppSelector, useAppDispatch } from "../../store/hooks";
import { clearCredentials } from "../../store/slices/authSlice";
import { toggleSidebarCollapsed, setActiveMenuKey } from "../../store/slices/uiSlice";
import { getModuleConfig, moduleRegistry } from "../../core/module-registry";
import { DynamicIcon } from "../../design-system/icons";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "../ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../ui/breadcrumb";
import { Bell, Menu, LayoutDashboard, Settings, FileText, Activity, LogOut } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { apiClient } from "../../services/api-client";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();

  const user = useAppSelector((state) => state.auth.user);
  const sidebarCollapsed = useAppSelector((state) => state.ui.sidebarCollapsed);
  const notifications = useAppSelector((state) => state.ui.notifications);
  const siteSettings = useAppSelector((state) => state.settings);

  // Filter modules user has view permissions for
  const authorizedModules = moduleRegistry.filter((mod) => {
    if (!mod.menu) return false;
    if (!user) return false;
    if (user.role.name === "Super Admin") return true;
    return (user.role.permissions || []).some(
      (p) => p.module === mod.key && p.action === "view"
    );
  });

  const handleLogout = async () => {
    try {
      await apiClient.post("/auth/logout");
      dispatch(clearCredentials());
      // Delete cookie
      document.cookie = "accessToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      toast.success("Logged out successfully");
      router.push("/login");
    } catch {
      toast.error("Logout failed. Force cleaning session.");
      dispatch(clearCredentials());
      router.push("/login");
    }
  };

  // Compile Breadcrumbs based on pathname
  const renderBreadcrumbs = () => {
    const segments = pathname.split("/").filter(Boolean); // e.g. ["admin", "users"]
    return (
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <Link href="/admin/dashboard" className="text-neutral-500 hover:text-neutral-900 transition-colors">
              Home
            </Link>
          </BreadcrumbItem>
          {segments.slice(1).map((segment, idx) => {
            const isLast = idx === segments.length - 2;
            const title = segment.charAt(0).toUpperCase() + segment.slice(1);
            return (
              <React.Fragment key={idx}>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {isLast ? (
                    <BreadcrumbPage>{title}</BreadcrumbPage>
                  ) : (
                    <span className="text-neutral-900 font-semibold">{title}</span>
                  )}
                </BreadcrumbItem>
              </React.Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
    );
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-neutral-50 font-sans">
      {/* 1. Sidebar Panel */}
      <aside
        className={`flex flex-col bg-white border-r border-neutral-200 transition-all duration-200 print:hidden ${
          sidebarCollapsed ? "w-[68px]" : "w-[260px]"
        }`}
      >
        {/* Brand Header */}
        <div className="h-[60px] flex items-center px-4 border-b border-neutral-200 justify-between">
          {!sidebarCollapsed && (
            <span className="font-bold text-neutral-800 text-sm tracking-tight truncate">
              {siteSettings.siteName}
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => dispatch(toggleSidebarCollapsed())}
            className="p-1 h-8 w-8 hover:bg-neutral-100 cursor-pointer ml-auto"
          >
            <Menu size={16} className="text-neutral-500" />
          </Button>
        </div>

        {/* Sidebar Nav Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {/* Static Dashboard Link */}
          <Link
            href="/admin/dashboard"
            onClick={() => dispatch(setActiveMenuKey("dashboard"))}
            className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              pathname === "/admin/dashboard"
                ? "bg-brand-50 text-brand-600"
                : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
            }`}
          >
            <LayoutDashboard size={18} />
            {!sidebarCollapsed && <span>Dashboard</span>}
          </Link>

          {/* Dynamically Generated Links */}
          {authorizedModules.map((mod) => {
            const isActive = pathname.startsWith(mod.route);
            return (
              <Link
                key={mod.key}
                href={mod.route}
                onClick={() => dispatch(setActiveMenuKey(mod.key))}
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-brand-50 text-brand-600"
                    : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950"
                }`}
              >
                <DynamicIcon name={mod.icon} size={18} />
                {!sidebarCollapsed && <span>{mod.title}</span>}
              </Link>
            );
          })}

          <DropdownMenuSeparator />

          {/* System Audit logs Link */}
          {(user?.role.name === "Super Admin" ||
            (user?.role.permissions || []).some((p) => p.module === "audit-logs" && p.action === "view")) && (
            <Link
              href="/admin/audit-logs"
              className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                pathname === "/admin/audit-logs"
                  ? "bg-brand-50 text-brand-600"
                  : "text-neutral-600 hover:bg-neutral-50"
              }`}
            >
              <Activity size={18} />
              {!sidebarCollapsed && <span>Audit Telemetry</span>}
            </Link>
          )}

          {/* Settings Link */}
          <Link
            href="/admin/settings"
            className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              pathname === "/admin/settings"
                ? "bg-brand-50 text-brand-600"
                : "text-neutral-600 hover:bg-neutral-50"
            }`}
          >
            <Settings size={18} />
            {!sidebarCollapsed && <span>Site Settings</span>}
          </Link>
        </nav>

        {/* User Footer block */}
        <div className="p-3 border-t border-neutral-100 flex items-center justify-between">
          <div className="flex items-center space-x-2.5 overflow-hidden">
            <Avatar className="h-8 w-8">
              <AvatarImage src="/assets/avatar-default.jpg" />
              <AvatarFallback>{user?.firstName.charAt(0) || "U"}</AvatarFallback>
            </Avatar>
            {!sidebarCollapsed && (
              <div className="flex flex-col overflow-hidden">
                <span className="text-xs font-semibold text-neutral-800 truncate">
                  {user?.firstName} {user?.lastName}
                </span>
                <span className="text-[10px] text-neutral-400 truncate">{user?.role.name}</span>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="p-1 h-8 w-8 hover:text-danger-500 hover:bg-danger-50/50 cursor-pointer"
            >
              <LogOut size={16} />
            </Button>
          )}
        </div>
      </aside>

      {/* 2. Main Content Frame */}
      <div className="flex flex-col flex-1 h-full overflow-hidden">
        {/* Top Header */}
        <header className="h-[60px] bg-white border-b border-neutral-200 flex items-center justify-between px-6 print:hidden">
          {/* Breadcrumbs */}
          <div className="flex items-center">{renderBreadcrumbs()}</div>

          {/* Actions */}
          <div className="flex items-center space-x-4">
            {/* Notifications panel dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="relative p-1.5 text-neutral-400 hover:text-neutral-600 transition-colors focus:outline-none cursor-pointer">
                  <Bell size={18} />
                  {notifications.filter((n) => !n.read).length > 0 && (
                    <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-danger-500 ring-2 ring-white" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="right" className="w-80">
                <DropdownMenuLabel>In-App Notifications</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="max-h-60 overflow-y-auto p-1">
                  {notifications.length === 0 ? (
                    <div className="text-center text-xs text-neutral-400 py-6">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <DropdownMenuItem key={n.id} className="flex flex-col items-start p-2 border-b border-neutral-50 last:border-0">
                        <span className="font-semibold text-neutral-800 text-xs">{n.title}</span>
                        <p className="text-neutral-500 text-xxs mt-0.5">{n.message}</p>
                      </DropdownMenuItem>
                    ))
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="focus:outline-none cursor-pointer">
                  <Avatar className="h-8 w-8 border border-neutral-200 hover:opacity-95">
                    <AvatarFallback>{user?.firstName.charAt(0) || "U"}</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="right" className="w-48">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/admin/settings")}>
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-danger-500 hover:text-danger-600">
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Content Frame body */}
        <main className="flex-1 overflow-y-auto p-6 bg-neutral-50/50 print:bg-white print:p-0">
          <div className="max-w-[1400px] mx-auto space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
};
export default AdminLayout;
