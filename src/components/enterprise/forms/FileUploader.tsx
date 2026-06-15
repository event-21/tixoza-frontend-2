"use client";

import React, { useCallback } from "react";
import { useDropzone, Accept } from "react-dropzone";
import { Upload, File, Image } from "lucide-react";
import { cn } from "../../../lib/utils";

interface FileUploaderProps {
  value: string;
  onChange: (base64String: string) => void;
  className?: string;
  acceptType?: "image" | "document" | "all";
}

export const FileUploader: React.FC<FileUploaderProps> = ({
  value,
  onChange,
  className,
  acceptType = "all",
}) => {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            onChange(event.target.result as string);
          }
        };
        reader.readAsDataURL(file);
      }
    },
    [onChange]
  );

  const accept: Accept | undefined =
    acceptType === "image"
      ? { "image/*": [] }
      : acceptType === "document"
      ? { "application/pdf": [], "application/msword": [], "text/plain": [] }
      : undefined;

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    multiple: false,
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer transition-colors text-center outline-hidden",
        isDragActive
          ? "border-brand-500 bg-brand-50/20"
          : "border-neutral-200 bg-white hover:bg-neutral-50/50",
        className
      )}
    >
      <input {...getInputProps()} />

      {value ? (
        <div className="flex flex-col items-center space-y-2">
          {value.startsWith("data:image/") || value.startsWith("/") ? (
            <img
              src={value}
              alt="Uploaded Preview"
              className="h-16 w-16 object-cover rounded-md border border-neutral-200"
            />
          ) : (
            <div className="h-12 w-12 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-500">
              <File size={24} />
            </div>
          )}
          <div className="text-xs text-neutral-500">
            <span className="font-semibold text-brand-600">File loaded successfully.</span> Click or drag
            to replace.
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center space-y-2">
          <div className="h-10 w-10 rounded-lg bg-neutral-50 flex items-center justify-center text-neutral-400">
            {acceptType === "image" ? <Image size={20} /> : <Upload size={20} />}
          </div>
          <div>
            <p className="text-xs font-semibold text-neutral-600">Drag files here, or click to browse</p>
            <p className="text-xxs text-neutral-400 mt-1">Supports images and documents up to 5MB</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUploader;
