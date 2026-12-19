export const ORDERS_STORAGE_KEY = "crystal_orders_v1";

export interface RecentOrder {
  invoice_code: string;
  edit_token: string;
  created_at: string;
}

export function readRecentOrders(): RecentOrder[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function rememberOrder(order: RecentOrder): void {
  try {
    const rest = readRecentOrders().filter((o) => o.invoice_code !== order.invoice_code);
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify([order, ...rest].slice(0, 10)));
  } catch {}
}

export function tokenFor(code: string): string | null {
  return readRecentOrders().find((o) => o.invoice_code === code)?.edit_token ?? null;
}
