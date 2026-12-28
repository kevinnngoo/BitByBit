import type { Metadata } from "next";
import { LegalContact, LegalPage } from "@/features/legal/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="December 28, 2026">
      <p>
        These terms apply to your use of BitByBit (&ldquo;the service&rdquo;){LEGAL.operator && <>, operated by {LEGAL.operator}</>}. &ldquo;We&rdquo; means the people who run it. By using the service you agree to them.
      </p>

      <section>
        <h2>Early access</h2>
        <p>
          BitByBit is in early access. Features may change, and the service may occasionally be unavailable. The core daily habit (the daily
          challenge, habits, streaks and calendar) is free and will remain free.
        </p>
      </section>

      <section>
        <h2>BitByBit Pro</h2>
        <p>Pro isn&apos;t on sale yet, and its features are free during early access. If it goes on sale:</p>
        <ul>
          <li>Pro will be an optional subscription, billed monthly or yearly in advance at the price shown on the pricing page when you subscribe.</li>
          <li>It will renew automatically until you cancel. You can cancel any time from Profile → Manage billing, and keep Pro until the end of the paid period.</li>
          <li>Payments will be handled by Stripe. If a renewal payment fails, Pro may end after a short grace period.</li>
          <li>We&apos;ll tell you in advance, by email or in the app, before any price change applies to your subscription.</li>
          <li>We&apos;ll publish the refund policy here before anyone can buy it.</li>
          <li>Ending Pro never deletes your progress.</li>
        </ul>
      </section>

      <section>
        <h2>Your account and content</h2>
        <ul>
          <li>Keep access to your email account secure. Sign-in links give access to your BitByBit account.</li>
          <li>You own the notes and other content you add. You give us permission to store and process it only to run the service for you.</li>
          <li>You can export your data or delete your account at any time.</li>
        </ul>
      </section>

      <section>
        <h2>Our content</h2>
        <p>
          BitByBit&apos;s questions, explanations, design and software are ours. You may use them for your own learning. Please don&apos;t copy or
          redistribute the question bank.
        </p>
      </section>

      <section>
        <h2>Acceptable use</h2>
        <p>Don&apos;t misuse the service. For example, don&apos;t try to access other users&apos; data, overload or disrupt the service, or submit spam or abusive feedback.</p>
      </section>

      <section>
        <h2>No professional advice and no warranty</h2>
        <p>
          Educational content is provided to help you practice and may contain mistakes; please report them. The service is provided &ldquo;as is&rdquo;
          without warranties, and to the extent allowed by law we aren&apos;t liable for indirect or consequential losses arising from its use.
        </p>
      </section>

      <section>
        <h2>Ending use</h2>
        <p>You can stop using BitByBit at any time. We may suspend accounts that violate these terms.</p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>We may update these terms and will note the date above.{LEGAL.governingLaw && <> These terms are governed by the laws of {LEGAL.governingLaw}.</>} For questions, <LegalContact />.</p>
      </section>
    </LegalPage>
  );
}
