import type { Metadata } from "next";
import { LegalPage } from "@/features/legal/legal-page";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="November 27, 2026">
      <p>
        These terms apply to your use of BitByBit (&ldquo;the service&rdquo;), operated by [owner name] (&ldquo;we&rdquo;). By using the service you agree to them.
      </p>

      <section>
        <h2>Early access</h2>
        <p>
          BitByBit is in early access and free to use. Features may change, and the service may occasionally be unavailable. If paid plans are introduced,
          their prices and terms will be shown clearly before you&apos;re asked to pay, and the core daily habit will remain free.
        </p>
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
        <p>We may update these terms and will note the date above. These terms are governed by the laws of [jurisdiction]. Contact: [contact email].</p>
      </section>
    </LegalPage>
  );
}
