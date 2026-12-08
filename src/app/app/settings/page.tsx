"use client";

import { useEffect, useState } from "react";
import {
  UserRound,
  Bell,
  Plug,
  ShieldCheck,
  Lock,
  MessageCircle,
  CalendarDays,
  Check,
  Download,
  Trash2,
  Laptop,
  Smartphone,
  History,
  ToggleLeft,
  BadgeCheck,
  MessageSquare,
  AlarmClock,
  CheckSquare,
  Brain,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { OtpInput } from "@/components/ui/otp-input";
import { PhoneField } from "@/components/ui/phone-field";
import { toast } from "@/components/ui/toast";
import { ActivityLog } from "@/components/domain/activity-log";
import { cn } from "@/lib/cn";
import { buildE164 } from "@/lib/phone";
import { useStore } from "@/lib/store";
import { settingsStore, type FeatureKey } from "@/lib/stores";
import { timezoneOptions } from "@/lib/timezones";
import {
  hydrateNotificationPrefs,
  saveFeature,
  saveNotificationPrefs,
  saveProfile,
  sendPhoneCode,
  verifyPhoneCode,
} from "@/lib/data/settings";
import {
  connectGoogle,
  hydrateIntegrations,
  revokeIntegration,
  useIntegrations,
} from "@/lib/data/integrations";
import {
  listSessions,
  revokeSession,
  requestPasswordReset,
  setPassword,
  signOut as endSession,
  type SessionRow,
} from "@/lib/data/auth";
import { unlinkWhatsApp } from "@/lib/data/linking";
import { useWhatsAppConnect } from "@/lib/use-whatsapp-connect";
import { QRCodeSVG } from "qrcode.react";
import { WA_BOT_DISPLAY } from "@/lib/site";
import { EVENTS, track } from "@/lib/analytics";
import { PasswordField } from "@/components/ui/password-field";
import { deleteAccount, privacyOverview, runExport, saveBlob, type DataCount } from "@/lib/data/privacy";
import { ApiError } from "@/lib/api/client";
import { useRouter } from "next/navigation";

const tabs = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "features", label: "Features", icon: ToggleLeft },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "integrations", label: "Integrations", icon: Plug },
  { id: "security", label: "Security", icon: Lock },
  { id: "activity", label: "Activity", icon: History },
  { id: "privacy", label: "Privacy", icon: ShieldCheck },
] as const;

type TabId = (typeof tabs)[number]["id"];

const KIND_LABEL: Record<string, string> = {
  memories: "Memories",
  reminders: "Reminders",
  tasks: "Tasks",
  messages: "Messages",
  calendar_events: "Events",
};

const notifRows = ["Reminders", "Tasks", "Daily agenda", "Product updates"] as const;
const notifChannels = ["WhatsApp", "Email", "Push"] as const;

const featureMeta: { key: FeatureKey; label: string; body: string; icon: typeof Brain }[] = [
  { key: "chat", label: "Chat", body: "Talk to Amiva from the web, not just WhatsApp.", icon: MessageSquare },
  { key: "reminders", label: "Reminders", body: "One-time and recurring reminders with delivery tracking.", icon: AlarmClock },
  { key: "calendar", label: "Calendar", body: "Google Calendar events, conflicts and free slots.", icon: CalendarDays },
  { key: "tasks", label: "Tasks", body: "Categorised tasks and checklists with subtasks.", icon: CheckSquare },
  { key: "memories", label: "Memories", body: "Your personal, searchable memory.", icon: Brain },
];

/** Placeholder shown where server truth (verified badges, connection
 * status) hasn't arrived yet — asserting "Verified"/"Not verified" from
 * store defaults flashes wrong information. */
function Pulse({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block h-3 animate-pulse rounded bg-line", className)}
    />
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      className={cn(
        "h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors",
        on ? "bg-indigo-900" : "bg-line"
      )}
    >
      <span
        className={cn(
          "block size-5 rounded-full bg-white shadow-card transition-transform",
          on && "translate-x-5"
        )}
      />
    </button>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("profile");
  const [newPassword, setNewPassword] = useState("");
  const settings = useStore(settingsStore);
  const { items: integrationRows } = useIntegrations();
  const [disconnecting, setDisconnecting] = useState<string | null>(null);
  const [verifyingPhone, setVerifyingPhone] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState("");
  // Change/add number (§11.2 as amended): collect the new number first, send
  // its OTP, and only the verify step actually changes the account's number.
  const [phoneStage, setPhoneStage] = useState<"code" | "enter">("code");
  const [newCc, setNewCc] = useState("+234");
  const [newPhone, setNewPhone] = useState("");
  const [phoneErr, setPhoneErr] = useState("");
  const [sendingPhone, setSendingPhone] = useState(false);
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [counts, setCounts] = useState<DataCount[] | null>(null);
  const [exporting, setExporting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Web-initiated WhatsApp linking: a minted code + wa.me deep link, shown in
  // a modal that polls until the bot binds the sender's number (§3.2/§11.5).
  // The code, the poll and the expiry live in useWhatsAppConnect, which
  // onboarding shares.
  const {
    link: waLink,
    expired: waExpired,
    start: startWhatsAppConnect,
    cancel: closeWhatsAppConnect,
  } = useWhatsAppConnect({
    onLinked: () => {
      track(EVENTS.whatsappLinked, { via: "settings" });
      toast("WhatsApp linked — anything you tell Amiva shows up here too.");
    },
    onError: () =>
      toast("Couldn't start linking just now. Please try again.", { tone: "error" }),
  });
  const { matrix, quietHours } = settings;

  // Google OAuth bounce-back (the API's callback redirects to
  // /app/settings?connected=google[&error=…]) — open the Integrations tab,
  // say what happened, and clean the URL so a refresh doesn't re-toast.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("connected") !== "google") return;
    // Deferred callback (not the effect body) so setState here doesn't
    // cascade renders — same idiom as the app layout's session guard.
    const t = setTimeout(() => {
      setTab("integrations");
      if (params.get("error")) {
        toast("Google connection didn't complete — nothing was changed. Please try again.", {
          tone: "error",
        });
      } else {
        toast("Google Calendar connected.");
        hydrateIntegrations().catch(() => {
          /* the row falls back to the stored flag */
        });
      }
      window.history.replaceState(null, "", "/app/settings");
    }, 0);
    return () => clearTimeout(t);
  }, []);

  // /app/settings?connect=whatsapp (e.g. from /link without a token) — open
  // the Integrations tab and start the wa.me linking flow. Same deferred
  // idiom as the Google bounce above.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("connect") !== "whatsapp") return;
    const t = setTimeout(() => {
      setTab("integrations");
      startWhatsAppConnect();
      window.history.replaceState(null, "", "/app/settings");
    }, 0);
    return () => clearTimeout(t);
  }, [startWhatsAppConnect]);

  // Security/Privacy tabs read from the server on first open.
  useEffect(() => {
    if (tab === "security" && sessions === null)
      listSessions().then(setSessions).catch(() => setSessions([]));
    if (tab === "privacy" && counts === null)
      privacyOverview().then(setCounts).catch(() => setCounts([]));
  }, [tab, sessions, counts]);

  // Real mode: the notifications matrix and integrations live on the server.
  useEffect(() => {
    hydrateNotificationPrefs().catch(() => {
      /* the store's defaults still render; saving will surface errors */
    });
    hydrateIntegrations().catch(() => {
      /* same: the cards fall back to the stored flags */
    });
  }, []);

  const saveFailed = () =>
    toast("Saving didn't go through — nothing was changed. Please try again.", {
      tone: "error",
    });

  const save = () =>
    saveProfile()
      .then(() => toast("Saved. Your preferences are up to date."))
      .catch(saveFailed);

  const savePrefs = () =>
    saveNotificationPrefs()
      .then(() => toast("Saved. Your preferences are up to date."))
      .catch(saveFailed);

  const toggleCell = (row: string, ch: string) => {
    if (!settings.hydrated) return; // channel availability unknown until /users/me
    if (ch === "Push") return; // mobile app is Release 2
    // §11.5 as amended: a linked WhatsApp IS the verified channel.
    if (ch === "WhatsApp" && !settings.integrations.whatsapp) return;
    if (ch === "Email" && !settings.emailVerified) return;
    settingsStore.set((c) => ({
      ...c,
      matrix: {
        ...c.matrix,
        [row]: c.matrix[row].includes(ch)
          ? c.matrix[row].filter((x) => x !== ch)
          : [...c.matrix[row], ch],
      },
    }));
  };

  const startPhoneVerify = () => {
    setPhoneStage("code");
    setVerifyingPhone(true);
    sendPhoneCode().catch(() => {
      setVerifyingPhone(false);
      toast("Couldn't send the code just now. Please try again.", { tone: "error" });
    });
  };

  const startPhoneChange = () => {
    setPhoneStage("enter");
    setNewPhone("");
    setPhoneErr("");
    setPhoneOtp("");
    setVerifyingPhone(true);
  };

  const sendNewNumberCode = () => {
    const digits = newPhone.replace(/[\s()-]/g, "");
    if (digits.length < 7) {
      setPhoneErr("Enter the full number.");
      return;
    }
    setPhoneErr("");
    setSendingPhone(true);
    sendPhoneCode(buildE164(newCc, digits))
      .then(() => setPhoneStage("code"))
      .catch((err) =>
        setPhoneErr(
          err instanceof ApiError && err.code === "CONFLICT"
            ? "An account with this phone number already exists."
            : err instanceof ApiError && err.status === 422
              ? err.message
              : "Couldn't send the code just now. Please try again."
        )
      )
      .finally(() => setSendingPhone(false));
  };

  const onPhoneOtp = (code: string) => {
    setPhoneOtp(code);
    if (code.length === 6) {
      verifyPhoneCode(code)
        .then(() => {
          setVerifyingPhone(false);
          setPhoneOtp("");
          toast("Phone verified. WhatsApp delivery is live.");
        })
        .catch(() => {
          setPhoneOtp("");
          toast("That code didn't match. Please try again.", { tone: "error" });
        });
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-[28px] font-semibold tracking-tight text-navy">Settings</h1>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-pressed={tab === t.id}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
              tab === t.id
                ? "bg-indigo-900 text-white"
                : "border border-line bg-white text-ink-muted hover:border-indigo-300"
            )}
          >
            <t.icon className="size-4" aria-hidden />
            {t.label}
          </button>
        ))}
      </div>

      {/* Profile */}
      {tab === "profile" && (
        <Card className="max-w-140 space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Full name"
              value={settings.fullName}
              onChange={(e) => settingsStore.set((c) => ({ ...c, fullName: e.target.value }))}
            />
            <Field
              label="Preferred name"
              value={settings.preferredName}
              onChange={(e) => settingsStore.set((c) => ({ ...c, preferredName: e.target.value }))}
              hint="What Amiva calls you"
            />
          </div>
          <div>
            <Field label="Email" value={settings.email} disabled onChange={() => {}} />
            <p className="mt-1 flex items-center gap-1.5 text-xs">
              {!settings.hydrated ? (
                <Pulse className="w-16" />
              ) : settings.emailVerified ? (
                <span className="flex items-center gap-1 font-medium text-success">
                  <BadgeCheck className="size-3.5" aria-hidden /> Verified
                </span>
              ) : (
                <span className="text-warning-ink">Not verified — check your inbox for the code.</span>
              )}
            </p>
          </div>
          <div>
            <Field label="Phone" value={settings.phone} disabled onChange={() => {}} />
            <p className="mt-1 flex items-center gap-2 text-xs">
              {!settings.hydrated ? (
                <Pulse className="w-24" />
              ) : settings.phoneVerified ? (
                <span className="flex items-center gap-1 font-medium text-success">
                  <BadgeCheck className="size-3.5" aria-hidden /> Verified
                </span>
              ) : (
                <>
                  <span className="text-warning-ink">
                    {settings.integrations.whatsapp
                      ? "Not verified."
                      : "Not verified, link WhatsApp to get reminders there."}
                  </span>
                  {settings.phone && (
                    <button
                      onClick={startPhoneVerify}
                      className="cursor-pointer font-medium text-indigo-900 hover:underline"
                    >
                      Verify now
                    </button>
                  )}
                </>
              )}
              {settings.hydrated && (
                <button
                  onClick={startPhoneChange}
                  className="cursor-pointer font-medium text-indigo-900 hover:underline"
                >
                  {settings.phone ? "Change number" : "Add a number"}
                </button>
              )}
            </p>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-navy">Timezone</p>
            <Select
              label="Timezone"
              value={settings.timezone}
              onChange={(timezone) => settingsStore.set((c) => ({ ...c, timezone }))}
              options={timezoneOptions()}
              searchable
            />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-navy">Chat language</p>
            <Select
              label="Chat language"
              value={settings.language}
              onChange={(language) => settingsStore.set((c) => ({ ...c, language }))}
              options={[
                { value: "", label: "English (default)" },
                { value: "fr", label: "Français", hint: "French" },
                { value: "sw", label: "Kiswahili", hint: "Swahili" },
                { value: "ar", label: "العربية", hint: "Arabic" },
                { value: "pcm", label: "Naija Pidgin", hint: "Nigerian Pidgin" },
                { value: "it", label: "Italiano", hint: "Italian" },
                { value: "es", label: "Español", hint: "Spanish" },
                { value: "pt", label: "Português", hint: "Portuguese" },
                { value: "tr", label: "Türkçe", hint: "Turkish" },
              ]}
            />
            <p className="mt-1 text-xs text-ink-muted">
              The language Amiva replies in on WhatsApp. Amiva understands you in
              most languages either way; a language you pick here applies as soon
              as it launches.
            </p>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-navy">Appearance</p>
            <div className="flex w-fit gap-1 rounded-xl bg-indigo-50 p-1">
              {(["system", "light", "dark"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => settingsStore.set((c) => ({ ...c, theme: t }))}
                  aria-pressed={settings.theme === t}
                  className={cn(
                    "cursor-pointer rounded-[9px] px-4 py-1.5 text-sm font-medium capitalize transition-colors",
                    settings.theme === t
                      ? "bg-white text-indigo-900 shadow-card"
                      : "text-ink-muted hover:text-navy"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-ink-muted">System follows your device setting.</p>
          </div>
          <Button onClick={save}>Save changes</Button>
        </Card>
      )}

      {/* Features */}
      {tab === "features" && (
        <Card className="max-w-160 p-6">
          <p className="mb-4 text-sm text-ink-muted">
            Switch off what you don&apos;t use. Disabled features leave the sidebar
            and Amiva stops offering them; nothing is deleted.
          </p>
          <div className="divide-y divide-line">
            {featureMeta.map((f) => (
              <div key={f.key} className="flex items-center gap-4 py-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50">
                  <f.icon className="size-5 text-indigo-900" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-navy">{f.label}</p>
                  <p className="text-xs text-ink-muted">{f.body}</p>
                </div>
                <Toggle
                  on={settings.features[f.key]}
                  label={`${f.label} feature`}
                  onChange={() => {
                    const turningOff = settings.features[f.key];
                    settingsStore.set((c) => ({
                      ...c,
                      features: { ...c.features, [f.key]: !c.features[f.key] },
                    }));
                    saveFeature(f.key, !turningOff)
                      .then(() =>
                        toast(
                          turningOff
                            ? `${f.label} switched off. Turn it back on any time.`
                            : `${f.label} switched on.`,
                          { tone: "info" }
                        )
                      )
                      .catch(() => {
                        // server said no — put the flag back
                        settingsStore.set((c) => ({
                          ...c,
                          features: { ...c.features, [f.key]: turningOff },
                        }));
                        saveFailed();
                      });
                  }}
                />
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Notifications */}
      {tab === "notifications" && (
        <Card className="max-w-160 p-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-ink-muted">
                <th className="pb-3 font-semibold">Notify me about</th>
                {notifChannels.map((c) => (
                  <th key={c} className="pb-3 text-center font-semibold">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {notifRows.map((row) => (
                <tr key={row} className="border-t border-line">
                  <td className="py-3 font-medium text-navy">{row}</td>
                  {notifChannels.map((ch) => {
                    const on = matrix[row].includes(ch);
                    const unverified =
                      settings.hydrated &&
                      ((ch === "WhatsApp" && !settings.integrations.whatsapp) ||
                        (ch === "Email" && !settings.emailVerified));
                    const disabled = ch === "Push" || unverified || !settings.hydrated;
                    return (
                      <td key={ch} className="py-3 text-center">
                        <button
                          aria-label={`${row} via ${ch}: ${on ? "on" : "off"}`}
                          disabled={disabled}
                          title={
                            ch === "Push"
                              ? "Mobile app coming soon"
                              : unverified
                              ? ch === "WhatsApp"
                                ? "Link WhatsApp to enable"
                                : "Verify your email to enable"
                              : undefined
                          }
                          onClick={() => toggleCell(row, ch)}
                          className={cn(
                            "inline-flex size-6 items-center justify-center rounded-md border-2 transition-colors",
                            disabled
                              ? "cursor-not-allowed border-line bg-soft"
                              : on
                              ? "cursor-pointer border-indigo-900 bg-indigo-900 text-white"
                              : "cursor-pointer border-indigo-200 hover:border-indigo-900"
                          )}
                        >
                          {on && !disabled && <Check className="size-4" aria-hidden />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-ink-muted">
            Amiva never sends to a channel you haven&apos;t verified.
          </p>

          <div className="mt-6 border-t border-line pt-5">
            <label className="flex cursor-pointer items-center justify-between">
              <span>
                <span className="block text-sm font-medium text-navy">Quiet hours</span>
                <span className="text-xs text-ink-muted">22:00 – 07:00 · urgent reminders still come through</span>
              </span>
              <Toggle
                on={quietHours}
                label="Quiet hours"
                onChange={() => settingsStore.set((c) => ({ ...c, quietHours: !c.quietHours }))}
              />
            </label>
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <div className="flex items-center justify-between">
              <span>
                <span className="block text-sm font-medium text-navy">Daily agenda summary</span>
                <span className="text-xs text-ink-muted">
                  Your day (events, reminders and due tasks) sent each morning
                </span>
              </span>
              <Toggle
                on={settings.dailyAgendaEnabled}
                label="Daily agenda summary"
                onChange={() =>
                  settingsStore.set((c) => ({ ...c, dailyAgendaEnabled: !c.dailyAgendaEnabled }))
                }
              />
            </div>
            {settings.dailyAgendaEnabled && (
              <label className="mt-3 flex items-center gap-3 text-sm text-ink-muted">
                Send it at
                <input
                  type="time"
                  aria-label="Daily agenda time"
                  value={settings.dailyAgendaTime}
                  onChange={(e) =>
                    settingsStore.set((c) => ({ ...c, dailyAgendaTime: e.target.value }))
                  }
                  className="h-10 rounded-control border border-line bg-white px-3 tabular-nums text-navy"
                />
                <span className="text-xs">({settings.timezone})</span>
              </label>
            )}
          </div>
          <Button className="mt-6" onClick={savePrefs}>Save preferences</Button>
        </Card>
      )}

      {/* Integrations */}
      {tab === "integrations" && (
        <div className="max-w-160 space-y-3">
          {(
            [
              {
                key: "whatsapp" as const,
                icon: MessageCircle,
                name: "WhatsApp",
                // The account's own phone — the wa_id itself can be a privacy
                // JID (…@lid), so the number on file is the honest display.
                detail: settings.phone || "Connected",
                offDetail: "Link the number you chat from",
                disconnectLabel: "Unlink",
              },
              {
                key: "calendar" as const,
                icon: CalendarDays,
                name: "Google Calendar",
                detail: "Connected",
                offDetail: "Events, conflict checks and agenda summaries",
                disconnectLabel: "Disconnect",
              },
            ]
          ).map((i) => {
            const on = settings.integrations[i.key];
            const row =
              i.key === "whatsapp"
                ? null
                : integrationRows.find(
                    (r) => r.status === "connected" && r.scopes.includes(i.key)
                  );
            const detail = row ? `${row.account_email} · connected` : i.detail;
            const connect = () => {
              if (i.key === "whatsapp") {
                startWhatsAppConnect(); // wa.me deep link + poll, no dead end
                return;
              }
              connectGoogle(i.key).catch((err) =>
                toast(
                  err instanceof ApiError && err.code === "PROVIDER_ERROR"
                    ? "Google connections aren't configured on this server yet — nothing was changed."
                    : "That didn't go through — nothing was changed.",
                  { tone: "error" }
                )
              );
            };
            return (
              <Card key={i.name} className="flex items-center gap-4 p-5">
                <span className="flex size-11 items-center justify-center rounded-xl bg-indigo-50">
                  <i.icon className="size-5 text-indigo-900" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-semibold text-navy">
                    {i.name}
                    {settings.hydrated && on && <Chip tone="success">Connected</Chip>}
                  </p>
                  {!settings.hydrated ? (
                    <Pulse className="mt-1 w-40" />
                  ) : (
                    <p className="text-sm text-ink-muted">{on ? detail : i.offDetail}</p>
                  )}
                </div>
                {!settings.hydrated ? (
                  <Pulse className="h-8 w-20 rounded-control" />
                ) : on ? (
                  <Button variant="ghost" size="sm" onClick={() => setDisconnecting(i.key)}>
                    {i.disconnectLabel}
                  </Button>
                ) : (
                  <Button size="sm" onClick={connect}>
                    Connect
                  </Button>
                )}
              </Card>
            );
          })}
          <p className="text-xs text-ink-muted">
            Disconnecting revokes Amiva&apos;s access immediately. Features that depend on the integration stop working until you reconnect.
          </p>

          {waLink && (
            <Modal label="Connect WhatsApp" onClose={closeWhatsAppConnect} panelClassName="w-full max-w-110">
              <Card className="p-6">
                <h2 className="text-lg font-semibold text-navy">Connect WhatsApp</h2>
                {waExpired ? (
                  <>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      That code expired before Amiva heard from you. Get a fresh
                      one and try again — it only takes a moment.
                    </p>
                    <div className="mt-5 flex justify-end gap-2">
                      <Button variant="ghost" onClick={closeWhatsAppConnect}>
                        Not now
                      </Button>
                      <Button onClick={startWhatsAppConnect}>Get a new code</Button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      Send Amiva one message on WhatsApp so it knows which chat
                      is yours. Amiva links the number you send it from.
                    </p>
                    {/* Same rule as onboarding: the QR shows on anything
                        driven by a mouse, whatever the window width. */}
                    <div className="mt-4 hidden items-center gap-4 rounded-xl border border-line bg-soft p-4 pointer-fine:flex">
                      <QRCodeSVG
                        value={waLink.wa_deep_link}
                        size={116}
                        marginSize={2}
                        title="QR code that opens WhatsApp with your message ready"
                        className="shrink-0 rounded-lg bg-white"
                      />
                      <p className="text-sm leading-relaxed text-ink-muted">
                        Scan this with your phone&apos;s camera. WhatsApp opens
                        with the message ready, and you tap send.
                      </p>
                    </div>
                    <a
                      href={waLink.wa_deep_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "mt-4 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-control px-5 text-sm font-semibold transition-colors",
                        "bg-indigo-900 text-white hover:bg-violet-500",
                        "pointer-fine:border pointer-fine:border-line pointer-fine:bg-white pointer-fine:text-navy pointer-fine:hover:bg-soft"
                      )}
                    >
                      <MessageCircle className="size-4" aria-hidden />
                      <span className="pointer-fine:hidden">Open WhatsApp</span>
                      <span className="hidden pointer-fine:inline">
                        Open WhatsApp on this computer
                      </span>
                    </a>
                    {/* The bot also accepts the code alone (inbound
                        link_code_in); the full message is what every backend
                        version understands. */}
                    <div className="mt-4 rounded-xl border border-line p-3">
                      <p className="text-xs leading-relaxed text-ink-muted">
                        Or type this message to Amiva on WhatsApp at{" "}
                        {WA_BOT_DISPLAY}. Send all of it, including the word
                        LINK:
                      </p>
                      <p className="mt-2 select-all rounded-lg bg-soft px-3 py-2 text-center font-mono text-base font-semibold tracking-wide text-navy">
                        LINK {waLink.code}
                      </p>
                    </div>
                    <p
                      className="mt-4 flex items-center gap-2 text-sm text-ink-muted"
                      role="status"
                      aria-live="polite"
                    >
                      <span
                        className="size-2 shrink-0 animate-pulse rounded-full bg-cyan-500"
                        aria-hidden
                      />
                      Waiting for your WhatsApp message. This updates by itself
                      when it arrives.
                    </p>
                  </>
                )}
              </Card>
            </Modal>
          )}

          {disconnecting && (
            <Modal label="Confirm disconnect" onClose={() => setDisconnecting(null)} panelClassName="w-full max-w-110">
              <Card className="p-6">
                <h2 className="text-lg font-semibold text-navy">
                  Disconnect {disconnecting === "whatsapp" ? "WhatsApp" : "Google Calendar"}?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {disconnecting === "whatsapp"
                    ? "Amiva stops replying on WhatsApp until you link a number again."
                    : "Calendar features stop working and Amiva loses access to your events immediately."}
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setDisconnecting(null)}>
                    Keep it connected
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => {
                      const key = disconnecting as "whatsapp" | "calendar";
                      setDisconnecting(null);
                      if (key === "whatsapp") {
                        // Real server-side unlink — flipping only the local
                        // flag left the bot linked (found 24 Aug 2026).
                        unlinkWhatsApp()
                          .then(() => toast("Unlinked. Amiva no longer replies on WhatsApp.", { tone: "info" }))
                          .catch(() =>
                            toast("That didn't go through — the link was not changed.", { tone: "error" })
                          );
                        return;
                      }
                      revokeIntegration(key)
                        .then(() => toast("Disconnected. Access was revoked.", { tone: "info" }))
                        .catch(() =>
                          toast("That didn't go through — access was not changed.", { tone: "error" })
                        );
                    }}
                  >
                    Disconnect
                  </Button>
                </div>
              </Card>
            </Modal>
          )}
        </div>
      )}

      {/* Security */}
      {tab === "security" && (
        <div className="max-w-160 space-y-4">
          <Card className="p-6">
            <p className="font-semibold text-navy">Password</p>
            {settings.hydrated && !settings.hasPassword ? (
              // §11.4: Google-only accounts have no password — the reset
              // flow skips them, so offer to SET one (authenticated, no
              // email round-trip) instead of a dead "change" button.
              <>
                <p className="mt-1 text-sm text-ink-muted">
                  You sign in with Google. Set a password to also log in with
                  your email.
                </p>
                <div className="mt-3 flex max-w-90 items-end gap-2">
                  <PasswordField
                    label="New password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={newPassword.length < 8}
                    onClick={() =>
                      setPassword(newPassword)
                        .then(() => {
                          setNewPassword("");
                          toast("Password set — you can now log in with email too.");
                        })
                        .catch(saveFailed)
                    }
                  >
                    Set password
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-1 text-sm text-ink-muted">
                  We&apos;ll email you a secure link to set a new password.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-3"
                  onClick={() =>
                    requestPasswordReset(settings.email)
                      .then(() => toast("Password reset link sent to your email."))
                      .catch(saveFailed)
                  }
                >
                  Change password
                </Button>
              </>
            )}
          </Card>
          <Card className="p-6">
            <p className="mb-3 font-semibold text-navy">Active sessions</p>
            {sessions === null ? (
              <p className="text-sm text-ink-muted">Loading sessions…</p>
            ) : sessions.length === 0 ? (
              <p className="text-sm text-ink-muted">Couldn&apos;t load your sessions.</p>
            ) : (
              <div className="space-y-3">
                {sessions.map((s) => {
                  const mobile = /mobile|iphone|android/i.test(s.user_agent ?? "");
                  const Icon = mobile ? Smartphone : Laptop;
                  const label =
                    s.device_label ??
                    (s.user_agent ? s.user_agent.split(" ")[0].split("/")[0] : "Unknown device");
                  const meta = s.current
                    ? "This device · active now"
                    : `Last active ${new Date(s.last_used_at ?? s.created_at).toLocaleString()}`;
                  return (
                    <div key={s.id} className="flex items-center gap-3">
                      <Icon className="size-4.5 text-ink-muted" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-navy">
                          {label}
                          {s.ip ? <span className="font-normal text-ink-muted"> · {s.ip}</span> : null}
                        </p>
                        <p className="text-xs text-ink-muted">{meta}</p>
                      </div>
                      {!s.current && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            revokeSession(s.id)
                              .then(() => {
                                setSessions((cur) => (cur ?? []).filter((r) => r.id !== s.id));
                                toast("Signed out on that device.");
                              })
                              .catch(saveFailed)
                          }
                        >
                          Sign out
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Activity (moved here from the sidebar) */}
      {tab === "activity" && <ActivityLog />}

      {/* Privacy */}
      {tab === "privacy" && (
        <div className="max-w-160 space-y-4">
          <Card className="p-6">
            <p className="font-semibold text-navy">Your data</p>
            {counts === null ? (
              <p className="mt-3 text-sm text-ink-muted">Counting your data…</p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {counts.map(({ kind, count }) => (
                  <div key={kind} className="rounded-xl bg-soft p-3 text-center">
                    <p className="text-xl font-bold tabular-nums text-navy">{count}</p>
                    <p className="text-xs text-ink-muted">{KIND_LABEL[kind] ?? kind}</p>
                  </div>
                ))}
              </div>
            )}
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              loading={exporting}
              onClick={() => {
                setExporting(true);
                runExport()
                  .then((blob) => {
                    saveBlob(blob, "amiva-export.json");
                    toast("Your export has downloaded.");
                  })
                  .catch(saveFailed)
                  .finally(() => setExporting(false));
              }}
            >
              <Download className="size-4" aria-hidden />
              Export all my data
            </Button>
            <p className="mt-2 text-xs text-ink-muted">
              A complete JSON export of everything Amiva stores about you.
            </p>
          </Card>
          <Card className="border-danger/30 p-6">
            <p className="font-semibold text-danger">Danger zone</p>
            <p className="mt-1 text-sm text-ink-muted">
              Deleting your account revokes all provider access immediately and
              permanently removes your data after a 14-day grace period.
            </p>
            <Button variant="danger" size="sm" className="mt-4" onClick={() => setConfirmingDelete(true)}>
              <Trash2 className="size-4" aria-hidden />
              Delete my account
            </Button>
          </Card>

          {confirmingDelete && (
            <Modal
              label="Confirm account deletion"
              onClose={() => !deleting && setConfirmingDelete(false)}
              panelClassName="w-full max-w-110"
            >
              <Card className="p-6">
                <h2 className="text-lg font-semibold text-navy">Delete your account?</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  You&apos;ll be signed out everywhere right away. Your data is kept for a
                  14-day grace period — email support@tryamiva.com within that window to undo — and
                  is permanently deleted after it.
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setConfirmingDelete(false)} disabled={deleting}>
                    Keep my account
                  </Button>
                  <Button
                    variant="danger"
                    loading={deleting}
                    onClick={() => {
                      setDeleting(true);
                      deleteAccount()
                        .then((when) => {
                          toast(`Deletion scheduled for ${new Date(when).toLocaleDateString()}.`);
                          return endSession();
                        })
                        .then(() => router.replace("/login"))
                        .catch(() => {
                          setDeleting(false);
                          saveFailed();
                        });
                    }}
                  >
                    Delete my account
                  </Button>
                </div>
              </Card>
            </Modal>
          )}
        </div>
      )}

      {/* Phone verification modal */}
      {verifyingPhone && (
        <Modal label="Verify phone" onClose={() => setVerifyingPhone(false)} panelClassName="w-full max-w-110">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-navy">
              {phoneStage === "enter"
                ? settings.phone
                  ? "Change your number"
                  : "Add your number"
                : "Verify your phone"}
            </h2>
            {phoneStage === "enter" ? (
              <>
                <p className="mt-2 text-sm text-ink-muted">
                  We&apos;ll send a 6-digit code to the new number on WhatsApp.
                  Your current number stays until the new one is verified.
                </p>
                <div className="mt-4">
                  <PhoneField
                    cc={newCc}
                    phone={newPhone}
                    onCcChange={setNewCc}
                    onPhoneChange={setNewPhone}
                    error={phoneErr}
                  />
                </div>
                <Button className="mt-4 w-full" loading={sendingPhone} onClick={sendNewNumberCode}>
                  Send code
                </Button>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-ink-muted">
                  We sent a 6-digit code to your WhatsApp number — nowhere else.
                </p>
                <div className="mt-4">
                  <OtpInput value={phoneOtp} onChange={onPhoneOtp} label="Phone code" />
                </div>
              </>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="mt-4"
              onClick={() => setVerifyingPhone(false)}
            >
              Cancel
            </Button>
          </Card>
        </Modal>
      )}
    </div>
  );
}
