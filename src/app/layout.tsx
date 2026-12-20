import type { Metadata, Viewport } from "next";
import { DM_Sans, JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";

export const dynamic = "force-dynamic";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "TechStack — The engineering reading room",
    template: "%s — TechStack",
  },
  description:
    "TechStack brings the best writing from the teams building the internet — Uber, Netflix, Meta, DoorDash, Airbnb, Google, Spotify and more — into one calm, searchable reading room.",
  applicationName: "TechStack",
  keywords: [
    "engineering blogs",
    "software engineering",
    "system design",
    "tech blogs",
    "developer reading",
  ],
  openGraph: {
    title: "TechStack — The engineering reading room",
    description:
      "The best writing from the teams building the internet, in one calm, searchable reading room.",
    type: "website",
    siteName: "TechStack",
  },
  twitter: {
    card: "summary_large_image",
    title: "TechStack — The engineering reading room",
    description:
      "The best writing from the teams building the internet, in one calm, searchable reading room.",
  },
};

export const viewport: Viewport = {
  themeColor: "#f6f2ea",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${newsreader.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <AppShell user={user}>{children}</AppShell>
      </body>
    </html>
  );
}
