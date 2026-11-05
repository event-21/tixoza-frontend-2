"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { AddCategoryModal, DeleteCategoryModal, EditCategoryModal } from "@/components/portal/modals/CategoryModals";
import { Briefcase, ChevronDown, ChevronRight, Martini, Music, Palette, Plus, Search, Smile, Utensils } from "lucide-react";
import { CATEGORIES_PER_PAGE, CATEGORY_TOTAL, EVENT_CATEGORIES, type CategoryIcon, type CategoryStatus, type EventCategoryRow } from "@/data/organizerCategories";
import { portalActions, usePortalStore } from "@/lib/portalStore";

const GREY = "text-[#6C6C6C]";
const INK = "text-zinc-900";
const BOX = "rounded-xl border border-[#E7E7E9] bg-white";
const COLS = "xl:grid-cols-[minmax(0,296fr)_minmax(0,467fr)_minmax(0,147fr)_minmax(0,105fr)_minmax(0,176fr)]";

const ICON: Record<CategoryIcon, React.ElementType> = { music: Music, comedy: Smile, workshops: Palette, food: Utensils, nightlife: Martini, business: Briefcase };

const FILTERS = { search: "", status: "all" as "all" | CategoryStatus };

export function CategoriesView() {
  const categories = usePortalStore((s) => s.categories);
  const [modal, setModal] = useState<{ type: "add" } | { type: "edit" | "delete"; category: EventCategoryRow } | null>(null);
  const [filters, setFilters] = useState(FILTERS);

  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return categories.filter((c) => (filters.status === "all" || c.status === filters.status) && (!q || [c.name, c.slug, c.description].some((v) => v.toLowerCase().includes(q))));
  }, [filters, categories]);

  // Unfiltered, the six rows are page 1 of the sample list; a filter can only search those six.
  const filtered = filters.search.trim() !== "" || filters.status !== "all";
  const total = filtered ? rows.length : CATEGORY_TOTAL + categories.length - EVENT_CATEGORIES.length;
  const pages = filtered ? 1 : Math.ceil(total / CATEGORIES_PER_PAGE);
  const samplePage = () => toast("Only page 1 has sample data", { description: "The other pages load once the admin APIs are connected." });

  return (
    <div className="min-h-[calc(100vh-116px)] bg-[#FAF8FF] px-4 pt-8 font-['Roboto',sans-serif] sm:px-6">
      {/* Header */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2.5 text-xs leading-4 text-[#5B4B4F]">
        Platform <ChevronRight className="size-3.5 text-zinc-400" />
        Settings &amp; Taxonomy <ChevronRight className="size-3.5 text-zinc-400" />
        <span className={`font-semibold ${INK}`}>Category Management</span>
      </nav>
      <section className="mt-[17px] flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-bold leading-[30px] tracking-tight ${INK}`}>Category Management</h1>
          <p className={`mt-[5px] text-sm leading-5 ${GREY}`}>Manage event categories.</p>
        </div>
        <button type="button" onClick={() => setModal({ type: "add" })} className="mt-1.5 flex h-9 items-center gap-2 rounded-lg bg-brand-accent px-4 text-sm font-medium text-white hover:bg-[#b23546] cursor-pointer">
          <Plus className="size-4" /> Add Category
        </button>
      </section>

      {/* Filters */}
      <section className={`${BOX} mt-[23px] flex flex-wrap items-center gap-3.5 px-3.5 py-3.5 xl:h-[70px] xl:py-0`} aria-label="Filter categories">
        <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-[#E7E7E9] bg-[#FAFAFA] px-3 sm:w-80">
          <Search className="size-4 shrink-0 text-[#71717A]" />
          <span className="sr-only">Search categories</span>
          <input
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            placeholder="Search categories..."
            className={`min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-400 ${INK}`}
          />
        </label>
        <span className="relative flex h-10 w-full items-center rounded-lg border border-[#E7E7E9] bg-[#FAFAFA] sm:w-[176px]">
          <select
            aria-label="Status"
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as typeof f.status }))}
            className={`size-full appearance-none rounded-lg bg-transparent pl-3.5 pr-8 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer ${INK}`}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 size-4 text-[#71717A]" />
        </span>
        <button type="button" onClick={() => setFilters(FILTERS)} className="text-sm font-medium text-[#6C6C6C] hover:text-brand-accent cursor-pointer">
          Clear Filters
        </button>
        <p className={`text-xs sm:ml-auto ${GREY}`} aria-live="polite">
          Showing {rows.length} {rows.length === 1 ? "category" : "categories"}
        </p>
      </section>

      {/* Table */}
      <section className={`${BOX} mt-6 overflow-hidden`} aria-label="Categories">
        <div className={`hidden h-[45px] items-center border-b border-zinc-200 bg-[#FBFBFB] px-5 text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-600 xl:grid ${COLS}`}>
          <span>Category</span>
          <span>Description</span>
          <span>Events</span>
          <span>Status</span>
          <span className="text-right">Actions</span>
        </div>
        <ul>
          {rows.map((c) => {
            const Icon = ICON[c.icon];
            const active = c.status === "active";
            return (
              <li key={c.slug} className={`grid grid-cols-2 items-center gap-x-4 gap-y-3 border-b border-zinc-100 p-5 last:border-b-0 xl:gap-0 xl:px-5 xl:py-4 ${COLS}`}>
                <div className="col-span-2 flex min-w-0 items-center gap-3.5 xl:col-span-1">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${active ? "bg-[#FFF1F2] text-[#7A1230]" : "bg-zinc-100 text-zinc-500"}`}>
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className={`text-sm font-semibold leading-5 ${INK}`}>{c.name}</div>
                    <div className="text-[11px] leading-5 text-zinc-500">/category/{c.slug}</div>
                  </div>
                </div>
                <p className={`col-span-2 text-sm leading-[23px] xl:col-span-1 xl:pr-8 ${GREY}`}>{c.description}</p>
                <span className={`text-sm font-medium ${INK}`}>{c.events.toLocaleString("en-US")} events</span>
                <span className={`flex h-[19px] w-fit items-center gap-1.5 rounded-full px-2.5 text-xs font-medium ${active ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-600"}`}>
                  <span className={`size-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-zinc-400"}`} />
                  {active ? "Active" : "Inactive"}
                </span>
                <div className="col-span-2 flex items-center justify-end gap-4 text-xs font-medium xl:col-span-1">
                  <button type="button" onClick={() => setModal({ type: "edit", category: c })} className="text-zinc-600 hover:text-zinc-900 cursor-pointer">
                    Edit
                  </button>
                  <button type="button" onClick={() => {
                      portalActions.updateCategory(c.slug, { status: active ? "inactive" : "active" });
                      toast.success(`${c.name} ${active ? "deactivated" : "activated"}`);
                    }} className={`cursor-pointer ${active ? "text-zinc-600 hover:text-zinc-900" : "text-emerald-700 hover:text-emerald-900"}`}>
                    {active ? "Deactivate" : "Activate"}
                  </button>
                  <button type="button" onClick={() => setModal({ type: "delete", category: c })} className="text-[#BA1A1A] hover:text-rose-900 cursor-pointer">
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
          {!rows.length && (
            <li className="px-4 py-14 text-center">
              <p className={`text-sm font-medium ${INK}`}>No categories match these filters</p>
              <button type="button" onClick={() => setFilters(FILTERS)} className="mt-2 text-[13px] font-semibold text-brand-accent hover:underline cursor-pointer">
                Clear filters
              </button>
            </li>
          )}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 px-4 py-3 xl:h-[61px] xl:py-0">
          <p className={`text-xs ${GREY}`}>
            Showing <b className={`font-semibold ${INK}`}>{rows.length ? 1 : 0}</b> to <b className={`font-semibold ${INK}`}>{rows.length}</b> of <b className={`font-semibold ${INK}`}>{total}</b> categories
          </p>
          <nav aria-label="Pagination" className={`flex items-center gap-1.5 text-xs font-medium ${INK}`}>
            <button type="button" disabled className="px-3 text-zinc-300">
              Previous
            </button>
            <button type="button" aria-current="page" className="size-7 rounded-lg bg-brand-accent font-semibold text-white">
              1
            </button>
            {pages > 1 && (
              <>
                <button type="button" onClick={samplePage} className="size-7 cursor-pointer rounded-lg hover:bg-zinc-50">
                  2
                </button>
                <button type="button" onClick={samplePage} className="size-7 cursor-pointer rounded-lg hover:bg-zinc-50">
                  3
                </button>
              </>
            )}
            <button type="button" onClick={samplePage} disabled={pages === 1} className={`px-3 ${pages === 1 ? "text-zinc-300" : "cursor-pointer"}`}>
              Next
            </button>
          </nav>
        </div>
      </section>

      {/* Footnote */}
      <section className={`mt-[28px] flex flex-wrap items-center justify-between gap-2 pb-4 text-xs ${GREY}`} aria-label="Platform notes">
        <p className="flex items-center gap-2.5">
          <span className="size-1.5 rounded-full bg-[#7A1230]" /> Platform Taxonomy Ledger • SOC-2 Type II Certified
        </p>
        <p className="flex items-center gap-4">
          <span>Global Schema: v2.4.9</span>
          <span>Edge Latency: 18ms</span>
        </p>
      </section>

      {modal?.type === "add" && <AddCategoryModal onClose={() => setModal(null)} />}
      {modal?.type === "edit" && <EditCategoryModal category={modal.category} onClose={() => setModal(null)} />}
      {modal?.type === "delete" && <DeleteCategoryModal category={modal.category} onClose={() => setModal(null)} />}

      <div className="-mx-4 mt-[62px] hidden h-[32px] border-t border-zinc-200 bg-white sm:-mx-6 lg:block" aria-hidden />
    </div>
  );
}
