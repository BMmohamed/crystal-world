import Image from "next/image";
import { cn } from "@/lib/utils";

export function Logo({ src, alt, size = 40, className }: { src: string | null; alt: string; size?: number; className?: string }) {
  return (
    <span
      className={cn("relative inline-block shrink-0 overflow-hidden rounded-full bg-ink ring-1 ring-gold/40", className)}
      style={{ width: size, height: size }}
    >
      {src ? <Image src={src} alt={alt} fill sizes={`${size}px`} className="object-cover" priority /> : null}
    </span>
  );
}
