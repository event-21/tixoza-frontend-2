"use client";

import React, { useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ImageOff, Plus, Trash2 } from "lucide-react";
import { ConfirmModal } from "@/components/portal/modals/EventModals";
import { OUTLINE, Panel } from "@/components/portal/ui/DetailKit";
import { addEventAttachments, removeEventAttachment, reorderEventAttachments } from "@/lib/api/organizers";
import type { AttachmentRow, EventDetailData } from "@/lib/portal/eventsAdapters";
import { toastError, useEventWrite } from "@/lib/portal/eventsQueries";

export function MediaTab({ event }: { event: EventDetailData }) {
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
