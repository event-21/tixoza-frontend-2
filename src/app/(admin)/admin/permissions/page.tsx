"use client";

import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "../../../../components/ui/card";
import { Select } from "../../../../components/ui/select";
import { Checkbox } from "../../../../components/ui/checkbox";
import { Button } from "../../../../components/ui/button";
import { moduleRegistry } from "../../../../core/module-registry";
import { apiClient } from "../../../../services/api-client";
import { toast } from "sonner";
import { ShieldAlert, Check } from "lucide-react";

interface RoleItem {
  id: string;
  name: string;
  description?: string;
  permissions?: Array<{ module: string; action: string }>;
}

export const PermissionMatrixPage: React.FC = () => {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [permissions, setPermissions] = useState<Record<string, string[]>>({}); // module -> actions[]
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const availableActions = ["view", "create", "edit", "delete", "export", "import", "approve", "assign"] as const;

  useEffect(() => {
    loadRoles();
  }, []);

  const loadRoles = async () => {
    try {
      setLoading(true);
      const res: any = await apiClient.get("/admin/roles");
      const data = res.data || [];
      setRoles(data);
      if (data.length > 0) {
        setSelectedRoleId(data[0].id);
      }
    } catch {
      toast.error("Failed to load security roles.");
    } finally {
      setLoading(false);
    }
  };

  // Fetch active permissions for the selected role
  useEffect(() => {
    if (!selectedRoleId) return;

    const fetchRolePermissions = async () => {
      try {
        setLoading(true);
        const res: any = await apiClient.get(`/admin/roles?id=${selectedRoleId}&include=permissions`);
        const activeRole = Array.isArray(res.data) ? res.data[0] : res.data;
        
        if (activeRole) {
          const permMap: Record<string, string[]> = {};
          (activeRole.permissions || []).forEach((p: any) => {
            if (!permMap[p.module]) permMap[p.module] = [];
            permMap[p.module].push(p.action);
          });
          setPermissions(permMap);
        }
      } catch {
        toast.error("Failed to load active role permissions.");
      } finally {
        setLoading(false);
      }
    };

    fetchRolePermissions();
  }, [selectedRoleId]);

  const handleCheckboxToggle = (moduleKey: string, action: string, checked: boolean) => {
    setPermissions((prev) => {
      const activeActions = prev[moduleKey] || [];
      const updatedActions = checked
        ? [...activeActions, action]
        : activeActions.filter((a) => a !== action);
      return { ...prev, [moduleKey]: updatedActions };
    });
  };

  const handleSavePermissions = async () => {
    if (!selectedRoleId) return;
    try {
      setSaving(true);
      
      // Flatten current permissions map into array
      const flatPermissions: Array<{ module: string; action: string }> = [];
      Object.keys(permissions).forEach((mod) => {
        permissions[mod].forEach((act) => {
          flatPermissions.push({ module: mod, action: act });
        });
      });

      // Send to update endpoint
      await apiClient.post("/admin/roles", {
        roleId: selectedRoleId,
        permissions: flatPermissions,
      });

      toast.success("Security permissions updated successfully.");
    } catch (err) {
      console.error(err);
      toast.error("Failed to update role permissions mapping.");
    } finally {
      setSaving(false);
    }
  };

  const activeRoleName = roles.find((r) => r.id === selectedRoleId)?.name || "";
  const isSuperAdminSelected = activeRoleName === "Super Admin";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Security Authorization Settings</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Configure security matrix definitions (Modules x Actions) by security role groups.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4">
          <div>
            <CardTitle className="text-sm font-semibold text-neutral-700">Role Selection</CardTitle>
            <CardDescription className="text-xs text-neutral-400 mt-1">
              Select the security group to update authorization mappings.
            </CardDescription>
          </div>
          <div className="w-full sm:w-64">
            <Select
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value)}
              options={roles.map((r) => ({ label: r.name, value: r.id }))}
              disabled={loading}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {isSuperAdminSelected && (
            <div className="flex items-center space-x-2.5 p-4 bg-brand-50 border border-brand-200 rounded-lg text-brand-800 text-xs">
              <ShieldAlert size={16} />
              <span>
                <strong>Super Admin bypass:</strong> Users in this security role have automatic authorization for all actions. Permissions are read-only here.
              </span>
            </div>
          )}

          {loading ? (
            <div className="text-center text-sm text-neutral-400 py-12">
              Loading active configuration matrix...
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-neutral-50 border-b border-neutral-200 text-xs font-bold text-neutral-600 uppercase">
                    <th className="p-3 pl-4">Security Modules</th>
                    {availableActions.map((act) => (
                      <th key={act} className="p-3 text-center">
                        {act}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {moduleRegistry.map((mod) => (
                    <tr key={mod.key} className="border-b border-neutral-100 hover:bg-neutral-50/50">
                      <td className="p-3 pl-4 font-semibold text-neutral-700 text-sm">
                        {mod.title}
                      </td>
                      {availableActions.map((act) => {
                        const isActionSupported = mod.permissions.actions.includes(act as any);
                        const isChecked = (permissions[mod.key] || []).includes(act);

                        return (
                          <td key={act} className="p-3 text-center">
                            {isActionSupported ? (
                              <Checkbox
                                checked={isSuperAdminSelected || isChecked}
                                onChange={(e) => handleCheckboxToggle(mod.key, act, e.target.checked)}
                                disabled={isSuperAdminSelected || saving}
                                className="mx-auto"
                              />
                            ) : (
                              <span className="text-neutral-200 text-xxs">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-neutral-100 pt-4 mt-6">
            <span className="text-xxs text-neutral-400">
              * Changes to role configurations will affect connected users immediately upon route transition.
            </span>
            <Button
              onClick={handleSavePermissions}
              disabled={isSuperAdminSelected || saving || loading}
              className="px-6"
            >
              {saving ? "Saving Changes..." : "Apply Permissions"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
export default PermissionMatrixPage;
