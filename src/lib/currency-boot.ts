import type { Currency } from "@/types/store";
import { CURRENCY_COOKIE } from "@/i18n/config";

/** Inline script for <head>: applies the saved currency before hydration. */
export function currencyBootScript(fallback: Currency): string {
  return `(function(){try{var d=document.documentElement,m=document.cookie.match(/(?:^|; )${CURRENCY_COOKIE}=(USD|SYP)/),c=m?m[1]:localStorage.getItem("${CURRENCY_COOKIE}");d.setAttribute("data-currency",c==="USD"||c==="SYP"?c:"${fallback}")}catch(e){}})();`;
}
