import { TopBar } from "@/components/store/TopBar";
import { CartProvider } from "@/components/cart/CartContext";
import { CartDrawer, FloatingCartPill } from "@/components/cart/CartDrawer";
import { WishlistProvider } from "@/components/store/WishlistContext";
import { QuickAddProvider } from "@/components/product/QuickAdd";
import { getStoreSettings } from "@/lib/catalog";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const settings = await getStoreSettings();
  return (
    <CartProvider>
      <WishlistProvider>
        <QuickAddProvider>
          <TopBar announcementAr={settings.announcement_ar} announcementEn={settings.announcement_en} />
          {children}
          <FloatingCartPill />
          <CartDrawer />
        </QuickAddProvider>
      </WishlistProvider>
    </CartProvider>
  );
}
