"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, Pencil, Plus } from "lucide-react";
import { Field, Modal, ModalButton, SelectInput, TextArea, TextInput } from "@/components/portal/ui/Modal";
import type { CategoryIcon, CategoryStatus, EventCategoryRow } from "@/data/organizerCategories";
import { portalActions, usePortalStore } from "@/lib/portalStore";

const ICONS: { value: CategoryIcon; label: string }[] = [
  { value: "music", label: "Music note" },
  { value: "comedy", label: "Smile" },
  { value: "workshops", label: "Palette" },
  { value: "food", label: "Cutlery" },
  { value: "nightlife", label: "Cocktail" },
  { value: "business", label: "Briefcase" },
];
const STATUS_LABEL: Record<CategoryStatus, string> = { active: "Active", inactive: "Inactive" };

const toSlug = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function CategoryForm({
  category,
  onClose,
}: {
  /** Omitted when adding */
  category?: EventCategoryRow;
  onClose: () => void;
}) {
  const categories = usePortalStore((s) => s.categories);
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [icon, setIcon] = useState(ICONS.find((i) => i.value === category?.icon)?.label ?? ICONS[0]!.label);
  const [status, setStatus] = useState(STATUS_LABEL[category?.status ?? "active"]);
  const slug = category?.slug ?? toSlug(name);

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed || !slug) return toast("Category name is required");
    if (!category && categories.some((c) => c.slug === slug)) return toast(`/category/${slug} already exists`);
    const fields = {
      name: trimmed,
      description: description.trim(),
      icon: ICONS.find((i) => i.label === icon)!.value,
      status: (status === "Active" ? "active" : "inactive") as CategoryStatus,
    };
    if (category) {
      portalActions.updateCategory(category.slug, fields);
      toast.success(`${trimmed} updated`);
    } else {
      portalActions.addCategory({ ...fields, slug, events: 0 });
      toast.success(`${trimmed} created`);
    }
    onClose();
  };

  return (
    <Modal
      title={category ? "Edit Category" : "Add New Category"}
      subtitle={category ? `Update details for “${category.name}”. Changes apply to ${category.events.toLocaleString("en-US")} events.` : "Create a category that organizers can tag their events with."}
      icon={category ? Pencil : Plus}
      width={560}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" onClick={save}>
            {category ? "Save Changes" : "Create Category"}
          </ModalButton>
        </>
      }
    >
      <Field label="Category Name" required>
        <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Music & Concerts" />
      </Field>
      <Field label="URL Slug" hint={category ? "Slug cannot be changed while events are linked." : "Auto-generated from name. Lowercase, hyphens only."}>
        <TextInput value={slug ? `/category/${slug}` : ""} placeholder="/category/music-concerts" disabled readOnly />
      </Field>
      <Field label="Description">
        <TextArea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description shown on the category page..." />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Icon">
          <SelectInput value={icon} onChange={(e) => setIcon(e.target.value)} options={ICONS.map((i) => i.label)} />
        </Field>
        <Field label="Status">
          <SelectInput value={status} onChange={(e) => setStatus(e.target.value as typeof status)} options={["Active", "Inactive"]} />
        </Field>
      </div>
    </Modal>
  );
}

export const AddCategoryModal = ({ onClose }: { onClose: () => void }) => <CategoryForm onClose={onClose} />;
export const EditCategoryModal = ({ category, onClose }: { category: EventCategoryRow; onClose: () => void }) => <CategoryForm category={category} onClose={onClose} />;

export function DeleteCategoryModal({ category, onClose }: { category: EventCategoryRow; onClose: () => void }) {
  const [typed, setTyped] = useState("");
  const remove = () => {
    portalActions.deleteCategory(category.slug);
    toast.success(`${category.name} deleted`);
    onClose();
  };
  return (
    <Modal
      title={`Delete “${category.name}” category?`}
      subtitle="This action cannot be undone."
      icon={AlertCircle}
      tone="red"
      width={460}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="danger" disabled={typed !== "DELETE"} onClick={remove}>
            Delete Category
          </ModalButton>
        </>
      }
    >
      <p className="rounded-lg bg-[#FFF1F2] px-3.5 py-3 text-[13px] leading-5 text-[#BE123C]">
        <b className="font-semibold">{category.events.toLocaleString("en-US")} events are linked to this category.</b>
        <br />
        They will be moved to “Uncategorized” until reassigned.
      </p>
      <Field label="Type DELETE to confirm">
        <TextInput value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="DELETE" />
      </Field>
    </Modal>
  );
}
