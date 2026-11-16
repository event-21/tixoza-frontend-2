"use client";

import React, { useCallback, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import type { AttachmentRow } from "@/lib/portal/eventsAdapters";
import { galleryProblem, MAX_GALLERY, thumbnailProblem } from "@/lib/organizer-flow/wizard";
import { UploadDropzone } from "../ui/form";
import { SectionHeading } from "./parts";

/** An <img> for a picked file. The blob URL lives as long as the element (React 19 ref cleanup). */
export function FileImage({ file, alt, className }: { file: File; alt: string; className?: string }) {
  const attach = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img) return;
      const url = URL.createObjectURL(file);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );
  return <img ref={attach} alt={alt} className={className} />;
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full bg-white text-brand-accent shadow-[0_1px_4px_rgba(0,0,0,0.18)] transition-transform hover:scale-105 cursor-pointer"
    >
      <X className="size-3.5" strokeWidth={2.4} />
    </button>
  );
}

function NewPhoto({ file, onRemove }: { file: File; onRemove: () => void }) {
  return (
    <li className="relative aspect-[200/130] overflow-hidden rounded-xl bg-[#F4F4F5]">
      <FileImage file={file} alt={file.name} className="size-full object-cover" />
      <RemoveButton label={`Remove ${file.name}`} onClick={onRemove} />
    </li>
  );
}

export function StepPhotos({
  thumbnail,
  existingImage,
  onThumbnail,
  gallery,
  onGallery,
  attachments,
  onRemoveAttachment,
  errors,
}: {
  thumbnail: File | null;
  existingImage: string | null;
  onThumbnail: (file: File | null) => void;
  gallery: File[];
  onGallery: (files: File[]) => void;
  /** Saved gallery photos still kept (edit mode) */
  attachments: AttachmentRow[];
  onRemoveAttachment: (id: string) => void;
  errors: Record<string, string>;
}) {
  const [thumbProblem, setThumbProblem] = useState("");
  const [galleryProblems, setGalleryProblems] = useState<string[]>([]);
  const picker = useRef<HTMLInputElement>(null);
  const count = attachments.length + gallery.length;
  const left = MAX_GALLERY - count;
  // Fill the rest of the current row of five with "Add Photo" tiles, like the design.
  const addTiles = left <= 0 ? 0 : Math.min(left, count % 5 === 0 ? 1 : 5 - (count % 5));

  const pickThumb = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const problem = thumbnailProblem(file);
    setThumbProblem(problem);
    if (!problem) onThumbnail(file);
  };

  const addPhotos = (files: File[]) => {
    const problems: string[] = [];
    const ok: File[] = [];
    for (const file of files) {
      const problem = galleryProblem(file);
      if (problem) problems.push(`${file.name}: ${problem}`);
      else ok.push(file);
    }
    if (ok.length > left) problems.push(`Only ${MAX_GALLERY} gallery photos are allowed, so ${ok.length - Math.max(left, 0)} ${ok.length - left === 1 ? "photo was" : "photos were"} left out.`);
    setGalleryProblems(problems);
    if (left > 0 && ok.length) onGallery([...gallery, ...ok.slice(0, left)]);
  };

  const thumbError = thumbProblem || errors.thumbnail;
  const galleryError = [...galleryProblems, ...(errors.gallery ? [errors.gallery] : [])];

  return (
    <div>
      <SectionHeading title="Event Thumbnail" text="Recommended 1920×1080 (16:9). JPG or PNG, max 5MB." />
      <div className="mt-[22px] grid grid-cols-1 gap-5 md:grid-cols-[repeat(2,minmax(0,480px))]" id="wz-thumbnail">
        <div>
          <UploadDropzone
            accept="image/jpeg,image/png"
            onFiles={pickThumb}
            invalid={!!thumbError}
            className={thumbError ? "aspect-video w-full" : "aspect-video w-full border! border-brand-accent!"}
            title={<span className="text-[15px] font-semibold">Drag &amp; drop thumbnail here</span>}
            subtitle={<span className="text-[13px]">or click to browse</span>}
            button="Browse Files"
          />
          {thumbError && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
              {thumbError}
            </p>
          )}
        </div>
        {(thumbnail || existingImage) && (
          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#F4F4F5]">
            {thumbnail ? <FileImage file={thumbnail} alt="Event thumbnail" className="size-full object-cover" /> : <img src={existingImage!} alt="Event thumbnail" className="size-full object-cover" />}
            {thumbnail && <RemoveButton label={existingImage ? "Undo thumbnail change" : "Remove thumbnail"} onClick={() => onThumbnail(null)} />}
          </div>
        )}
      </div>

      <SectionHeading title="Gallery Photos" text={`Up to ${MAX_GALLERY} photos · ${count} added`} className="mt-[30px]" />
      <ul className="mt-[22px] grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-[repeat(5,200px)]" id="wz-gallery">
        {attachments.map((a) => (
          <li key={a.id} className="relative aspect-[200/130] overflow-hidden rounded-xl bg-[#F4F4F5]">
            {a.file && <img src={a.file} alt={a.caption || "Gallery photo"} className="size-full object-cover" />}
            <RemoveButton label="Remove photo" onClick={() => onRemoveAttachment(a.id)} />
          </li>
        ))}
        {gallery.map((file, i) => (
          <NewPhoto key={`${file.name}-${file.size}-${file.lastModified}-${i}`} file={file} onRemove={() => onGallery(gallery.filter((_, n) => n !== i))} />
        ))}
        {Array.from({ length: addTiles }, (_, i) => (
          <li key={`add-${i}`}>
            <button
              type="button"
              onClick={() => picker.current?.click()}
              className="flex aspect-[200/130] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand-accent bg-page text-[13px] font-semibold text-brand-accent transition-colors hover:bg-blush cursor-pointer"
            >
              <Plus className="size-5" strokeWidth={1.8} aria-hidden="true" />
              Add Photo
            </button>
          </li>
        ))}
      </ul>
      <input
        ref={picker}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        aria-label="Add gallery photos"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) addPhotos([...e.target.files]);
          e.target.value = "";
        }}
      />
      {galleryError.length > 0 && (
        <ul role="alert" className="mt-2 space-y-0.5 text-xs font-medium text-[#DC2626]">
          {galleryError.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
