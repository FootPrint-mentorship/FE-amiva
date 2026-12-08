import { describe, it, expect, vi, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import OnboardingPage from "@/app/(onboarding)/onboarding/page";
import { settingsStore } from "@/lib/stores";
import { WA_CONNECT_POLL_MS } from "@/lib/use-whatsapp-connect";
import { db, setLinkCode } from "@/test/fake-api";
import { nav } from "@/test/setup";

/** A fresh web signup: no WhatsApp chat linked yet. */
function unlinked() {
  settingsStore.set((c) => ({
    ...c,
    integrations: { ...c.integrations, whatsapp: false },
  }));
}

/** Click through Welcome and Preferences to land on step 3. */
async function toConnectStep(user: ReturnType<typeof userEvent.setup> = userEvent.setup()) {
  render(<OnboardingPage />);
  await user.click(screen.getByRole("button", { name: /set you up/ }));
  await user.click(screen.getByRole("button", { name: "Continue" }));
  expect(screen.getByRole("heading", { name: "Connect WhatsApp" })).toBeInTheDocument();
  return user;
}

afterEach(() => {
  vi.useRealTimers();
  window.localStorage.clear();
});

describe("Onboarding wizard", () => {
  it("walks all five steps; WhatsApp connect and Google Calendar connect are skippable", async () => {
    unlinked();
    await toConnectStep();

    // 3 · Connect WhatsApp (skippable; reminders go by email until then)
    expect(
      screen.getByText("Until WhatsApp is connected, your reminders arrive by email.")
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Do this later" }));

    // 4 · Calendar (skippable)
    expect(screen.getByRole("heading", { name: "Connect Google Calendar" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Skip for now" }));

    // 5 · First action
    expect(screen.getByText("Try your first request")).toBeInTheDocument();
    // Not linked: the WhatsApp box still offers the say-hello link.
    expect(screen.getByRole("link", { name: /Open WhatsApp/ })).toBeInTheDocument();
    // The request goes through the real assistant repo (mock mode replies
    // with its canned preview line) — no more hardcoded fake confirmation.
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText(/mock data/i, undefined, { timeout: 3000 })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Go to my dashboard" }));
    expect(nav.push).toHaveBeenCalledWith("/app/today");
  });

  it("the whole onboarding can be skipped in one click", async () => {
    render(<OnboardingPage />);
    await userEvent.click(screen.getByRole("button", { name: /Skip onboarding/ }));
    expect(nav.push).toHaveBeenCalledWith("/app/today");
  });

  it("has a back button and clickable completed dots", async () => {
    render(<OnboardingPage />);
    await userEvent.click(screen.getByRole("button", { name: /set you up/ }));
    expect(screen.getByText("Your preferences")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "← Back" }));
    expect(screen.getByText(/Meet Amiva/)).toBeInTheDocument();
    // forward again, then jump back via the first dot
    await userEvent.click(screen.getByRole("button", { name: /set you up/ }));
    await userEvent.click(screen.getByRole("button", { name: /Go to step 1/ }));
    expect(screen.getByText(/Meet Amiva/)).toBeInTheDocument();
  });
});

describe("Onboarding: Connect WhatsApp step", () => {
  it("mints a code by itself and shows the deep link, the QR and the typed fallback", async () => {
    unlinked();
    await toConnectStep();

    // One link that opens WhatsApp with the message prefilled (phones show it
    // as the primary button; desktop as the secondary action under the QR).
    const open = await screen.findByRole("link", { name: /Open WhatsApp/ });
    expect(open).toHaveAttribute("href", "https://wa.me/2349058155331?text=LNK0TESTCD");
    expect(open).toHaveAttribute("target", "_blank");
    // Desktop: a QR of the same link, drawn locally as SVG.
    expect(
      screen.getByTitle("QR code that opens WhatsApp with your message ready")
    ).toBeInTheDocument();
    // Typing it by hand: the whole message as one block, the number to send
    // it to, and a line saying the word LINK is part of it.
    expect(screen.getByText("LINK LNK0TESTCD")).toBeInTheDocument();
    expect(
      screen.getByText(/at \+234 905 815 5331\. Send all of it, including the word LINK/)
    ).toBeInTheDocument();
    expect(screen.getByText(/Waiting for your WhatsApp message/)).toBeInTheDocument();
    // The phone OTP is gone from onboarding.
    expect(screen.queryByRole("button", { name: /Send code/ })).not.toBeInTheDocument();
  });

  it("flips to connected when the bot binds the chat, then moves on", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    unlinked();
    await toConnectStep(userEvent.setup({ advanceTimers: vi.advanceTimersByTime }));
    await screen.findByRole("link", { name: /Open WhatsApp/ });

    // The user sends the message; the bot links the chat server-side.
    db.user.whatsapp_linked = true;
    await act(() => vi.advanceTimersByTimeAsync(WA_CONNECT_POLL_MS + 50));
    expect(screen.getByText("WhatsApp connected")).toBeInTheDocument();
    expect(settingsStore.get().integrations.whatsapp).toBe(true);

    // The success state shows briefly, then the wizard advances by itself.
    await act(() => vi.advanceTimersByTimeAsync(1600));
    expect(screen.getByRole("heading", { name: "Connect Google Calendar" })).toBeInTheDocument();
  });

  it("an expired code offers a new one instead of waiting forever", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    unlinked();
    setLinkCode({ ttlMs: 1000 });
    const user = await toConnectStep(userEvent.setup({ advanceTimers: vi.advanceTimersByTime }));
    await screen.findByRole("link", { name: /Open WhatsApp/ });

    await act(() => vi.advanceTimersByTimeAsync(WA_CONNECT_POLL_MS + 50));
    expect(screen.getByText(/That code expired/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Open WhatsApp/ })).not.toBeInTheDocument();

    setLinkCode({ ttlMs: 10 * 60 * 1000 });
    await user.click(screen.getByRole("button", { name: "Get a new code" }));
    expect(await screen.findByRole("link", { name: /Open WhatsApp/ })).toBeInTheDocument();
  });

  it("a failed code request shows a retry, not an endless loop", async () => {
    unlinked();
    setLinkCode({ fails: true });
    await toConnectStep();
    expect(await screen.findByRole("alert")).toHaveTextContent(/Couldn't start linking/);

    setLinkCode({ fails: false });
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: /Open WhatsApp/ })).toBeInTheDocument();
  });

  it("an already linked account sees the done state and no code", async () => {
    await toConnectStep(); // seed has integrations.whatsapp: true
    expect(screen.getByText("WhatsApp connected")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Open WhatsApp/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("heading", { name: "Connect Google Calendar" })).toBeInTheDocument();
  });

  it("a link token waiting from the WhatsApp sign-up link is bound first", async () => {
    // /link stashed the token before this visitor had an account.
    unlinked();
    window.localStorage.setItem("amiva_pending_wa_link", "tok_from_whatsapp");
    await toConnectStep();
    expect(await screen.findByText("WhatsApp connected")).toBeInTheDocument();
    expect(db.user.whatsapp_linked).toBe(true);
    expect(window.localStorage.getItem("amiva_pending_wa_link")).toBeNull();
    // Nothing asked them to connect a second time.
    expect(screen.queryByRole("link", { name: /Open WhatsApp/ })).not.toBeInTheDocument();
  });

  it("once linked, the last step opens WhatsApp with a first reminder ready", async () => {
    await toConnectStep(); // linked seed
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    await userEvent.click(screen.getByRole("button", { name: "Skip for now" }));
    const first = screen.getByRole("link", { name: "Send a reminder on WhatsApp" });
    expect(first).toHaveAttribute(
      "href",
      `https://wa.me/2349058155331?text=${encodeURIComponent("Remind me to call Mum tomorrow at 6 pm")}`
    );
  });
});
