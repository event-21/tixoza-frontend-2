"use client";

import React, { useMemo, useState } from "react";
import { ChevronRight, Plus, Search, Tag } from "lucide-react";
import { AdminOnly } from "@/components/portal/OrganizerGate";
import { BACKEND_PENDING, BackendNotice, DataState } from "@/components/portal/ui/DataState";
import { useCategoryCounts, useEventsMeta } from "@/lib/portal/eventsQueries";

const GREY = "text-[#6C6C6C]";
const INK = "text-zinc-900";
const BOX = "rounded-xl border border-[#E7E7E9] bg-white";
const COLS = "xl:grid-cols-[minmax(0,500fr)_minmax(0,200fr)_minmax(0,176fr)]";

function Categories() {
  const meta = useEventsMeta();
  const names = useMemo(() => meta.data?.categories ?? [], [meta.data]);
  const counts = useCategoryCounts(names);
  const [search, setSearch] = useState("");

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return names.map((name, index) => ({ name, index })).filter((c) => !q || c.name.toLowerCase().includes(q));
  }, [names, search]);

  return (
    <div className="min-h-[calc(100vh-116px)] bg-[#FAF8FF] px-4 pb-10 pt-8 font-['Roboto',sans-serif] sm:px-6">
      {/* Header */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2.5 text-xs leading-4 text-[#5B4B4F]">
        Platform <ChevronRight className="size-3.5 text-zinc-400" />
        Settings &amp; Taxonomy <ChevronRight className="size-3.5 text-zinc-400" />
        <span className={`font-semibold ${INK}`}>Category Management</span>
      </nav>
      <section className="mt-[17px] flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-bold leading-[30px] tracking-tight ${INK}`}>Category Management</h1>
          <p className={`mt-[5px] text-sm leading-5 ${GREY}`}>Categories in use on published events.</p>
        </div>
        <button type="button" disabled title={BACKEND_PENDING} className="mt-1.5 flex h-9 cursor-not-allowed items-center gap-2 rounded-lg bg-brand-accent px-4 text-sm font-medium text-white opacity-50">
          <Plus className="size-4" /> Add Category
        </button>
      </section>

      <div className="mt-4">
        <BackendNotice>Categories are free text on each event for now, so this list is read-only. Adding, editing and removing categories needs a backend API.</BackendNotice>
      </div>

      {/* Filters */}
      <section className={`${BOX} mt-4 flex flex-wrap items-center gap-3.5 px-3.5 py-3.5 xl:h-[70px] xl:py-0`} aria-label="Filter categories">
        <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-[#E7E7E9] bg-[#FAFAFA] px-3 sm:w-80">
          <Search className="size-4 shrink-0 text-[#71717A]" />
          <span className="sr-only">Search categories</span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search categories..." className={`min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-400 ${INK}`} />
        </label>
        <button type="button" onClick={() => setSearch("")} className="text-sm font-medium text-[#6C6C6C] hover:text-brand-accent cursor-pointer">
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
          <span>Events</span>
          <span className="text-right">Actions</span>
        </div>
        <DataState query={meta} empty={!names.length} emptyLabel="No categories in use yet">
          <ul>
            {rows.map((c) => {
              const events = counts[c.index]?.data;
              return (
                <li key={c.name} className={`grid grid-cols-2 items-center gap-x-4 gap-y-3 border-b border-zinc-100 p-5 last:border-b-0 xl:gap-0 xl:px-5 xl:py-4 ${COLS}`}>
                  <div className="col-span-2 flex min-w-0 items-center gap-3.5 xl:col-span-1">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#FFF1F2] text-[#7A1230]">
                      <Tag className="size-4" />
                    </span>
                    <div className={`min-w-0 truncate text-sm font-semibold leading-5 ${INK}`}>{c.name}</div>
                  </div>
                  <span className={`text-sm font-medium ${INK}`}>{events === undefined ? "—" : `${events.toLocaleString("en-US")} ${events === 1 ? "event" : "events"}`}</span>
                  <div className="flex items-center justify-end gap-4 text-xs font-medium">
                    {["Edit", "Delete"].map((label) => (
                      <button key={label} type="button" disabled title={BACKEND_PENDING} aria-label={`${label} ${c.name}`} className="cursor-not-allowed text-zinc-400">
                        {label}
                      </button>
                    ))}
                  </div>
                </li>
              );
            })}
            {!rows.length && (
              <li className="px-4 py-14 text-center">
                <p className={`text-sm font-medium ${INK}`}>No categories match this search</p>
                <button type="button" onClick={() => setSearch("")} className="mt-2 text-[13px] font-semibold text-brand-accent hover:underline cursor-pointer">
                  Clear filters
                </button>
              </li>
            )}
          </ul>
        </DataState>
      </section>
    </div>
  );
}

export function CategoriesView() {
  return (
    <AdminOnly>
      <Categories />
    </AdminOnly>
  );
}
