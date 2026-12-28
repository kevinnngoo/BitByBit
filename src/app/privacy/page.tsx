import type { Metadata } from "next";
import { LegalContact, LegalPage } from "@/features/legal/legal-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="December 28, 2026">
      <p>
        BitByBit helps you build a consistent learning habit. We collect as little as possible to do that, we don&apos;t sell your data, and we
        don&apos;t show ads.
      </p>

      <section>
        <h2>Without an account</h2>
        <p>
          Your habits, challenge answers, coding sessions and settings are stored only in your browser&apos;s local storage on your device. They are
          not sent to us unless you sign in and choose to add them to your account. Clearing your browser data erases them, so use Profile → Export data to keep a copy.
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
        <h2>Feedback without an account</h2>
        <p>
          If you send feedback or report a question as a guest, we store the message, its type, the question it&apos;s about and the time. It
          isn&apos;t linked to you, so we can&apos;t reply to it or find it for you later. Please leave out personal details.
        </p>
        <p>
          To limit spam, we count messages per internet connection. We don&apos;t store your IP address. We store a scrambled code made from it with a
          key that changes every day, and delete both when the first guest feedback of a later day arrives.
        </p>
      </section>

      <section>
        <h2>With an account</h2>
        <p>Accounts are invite-only during the beta.</p>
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
          Account data, feedback and the anonymous totals above are stored with Supabase, which also handles sign-in and sends the sign-in emails.
          Vercel hosts the website. Encrypted backups are created with GitHub Actions and stored with Backblaze. Like any website, these companies&apos; servers see your IP address when you
          connect to them. They process data under their own security and privacy terms. If paid plans open, payments will be handled by Stripe,
          which will receive your email address and payment details under its own privacy policy. We don&apos;t use third-party analytics, cookies for tracking, or advertising trackers.
        </p>
      </section>

      <section>
        <h2>Your choices</h2>
        <ul>
          <li>Export all your data at any time from Profile.</li>
          <li>Delete your account from Profile. This deletes your synced data and the feedback you sent while signed in. Copies in our encrypted
            backups are deleted on a schedule, within about 12 weeks.</li>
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
          We&apos;ll update this page if our practices change. For questions or requests, <LegalContact />.
        </p>
      </section>
    </LegalPage>
  );
}
