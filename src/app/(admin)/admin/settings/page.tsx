"use client";

import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "../../../../components/ui/card";
import { DynamicForm } from "../../../../components/enterprise/forms/DynamicForm";
import { FormFieldConfig } from "../../../../core/module-registry";
import { useAppDispatch, useAppSelector } from "../../../../store/hooks";
import { updateSettings } from "../../../../store/slices/settingsSlice";
import { apiClient } from "../../../../services/api-client";
import { toast } from "sonner";
import { Settings } from "lucide-react";

export const SettingsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const currentSettings = useAppSelector((state) => state.settings);
  const [loading, setLoading] = useState(false);

  const settingsFields: FormFieldConfig[] = [
    {
      name: "siteName",
      label: "Platform Title Name",
      type: "text",
      placeholder: "e.g. Kidney Care Portal",
      required: true,
      step: 1,
    },
    {
      name: "seoTitle",
      label: "SEO Default Title Header",
      type: "text",
      placeholder: "Search Engine Optimization Title tag",
      required: true,
      step: 1,
    },
    {
      name: "seoDescription",
      label: "SEO Meta Description Tag",
      type: "textarea",
      placeholder: "Short metadata overview of site content",
      required: true,
      step: 1,
    },
    {
      name: "contactEmail",
      label: "Support Contact Email",
      type: "email",
      placeholder: "support@enterprise.com",
      required: true,
      step: 2,
    },
    {
      name: "contactPhone",
      label: "Support Phone Number",
      type: "phone",
      placeholder: "+1 (555) 019-9000",
      step: 2,
    },
    {
      name: "whatsappNumber",
      label: "WhatsApp Business API Number",
      type: "phone",
      placeholder: "e.g. +15550199000",
      step: 2,
    },
    {
      name: "smtpHost",
      label: "SMTP Host Address",
      type: "text",
      placeholder: "e.g. smtp.mailtrap.io",
      step: 3,
    },
    {
      name: "smtpPort",
      label: "SMTP Server Port",
      type: "number",
      placeholder: "e.g. 587",
      step: 3,
    },
    {
      name: "smtpUser",
      label: "SMTP Access Username",
      type: "text",
      placeholder: "Authentication credential",
      step: 3,
    },
  ];

  const handleSettingsSubmit = async (data: any) => {
    try {
      setLoading(true);
      await apiClient.post("/admin/settings", data);
      
      // Update global store state
      dispatch(updateSettings(data));
      toast.success("Site configuration settings updated successfully.");
    } catch {
      toast.error("Failed to update site configuration settings.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Platform Settings</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Adjust site identity metadata, SEO declarations, SMTP mailing addresses, and API endpoints.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-neutral-700 flex items-center space-x-2">
            <Settings size={16} />
            <span>Configure Global Parameters</span>
          </CardTitle>
          <CardDescription className="text-xs text-neutral-400 mt-1">
            Fill in details across the tabs to adjust branding and configurations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DynamicForm
            fields={settingsFields}
            onSubmit={handleSettingsSubmit}
            defaultValues={currentSettings}
            submitLabel={loading ? "Saving Changes..." : "Apply Settings"}
          />
        </CardContent>
      </Card>
    </div>
  );
};
export default SettingsPage;
