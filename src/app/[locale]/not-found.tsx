"use client";

import { StatusScreen } from "@/components/ui/StatusScreen";

export default function NotFound() {
  return (
    <StatusScreen
      code="404"
      title={{ ar: "الصفحة غير موجودة", en: "Page not found" }}
      body={{ ar: "ربما نُقلت هذه القطعة أو لم تعد متوفرة. تصفّح تشكيلتنا الحالية.", en: "This piece may have moved or is no longer available. Browse our current collection." }}
    />
  );
}
