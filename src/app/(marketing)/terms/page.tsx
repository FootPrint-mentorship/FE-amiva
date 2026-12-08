import type { Metadata } from "next";
import { LegalProse, type LegalSection } from "@/components/marketing/legal-prose";
import { COMPANY_NAME, COMPANY_RC } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that govern your use of Amiva.",
  alternates: { canonical: "/terms" },
};

const sections: LegalSection[] = [
  {
    id: "service",
    heading: "The service",
    body: [
      "Amiva is a reminder service available through WhatsApp and a web dashboard. It also helps you manage calendars and tasks, store notes and retrieve information through natural conversation.",
      "By creating an account or messaging Amiva, you agree to these terms and to our Privacy Policy.",
      `Amiva is operated by ${COMPANY_NAME} (RC ${COMPANY_RC}), a company registered in Nigeria. "We" and "us" in these terms mean that company.`,
    ],
  },
  {
    id: "accounts",
    heading: "Accounts",
    body: [
      "You must provide accurate information, be at least 16 years old, and keep your credentials secure. You are responsible for activity on your account. You may close your account at any time from the privacy centre.",
      "You can use Amiva on WhatsApp before creating an account. Your first message is your agreement to these terms. Without an account, Amiva works only in that WhatsApp chat, the number of messages a day is limited, and the reminders you set are tied to your WhatsApp number. When you create an account from the link Amiva sends you, those reminders move into it. To erase what Amiva holds for your number without creating an account, send the message “delete my data” in the chat.",
    ],
  },
  {
    id: "ai-assistant",
    heading: "AI assistant: important limitations",
    body: [
      "Amiva uses artificial intelligence to interpret your requests. AI can make mistakes: always review the confirmation Amiva shows before approving consequential actions such as cancelling meetings or deleting saved information.",
      "Amiva does not provide medical, legal, or financial advice, and does not execute financial transactions.",
      "Where Amiva retrieves information for you, it cites its sources; if it cannot find something, it says so rather than guessing. Despite this, you should verify important information independently.",
    ],
  },
  {
    id: "acceptable-use",
    heading: "Acceptable use",
    body: [
      "You may not use Amiva to break the law, infringe others' rights, send spam or unsolicited messages, attempt to access other users' data, probe or disrupt the service, or resell the service without our written consent.",
    ],
  },
  {
    id: "subscriptions",
    heading: "Subscriptions and billing",
    body: [
      "Amiva offers a free plan with usage limits and a paid Pro plan billed monthly or yearly, in Nigerian naira or in another currency where supported. Prices and the free plan's limits are shown before you subscribe.",
      "A subscription renews automatically at the end of each month or year until you cancel it. You can cancel at any time from your account settings or by writing to support@tryamiva.com; access continues to the end of the period you have paid for. Fees are non-refundable except where required by law.",
      "Payments are handled by our payment provider. We do not see or store your card details.",
      "Fair-use limits apply to unlimited features to protect service quality for everyone.",
    ],
  },
  {
    id: "third-parties",
    heading: "Third-party services",
    body: [
      "Features that use WhatsApp or Google Calendar depend on those providers' availability and terms. Connecting a provider is optional and revocable. We are not responsible for third-party service outages or changes.",
    ],
  },
  {
    id: "ip",
    heading: "Intellectual property",
    body: [
      "You own your content. You grant us the limited licence needed to store and process it in order to run the service. Amiva's software, brand and design are our property.",
    ],
  },
  {
    id: "liability",
    heading: "Disclaimers and liability",
    body: [
      "The service is provided 'as is'. To the maximum extent permitted by law, we disclaim implied warranties and our aggregate liability is limited to the amounts you paid us in the twelve months before the claim. Nothing in these terms excludes liability that cannot be excluded by law.",
    ],
  },
  {
    id: "termination",
    heading: "Suspension and termination",
    body: [
      "We may suspend or terminate accounts that violate these terms or create risk for the service or other users, with notice where practicable. You can export your data before closing your account.",
    ],
  },
  {
    id: "governing-law",
    heading: "Governing law",
    body: [
      "These terms are governed by the laws of the Federal Republic of Nigeria, without prejudice to mandatory consumer protections in your country of residence.",
      "If you have a complaint, write to support@tryamiva.com first so we can try to resolve it. Disputes that cannot be resolved that way are subject to the jurisdiction of the courts of Nigeria.",
    ],
  },
  {
    id: "contact",
    heading: "Contact",
    body: ["Questions about these terms: support@tryamiva.com."],
  },
];

export default function TermsPage() {
  return (
    <LegalProse
      title="Terms of Service"
      effectiveDate="8 December 2026"
      draft={false}
      summary={[
        "Amiva is a reminder service on WhatsApp and the web, with tasks, calendar and a personal memory alongside.",
        "You need to be at least 16 and keep your account credentials to yourself. Your WhatsApp number identifies you, so don't share access to it.",
        "Important actions (like cancelling calendar events) always ask for your confirmation first; you are responsible for what you approve.",
        "Amiva is an organiser, not a professional adviser, so don't rely on it as your only safeguard for critical matters.",
        "You can start on WhatsApp without an account. Messaging Amiva means you accept these terms, and sending “delete my data” erases what it holds for your number.",
        "Free plan today; paid plans, monthly or yearly, will have their prices and limits shown before you pay anything.",
        "You can delete your account any time from Settings, data is removed after a 14-day grace period.",
        "Questions? Message us on WhatsApp or email support@tryamiva.com.",
      ]}
      sections={sections}
    />
  );
}
