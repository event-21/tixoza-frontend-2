"use client";

import React, { useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ImageOff, Plus, Trash2, Upload } from "lucide-react";
import { ConfirmModal } from "@/components/portal/modals/EventModals";
import { OUTLINE, Panel } from "@/components/portal/ui/DetailKit";
import { addEventAttachments, removeEventAttachment, reorderEventAttachments, updateEvent } from "@/lib/api/organizers";
import { posterProblem, type AttachmentRow, type EventDetailData } from "@/lib/portal/eventsAdapters";
import { toastError, useEventWrite } from "@/lib/portal/eventsQueries";

function PosterPanel({ event }: { event: EventDetailData }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useEventWrite((file: File) => updateEvent(event.id, {}, file));
  const label = event.image ? "Replace Poster" : "Upload Poster";

  const pick = (file: File | undefined) => {
    if (!file) return;
    const problem = posterProblem(file);
    if (problem) return void toast.error(problem);
    upload.mutate(file, {
      onSuccess: () => toast.success(event.image ? "Poster replaced" : "Poster uploaded"),
      onError: (err) => toastError(err),
    });
  };

  return (
    <Panel
      title="Event Poster"
      action={
        <button type="button" disabled={upload.isPending} onClick={() => input.current?.click()} className={`${OUTLINE} h-9 disabled:cursor-not-allowed disabled:opacity-50`}>
          <Upload className="size-4" /> {upload.isPending ? "Uploading..." : label}
        </button>
      }
    >
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png"
        aria-label="Event poster"
        className="sr-only"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="p-5">
        {event.image ? (
          <img src={event.image} alt={`${event.name} poster`} className="h-56 w-full rounded-lg border border-zinc-200 object-contain" />
        ) : (
          <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 text-center">
            <ImageOff className="size-6 text-zinc-400" />
            <p className="text-[13px] font-medium text-zinc-900">No poster yet</p>
            <p className="text-[11px] text-[#6C6C6C]">JPG/PNG • 1920×1080 • max 5 MB. A poster is needed to submit for review.</p>
          </div>
        )}
      </div>
    </Panel>
  );
}

export function MediaTab({ event }: { event: EventDetailData }) {
  return (
    <div className="space-y-4">
      <PosterPanel event={event} />
      <GalleryPanel event={event} />
    </div>
  );
}

function GalleryPanel({ event }: { event: EventDetailData }) {
  const input = useRef<HTMLInputElement>(null);
  const [removing, setRemoving] = useState<AttachmentRow | null>(null);
  const add = useEventWrite((files: File[]) => addEventAttachments(event.id, files));
  const reorder = useEventWrite((order: { id: string; order: number }[]) => reorderEventAttachments(event.id, order));
  const remove = useEventWrite((id: string) => removeEventAttachment(event.id, id));
  const items = event.attachments;

  const move = (index: number, by: number) => {
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item!);
    reorder.mutate(
      next.map((a, order) => ({ id: a.id, order })),
      { onError: (err) => toastError(err) },
    );
  };

  return (
    <Panel
      title="Gallery"
      action={
        <button type="button" disabled={add.isPending} onClick={() => input.current?.click()} className={`${OUTLINE} h-9 disabled:cursor-not-allowed disabled:opacity-50`}>
          <Plus className="size-4" /> {add.isPending ? "Uploading..." : "Add Images"}
        </button>
      }
    >
      <input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        aria-label="Add gallery images"
        className="sr-only"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (!files.length) return;
          add.mutate(files, {
            onSuccess: () => toast.success(`${files.length} ${files.length === 1 ? "image" : "images"} added`),
            onError: (err) => toastError(err),
          });
        }}
      />
      {items.length ? (
        <ul className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a, i) => (
            <li key={a.id} className="overflow-hidden rounded-lg border border-zinc-200">
              {a.file ? (
                <img src={a.file} alt={a.caption || `Gallery image ${i + 1}`} className="h-40 w-full object-cover" />
              ) : (
                <span className="grid h-40 place-items-center bg-zinc-50 text-zinc-400">
                  <ImageOff className="size-6" />
                </span>
              )}
              <div className="flex items-center justify-between gap-2 px-3 py-2">
                <span className="truncate text-xs text-[#6C6C6C]">{a.caption || `Image ${i + 1}`}</span>
                <span className="flex shrink-0 items-center gap-2">
                  <button type="button" disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)} aria-label={`Move image ${i + 1} earlier`} className="text-zinc-600 hover:text-brand-accent disabled:text-zinc-300 cursor-pointer disabled:cursor-not-allowed">
                    <ArrowUp className="size-4" />
                  </button>
                  <button type="button" disabled={i === items.length - 1 || reorder.isPending} onClick={() => move(i, 1)} aria-label={`Move image ${i + 1} later`} className="text-zinc-600 hover:text-brand-accent disabled:text-zinc-300 cursor-pointer disabled:cursor-not-allowed">
                    <ArrowDown className="size-4" />
                  </button>
                  <button type="button" onClick={() => setRemoving(a)} aria-label={`Remove image ${i + 1}`} className="text-zinc-500 hover:text-[#BA1A1A] cursor-pointer">
                    <Trash2 className="size-4" />
                  </button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-6 py-14 text-center text-sm text-[#6C6C6C]">No gallery images yet</p>
      )}

      {removing && (
        <ConfirmModal
          title="Remove this image?"
          subtitle="This can't be undone."
          confirmLabel="Remove"
          pending={remove.isPending}
          onClose={() => setRemoving(null)}
          onConfirm={() =>
            remove.mutate(removing.id, {
              onSuccess: () => {
                toast.success("Image removed");
                setRemoving(null);
              },
              onError: (err) => toastError(err),
            })
          }
        />
      )}
    </Panel>
  );
}
