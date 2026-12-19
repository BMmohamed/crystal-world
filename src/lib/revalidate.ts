import { revalidatePath, revalidateTag } from "next/cache";
import { CATALOG_TAG } from "./catalog";

/** Call after every admin write: purges cached catalog data and the ISR pages built from it. */
export function revalidateCatalog(slugs: string[] = []): void {
  revalidateTag(CATALOG_TAG);
  for (const slug of slugs) {
    revalidatePath(`/ar/product/${slug}`);
    revalidatePath(`/en/product/${slug}`);
  }
  revalidatePath("/[locale]", "layout");
}
