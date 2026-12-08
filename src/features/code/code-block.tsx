"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { LanguageId } from "@/content/languages";
import { tokenize } from "./highlight";

/**
 * Highlighted, horizontally scrollable code. Never wraps (wrapping would change what Python
 * indentation means) or breaks the page layout. On a narrow screen, a fade on either edge
 * signals that part of a line is hidden and you can scroll to see it.
 */
export function CodeBlock({
  code,
  className,
  label = "Code snippet",
  language = "java",
  title,
  lineNumbers = false,
}: {
  code: string;
  className?: string;
  label?: string;
  language?: LanguageId;
  /** Optional header strip, e.g. the language name, for the lesson's code pane. */
  title?: string;
  /** A gutter of line numbers. The code never wraps, so gutter and lines stay aligned. */
  lineNumbers?: boolean;
}) {
  const tokens = tokenize(code, language);
  const lines = code.replace(/\n$/, "").split("\n").length;
  const text = "text-[0.82rem] leading-relaxed sm:text-[0.86rem]";
  const preRef = useRef<HTMLPreElement>(null);
  const [hidden, setHidden] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = preRef.current;
    if (!el) return;
    const left = el.scrollLeft > 1;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setHidden((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(() => {
    const el = preRef.current;
    if (!el) return;
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, code]);

  return (
    <div className={cn("code-block overflow-hidden rounded-[var(--radius-md)]", className)}>
      {title && (
        <div className="flex items-center gap-2 border-b border-panel-2 px-4 py-2 text-xs font-medium text-panel-muted">
          <span className="size-2 rounded-[2px] bg-panel-accent" aria-hidden="true" />
          {title}
        </div>
      )}
      <div className="flex">
        {lineNumbers && (
          <div aria-hidden="true" className={cn("shrink-0 select-none border-r border-panel-2 py-3.5 pr-3 pl-4 text-right tabular-nums text-panel-muted", text)}>
            {Array.from({ length: lines }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
        )}
        <div className="relative min-w-0 flex-1">
          <pre
            ref={preRef}
            onScroll={measure}
            className={cn("overflow-x-auto px-4 py-3.5", text)}
            tabIndex={0}
            aria-label={hidden.left || hidden.right ? `${label} (scroll sideways to see full lines)` : label}
          >
            <code>
              {tokens.map((t, i) =>
                t.kind === "plain" ? (
                  t.text
                ) : (
                  <span key={i} className={`tok-${t.kind}`}>
                    {t.text}
                  </span>
                ),
              )}
            </code>
          </pre>
          <div
            aria-hidden
            data-testid="code-fade-left"
            className={cn(
              "code-fade code-fade-left pointer-events-none absolute inset-y-0 left-0 w-6 transition-opacity",
              hidden.left ? "opacity-100" : "opacity-0",
            )}
          />
          <div
            aria-hidden
            data-testid="code-fade-right"
            className={cn(
              "code-fade code-fade-right pointer-events-none absolute inset-y-0 right-0 w-8 transition-opacity",
              hidden.right ? "opacity-100" : "opacity-0",
            )}
          />
        </div>
      </div>
    </div>
  );
}

/** Inline/monospace answer text that preserves line breaks. */
export function CodeText({ text }: { text: string }) {
  return <span className="whitespace-pre font-mono text-[0.88rem]">{text}</span>;
}
