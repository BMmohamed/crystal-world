import { adminRoute } from "@/lib/admin-route";
import { buildProductsCsv } from "@/lib/backup";

/** GET → products as CSV (UTF-8 with BOM, opens cleanly in Excel). */
export const GET = adminRoute(async () => {
  const csv = await buildProductsCsv();
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="crystal-products-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});

export const dynamic = "force-dynamic";
