"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getModuleConfig, FormFieldConfig } from "../../../../core/module-registry";
import { EnterpriseDataTable } from "../../../../components/enterprise/tables/EnterpriseDataTable";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../../../../components/ui/dialog";
import { DynamicForm } from "../../../../components/enterprise/forms/DynamicForm";
import { Button } from "../../../../components/ui/button";
import { HasPermission } from "../../../../components/enterprise/permissions/HasPermission";
import { useAppSelector } from "../../../../store/hooks";
import { apiClient } from "../../../../services/api-client";
import { toast } from "sonner";
import { Plus, Edit3, Trash2, Eye } from "lucide-react";

export default function DynamicCrudPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAppSelector((state) => state.auth.user);

  const moduleKey = String(params?.module || "");
  const config = getModuleConfig(moduleKey);

  // Modal and Selection states
  const [formOpen, setFormOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [tableParams, setTableParams] = useState({
    page: 1,
    search: "",
    sortBy: "",
    sortOrder: "asc" as "asc" | "desc",
    filters: {} as Record<string, string>,
  });

  // Redirect to dashboard on invalid config lookup
  if (!config) {
    return (
      <div className="text-center py-12 bg-white rounded-xl border border-neutral-200">
        <h2 className="text-lg font-bold text-neutral-800">Module Configuration Not Found</h2>
        <p className="text-xs text-neutral-400 mt-1">
          The requested system route does not map to any active registered domains.
        </p>
        <Button onClick={() => router.push("/admin/dashboard")} className="mt-4">
          Return Home
        </Button>
      </div>
    );
  }

  // TanStack Query: Fetch list data
  const { data: gridData, isLoading } = useQuery({
    queryKey: [moduleKey, tableParams],
    queryFn: async () => {
      // Build API query parameters
      const filterQueries = Object.keys(tableParams.filters)
        .map((k) => `&filter_${k}=${tableParams.filters[k]}`)
        .join("");
        
      const res: any = await apiClient.get(
        `/admin/${moduleKey}?page=${tableParams.page}&limit=10&search=${tableParams.search}&sortBy=${tableParams.sortBy}&sortOrder=${tableParams.sortOrder}${filterQueries}`
      );
      return res; // returns { data: [], totalCount: X }
    },
    placeholderData: (prev) => prev,
  });

  // Mutator: Create Item
  const createMutation = useMutation({
    mutationFn: (payload: any) => apiClient.post(`/admin/${moduleKey}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [moduleKey] });
      toast.success(`${config.title} record created successfully.`);
      setFormOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.message || `Failed to create ${config.title} record.`);
    },
  });

  // Mutator: Update Item
  const updateMutation = useMutation({
    mutationFn: (payload: any) =>
      apiClient.put(`/admin/${moduleKey}?id=${selectedItem.id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [moduleKey] });
      toast.success(`${config.title} record updated successfully.`);
      setFormOpen(false);
      setSelectedItem(null);
    },
    onError: (err: any) => {
      toast.error(err.message || `Failed to update ${config.title} record.`);
    },
  });

  // Mutator: Delete Item
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/admin/${moduleKey}?id=${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [moduleKey] });
      toast.success(`${config.title} record deleted successfully.`);
    },
    onError: (err: any) => {
      toast.error(err.message || `Failed to delete ${config.title} record.`);
    },
  });

  // Mutator: Bulk Delete
  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => apiClient.delete(`/admin/${moduleKey}?ids=${ids.join(",")}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [moduleKey] });
      toast.success("Selected records deleted successfully.");
    },
    onError: (err: any) => {
      toast.error(err.message || "Bulk deletion failed.");
    },
  });

  const handleFormSubmit = (formData: any) => {
    if (selectedItem) {
      updateMutation.mutate(formData);
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEditClick = (item: any) => {
    setSelectedItem(item);
    setFormOpen(true);
  };

  const handleDeleteClick = (item: any) => {
    if (confirm(`Are you sure you want to delete this ${config.title} record?`)) {
      deleteMutation.mutate(item.id);
    }
  };

  const handleBulkDelete = (ids: string[]) => {
    if (confirm(`Are you sure you want to delete ${ids.length} selected records?`)) {
      bulkDeleteMutation.mutate(ids);
    }
  };

  // Construct Row actions list
  const rowActions = [
    {
      label: "Edit Profile",
      onClick: handleEditClick,
      icon: <Edit3 size={12} />,
    },
    {
      label: "Delete Record",
      onClick: handleDeleteClick,
      icon: <Trash2 size={12} />,
      variant: "destructive" as const,
    },
  ];

  // Construct Bulk actions list
  const bulkActions = [
    {
      label: "Delete Selected",
      action: handleBulkDelete,
      variant: "destructive" as const,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Module Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{config.title}</h1>
          <p className="text-sm text-neutral-500 mt-1">
            Browse and manage data records in the system database for {config.title}.
          </p>
        </div>
        <HasPermission module={config.key} action="create">
          <Button
            onClick={() => {
              setSelectedItem(null);
              setFormOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus size={16} />
            <span>Create {config.title.substring(0, config.title.length - 1) || "Record"}</span>
          </Button>
        </HasPermission>
      </div>

      {/* Main Table Grid Card */}
      <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-xxs">
        <EnterpriseDataTable
          columns={config.columns}
          data={gridData?.data || []}
          totalCount={gridData?.totalCount || 0}
          page={tableParams.page}
          limit={10}
          onParamsChange={(newParams) => setTableParams({ ...tableParams, ...newParams })}
          rowActions={rowActions}
          bulkActions={bulkActions}
          isLoading={isLoading}
        />
      </div>

      {/* Slide-in/Modal creation & edit dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogHeader>
          <DialogTitle>{selectedItem ? `Edit ${config.title}` : `Create New ${config.title}`}</DialogTitle>
          <DialogDescription className="text-xxs">
            Fill in the configurations below. Fields marked with * are required.
          </DialogDescription>
        </DialogHeader>
        <DialogContent className="max-h-[80vh] overflow-y-auto mt-4 pr-2">
          <DynamicForm
            fields={config.fields}
            onSubmit={handleFormSubmit}
            defaultValues={selectedItem || {}}
            isDraft={!selectedItem} // Save drafts only for creation
            draftKey={`draft_${config.key}`}
            onCancel={() => setFormOpen(false)}
            submitLabel={selectedItem ? "Save Changes" : "Create Record"}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
