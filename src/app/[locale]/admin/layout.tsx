import type { Metadata } from "next";

export const metadata: Metadata = { title: "لوحة التحكم — عالم الكريستال", robots: { index: false, follow: false } };

/** Admin UI is Arabic-only, whatever the storefront locale cookie says. */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div dir="rtl" lang="ar" className="font-[family-name:var(--font-cairo)]">
      {children}
    </div>
  );
}
