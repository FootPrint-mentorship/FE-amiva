import type { Metadata } from "next";
import { LegalProse, type LegalSection } from "@/components/marketing/legal-prose";
import { COMPANY_NAME, COMPANY_RC } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Amiva collects, uses, protects and deletes your data.",
  alternates: { canonical: "/privacy-policy" },
};

const sections: LegalSection[] = [
  {
    id: "who-we-are",
    heading: "Who we are",
    body: [
      "Amiva is a reminder service that also helps you manage calendars, tasks and personal notes through WhatsApp and a web dashboard. This policy explains what data we collect, why, how it is protected, and the controls you have over it.",
      "This policy applies to the Amiva WhatsApp assistant, the web application, and any Amiva mobile applications.",
      `Amiva is operated by ${COMPANY_NAME} (RC ${COMPANY_RC}), a company registered in Nigeria, which is responsible for your data under this policy.`,
    ],
  },
  {
    id: "data-we-collect",
    heading: "Data we collect",
    body: [
      "Account data: your name, email address, phone number, timezone and preferences, collected when you create an account.",
      "If you use Amiva on WhatsApp without an account: your WhatsApp number, the name shown on your WhatsApp profile, a time zone estimated from your number's country code, and the messages and reminders you send. No email address or password is collected until you create an account.",
      "Content you give Amiva: messages you send to the assistant, reminders, tasks, lists, and information you explicitly ask Amiva to remember (memories). Voice notes are transcribed to text to fulfil your request.",
      "Connected provider data: if you connect Google Calendar, we access only the data covered by the permissions you grant, and only to deliver the features you use. You can disconnect a provider at any time, which immediately revokes our access.",
      "Usage and device data: technical logs (with personal content masked) used for security, reliability and support.",
    ],
  },
  {
    id: "how-we-use-data",
    heading: "How we use your data",
    body: [
      "We process your data solely to provide Amiva's features: interpreting your requests, executing the actions you approve, delivering notifications on the channels you choose, and retrieving information you ask for.",
      "We do not sell your personal data. We do not use your content, including your calendar and memories, to train AI models.",
      "Consequential actions (cancelling meetings, deleting data, sharing information) always require your explicit approval before execution, and every such action is recorded in an activity log you can review.",
    ],
  },
  {
    id: "google-limited-use",
    heading: "Google API Services: Limited Use disclosure",
    body: [
      "Amiva's use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including its Limited Use requirements.",
      "Specifically: Google user data is used only to provide user-facing features you request; it is not transferred to third parties except as necessary to provide those features, to comply with law, or as part of a merger or acquisition with prior notice; it is not used for advertising; and humans do not read it except with your explicit consent, for security purposes, to comply with law, or when the data is aggregated and anonymised.",
      "Google user data — whether raw, aggregated, anonymised or derived — is never used to create, train or improve any machine-learning or artificial-intelligence models, whether ours or anyone else's. When fulfilling a request involves an AI service provider, the relevant data is processed transiently through that provider's API solely to produce the response or action you asked for, under terms that prohibit the provider from using it to train their models.",
    ],
  },
  {
    id: "whatsapp",
    heading: "WhatsApp processing",
    body: [
      "Conversations with Amiva take place on WhatsApp, a messaging service operated by Meta. Meta handles the delivery of messages under its own terms and privacy policy. We process the content of your conversation with Amiva solely to provide the service.",
    ],
  },
  {
    id: "storage-security",
    heading: "Storage and security",
    body: [
      "All data is encrypted in transit (TLS 1.2+) and at rest (AES-256). Your data is hosted with our infrastructure providers in the European Union. Provider access tokens are stored in an encrypted vault. Access to production systems is restricted, logged and audited.",
      "Personal content and identifiers are masked in operational logs.",
    ],
  },
  {
    id: "retention-deletion",
    heading: "Retention and deletion",
    body: [
      "Your data is retained while your account is active. You can edit or permanently delete individual memories, reminders, tasks and lists at any time from the dashboard.",
      "You can delete your entire account from the privacy centre. Deletion deactivates your account immediately, revokes all connected provider tokens, and permanently removes your data from active systems within 14 days and from backups according to our backup rotation policy.",
      "If you use Amiva on WhatsApp without an account, what it holds for your number is kept until you erase it or create an account. Send “delete my data” in the chat to erase it at once. This cannot be undone, and there is no grace period because there is no account to restore.",
    ],
  },
  {
    id: "your-rights",
    heading: "Your rights",
    body: [
      "You may access, correct, export and delete your personal data at any time through the dashboard's privacy centre, or by contacting us. We honour applicable rights under the Nigeria Data Protection Act (NDPA), the Kenya Data Protection Act 2019, South Africa's POPIA, and other applicable data protection laws.",
    ],
  },
  {
    id: "processors",
    heading: "Service providers",
    body: [
      "We use a small number of infrastructure providers (cloud hosting, AI inference, speech-to-text, email delivery, payments) as processors, bound by data processing agreements that prohibit them from using your data for their own purposes, including training their models. A current list is available on request.",
    ],
  },
  {
    id: "children",
    heading: "Children",
    body: [
      "Amiva is not directed at children under 16, and we do not knowingly collect their data.",
    ],
  },
  {
    id: "changes",
    heading: "Changes to this policy",
    body: [
      "We will notify you of material changes through the service before they take effect. The effective date above always reflects the current version.",
    ],
  },
  {
    id: "contact",
    heading: "Contact",
    body: [
      "For privacy questions or data requests, contact support@tryamiva.com.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalProse
      title="Privacy Policy"
      effectiveDate="8 December 2026"
      draft={false}
      summary={[
        "We collect what you give us: your name, email, phone/WhatsApp number, and the reminders, tasks, events and memories you create.",
        "Your data powers your Amiva only we never sell it, and nothing is shared with advertisers.",
        "If you connect Google Calendar, we only touch the calendar data needed to do what you asked, and you can disconnect it any time.",
        "Everything is encrypted in transit and at rest, hosted in the EU.",
        "You can export everything from Settings → Privacy in one click, and deleting your account permanently removes your data after a 14-day grace period.",
        "Using Amiva on WhatsApp without an account? We hold only your number, profile name and what you send. Send “delete my data” to erase it.",
        "Data questions or deletion requests: support@tryamiva.com.",
      ]}
      sections={sections}
    />
  );
}
