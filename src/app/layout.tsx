/**
 * The real root layout (with <html lang dir>) lives in app/[locale]/layout.tsx;
 * middleware rewrites every page URL to its locale segment.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
