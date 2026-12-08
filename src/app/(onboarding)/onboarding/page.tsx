"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  AlarmClock,
  Brain,
  CalendarDays,
  Check,
  ListChecks,
  MessageCircle,
  Send,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Logo } from "@/components/logo";
import { BrandPanel } from "@/components/brand-panel";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { WA_BOT_DISPLAY, waLink, waMessageLink } from "@/lib/site";
import { EVENTS, track } from "@/lib/analytics";
import { sendAssistantMessage } from "@/lib/data/assistant";
import { connectGoogle } from "@/lib/data/integrations";
import { api } from "@/lib/api/client";
import { completePendingLink } from "@/lib/data/linking";
import { useWhatsAppConnect } from "@/lib/use-whatsapp-connect";
import { setAuthed } from "@/lib/session";
import { useStore } from "@/lib/store";
import { settingsStore } from "@/lib/stores";

// Index of the Connect WhatsApp step in the wizard.
const WHATSAPP_STEP = 2;

// Internal ids stay English (working_hours maps them to ISO weekday numbers,
// Mon=1); only the labels are localized.
const channelOptions = ["WhatsApp", "Email"] as const;
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const DAY_KEYS = {
  Mon: "dayMon",
  Tue: "dayTue",
  Wed: "dayWed",
  Thu: "dayThu",
  Fri: "dayFri",
  Sat: "daySat",
  Sun: "daySun",
} as const;

/** PATCH the wizard's preferences to /users/me (working_hours drives the
 * assistant's availability math — ISO weekday numbers, Mon=1). */
function savePreferences(prefs: {
  preferredName: string;
  workDays: string[];
  workStart: string;
  workEnd: string;
}): Promise<unknown> {
  return api("/users/me", {
    method: "PATCH",
    body: {
      ...(prefs.preferredName.trim()
        ? { preferred_name: prefs.preferredName.trim() }
        : {}),
      working_hours: {
        start: prefs.workStart,
        end: prefs.workEnd,
        days: prefs.workDays.map((d) => days.indexOf(d as (typeof days)[number]) + 1),
      },
    },
  });
}

export default function OnboardingPage() {
  const router = useRouter();
  const t = useTranslations("onboarding");
  const settings = useStore(settingsStore);
  const steps = [
    t("stepWelcome"),
    t("stepPreferences"),
    t("stepWhatsApp"),
    t("stepCalendar"),
    t("stepFirst"),
  ];
  const capabilities = [
    { icon: AlarmClock, title: t("capRemindTitle"), body: t("capRemindBody") },
    { icon: ListChecks, title: t("capOrganiseTitle"), body: t("capOrganiseBody") },
    { icon: Brain, title: t("capRememberTitle"), body: t("capRememberBody") },
  ];
  const channelLabel = { WhatsApp: t("channelWhatsApp"), Email: t("channelEmail") } as const;
  const [step, setStep] = useState(0);
  const [prefs, setPrefs] = useState(() => ({
    preferredName: settingsStore.get().preferredName,
    channels: ["WhatsApp"] as string[],
    workDays: ["Mon", "Tue", "Wed", "Thu", "Fri"] as string[],
    workStart: "09:00",
    workEnd: "17:00",
  }));
  const [calendarConnected, setCalendarConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);

  // Google OAuth bounce-back: the API callback redirects to
  // /onboarding?connected=google[&error=…] when the flow started here.
  // Resume at the Calendar step, say what happened, clean the URL.
  // (Deferred callback, not the effect body — setState-in-effect idiom.)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("connected") !== "google") return;
    const tm = setTimeout(() => {
      setStep(3); // the Calendar step
      if (params.get("error")) {
        toast(t("googleFailedToast"), { tone: "error" });
      } else {
        setCalendarConnected(true); // the callback only redirects clean after the exchange
        toast(t("googleConnectedToast"));
      }
      window.history.replaceState(null, "", "/onboarding");
    }, 0);
    return () => clearTimeout(tm);
  }, [t]);

  const startCalendarConnect = () => {
    setConnecting(true);
    connectGoogle("calendar", "/onboarding").catch(() => {
      setConnecting(false);
      toast(t("googleNotConfigured"), { tone: "error" });
    });
  };
  const [tryText, setTryText] = useState(() => t("tryDefault"));
  const [trying, setTrying] = useState(false);
  const [tryReply, setTryReply] = useState<string | null>(null);

  // The first request goes to the real assistant — whatever the user typed,
  // not a canned demo line (a user caught the old hardcoded reply).
  const sendFirstRequest = () => {
    const text = tryText.trim();
    if (!text || trying) return;
    setTrying(true);
    setTryReply(null);
    track(EVENTS.firstRequestSent);
    sendAssistantMessage(text)
      .then((res) => setTryReply(res.reply))
      .catch(() => setTryReply(t("tryFailed")))
      .finally(() => setTrying(false));
  };

  // Connect WhatsApp (step 3). The link code, the poll and the expiry live in
  // useWhatsAppConnect, shared with Settings. A reminder can only reach
  // WhatsApp once the chat is linked, so this step replaced the old phone
  // OTP, which verified a number without linking anything.
  const whatsappLinked = settings.integrations.whatsapp;
  const wa = useWhatsAppConnect({
    onLinked: () => {
      track(EVENTS.whatsappLinked, { via: "onboarding" });
      toast(t("waLinkedToast"));
      // Let the success state show, then move on if they are still here.
      window.setTimeout(
        () => setStep((cur) => (cur === WHATSAPP_STEP ? cur + 1 : cur)),
        1500
      );
    },
  });

  // A visitor who came from Amiva's WhatsApp sign-up link has a token waiting
  // (stashed by /link before they had an account). Bind it first, so step 3
  // shows "connected" instead of asking them to connect again.
  const [pendingChecked, setPendingChecked] = useState(false);
  useEffect(() => {
    let alive = true;
    completePendingLink().then((linked) => {
      if (!alive) return;
      if (linked) track(EVENTS.whatsappLinked, { via: "deep-link" });
      setPendingChecked(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Mint the code as soon as the step opens, so the first thing a phone user
  // sees is one button that opens WhatsApp. A failure stops here (no retry
  // loop); the step then offers "Try again".
  // (Deferred callback, not the effect body: setState-in-effect idiom.)
  const { link: waCode, starting: waStarting, failed: waFailed, start: startWa } = wa;
  useEffect(() => {
    if (step !== WHATSAPP_STEP || !pendingChecked || whatsappLinked) return;
    if (waCode || waStarting || waFailed) return;
    const tm = setTimeout(() => {
      track(EVENTS.whatsappConnectStarted, { from: "onboarding" });
      startWa();
    }, 0);
    return () => clearTimeout(tm);
  }, [step, pendingChecked, whatsappLinked, waCode, waStarting, waFailed, startWa]);

  const next = () => setStep((s) => Math.min(s + 1, steps.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const finishToApp = () => {
    setAuthed(true);
    track(EVENTS.onboardingFinished, { step: step + 1 });
    router.push("/app/today");
  };

  const skipWhatsApp = () => {
    track(EVENTS.whatsappConnectSkipped, { from: "onboarding" });
    next();
  };

  return (
    <div className="flex min-h-screen">
      <BrandPanel />
      <main className="relative flex flex-1 flex-col items-center bg-soft px-5 py-10">
        {/* Skip onboarding entirely */}
        <button
          onClick={finishToApp}
          className="absolute right-5 top-5 cursor-pointer text-sm font-medium text-ink-muted hover:text-navy"
        >
          {t("skip")}
        </button>

        <Link href="/" className="lg:hidden" aria-label="Amiva">
          <Logo size={30} />
        </Link>

        {/* Progress dots (visited steps are clickable) */}
        <div
          className="mt-8 flex items-center gap-2"
          aria-label={t("stepLabel", { n: step + 1, total: steps.length, label: steps[step] })}
        >
          {steps.map((label, i) => (
            <button
              key={label}
              aria-label={t("goToStep", { n: i + 1, label })}
              disabled={i >= step}
              onClick={() => setStep(i)}
              className={cn(
                "h-2 rounded-full transition-all",
                i === step
                  ? "w-8 bg-indigo-900"
                  : i < step
                    ? "w-2 cursor-pointer bg-cyan-500"
                    : "w-2 bg-line",
              )}
            />
          ))}
        </div>
        {step > 0 && (
          <button
            onClick={back}
            className="mt-3 cursor-pointer text-sm font-medium text-ink-muted hover:text-navy"
          >
            {t("back")}
          </button>
        )}

        <div className="mt-6 w-full max-w-140">
          {/* 1 · Welcome */}
          {step === 0 && (
            <Card className="p-8 text-center">
              <h1 className="text-2xl font-semibold tracking-tight text-navy">
                {t("welcomeTitle")}
              </h1>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {capabilities.map((c) => (
                  <div
                    key={c.title}
                    className="rounded-xl bg-soft p-4 text-left"
                  >
                    <c.icon className="size-5 text-violet-500" aria-hidden />
                    <p className="mt-2 font-semibold text-navy">{c.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      {c.body}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-6 text-xs text-ink-muted">
                {t("privacyNote")}{" "}
                <Link
                  href="/privacy-policy"
                  target="_blank"
                  className="text-indigo-900 hover:underline"
                >
                  {t("privacyLink")}
                </Link>
              </p>
              <Button className="mt-6 w-full" size="lg" onClick={next}>
                {t("letsGo")}
              </Button>
            </Card>
          )}

          {/* 2 · Preferences */}
          {step === 1 && (
            <Card className="p-8">
              <h1 className="text-2xl font-semibold tracking-tight text-navy">
                {t("prefsTitle")}
              </h1>
              <div className="mt-6 space-y-5">
                <Field
                  label={t("callYou")}
                  value={prefs.preferredName}
                  onChange={(e) =>
                    setPrefs({ ...prefs, preferredName: e.target.value })
                  }
                />
                <div>
                  <p className="mb-2 text-sm font-medium text-navy">
                    {t("notifWhere")}
                  </p>
                  <div className="flex gap-2">
                    {channelOptions.map((c) => {
                      const on = prefs.channels.includes(c);
                      return (
                        <button
                          key={c}
                          aria-pressed={on}
                          onClick={() =>
                            setPrefs({
                              ...prefs,
                              channels: on
                                ? prefs.channels.filter((x) => x !== c)
                                : [...prefs.channels, c],
                            })
                          }
                          className={cn(
                            "cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                            on
                              ? "border-indigo-900 bg-indigo-900 text-white"
                              : "border-line bg-white text-ink-muted hover:border-indigo-300",
                          )}
                        >
                          {on && (
                            <Check
                              className="mr-1 inline size-3.5"
                              aria-hidden
                            />
                          )}
                          {channelLabel[c]}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium text-navy">
                    {t("workingDays")}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {days.map((d) => {
                      const on = prefs.workDays.includes(d);
                      const label = t(DAY_KEYS[d]);
                      return (
                        <button
                          key={d}
                          aria-pressed={on}
                          aria-label={label}
                          onClick={() =>
                            setPrefs({
                              ...prefs,
                              workDays: on
                                ? prefs.workDays.filter((x) => x !== d)
                                : [...prefs.workDays, d],
                            })
                          }
                          className={cn(
                            "size-9 cursor-pointer rounded-full text-xs font-semibold transition-colors",
                            on
                              ? "bg-indigo-900 text-white"
                              : "border border-line bg-white text-ink-muted",
                          )}
                        >
                          {label[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex gap-3">
                  <label className="flex-1 text-sm font-medium text-navy">
                    {t("start")}
                    <input
                      type="time"
                      value={prefs.workStart}
                      onChange={(e) =>
                        setPrefs({ ...prefs, workStart: e.target.value })
                      }
                      className="mt-1.5 h-11 w-full rounded-control border border-line bg-white px-3 text-[15px] font-normal"
                    />
                  </label>
                  <label className="flex-1 text-sm font-medium text-navy">
                    {t("end")}
                    <input
                      type="time"
                      value={prefs.workEnd}
                      onChange={(e) =>
                        setPrefs({ ...prefs, workEnd: e.target.value })
                      }
                      className="mt-1.5 h-11 w-full rounded-control border border-line bg-white px-3 text-[15px] font-normal"
                    />
                  </label>
                </div>
                <Button
                  className="w-full"
                  size="lg"
                  onClick={() => {
                    settingsStore.set((c) => ({
                      ...c,
                      preferredName:
                        prefs.preferredName.trim() || c.preferredName,
                    }));
                    // Persist name + working hours server-side (availability
                    // math uses them) — best-effort, the wizard moves on.
                    savePreferences(prefs).catch(() =>
                      toast(t("prefsSaveFailed"), { tone: "error" })
                    );
                    next();
                  }}
                >
                  {t("continue")}
                </Button>
              </div>
            </Card>
          )}

          {/* 3 · Connect WhatsApp (skippable; reminders go by email until then) */}
          {step === WHATSAPP_STEP && (
            <Card className="p-8">
              <span className="flex size-12 items-center justify-center rounded-[14px] bg-whatsapp-bubble/60">
                <MessageCircle className="size-6 text-whatsapp" aria-hidden />
              </span>
              <h1 className="mt-4 text-2xl font-semibold tracking-tight text-navy">
                {t("waTitle")}
              </h1>
              {whatsappLinked ? (
                <>
                  <p
                    className="mt-5 flex items-center gap-2 rounded-control bg-success/10 px-4 py-3 text-sm font-medium text-success"
                    role="status"
                  >
                    <Check className="size-4" aria-hidden /> {t("waConnected")}
                  </p>
                  <Button className="mt-5 w-full" size="lg" onClick={next}>
                    {t("continue")}
                  </Button>
                </>
              ) : (
                <>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {t("waBody")}
                  </p>
                  {wa.failed ? (
                    <div className="mt-5">
                      <p className="text-sm text-danger" role="alert">
                        {t("waFailed")}
                      </p>
                      <Button className="mt-3 w-full" size="lg" onClick={wa.start}>
                        {t("waRetry")}
                      </Button>
                    </div>
                  ) : wa.expired ? (
                    <div className="mt-5">
                      <p className="text-sm leading-relaxed text-ink-muted">
                        {t("waExpired")}
                      </p>
                      <Button
                        className="mt-3 w-full"
                        size="lg"
                        onClick={wa.start}
                        loading={wa.starting}
                      >
                        {t("waNewCode")}
                      </Button>
                    </div>
                  ) : wa.link ? (
                    <div className="mt-5">
                      {/* A computer (anything driven by a mouse): the phone is a
                          second device, so offer a QR of the same link. Keyed
                          on the pointer, not the width: a narrow desktop
                          window used to lose the QR and show only a spinner
                          (first live test, 8 Dec 2026). Hidden on touch
                          screens, where the button opens WhatsApp directly. */}
                      <div className="mb-4 hidden items-center gap-4 rounded-xl border border-line bg-soft p-4 pointer-fine:flex">
                        <QRCodeSVG
                          value={wa.link.wa_deep_link}
                          size={132}
                          marginSize={2}
                          title={t("waQrLabel")}
                          className="shrink-0 rounded-lg bg-white"
                        />
                        <p className="text-sm leading-relaxed text-ink-muted">
                          {t("waScan")}
                        </p>
                      </div>
                      <a
                        href={wa.link.wa_deep_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-umami-event="whatsapp-connect-open"
                        data-umami-event-placement="onboarding"
                        className={cn(
                          "flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-control px-5 text-sm font-semibold transition-colors",
                          "bg-indigo-900 text-white hover:bg-violet-500",
                          "pointer-fine:border pointer-fine:border-line pointer-fine:bg-white pointer-fine:text-navy pointer-fine:hover:bg-soft"
                        )}
                      >
                        <MessageCircle className="size-4" aria-hidden />
                        <span className="pointer-fine:hidden">{t("waOpen")}</span>
                        <span className="hidden pointer-fine:inline">{t("waOpenWeb")}</span>
                      </a>
                      {/* Typing it by hand: show the whole message as one
                          block, with the number to send it to. The bot also
                          accepts the code alone (inbound link_code_in), but
                          the full message is what every backend version
                          understands. */}
                      <div className="mt-4 rounded-xl border border-line p-3">
                        <p className="text-xs leading-relaxed text-ink-muted">
                          {t("waOrSend", { number: WA_BOT_DISPLAY })}
                        </p>
                        <p className="mt-2 select-all rounded-lg bg-soft px-3 py-2 text-center font-mono text-base font-semibold tracking-wide text-navy">
                          LINK {wa.link.code}
                        </p>
                      </div>
                      <p
                        className="mt-4 flex items-center gap-2 text-sm text-ink-muted"
                        role="status"
                        aria-live="polite"
                      >
                        {/* A slow pulse, not a spinner: a spinner read as
                            "the QR is still loading". */}
                        <span
                          className="size-2 shrink-0 animate-pulse rounded-full bg-cyan-500"
                          aria-hidden
                        />
                        {t("waWaiting")}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-5 text-sm text-ink-muted" role="status">
                      {t("waPreparing")}
                    </p>
                  )}
                  <div className="mt-5">
                    <button
                      onClick={skipWhatsApp}
                      className="cursor-pointer text-sm text-ink-muted hover:text-navy"
                    >
                      {t("waLater")}
                    </button>
                    <p className="mt-1.5 text-xs text-ink-muted">{t("waLaterNote")}</p>
                  </div>
                </>
              )}
            </Card>
          )}

          {/* 4 · Calendar */}
          {step === 3 && (
            <Card className="p-8">
              <span className="flex size-12 items-center justify-center rounded-[14px] bg-indigo-50">
                <CalendarDays className="size-6 text-indigo-900" aria-hidden />
              </span>
              <h1 className="mt-4 text-2xl font-semibold tracking-tight text-navy">
                {t("calendarTitle")}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {t("calendarBody")}
              </p>
              {calendarConnected ? (
                <p className="mt-5 flex items-center gap-2 rounded-control bg-success/10 px-4 py-3 text-sm font-medium text-success">
                  <Check className="size-4" aria-hidden /> {t("calendarConnected")}
                </p>
              ) : (
                <Button
                  className="mt-5 w-full"
                  size="lg"
                  loading={connecting}
                  onClick={startCalendarConnect}
                >
                  {connecting ? t("openingGoogle") : t("connectCalendar")}
                </Button>
              )}
              <div className="mt-3 flex justify-between">
                <button
                  onClick={next}
                  className="cursor-pointer text-sm text-ink-muted hover:text-navy"
                >
                  {t("skipForNow")}
                </button>
                {calendarConnected && (
                  <Button size="sm" variant="ghost" onClick={next}>
                    {t("continueArrow")}
                  </Button>
                )}
              </div>
            </Card>
          )}

          {/* 5 · First action */}
          {step === 4 && (
            <Card className="p-8">
              <h1 className="text-2xl font-semibold tracking-tight text-navy">
                {t("tryTitle")}
              </h1>
              <div className="mt-5 flex gap-2">
                <input
                  value={tryText}
                  onChange={(e) => setTryText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendFirstRequest()}
                  aria-label={t("tryLabel")}
                  className="h-11 flex-1 rounded-control border border-line bg-white px-3.5 text-[15px] text-navy"
                />
                <Button
                  onClick={sendFirstRequest}
                  loading={trying}
                  aria-label={t("send")}
                >
                  <Send className="size-4" aria-hidden />
                </Button>
              </div>
              {tryReply && (
                <div className="mt-4 rounded-xl border border-line bg-soft p-4">
                  <p className="text-sm text-navy">{tryReply}</p>
                </div>
              )}
              <div className="mt-6 rounded-xl bg-whatsapp-bubble/60 p-4">
                <p className="flex items-center gap-2 text-sm font-medium text-navy">
                  <MessageCircle
                    className="size-4 text-whatsapp"
                    aria-hidden
                  />
                  {whatsappLinked ? t("firstOnWhatsApp") : t("preferWhatsApp")}
                </p>
                {whatsappLinked ? (
                  // Linked: open the chat with a real reminder ready to send.
                  // That first reminder, not this wizard, is what activation
                  // means. No source tag in the text (it would become part of
                  // the reminder).
                  <a
                    href={waMessageLink(t("tryDefault"))}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-umami-event="cta-first-reminder-whatsapp"
                    data-umami-event-placement="onboarding"
                    className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-control bg-whatsapp px-4 text-sm font-semibold text-white hover:opacity-90"
                  >
                    {t("firstOnWhatsAppCta")}
                  </a>
                ) : (
                  <a
                    href={waLink("app")}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-umami-event="cta-start-whatsapp"
                    data-umami-event-placement="onboarding"
                    className="mt-2 inline-block text-sm font-semibold text-whatsapp hover:underline"
                  >
                    {t("openWhatsApp")}
                  </a>
                )}
              </div>
              <Button className="mt-6 w-full" size="lg" onClick={finishToApp}>
                {t("goDashboard")}
              </Button>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
