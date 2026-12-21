"use client";

import React, { useCallback, useRef, useState } from "react";
import { Crop, Plus, X } from "lucide-react";
import type { AttachmentRow } from "@/lib/portal/eventsAdapters";
import { galleryProblem, MAX_GALLERY, thumbnailProblem } from "@/lib/organizer-flow/wizard";
import { UploadDropzone } from "../ui/form";
import { GALLERY_ASPECTS, ImageCropDialog, THUMBNAIL_ASPECTS } from "../ui/ImageCropDialog";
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
      className="absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full bg-surface text-brand-accent shadow-[0_1px_4px_rgba(0,0,0,0.18)] transition-transform hover:scale-105 cursor-pointer"
    >
      <X className="size-3.5" strokeWidth={2.4} />
    </button>
  );
}

function CropButton({ label, onClick, className = "right-10" }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`absolute top-2.5 grid size-6 place-items-center rounded-full bg-surface text-brand-accent shadow-[0_1px_4px_rgba(0,0,0,0.18)] transition-transform hover:scale-105 cursor-pointer ${className}`}
    >
      <Crop className="size-3.5" strokeWidth={2.2} />
    </button>
  );
}

function NewPhoto({ file, onRemove, onCrop }: { file: File; onRemove: () => void; onCrop: () => void }) {
  return (
    <li className="relative aspect-[200/130] overflow-hidden rounded-xl bg-hex-f4f4f5">
      <FileImage file={file} alt={file.name} className="size-full object-cover" />
      <CropButton label={`Crop ${file.name}`} onClick={onCrop} />
      <RemoveButton label={`Remove ${file.name}`} onClick={onRemove} />
    </li>
  );
}

/** What the crop dialog is working on: the thumbnail, or the gallery photo at `index`. */
type Cropping = { kind: "thumbnail"; file: File } | { kind: "gallery"; index: number; file: File };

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
  const [cropping, setCropping] = useState<Cropping | null>(null);
  // Crops start again from the photo as picked, not from an earlier crop, so re-cropping never loses detail.
  const originals = useRef(new WeakMap<File, File>());
  const originalOf = (file: File) => originals.current.get(file) ?? file;
  const count = attachments.length + gallery.length;
  const left = MAX_GALLERY - count;
  // Fill the rest of the current row of five with "Add Photo" tiles, like the design.
  const addTiles = left <= 0 ? 0 : Math.min(left, count % 5 === 0 ? 1 : 5 - (count % 5));

  const pickThumb = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const problem = thumbnailProblem(file);
    setThumbProblem(problem);
    // A new thumbnail opens the cropper right away, so it always fits the 16:9 frame.
    if (!problem) setCropping({ kind: "thumbnail", file });
  };

  const applyCrop = (cropped: File) => {
    if (!cropping) return;
    originals.current.set(cropped, originalOf(cropping.file));
    if (cropping.kind === "thumbnail") {
      const problem = thumbnailProblem(cropped);
      setThumbProblem(problem);
      if (!problem) onThumbnail(cropped);
    } else {
      onGallery(gallery.map((f, i) => (i === cropping.index ? cropped : f)));
    }
    setCropping(null);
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
            <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
              {thumbError}
            </p>
          )}
        </div>
        {(thumbnail || existingImage) && (
          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-hex-f4f4f5">
            {thumbnail ? <FileImage file={thumbnail} alt="Event thumbnail" className="size-full object-cover" /> : <img src={existingImage!} alt="Event thumbnail" className="size-full object-cover" />}
            {thumbnail && <CropButton label="Crop thumbnail" onClick={() => setCropping({ kind: "thumbnail", file: originalOf(thumbnail) })} />}
            {thumbnail && <RemoveButton label={existingImage ? "Undo thumbnail change" : "Remove thumbnail"} onClick={() => onThumbnail(null)} />}
          </div>
        )}
      </div>

      <SectionHeading title="Gallery Photos" text={`Up to ${MAX_GALLERY} photos · ${count} added`} className="mt-[30px]" />
      <ul className="mt-[22px] grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-[repeat(5,200px)]" id="wz-gallery">
        {attachments.map((a) => (
          <li key={a.id} className="relative aspect-[200/130] overflow-hidden rounded-xl bg-hex-f4f4f5">
            {a.file && <img src={a.file} alt={a.caption || "Gallery photo"} className="size-full object-cover" />}
            <RemoveButton label="Remove photo" onClick={() => onRemoveAttachment(a.id)} />
          </li>
        ))}
        {gallery.map((file, i) => (
          <NewPhoto
            key={`${file.name}-${file.size}-${file.lastModified}-${i}`}
            file={file}
            onCrop={() => setCropping({ kind: "gallery", index: i, file: originalOf(file) })}
            onRemove={() => onGallery(gallery.filter((_, n) => n !== i))}
          />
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
      {cropping && (
        <ImageCropDialog
          key={cropping.kind === "gallery" ? `g${cropping.index}` : "thumb"}
          file={cropping.file}
          aspects={cropping.kind === "thumbnail" ? THUMBNAIL_ASPECTS : GALLERY_ASPECTS}
          title={cropping.kind === "thumbnail" ? "Crop thumbnail (16:9)" : "Crop photo"}
          onCancel={() => setCropping(null)}
          onDone={applyCrop}
        />
      )}
      {galleryError.length > 0 && (
        <ul role="alert" className="mt-2 space-y-0.5 text-xs font-medium text-destructive">
          {galleryError.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
