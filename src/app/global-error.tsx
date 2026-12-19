"use client";

/** Last-resort boundary (root layout failed): no providers available, so it is self-contained. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#FAF8F5", color: "#181614", fontFamily: "system-ui, sans-serif" }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 22 }}>حدث خطأ غير متوقع · Something went wrong</h1>
          <button onClick={reset} style={{ marginTop: 16, height: 44, padding: "0 24px", borderRadius: 999, border: 0, background: "#C59B5F", fontWeight: 700 }}>
            إعادة المحاولة · Try again
          </button>
        </div>
      </body>
    </html>
  );
}
