"use client";

// Event Detail → Uploads (design 09): the 16:9 thumbnail and a gallery of up to 10 photos.
import React, { useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Loader2, Plus, Upload, X } from "lucide-react";
import { Button, Card, CardHeader, cx } from "@/components/organizer-flow/ui/kit";
import { ConfirmDialog } from "@/components/organizer-flow/ui/modal";
import { UploadDropzone } from "@/components/organizer-flow/ui/form";
import { GALLERY_ASPECTS, ImageCropDialog, THUMBNAIL_ASPECTS } from "@/components/organizer-flow/ui/ImageCropDialog";
import { useAddPhotos, useRemovePhoto, useReplaceThumbnail, type EventDetailData } from "@/lib/organizer-flow/event";
import { imageFileSchema, validate } from "@/lib/validation";

const MAX_PHOTOS = 10;
const ACCEPT = "image/jpeg,image/png,image/webp";

/** First problem with any of the files, or "". */
const fileProblem = (files: File[]) => {
  for (const file of files) {
    const check = validate(imageFileSchema, file);
    if (!check.ok) return `${file.name}: ${Object.values(check.errors)[0]}`;
  }
  return "";
};

export function UploadsTab({ event }: { event: EventDetailData }) {
  return (
    <Card className="p-4 sm:p-6">
      <CardHeader title="Event Uploads" subtitle="Thumbnail and gallery shown on the public event page" />
      <Thumbnail event={event} />
      <Gallery event={event} />
    </Card>
  );
}

function Thumbnail({ event }: { event: EventDetailData }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const upload = useReplaceThumbnail(event.id);
  // A picked photo goes through the 16:9 cropper before it is uploaded.
  const [cropping, setCropping] = useState<File | null>(null);

  const pick = (files: File[]) => {
    const file = files[0];
    if (!file || upload.isPending) return;
    const problem = fileProblem([file]);
    setError(problem);
    if (!problem) setCropping(file);
  };

  const send = (file: File) => {
    setCropping(null);
    const problem = fileProblem([file]);
    setError(problem);
    if (problem) return;
    upload.mutate(file, {
      onSuccess: () => toast.success(event.image ? "Thumbnail replaced" : "Thumbnail uploaded"),
      onError: (err) => setError(err instanceof Error ? err.message : "The thumbnail couldn't be uploaded."),
    });
  };

  return (
    <section className="mt-6" aria-labelledby="thumb-title">
      <h3 id="thumb-title" className="text-[15px] font-bold text-ink">
        Event Thumbnail (16:9)
      </h3>
      <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-end">
        <div className="relative aspect-video w-full max-w-[480px] overflow-hidden rounded-xl">
          {event.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- API images come from any host
            <img src={event.image} alt={`${event.name} thumbnail`} className="size-full object-cover" />
          ) : (
            <UploadDropzone
              onFiles={pick}
              accept={ACCEPT}
              disabled={upload.isPending}
              title="Drag & drop thumbnail here"
              subtitle="Recommended 1920×1080 (16:9). JPG or PNG, max 5MB."
              className="size-full"
            />
          )}
          {upload.isPending && (
            <span className="absolute inset-0 grid place-items-center bg-surface/70">
              <Loader2 className="size-6 animate-spin text-brand-accent" aria-label="Uploading" />
            </span>
          )}
        </div>
        <Button variant="outline" onClick={() => input.current?.click()} loading={upload.isPending} className="h-10 w-fit px-[18px]">
          {!upload.isPending && <Upload className="size-4" aria-hidden="true" />}
          {event.image ? "Replace Thumbnail" : "Upload Thumbnail"}
        </Button>
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          aria-label="Event thumbnail"
          className="hidden"
          onChange={(e) => {
            pick([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-destructive">
          {error}
        </p>
      )}
      {cropping && <ImageCropDialog file={cropping} aspects={THUMBNAIL_ASPECTS} title="Crop thumbnail (16:9)" onCancel={() => setCropping(null)} onDone={send} />}
    </section>
  );
}

function Gallery({ event }: { event: EventDetailData }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<{ id: string; index: number } | null>(null);
  const add = useAddPhotos(event.id);
  const photos = event.attachments;
  const room = MAX_PHOTOS - photos.length;

  // One photo at a time goes through the cropper first; several at once upload as they are.
  const [cropping, setCropping] = useState<File | null>(null);

  const pick = (files: File[]) => {
    if (!files.length || add.isPending) return;
    if (files.length > room) return setError(room ? `You can add ${room} more ${room === 1 ? "photo" : "photos"} (max ${MAX_PHOTOS}).` : `The gallery is full (max ${MAX_PHOTOS}).`);
    const problem = fileProblem(files);
    setError(problem);
    if (problem) return;
    if (files.length === 1) return setCropping(files[0]!);
    send(files);
  };

  const send = (files: File[]) => {
    setCropping(null);
    const problem = fileProblem(files);
    setError(problem);
    if (problem) return;
    add.mutate(files, {
      onSuccess: () => toast.success(`${files.length} ${files.length === 1 ? "photo" : "photos"} added`),
      onError: (err) => setError(err instanceof Error ? err.message : "The photos couldn't be uploaded."),
    });
  };

  return (
    <section className="mt-6" aria-labelledby="gallery-title">
      <h3 id="gallery-title" className="text-[15px] font-bold text-ink">
        Gallery Photos (Max {MAX_PHOTOS}) · {photos.length} uploaded
      </h3>
      <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {photos.map((p, i) => (
          <li key={p.id} className="relative aspect-[3/2] overflow-hidden rounded-xl bg-hex-f4f4f5">
            {/* eslint-disable-next-line @next/next/no-img-element -- API images come from any host */}
            {p.file ? <img src={p.file} alt={p.caption || `Gallery photo ${i + 1}`} className="size-full object-cover" /> : <span className="grid size-full place-items-center text-xs text-body">Unavailable</span>}
            <button
              type="button"
              onClick={() => setRemoving({ id: p.id, index: i })}
              aria-label={`Remove photo ${i + 1}`}
              className="absolute right-2 top-2 grid size-6 cursor-pointer place-items-center rounded-full bg-surface text-destructive shadow-[0_1px_4px_rgba(0,0,0,0.2)] transition-transform hover:scale-110"
            >
              <X className="size-3.5" />
            </button>
          </li>
        ))}
        {room > 0 && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={add.isPending}
              className={cx(
                "flex aspect-[3/2] w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand-accent bg-surface text-[13px] font-semibold text-brand-accent transition-colors hover:bg-page",
                add.isPending && "cursor-wait opacity-70",
              )}
            >
              {add.isPending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Plus className="size-5" aria-hidden="true" />}
              {add.isPending ? "Uploading…" : "Add Photo"}
            </button>
          </li>
        )}
      </ul>
      {!photos.length && !add.isPending && (
        <p className="mt-3 flex items-center gap-2 text-xs text-body">
          <ImagePlus className="size-3.5" aria-hidden="true" />
          Photos appear in the gallery on the public event page. JPG, PNG or WebP, max 5MB each.
        </p>
      )}
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPT}
        aria-label="Add gallery photos"
        className="hidden"
        onChange={(e) => {
          pick([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-destructive">
          {error}
        </p>
      )}
      {cropping && <ImageCropDialog file={cropping} aspects={GALLERY_ASPECTS} onCancel={() => setCropping(null)} onDone={(f) => send([f])} />}
      {removing && <RemovePhoto eventId={event.id} photo={removing} onClose={() => setRemoving(null)} />}
    </section>
  );
}

function RemovePhoto({ eventId, photo, onClose }: { eventId: string; photo: { id: string; index: number }; onClose: () => void }) {
  const remove = useRemovePhoto(eventId);
  return (
    <ConfirmDialog
      title="Remove this photo?"
      icon={X}
      confirmLabel="Remove Photo"
      busy={remove.isPending}
      error={remove.isError ? (remove.error instanceof Error ? remove.error.message : "The photo couldn't be removed.") : null}
      onClose={onClose}
      onConfirm={() =>
        !remove.isPending &&
        remove.mutate(photo.id, {
          onSuccess: () => {
            toast.success("Photo removed");
            onClose();
          },
        })
      }
    >
      <p>Photo {photo.index + 1} will be removed from the public event page.</p>
    </ConfirmDialog>
  );
}
