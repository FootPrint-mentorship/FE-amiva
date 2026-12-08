"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { WA_LINK } from "@/lib/site";
import { cn } from "@/lib/cn";

/**
 * The one source of truth for the two conversion actions.
 *
 * On phones "Start on WhatsApp" is the only button: the visitor is already
 * holding the device WhatsApp lives on, and a second equal button split the
 * taps. "Create free account" stays one tap away as a plain text link. From
 * the `sm` breakpoint up both render as buttons, as before.
 */
export function CtaPair({
  className,
  invert = false,
  placement = "hero",
}: {
  className?: string;
  /** invert = on dark/indigo backgrounds */
  invert?: boolean;
  /** Where on the page this pair sits — recorded on the click event. */
  placement?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-1 sm:flex-row sm:flex-wrap sm:gap-3",
        className
      )}
    >
      <a
        href={WA_LINK}
        target="_blank"
        rel="noopener noreferrer"
        data-umami-event="cta-start-whatsapp"
        data-umami-event-placement={placement}
        className={cn(
          "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-all",
          "sm:min-h-11 sm:w-auto",
          "hover:-translate-y-px active:scale-[0.98]",
          // cn() is a plain join (no tailwind-merge): the two color sets must
          // be mutually exclusive, or stylesheet order decides and the label
          // renders white-on-white on the dark footer card.
          invert
            ? "bg-white text-indigo-900 border border-white hover:bg-white/90"
            : "bg-indigo-900 text-white hover:bg-indigo-700"
        )}
      >
        <MessageCircle className="size-5" aria-hidden />
        Start on WhatsApp
      </a>
      <Link
        href="/register"
        data-umami-event="cta-create-account"
        data-umami-event-placement={placement}
        className={cn(
          // Phones: a text link. sm and up: the secondary button.
          "inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 transition-all",
          "sm:rounded-full sm:border sm:px-5 sm:no-underline",
          invert
            ? "text-white sm:border-white/40 sm:hover:bg-white/10"
            : "text-ink sm:border-line-soft sm:bg-white sm:hover:bg-soft"
        )}
      >
        Create free account
      </Link>
    </div>
  );
}
