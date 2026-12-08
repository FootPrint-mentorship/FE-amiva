"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadMe } from "@/lib/data/auth";
import { createLinkCode, type LinkCode } from "@/lib/data/linking";
import { settingsStore } from "@/lib/stores";

/** How often the browser asks /users/me whether the bot has bound the chat. */
export const WA_CONNECT_POLL_MS = 4000;

/**
 * Web-initiated WhatsApp linking (backend spec §3.2 / §11.5), shared by
 * Settings and onboarding so the two can never drift apart.
 *
 * `start()` mints a short single-use code plus a wa.me deep link with the
 * message prefilled. The user sends that message; the bot binds the chat it
 * arrives from. While a code is live this hook polls /users/me until
 * `whatsapp_linked` flips, or the code's 15 minutes run out.
 *
 * State changes happen in callbacks (the interval tick, the promise
 * handlers), never in an effect body (react-hooks/set-state-in-effect).
 */
export function useWhatsAppConnect(handlers: {
  /** The bot bound the chat. The hook has already cleared the code. */
  onLinked?: () => void;
  /** The code could not be minted (network, rate limit). */
  onError?: () => void;
} = {}) {
  const [link, setLink] = useState<LinkCode | null>(null);
  const [expired, setExpired] = useState(false);
  const [starting, setStarting] = useState(false);
  const [failed, setFailed] = useState(false);

  // Latest handlers without re-subscribing the poll on every render.
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  const start = useCallback(() => {
    setExpired(false);
    setFailed(false);
    setStarting(true);
    createLinkCode()
      .then(setLink)
      .catch(() => {
        setFailed(true);
        handlersRef.current.onError?.();
      })
      .finally(() => setStarting(false));
  }, []);

  const cancel = useCallback(() => setLink(null), []);

  useEffect(() => {
    if (!link || expired) return;
    const id = window.setInterval(() => {
      if (new Date(link.expires_at).getTime() < Date.now()) {
        setExpired(true);
        return;
      }
      loadMe()
        .then(() => {
          if (settingsStore.get().integrations.whatsapp) {
            setLink(null);
            handlersRef.current.onLinked?.();
          }
        })
        .catch(() => {
          /* transient: the next tick retries */
        });
    }, WA_CONNECT_POLL_MS);
    return () => window.clearInterval(id);
  }, [link, expired]);

  return { link, expired, starting, failed, start, cancel };
}
