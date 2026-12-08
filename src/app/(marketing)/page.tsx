import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  AlarmClock,
  Bell,
  Brain,
  CalendarDays,
  Check,
  CheckCircle2,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { CtaPair } from "@/components/marketing/cta-pair";
import { FaqAccordion } from "@/components/marketing/faq";
import { faqs } from "@/components/marketing/faq-data";
import { IntegrationsChaos } from "@/components/marketing/integrations";
import { Reveal } from "@/components/marketing/reveal";
import { WA_LINK } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const practical = [
  {
    eyebrow: "Reminders",
    title: "Reminders that actually reach you.",
    body: "One-time and recurring reminders, delivered through the channel you choose.",
    prompt: "Send Ada the proposal",
    result: "Reminder set for 4:00 PM",
    icon: AlarmClock,
  },
  {
    eyebrow: "Calendar",
    title: "A calendar that manages itself.",
    body: "Find open times, spot conflicts and handle time zones in a single conversation.",
    prompt: "Tuesday · 3:00 PM WAT",
    result: "Meeting confirmed",
    icon: CalendarDays,
  },
  {
    eyebrow: "Tasks & lists",
    title: "Turn conversations into things that get done.",
    body: "Capture tasks, subtasks and useful checklists before they disappear from view.",
    prompt: "7 of 8 complete",
    result: "Launch checklist",
    icon: CheckCircle2,
  },
  {
    eyebrow: "Memory",
    title: "A memory that never forgets.",
    body: "Store useful details with permission and retrieve them later with a natural question.",
    prompt: "What is Kemi's shoe size?",
    result: "EU 39, saved 12 May",
    icon: Brain,
  },
  {
    eyebrow: "Intelligent search",
    title: "Ask once. Search everything you authorised.",
    body: "Find practical answers across reminders, calendar, tasks and memory without digging.",
    prompt: "Budget review is next Thursday",
    result: "Found across 3 sources",
    icon: Search,
  },
];

// Only what Amiva integrates with TODAY — logos join this list as
// integrations actually ship (client decision, 16 Aug 2026).
const toolLogos = [
  { name: "WhatsApp", src: "/logos/whatsapp.svg" },
  { name: "Google Calendar", src: "/logos/google-calendar.svg" },
];

function MiniAppCard({
  item,
  dark,
}: {
  item: (typeof practical)[number];
  dark?: boolean;
}) {
  const Icon = item.icon;
  return (
    <div
      className={`relative flex min-h-52.5 flex-col justify-between overflow-hidden rounded-[18px] border p-7 shadow-[0_20px_55px_rgba(38,28,92,0.08)] ${
        dark
          ? "border-indigo-800 bg-indigo-900 text-white"
          : "border-line-soft bg-lavender-50 text-navy"
      }`}
    >
      <div className="flex items-center justify-between">
        <Icon
          className={`size-5 ${dark ? "text-cyan-400" : "text-violet-500"}`}
          aria-hidden
        />
        <span
          className={`text-[9px] font-semibold ${dark ? "text-white/45" : "text-ink-muted"}`}
        >
          Amiva
        </span>
      </div>
      <div>
        <p className="text-sm font-semibold">{item.prompt}</p>
        <div
          className={`mt-5 h-1.5 rounded-full ${dark ? "bg-white/12" : "bg-white"}`}
        >
          <div className="h-full w-2/3 rounded-full bg-cyan-400" />
        </div>
        <p
          className={`mt-3 text-[10px] ${dark ? "text-white/55" : "text-ink-muted"}`}
        >
          {item.result}
        </p>
      </div>
    </div>
  );
}

type AppScreenshotProps = {
  /** Desktop capture, 2880px wide (1440 @2x). */
  src: string;
  /** Intrinsic pixel height of the desktop PNG. */
  height?: number;
  /** Phone capture, 1170x2532 (390x844 @3x); shown below the md breakpoint
   *  because the desktop frame shrinks to an unreadable thumbnail there. */
  mobileSrc: string;
  alt: string;
  priority?: boolean;
};

/**
 * Real screenshots of the web app (public/screens/*.png) — a desktop capture
 * in a light browser-window frame, and a phone capture in a phone-shaped
 * frame on small screens. Regenerate the PNGs whenever the app shell changes
 * so the marketing site never drifts from the product.
 */
function AppScreenshot({
  src,
  height = 1680,
  mobileSrc,
  alt,
  priority = false,
}: AppScreenshotProps) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-[18px] border border-line-soft bg-white shadow-[0_30px_90px_rgba(31,24,91,0.15)] md:block">
        <div
          aria-hidden="true"
          className="flex h-8 items-center gap-1.5 border-b border-line bg-surface px-3"
        >
          <i className="size-1.5 rounded-full bg-mist-300" />
          <i className="size-1.5 rounded-full bg-mist-300" />
          <i className="size-1.5 rounded-full bg-mist-300" />
        </div>
        <Image
          src={src}
          alt={alt}
          width={2880}
          height={height}
          priority={priority}
          sizes="(max-width: 1120px) 100vw, 1080px"
          className="block h-auto w-full"
        />
      </div>
      <div className="mx-auto w-full max-w-70 overflow-hidden rounded-[28px] border-[6px] border-navy bg-navy shadow-[0_30px_90px_rgba(31,24,91,0.2)] md:hidden">
        <Image
          src={mobileSrc}
          alt={alt}
          width={1170}
          height={2532}
          sizes="280px"
          className="block h-auto w-full rounded-[22px]"
        />
      </div>
    </>
  );
}

export default function HomePage() {
  return (
    <>
      {/* Structured data declaring the app name "Amiva" — must match the
          Google OAuth consent screen name for brand verification. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "Amiva",
            url: "https://tryamiva.com",
            applicationCategory: "ProductivityApplication",
            operatingSystem: "Web, WhatsApp",
            description:
              "Amiva is a reminder service on WhatsApp. Tell it what to remind you about and when, and it messages you on time. It also keeps your calendar, tasks, lists and memory in the same conversation, with a web dashboard.",
            offers: { "@type": "Offer", price: "0" },
            publisher: { "@type": "Organization", name: "Amiva", url: "https://tryamiva.com" },
          }),
        }}
      />
      {/* FAQPage structured data — same source as the visible accordion. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }),
        }}
      />
      {/* ── HERO SECTION ─────────────────────────── */}
      <section className="hero-water-scene relative overflow-hidden pt-10 text-center sm:pt-12">
        <div className="relative z-10 mx-auto max-w-212.5 px-5">
          <h1 className="animate-rise mx-auto mt-2 max-w-175 text-[clamp(36px,5vw,64px)] font-bold leading-[1.04] tracking-[-0.06em] text-navy">
            Reminders that reach you,{" "}
            <span className="mt-2 inline-block rounded-2xl bg-iris-600 px-4 py-1 text-white shadow-xs">
              on WhatsApp.
            </span>
          </h1>
          <p
            className="animate-rise mx-auto mt-5 max-w-135 text-[13px] leading-relaxed text-ink-soft sm:text-sm"
            style={{ animationDelay: "120ms" }}
          >
            Tell Amiva what to remind you about and when, in a normal WhatsApp
            message. It messages you when the time comes. Email and other
            channels are coming. Your calendar, tasks, lists and notes also
            live in the same chat, with a web dashboard when you want a
            bigger view.
          </p>
          <div className="animate-rise" style={{ animationDelay: "220ms" }}>
            <CtaPair className="mt-6 justify-center" />
          </div>
        </div>

        {/* Hero Visual: iPhone Mockup (iPhone Amiva_Hero.png) & Floating Cards */}
        <div className="relative mx-auto mt-6 h-97.5 max-w-295 overflow-hidden sm:h-110 md:h-120">
          {/* Subtle refracted-water U-shaped wash */}
          <div className="hero-water-wash" aria-hidden />

          {/* iPhone Image (iPhone Amiva_Hero.png) - cut/hidden behind next section */}
          <Image
            src="/brand/iPhone Amiva_Hero.png"
            alt="Amiva conversation on an iPhone"
            width={530}
            height={1126}
            priority
            sizes="(max-width: 640px) 420px, 500px"
            className="absolute -bottom-117.5 left-1/2 z-10 h-215 w-auto -translate-x-1/2 object-contain drop-shadow-[0_40px_70px_rgba(30,21,84,0.24)] sm:-bottom-133.75 sm:h-243.75 md:-bottom-145 md:h-265"
          />

          {/* LEFT FLOATING CARD */}
          <div className="group/card absolute left-[2%] top-18 z-20 hidden w-62.5 items-center gap-3 rounded-[20px] border border-line-soft bg-white p-4 shadow-[0_20px_50px_rgba(30,22,86,0.14)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_28px_65px_rgba(30,22,86,0.2)] sm:flex md:left-[5%] md:top-22 lg:left-[9%]">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lavender-50 transition-transform duration-300 group-hover/card:-rotate-6 group-hover/card:scale-110">
              <AlarmClock className="size-5 text-iris-500" aria-hidden />
            </div>
            <div className="flex-1 min-w-0 text-left">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9px] font-bold uppercase tracking-[0.08em] text-ink-soft">
                  REMINDER
                </span>
                <span className="rounded-full bg-lavender-50 px-2.5 py-0.5 text-[10px] font-semibold text-iris-500">
                  ✓ Set
                </span>
              </div>
              <p className="mt-0.5 text-xs font-bold text-navy truncate">
                Pay rent
              </p>
              <p className="text-[11px] text-ink-soft">Friday, 9:00 AM</p>
              <div className="mt-2.5 flex items-center gap-1.5 border-t border-lavender-50 pt-2 text-[10px] font-semibold text-iris-500">
                <Bell
                  className="size-3.5 transition-transform duration-300 group-hover/card:rotate-12"
                  aria-hidden
                />
                <span>WhatsApp alert ready</span>
              </div>
            </div>
          </div>

          {/* RIGHT FLOATING CARD */}
          <div className="group/card absolute right-[2%] top-35 z-20 hidden w-67 items-center gap-3 rounded-[20px] border border-line-soft bg-white p-4 shadow-[0_20px_50px_rgba(30,22,86,0.14)] transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_28px_65px_rgba(30,22,86,0.2)] sm:flex md:right-[5%] md:top-41 lg:right-[9%]">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lavender-50 transition-transform duration-300 group-hover/card:rotate-6 group-hover/card:scale-110">
              <CalendarDays className="size-5 text-iris-500" aria-hidden />
            </div>
            <div className="flex-1 min-w-0 text-left">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9px] font-bold uppercase tracking-[0.08em] text-ink-soft">
                  NEXT MEETING
                </span>
                <span className="rounded-full bg-lavender-50 px-2.5 py-0.5 text-[10px] font-semibold text-iris-500">
                  ✓ Synced
                </span>
              </div>
              <p className="mt-0.5 text-xs font-bold text-navy truncate">
                Product planning
              </p>
              <p className="text-[11px] text-ink-soft">Tuesday, 2:30 PM</p>
              <div className="mt-2.5 flex items-center gap-2 border-t border-lavender-50 pt-2 text-[10px] text-ink-soft">
                {/* Initials, not stock photos: no third-party requests on the
                    LCP path, and no implying these are real users. */}
                <div className="flex -space-x-2">
                  {[
                    ["Kemi", "bg-violet-500"],
                    ["Tunde", "bg-indigo-900"],
                    ["Amina", "bg-cyan-500 text-navy"],
                    ["David", "bg-indigo-400"],
                  ].map(([name, tone]) => (
                    <span
                      key={name}
                      title={name}
                      className={`flex size-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-semibold text-white shadow-sm transition-transform duration-200 hover:z-10 hover:-translate-y-1 hover:scale-125 ${tone}`}
                    >
                      {name[0]}
                    </span>
                  ))}
                </div>
                <span className="font-medium">4 attending</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── INTEGRATIONS STRIP (Works with the tools you already use) ─────────────────────────── */}
      <section className="relative z-20 border-y border-line/60 bg-white px-5 py-7">
        <div className="mx-auto flex max-w-270 flex-wrap items-center justify-between gap-5 text-[11px] text-ink-muted">
          <b className="text-navy text-xs font-semibold">
            Works with the tools you already use
          </b>
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            {toolLogos.map((tool) => (
              <span
                key={tool.name}
                className="flex size-10 items-center justify-center rounded-xl border border-line/70 bg-surface p-2 shadow-xs transition-transform hover:scale-105"
                title={tool.name}
              >
                <Image
                  src={tool.src}
                  alt={tool.name}
                  width={24}
                  height={24}
                  className="size-6 object-contain"
                />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES SECTION ─────────────────────────── */}
      <section id="features" className="scroll-mt-20 bg-surface px-5 py-28">
        <div className="mx-auto max-w-270">
          <Reveal>
            <div className="grid gap-10 md:grid-cols-[1.2fr_0.8fr] md:items-end">
              <h2 className="max-w-155 text-[clamp(42px,5vw,68px)] font-bold leading-[0.98] tracking-[-0.065em] text-navy">
                Never miss the things
                <br />
                you said you&apos;d do.
              </h2>
              <p className="max-w-90 text-sm leading-7 text-ink-muted">
                Set a reminder the way you&apos;d text a friend. Amiva keeps it,
                checks the details and messages you on time.
              </p>
            </div>
          </Reveal>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {[
              [
                CheckCircle2,
                "Say what you need",
                "Use natural conversation to create tasks, reminders or plans.",
              ],
              [
                Sparkles,
                "Amiva organises it",
                "What you say becomes reminders, events and tasks in the right place.",
              ],
              [
                ShieldCheck,
                "You stay in control",
                "Review important actions before anything changes or gets sent.",
              ],
            ].map(([Icon, title, body], i) => {
              const I = Icon as typeof Sparkles;
              return (
                <Reveal key={title as string} variant="scale" delay={i * 120}>
                  <div
                    className={`min-h-61.25 rounded-[18px] border p-7 ${i === 2 ? "border-indigo-800 bg-indigo-900 text-white" : "border-line-soft bg-lavender-50 text-navy"}`}
                  >
                    <I
                      className={`size-5 ${i === 2 ? "text-cyan-400" : "text-violet-500"}`}
                    />
                    <h3 className="mt-20 text-lg font-bold">
                      {title as string}
                    </h3>
                    <p
                      className={`mt-3 text-xs leading-6 ${i === 2 ? "text-white/60" : "text-ink-muted"}`}
                    >
                      {body as string}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FLOATING LOGOS SECTION (IntegrationsChaos) ─────────────────────────── */}
      <IntegrationsChaos />

      <section className="bg-white px-5 py-28">
        <Reveal>
          <div className="mx-auto grid max-w-270 items-center gap-14 rounded-[28px] bg-lavender-50 p-7 md:grid-cols-[0.75fr_1.25fr] md:p-16">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-500">
                One continuous conversation
              </p>
              <h2 className="mt-5 text-[clamp(38px,4vw,58px)] font-bold leading-none tracking-[-0.06em] text-navy">
                The conversation continues, wherever you are.
              </h2>
              <p className="mt-5 text-sm leading-7 text-ink-muted">
                Start on WhatsApp, then open the web when you need more space.
                Your context stays with you.
              </p>
              <Link
                href="/register"
                className="mt-7 inline-flex rounded-full bg-white px-5 py-3 text-xs font-semibold text-indigo-900 shadow-card"
              >
                Explore your dashboard
              </Link>
            </div>
            <AppScreenshot
              src="/screens/chat.png"
              height={1800}
              mobileSrc="/screens/chat-mobile.png"
              alt="The Amiva web app's Chat screen showing a conversation continued from WhatsApp: a rent reminder set, today's meetings summarised, a 1:1 moved to 5pm and a birthday saved to memories"
            />
          </div>
        </Reveal>
      </section>

      <section className="bg-surface px-5 py-28">
        <div className="mx-auto max-w-270">
          <Reveal>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-500">
              Reminders first, and more
            </p>
            <h2 className="mt-5 text-[clamp(44px,5vw,68px)] font-bold leading-none tracking-[-0.065em] text-navy">
              Reminders you can rely on. Plus the things around them.
            </h2>
          </Reveal>
          <div className="mt-16 divide-y divide-line">
            {practical.map((item, i) => (
              <Reveal key={item.title}>
                <div className="grid items-center gap-8 py-14 md:grid-cols-[1fr_1fr] md:gap-20">
                  <div className={i % 2 ? "md:order-2" : ""}>
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-violet-500">
                      {item.eyebrow}
                    </p>
                    <h3 className="mt-4 max-w-107.5 text-[clamp(28px,3vw,42px)] font-bold leading-[1.03] tracking-tighter text-navy">
                      {item.title}
                    </h3>
                    <p className="mt-4 max-w-97.5 text-sm leading-7 text-ink-muted">
                      {item.body}
                    </p>
                    <a
                      href={WA_LINK}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-umami-event="cta-start-whatsapp"
                      data-umami-event-placement={`feature-${item.eyebrow.toLowerCase().replace(/\s+/g, "-")}`}
                      className="mt-5 inline-flex text-xs font-semibold text-indigo-900"
                    >
                      Try on WhatsApp →
                    </a>
                  </div>
                  <div className={i % 2 ? "md:order-1" : ""}>
                    <MiniAppCard item={item} dark={i === 1 || i === 4} />
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-5 py-24">
        <Reveal>
          <div className="mx-auto grid max-w-270 gap-14 rounded-[28px] bg-indigo-900 p-8 text-white md:grid-cols-2 md:p-16">
            <div>
              <ShieldCheck className="size-6 text-cyan-400" />
              <p className="mt-12 text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-300">
                Privacy and control
              </p>
              <h2 className="mt-5 text-[clamp(40px,4vw,58px)] font-bold leading-none tracking-[-0.06em]">
                Your reminders,
                <br />
                under your control.
              </h2>
              <p className="mt-5 max-w-107.5 text-sm leading-7 text-white/60">
                Amiva only messages you about what you asked for. You decide
                what connects and approve important actions.
              </p>
              <Link
                href="/privacy-policy"
                className="mt-6 inline-flex text-xs font-semibold text-cyan-300"
              >
                Read our privacy policy →
              </Link>
            </div>
            <div className="self-center divide-y divide-white/15">
              {[
                "You approve important actions",
                "Your data is encrypted and yours to delete",
                "Everything Amiva does stays visible",
              ].map((x) => (
                <p key={x} className="flex items-center gap-3 py-6 text-sm">
                  <Check className="size-4 text-cyan-400" />
                  {x}
                </p>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      <section className="bg-surface px-5 py-28">
        <Reveal>
          <div className="mx-auto max-w-270">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-500">
              Amiva on the web
            </p>
            <h2 className="mt-5 max-w-180 text-[clamp(42px,5vw,68px)] font-bold leading-none tracking-[-0.065em] text-navy">
              Every reminder from your chats, and everything else, on the web.
            </h2>
            <div className="mt-14">
              <AppScreenshot
                src="/screens/today.png"
                mobileSrc="/screens/today-mobile.png"
                alt="The Amiva web app's Today screen: a greeting, a one-line summary of the day, and three columns for the schedule, reminders due and tasks due"
              />
            </div>
          </div>
        </Reveal>
      </section>

      <section id="pricing" className="hidden scroll-mt-20 bg-lavender-50 px-5 py-28">
        <div className="mx-auto max-w-270">
          <Reveal>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-500">
              Simple pricing
            </p>
            <h2 className="mt-5 max-w-162.5 text-[clamp(42px,5vw,64px)] font-bold leading-none tracking-[-0.06em] text-navy">
              Start free. Upgrade when you need more help.
            </h2>
          </Reveal>
          <div className="mx-auto mt-14 grid max-w-190 gap-5 md:grid-cols-2">
            {[
              {
                name: "Free",
                price: "₦0",
                per: null,
                desc: "Reminders on WhatsApp, plus the essentials.",
                items: [
                  "Reminders and tasks",
                  "Basic memory",
                  "WhatsApp conversation",
                ],
              },
              {
                name: "Pro",
                price: "₦1,500",
                per: "/mo",
                desc: "More room for a busier reminder list.",
                items: [
                  "Everything in Free",
                  "Voice-note requests",
                  "Priority support",
                ],
                popular: true,
              },
            ].map((plan, i) => (
              <Reveal
                key={plan.name}
                variant="scale"
                delay={i * 140}
                className="flex"
              >
                <div
                  className={`relative flex min-h-97.5 w-full flex-col rounded-[20px] border bg-white p-8 ${plan.popular ? "border-indigo-900 shadow-[0_25px_70px_rgba(32,24,91,0.12)]" : "border-line"}`}
                >
                  {plan.popular && (
                    <span className="absolute right-6 top-6 rounded-full bg-indigo-50 px-3 py-1 text-[9px] font-bold uppercase text-indigo-900">
                      Most popular
                    </span>
                  )}
                  <p className="text-xs font-semibold text-violet-500">
                    {plan.name}
                  </p>
                  <h3 className="mt-8 text-5xl font-bold tracking-[-0.06em] text-navy">
                    {plan.price}
                    {plan.per && (
                      <span className="text-base font-medium text-ink-muted">
                        {plan.per}
                      </span>
                    )}
                  </h3>
                  <p className="mt-3 text-xs text-ink-muted">{plan.desc}</p>
                  <ul className="mt-8 space-y-4 text-xs text-navy">
                    {plan.items.map((x) => (
                      <li key={x} className="flex gap-2">
                        <Check className="size-4 text-violet-500" />
                        {x}
                      </li>
                    ))}
                  </ul>
                  {plan.popular ? (
                    <Link
                      href="/register"
                      data-umami-event="cta-create-account"
                      data-umami-event-placement="pricing"
                      className="mt-auto flex min-h-11 items-center justify-center rounded-full bg-indigo-900 text-xs font-semibold text-white"
                    >
                      Get started
                    </Link>
                  ) : (
                    <a
                      href={WA_LINK}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-umami-event="cta-start-whatsapp"
                      data-umami-event-placement="pricing"
                      className="mt-auto flex min-h-11 items-center justify-center rounded-full bg-lavender-50 text-xs font-semibold text-indigo-900"
                    >
                      Start on WhatsApp
                    </a>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-8 text-center text-[10px] text-ink-muted">
            Fair-use limits apply. Prices shown in NGN; KES and USD available at
            checkout.
          </p>
        </div>
      </section>

      <section id="faq" className="scroll-mt-20 bg-white px-5 py-28">
        <Reveal>
          <div className="mx-auto grid max-w-270 gap-16 rounded-[28px] bg-surface p-7 md:grid-cols-[0.75fr_1.25fr] md:p-16">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-500">
                Here when you need it
              </p>
              <h2 className="mt-5 text-[clamp(40px,4vw,58px)] font-bold leading-none tracking-[-0.06em] text-navy">
                Frequently asked questions.
              </h2>
              <p className="mt-5 text-sm leading-7 text-ink-muted">
                Still have a question? We are happy to help.
              </p>
              <a
                href={WA_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 inline-flex rounded-full bg-indigo-900 px-5 py-3 text-xs font-semibold text-white"
              >
                Chat with us on WhatsApp
              </a>
              <p className="mt-4 text-xs text-ink-muted">
                Or email{" "}
                <a
                  href="mailto:support@tryamiva.com"
                  className="font-semibold text-indigo-900 hover:underline"
                >
                  support@tryamiva.com
                </a>
              </p>
            </div>
            <FaqAccordion />
          </div>
        </Reveal>
      </section>
    </>
  );
}
