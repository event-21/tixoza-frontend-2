"use client";

// Queries behind the admin dashboard, bookings and finance pages. `enabled` lets a caller hold a query back.
// Everything sits under one root key: any money action refreshes all of it.
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAdminDashboard, getAdminOrder, getAdminRevenueSeries, getBookingsSeries, getRefundAnalytics, getSettlementReport, listAdminEvents, listAdminOrders, listAdminTickets, listAdminUsers, listAdminWithdrawals, listLedgerBalances, listLedgerEntries, listPendingRefunds, listPlatformRules, type AdminLedgerParams, type ChartRange } from "@/lib/api/admin";
import type { QueryValue } from "@/lib/api/client";

const ROOT = "money";
type Filters = Record<string, QueryValue>;

export function useMoneyRefresh() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: [ROOT] });
}

/* Admin */
export const useAdminUsers = (enabled: boolean) => useQuery({ queryKey: [ROOT, "admin-users"], queryFn: () => listAdminUsers(), enabled });
export const useAdminEvents = (enabled: boolean) => useQuery({ queryKey: [ROOT, "admin-events"], queryFn: () => listAdminEvents(), enabled });
export const useAdminOrders = (enabled: boolean, filters: Filters = {}) =>
  useQuery({ queryKey: [ROOT, "admin-orders", filters], queryFn: () => listAdminOrders(filters), placeholderData: keepPreviousData, enabled });
export const useAdminTickets = (enabled: boolean, filters: Filters = {}) =>
  useQuery({ queryKey: [ROOT, "admin-tickets", filters], queryFn: () => listAdminTickets(filters), placeholderData: keepPreviousData, enabled });
export const useAdminOrder = (code: string, enabled: boolean) => useQuery({ queryKey: [ROOT, "admin-order", code], queryFn: () => getAdminOrder(code), retry: false, enabled });
export const useSettlement = (enabled: boolean) => useQuery({ queryKey: [ROOT, "settlement"], queryFn: getSettlementReport, enabled });
export const useRefundAnalytics = (enabled: boolean) => useQuery({ queryKey: [ROOT, "refund-analytics"], queryFn: getRefundAnalytics, enabled });
export const usePendingRefunds = (enabled: boolean, filters: Filters = {}) =>
  useQuery({ queryKey: [ROOT, "pending-refunds", filters], queryFn: () => listPendingRefunds(filters), placeholderData: keepPreviousData, enabled });
export const useAdminWithdrawals = (enabled: boolean, filters: Filters = {}) =>
  useQuery({ queryKey: [ROOT, "admin-withdrawals", filters], queryFn: () => listAdminWithdrawals(filters), placeholderData: keepPreviousData, enabled });
export const useLedgerEntries = (enabled: boolean, params: AdminLedgerParams) =>
  useQuery({ queryKey: [ROOT, "ledger", params], queryFn: () => listLedgerEntries(params), placeholderData: keepPreviousData, enabled });
export const useLedgerBalances = (enabled: boolean, accountType?: string) =>
  useQuery({ queryKey: [ROOT, "balances", accountType], queryFn: () => listLedgerBalances(accountType), placeholderData: keepPreviousData, enabled });
export const usePlatformRules = (enabled = true) => useQuery({ queryKey: [ROOT, "platform-rules"], queryFn: listPlatformRules, enabled });
export const useAdminDashboard = (enabled: boolean) => useQuery({ queryKey: [ROOT, "dashboard"], queryFn: getAdminDashboard, enabled });
/** 7d, 30d and 90d come from the server; the caller passes `enabled: false` for ranges it has to build itself. */
export const useBookingsSeries = (enabled: boolean, range: ChartRange) =>
  useQuery({ queryKey: [ROOT, "bookings-series", range], queryFn: () => getBookingsSeries(range), placeholderData: keepPreviousData, enabled });
export const useAdminRevenueSeries = (enabled: boolean, range: ChartRange) =>
  useQuery({ queryKey: [ROOT, "revenue-series", range], queryFn: () => getAdminRevenueSeries(range), placeholderData: keepPreviousData, enabled });
