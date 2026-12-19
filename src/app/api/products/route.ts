import { NextResponse, type NextRequest } from "next/server";
import { getProducts, pageWindow, parseCatalogQuery } from "@/lib/catalog";

/** GET /api/products?cat=&q=&sort=&inStock=&page= → one page (20 items) of card data. */
export async function GET(request: NextRequest) {
  const query = parseCatalogQuery(request.nextUrl.searchParams);
  const page = await getProducts(query, pageWindow(query.page));
  return NextResponse.json(page, {
    headers: { // Data is already cached under the `catalog` tag (purged on admin writes); a CDN TTL here would serve stale prices.
    "Cache-Control": "no-store" },
  });
}
