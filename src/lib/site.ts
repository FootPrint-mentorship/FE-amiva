export const WA_BOT_NUMBER =
  process.env.NEXT_PUBLIC_WA_BOT_NUMBER ?? "2349058155331";

/** The bot's number as people read and dial it, e.g. "+234 905 815 5331".
 * Shown beside the typed link code, for people who are not using the button
 * or the QR and have to find the chat themselves. */
export const WA_BOT_DISPLAY = /^234\d{10}$/.test(WA_BOT_NUMBER)
  ? `+234 ${WA_BOT_NUMBER.slice(3, 6)} ${WA_BOT_NUMBER.slice(6, 9)} ${WA_BOT_NUMBER.slice(9)}`
  : `+${WA_BOT_NUMBER}`;

export const SUPPORT_EMAIL = "support@tryamiva.com";

/** The registered company behind Amiva (CAC, incorporated 12 Nov 2026).
 * Shown in the footer and the legal pages; payment providers check for it. */
export const COMPANY_NAME = "AMIVA LIMITED";
export const COMPANY_RC = "10004783";
export const COMPANY_LINE = `${COMPANY_NAME}, RC ${COMPANY_RC}`;

/**
 * WhatsApp deep link with a pre-filled greeting. The bracketed tag at the
 * end is the acquisition SOURCE: the backend records it on first contact
 * (audit event `acquisition.first_contact`) so WhatsApp-first sign-ups can be
 * attributed per channel — something web analytics can never see. Use short
 * lowercase tags: "web" (site CTAs), "app" (inside the dashboard), and for
 * posts/ads the channel name ("ig", "x", "li", "flyer"…). The user can delete
 * the tag before sending; attribution then falls back to "direct".
 */
export function waLink(source = "web"): string {
  const tag = source.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 20);
  return `https://wa.me/${WA_BOT_NUMBER}?text=${encodeURIComponent(
    tag ? `Hi Amiva (${tag})` : "Hi Amiva"
  )}`;
}

/** Default link for the marketing site. */
export const WA_LINK = waLink("web");

/**
 * WhatsApp deep link with a whole message prefilled, for people whose chat is
 * already linked (for example "send your first reminder"). No source tag:
 * attribution only matters on first contact, and a tag here would end up
 * inside the reminder's text.
 */
export function waMessageLink(text: string): string {
  return `https://wa.me/${WA_BOT_NUMBER}?text=${encodeURIComponent(text)}`;
}
