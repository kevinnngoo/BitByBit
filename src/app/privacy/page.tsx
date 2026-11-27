import type { Metadata } from "next";
import { LegalPage } from "@/features/legal/legal-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="November 27, 2026">
      <p>
        BitByBit helps you build a consistent learning habit. We collect as little as possible to do that, we don&apos;t sell your data, and we
        don&apos;t show ads.
      </p>

      <section>
        <h2>Without an account</h2>
        <p>
          Your habits, challenge answers, coding sessions and settings are stored only in your browser&apos;s local storage on your device. They are
          not sent to us. Clearing your browser data erases them, so use Profile → Export data to keep a copy.
        </p>
      </section>

      <section>
        <h2>With an account</h2>
        <ul>
          <li>
            <strong>Email address:</strong> to sign you in with a one-time link.
          </li>
          <li>
            <strong>Your BitByBit data:</strong> habits, completions, challenge answers, coding sessions (including any notes or project names
            you type), and settings, so you can use them across devices.
          </li>
          <li>
            <strong>Feedback you send:</strong> including question reports.
          </li>
        </ul>
        <p>We use this information only to provide and improve BitByBit. We don&apos;t use your notes or answers to train AI models.</p>
      </section>

      <section>
        <h2>Service providers</h2>
        <p>
          Account data is stored with Supabase (database and authentication). The website is hosted by our hosting provider. These providers process
          data on our behalf under their own security and privacy terms. We don&apos;t currently use third-party analytics or advertising trackers.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <ul>
          <li>Export all your data at any time from Profile.</li>
          <li>Delete your account from Profile. This permanently deletes your synced data and feedback.</li>
          <li>Signing out removes your data from that device; it stays in your account until you delete it.</li>
        </ul>
      </section>

      <section>
        <h2>Security</h2>
        <p>
          Data is sent over HTTPS. Account data is protected by database access rules so each user can only access their own records. No system is
          perfectly secure, so please don&apos;t put sensitive personal information in notes.
        </p>
      </section>

      <section>
        <h2>Children</h2>
        <p>BitByBit is not directed to children under 13, and we don&apos;t knowingly collect their personal information.</p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          We&apos;ll update this page if our practices change. Questions or requests: [contact email].
        </p>
      </section>
    </LegalPage>
  );
}
