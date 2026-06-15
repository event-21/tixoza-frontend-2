"use client";

import React from "react";
import { useAppSelector } from "../../../store/hooks";

interface HasPermissionProps {
  module: string;
  action: "view" | "create" | "edit" | "delete" | "export" | "import" | "approve" | "assign";
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const HasPermission: React.FC<HasPermissionProps> = ({
  module,
  action,
  children,
  fallback = null,
}) => {
  const user = useAppSelector((state) => state.auth.user);
  const loading = useAppSelector((state) => state.auth.loading);

  if (loading) return null;
  if (!user || !user.role) return <>{fallback}</>;

  // Super Admin bypasses all checks
  if (user.role.name === "Super Admin") {
    return <>{children}</>;
  }

  // Check role permissions matrix
  const hasAccess = (user.role.permissions || []).some(
    (p) => p.module === module && p.action === action
  );

  if (!hasAccess) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};

export default HasPermission;
