// Reviews: writing your own (`reviews/`) and reading an event's public ones (`public/v1/reviews/`).
import { checked, reviewCreateSchema, reviewUpdateSchema } from "@/lib/validation";
import { apiFetch, apiFetchAll, seg, type PageResult } from "./client";

export interface Review {
  id: string | number;
  user?: string;
  reviewer_name?: string;
  order: string;
  event?: string;
  organizer?: string;
  rating: number;
  /** Only on older reviews: the form no longer asks for a title. */
  title?: string;
  body?: string;
  is_public?: boolean;
  created_at?: string;
  updated_at?: string;
}

/** `order` is the order's uuid, not its code. One review per paid order. */
export const createReview = (input: { order: string; rating: number; body?: string }) =>
  apiFetch<Review>("reviews/", { method: "POST", auth: "required", body: checked(reviewCreateSchema, input) });

export const listMyReviews = () => apiFetchAll<Review>("reviews/", { auth: "required" });

export const updateReview = (id: string | number, patch: { rating?: number; body?: string }) =>
  apiFetch<Review>(`reviews/${seg(id)}/`, { method: "PATCH", auth: "required", body: checked(reviewUpdateSchema, patch) });

export const listPublicReviews = (params: { event_id: string; ordering?: string; rating?: number; page?: number }) =>
  apiFetch<PageResult<Review>>("public/v1/reviews/", { query: { ...params }, revalidate: 60 });

export const getReviewKpis = (eventId: string) => apiFetch<Record<string, unknown>>(`public/v1/reviews/event/${seg(eventId)}/kpis/`, { revalidate: 60 });
