"use client";

import React, { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { FormFieldConfig } from "../../../core/module-registry";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";
import { Select } from "../../ui/select";
import { Checkbox } from "../../ui/checkbox";
import { Switch } from "../../ui/switch";
import { Badge } from "../../ui/badge";
import { apiClient } from "../../../services/api-client";
import { RichTextEditor } from "./RichTextEditor";
import { FileUploader } from "./FileUploader";

interface DynamicFormProps {
  fields: FormFieldConfig[];
  onSubmit: (data: any) => void;
  defaultValues?: Record<string, any>;
  isDraft?: boolean;
  draftKey?: string;
  autoSave?: boolean;
  onCancel?: () => void;
  submitLabel?: string;
}

export const DynamicForm: React.FC<DynamicFormProps> = ({
  fields,
  onSubmit,
  defaultValues = {},
  isDraft = false,
  draftKey,
  autoSave = false,
  onCancel,
  submitLabel = "Submit",
}) => {
  const [asyncOptions, setAsyncOptions] = useState<Record<string, Array<{ label: string; value: string }>>>({});
  const [currentStep, setCurrentStep] = useState(1);

  // Group fields by step (defaulting to step 1 if undefined)
  const steps = Array.from(new Set(fields.map((f) => f.step || 1))).sort((a, b) => a - b);
  const isMultiStep = steps.length > 1;

  // 1. Build validation schema dynamically with Zod
  const buildSchema = () => {
    const schemaFields: Record<string, any> = {};

    fields.forEach((field) => {
      let fieldSchema: any = z.any();

      if (field.type === "email") {
        fieldSchema = z.string().email("Please enter a valid email address");
      } else if (field.type === "number") {
        fieldSchema = z.coerce.number();
      } else if (field.type === "toggle" || field.type === "checkbox") {
        fieldSchema = z.boolean();
      } else {
        fieldSchema = z.string();
      }

      if (field.required) {
        if (field.type === "number") {
          fieldSchema = fieldSchema.min(0, "Must be greater than 0");
        } else if (field.type === "toggle" || field.type === "checkbox") {
          fieldSchema = fieldSchema.refine((val: boolean) => val === true, "Must be checked");
        } else {
          fieldSchema = fieldSchema.min(1, `${field.label} is required`);
        }
      } else {
        fieldSchema = fieldSchema.optional().nullable().or(z.literal(""));
      }

      schemaFields[field.name] = fieldSchema;
    });

    return z.object(schemaFields);
  };

  const validationSchema = buildSchema();

  // Load drafts if available
  const getInitialValues = () => {
    if (isDraft && draftKey && typeof window !== "undefined") {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        try {
          return { ...defaultValues, ...JSON.parse(saved) };
        } catch {
          return defaultValues;
        }
      }
    }
    return defaultValues;
  };

  const {
    register,
    handleSubmit,
    control,
    watch,
    trigger,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(validationSchema),
    defaultValues: getInitialValues(),
    mode: "onChange",
  });

  const formValues = watch();

  // Auto-save & draft preservation
  useEffect(() => {
    if (isDraft && draftKey) {
      localStorage.setItem(draftKey, JSON.stringify(formValues));
    }
  }, [formValues, isDraft, draftKey]);

  // Handle autoSave submissions on blur (if requested)
  const handleBlurSave = () => {
    if (autoSave) {
      validationSchema.safeParseAsync(formValues).then((res) => {
        if (res.success) {
          onSubmit(formValues);
        }
      });
    }
  };

  // 2. Fetch API-driven options
  useEffect(() => {
    fields.forEach((field) => {
      if (field.type === "async-select" && field.apiEndpoint) {
        const url = field.apiEndpoint.startsWith("/api")
          ? field.apiEndpoint.replace(/^\/api/, "")
          : field.apiEndpoint;
        apiClient
          .get(url)
          .then((res: any) => {
            const dataArray = Array.isArray(res) ? res : res.data || [];
            const mapped = dataArray.map((item: any) => ({
              label: item.name || item.title || item.label || item.email,
              value: item.id || item.value || item._id,
            }));
            setAsyncOptions((prev) => ({ ...prev, [field.name]: mapped }));
          })
          .catch((err) => {
            console.error(`Failed to load async options for field: ${field.name}`, err);
          });
      }
    });
  }, [fields]);

  // Determine which fields belong to the active step
  const activeStepFields = fields.filter((f) => (f.step || 1) === currentStep);

  const handleNext = async (e: React.MouseEvent) => {
    e.preventDefault();
    // Validate only active step fields before moving forward
    const fieldNames = activeStepFields.map((f) => f.name);
    const isValid = await trigger(fieldNames);
    if (isValid) {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length));
    }
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const clearDraft = () => {
    if (isDraft && draftKey && typeof window !== "undefined") {
      localStorage.removeItem(draftKey);
    }
  };

  const onFormSubmit = (data: any) => {
    clearDraft();
    onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
      {/* Step Progress indicator */}
      {isMultiStep && (
        <div className="flex items-center space-x-2 mb-6 border-b border-neutral-100 pb-4">
          {steps.map((stepNum) => (
            <div key={stepNum} className="flex items-center space-x-1">
              <Badge variant={currentStep === stepNum ? "default" : "secondary"}>
                Step {stepNum}
              </Badge>
              {stepNum < steps.length && <span className="text-neutral-300 text-xs">→</span>}
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-y-4 gap-x-6 sm:grid-cols-2">
        {activeStepFields.map((field) => {
          // Conditional Visibility Check
          if (field.dependsOn) {
            const watchedVal = watch(field.dependsOn);
            if (watchedVal !== field.dependsValue) return null;
          }

          const error = errors[field.name];
          const hasError = !!error;

          return (
            <div
              key={field.name}
              className={
                field.type === "textarea" || field.type === "richtext"
                  ? "col-span-1 sm:col-span-2 flex flex-col space-y-1.5"
                  : "col-span-1 flex flex-col space-y-1.5"
              }
              onBlur={handleBlurSave}
            >
              <label className="text-xs font-semibold text-neutral-600">
                {field.label} {field.required && <span className="text-danger-500">*</span>}
              </label>

              {/* Renders exact Input Types based on configs */}
              {field.type === "textarea" ? (
                <Textarea
                  {...register(field.name)}
                  placeholder={field.placeholder}
                  className={hasError ? "border-danger-500" : ""}
                />
              ) : field.type === "select" ? (
                <Select
                  {...register(field.name)}
                  options={field.options}
                  className={hasError ? "border-danger-500" : ""}
                />
              ) : field.type === "async-select" ? (
                <Select
                  {...register(field.name)}
                  options={asyncOptions[field.name] || []}
                  className={hasError ? "border-danger-500" : ""}
                />
              ) : field.type === "toggle" ? (
                <Controller
                  control={control}
                  name={field.name}
                  render={({ field: { value, onChange } }) => (
                    <div className="flex items-center space-x-2 h-9">
                      <Switch checked={!!value} onCheckedChange={onChange} />
                      <span className="text-xs text-neutral-500">{value ? "Enabled" : "Disabled"}</span>
                    </div>
                  )}
                />
              ) : field.type === "checkbox" ? (
                <Controller
                  control={control}
                  name={field.name}
                  render={({ field: { value, onChange } }) => (
                    <div className="flex items-center space-x-2 h-9">
                      <Checkbox checked={!!value} onChange={(e) => onChange(e.target.checked)} />
                      <span className="text-xs text-neutral-500">{field.placeholder}</span>
                    </div>
                  )}
                />
              ) : field.type === "richtext" ? (
                <Controller
                  control={control}
                  name={field.name}
                  render={({ field: { value, onChange } }) => (
                    <RichTextEditor value={value || ""} onChange={onChange} />
                  )}
                />
              ) : field.type === "image" || field.type === "file" ? (
                <Controller
                  control={control}
                  name={field.name}
                  render={({ field: { value, onChange } }) => (
                    <FileUploader
                      value={value || ""}
                      onChange={onChange}
                      acceptType={field.type === "image" ? "image" : "all"}
                    />
                  )}
                />
              ) : (
                <Input
                  {...register(field.name)}
                  type={field.type}
                  placeholder={field.placeholder}
                  className={hasError ? "border-danger-500" : ""}
                />
              )}

              {/* Error messages */}
              {hasError && (
                <span className="text-xs text-danger-500 font-medium">{String(error.message)}</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Button Controls */}
      <div className="flex items-center justify-between border-t border-neutral-100 pt-4 mt-6">
        <div>
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {isMultiStep && currentStep > 1 && (
            <Button type="button" variant="outline" onClick={handlePrev}>
              Previous
            </Button>
          )}
          {isMultiStep && currentStep < steps.length ? (
            <Button type="button" onClick={handleNext}>
              Next Step
            </Button>
          ) : (
            <Button type="submit">{submitLabel}</Button>
          )}
        </div>
      </div>
    </form>
  );
};
export default DynamicForm;
