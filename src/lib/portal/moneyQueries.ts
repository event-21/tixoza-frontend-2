"use client";

// Queries behind the dashboard, bookings and finance pages. Pass `enabled` for the current role, so an organizer never
// triggers a 403 on an admin route. Everything sits under one root key: any money action refreshes all of it.
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAdminOrder, getRefundAnalytics, getSettlementReport, listAdminEvents, listAdminOrders, listAdminTickets, listAdminUsers, listAdminWithdrawals, listLedgerBalances, listLedgerEntries, listPendingRefunds, listPlatformRules, type AdminLedgerParams, type AdminRow } from "@/lib/api/admin";
import type { QueryValue } from "@/lib/api/client";
import { getMonthlyTicketSales, getMyOrganizer, getOrganizerBalance, getOrganizerKpis, getOrganizerOrder, getPassbook, listAllOrganizerOrders, listMyEvents, listOrganizerOrders, listWithdrawals, type LedgerParams, type OrganizerOrderParams } from "@/lib/api/organizers";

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

/* Organizer */
export const useOrganizerKpis = (enabled: boolean) => useQuery({ queryKey: [ROOT, "kpis"], queryFn: getOrganizerKpis, enabled });
export const useMonthlySales = (enabled: boolean) => useQuery({ queryKey: [ROOT, "monthly-sales"], queryFn: getMonthlyTicketSales, enabled });
export const useOrganizerBalance = (enabled: boolean) => useQuery({ queryKey: [ROOT, "balance"], queryFn: getOrganizerBalance, enabled });
export const useMyEvents = (enabled: boolean) => useQuery({ queryKey: [ROOT, "my-events"], queryFn: listMyEvents, enabled });
export const useMyOrganizer = (enabled: boolean) => useQuery({ queryKey: [ROOT, "my-organizer"], queryFn: getMyOrganizer, enabled });
export const useRecentOrders = (enabled: boolean) => useQuery({ queryKey: [ROOT, "recent-orders"], queryFn: () => listOrganizerOrders({ page: 1 }), enabled });
export const useOrganizerOrders = (enabled: boolean, params: Omit<OrganizerOrderParams, "page"> = {}) =>
  useQuery({ queryKey: [ROOT, "organizer-orders", params], queryFn: () => listAllOrganizerOrders(params), placeholderData: keepPreviousData, enabled });
export const useOrganizerOrder = (code: string, enabled: boolean) =>
  useQuery({ queryKey: [ROOT, "organizer-order", code], queryFn: async () => (await getOrganizerOrder(code)) as AdminRow, retry: false, enabled });
export const usePassbook = (enabled: boolean, params: LedgerParams) =>
  useQuery({ queryKey: [ROOT, "passbook", params], queryFn: () => getPassbook(params), placeholderData: keepPreviousData, enabled });
export const useWithdrawals = (enabled: boolean) => useQuery({ queryKey: [ROOT, "withdrawals"], queryFn: listWithdrawals, enabled });
