import type { Metadata, Viewport } from "next";
import "@fontsource-variable/ibm-plex-sans";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource-variable/pixelify-sans";
import "./globals.css";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { AUTH_LINK_BOOT_SCRIPT } from "@/lib/auth-link";
import { allowIndexing } from "@/lib/indexing";
import { ServiceWorker } from "@/features/pwa/service-worker";
import { TelemetryBoot } from "@/features/telemetry/telemetry-boot";
import { StaleAssetRecovery } from "@/features/errors/stale-assets";

export const metadata: Metadata = {
  title: {
    default: "BitByBit: become a better developer, five minutes at a time",
    template: "%s · BitByBit",
  },
  description:
    "A daily learning habit for developers: five-minute Java, Python, JavaScript and SQL challenges, flexible minimum and full goals, and a Bit Calendar that makes consistency visible.",
  applicationName: "BitByBit",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "BitByBit", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  // Private beta: keep pages out of search results until launch.
  robots: allowIndexing ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets content reach the screen edges on notched phones; the shell pads with safe-area insets.
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#14161a" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: AUTH_LINK_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        {children}
        <ServiceWorker />
        <TelemetryBoot />
        <StaleAssetRecovery />
      </body>
    </html>
  );
}
