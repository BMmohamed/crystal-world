"use client";

import { useEffect } from "react";
import { StatusScreen } from "@/components/ui/StatusScreen";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <StatusScreen
      code="!"
      title={{ ar: "حدث خطأ غير متوقع", en: "Something went wrong" }}
      body={{ ar: "نعتذر عن ذلك. حاول مرة أخرى بعد لحظات.", en: "Sorry about that. Please try again in a moment." }}
      action={{ label: { ar: "إعادة المحاولة", en: "Try again" }, onClick: reset }}
    />
  );
}
