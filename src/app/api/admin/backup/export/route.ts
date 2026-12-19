import { adminRoute } from "@/lib/admin-route";
import { backupFilename, buildBackup } from "@/lib/backup";

/** GET → full JSON backup (settings, categories, products, orders) as a download. */
export const GET = adminRoute(async () => {
  const backup = await buildBackup();
  return new Response(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${backupFilename()}"`,
      "Cache-Control": "no-store",
    },
  });
});

export const dynamic = "force-dynamic";
