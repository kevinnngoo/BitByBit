import type { Metadata } from "next";
import { LegalPage } from "@/features/legal/legal-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="December 4, 2026">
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
        <h2>Anonymous usage counts and error reports</h2>
        <p>
          To learn whether BitByBit helps people stay consistent, the app adds to a few daily totals, such as &ldquo;finished the daily
          challenge&rdquo; or &ldquo;came back a week after starting&rdquo;. Each device adds to each total at most once a day. If something
          breaks, the app also sends the error message and the page it happened on.
        </p>
        <p>
          These reports contain no account or device identifiers, and we don&apos;t store IP addresses with them. Email addresses, links and
          tokens are removed from error messages first. Your answers, notes and project names are never included. Turn this off anytime in
          Profile → Your data. It&apos;s off automatically if your browser sends Global Privacy Control.
        </p>
      </section>

      <section>
        <h2>With an account</h2>
        <ul>
          <li>
            <strong>Email address:</strong> to sign you in with a one-time link.
          </li>
          <li>
            <strong>Your BitByBit data:</strong> habits, completions, challenge answers, coding sessions and habit journal entries
            (including any notes, book titles or project names you type), and settings, so you can use them across devices. Deleted
            entries leave a small record with no content (just an ID and a time) so the deletion reaches your other devices.
          </li>
          <li>
            <strong>Feedback you send:</strong> including question reports.
          </li>
          <li>
            <strong>If you subscribe to Pro:</strong> your plan, its status and renewal date, and the customer and subscription IDs that Stripe gives
            us. Your card details go directly to Stripe; we never see or store them.
          </li>
        </ul>
        <p>We use this information only to provide and improve BitByBit. We don&apos;t use your notes or answers to train AI models.</p>
      </section>

      <section>
        <h2>Service providers</h2>
        <p>
          Account data and the anonymous totals above are stored with Supabase (database and authentication). Sign-in emails are delivered by our email provider. Payments for Pro are processed by Stripe, which receives your email
          address and payment details under its own privacy policy. The website is hosted by our hosting provider. These providers process
          data on our behalf under their own security and privacy terms. We don&apos;t use third-party analytics, cookies for tracking, or advertising trackers.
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
