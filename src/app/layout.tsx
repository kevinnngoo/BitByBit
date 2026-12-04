import type { Metadata, Viewport } from "next";
import "@fontsource-variable/figtree";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/silkscreen";
import "./globals.css";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { ServiceWorker } from "@/features/pwa/service-worker";

export const metadata: Metadata = {
  title: {
    default: "BitByBit: become a better developer, five minutes at a time",
    template: "%s · BitByBit",
  },
  description:
    "A daily learning habit for developers: five-minute Java challenges, flexible minimum and full goals, and a Bit Calendar that makes consistency visible.",
  applicationName: "BitByBit",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "BitByBit", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets content reach the screen edges on notched phones; the shell pads with safe-area insets.
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f4ef" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1110" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
