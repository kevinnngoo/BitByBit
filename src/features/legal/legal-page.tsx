import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/logo";
import { LEGAL } from "@/lib/legal";

/** How to reach us: the contact address once there is one, and always the in-app form. */
export function LegalContact() {
  return (
    <>
      send feedback from your{" "}
      <Link href="/profile#feedback" className="font-medium text-accent underline underline-offset-4">
        Profile
      </Link>
      {LEGAL.contactEmail && (
        <>
          {" "}
          or email{" "}
          <a href={`mailto:${LEGAL.contactEmail}`} className="font-medium text-accent underline underline-offset-4">
            {LEGAL.contactEmail}
          </a>
        </>
      )}
    </>
  );
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
        <Link href="/" aria-label="BitByBit home">
          <Wordmark />
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-20">
        <p role="note" className="mb-6 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3 text-sm">
          Draft for early access. This document hasn&apos;t been reviewed by a lawyer yet and will be finalized before a public commercial launch.
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-faint">Last updated {updated}</p>
        <div className="mt-8 flex flex-col gap-6 leading-relaxed text-ink/90 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_p]:text-[0.97rem] [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
          {children}
        </div>
      </main>
    </div>
  );
}
