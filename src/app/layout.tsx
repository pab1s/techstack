import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";

export const dynamic = "force-dynamic";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
});

// Applies the stored (or system) theme before first paint to avoid a flash.
const themeInitScript = `(function(){try{var t=localStorage.getItem("techstack-theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark")}}catch(e){}})()`;

export const metadata: Metadata = {
  title: {
    default: "TechStack: The engineering reading room",
    template: "%s | TechStack",
  },
  description:
    "TechStack brings the best writing from the teams building the internet: Uber, Netflix, Meta, DoorDash, Airbnb, Google, Spotify and more, in one calm, searchable reading room.",
  applicationName: "TechStack",
  keywords: [
    "engineering blogs",
    "software engineering",
    "system design",
    "tech blogs",
    "developer reading",
  ],
  openGraph: {
    title: "TechStack: The engineering reading room",
    description:
      "The best writing from the teams building the internet, in one calm, searchable reading room.",
    type: "website",
    siteName: "TechStack",
  },
  twitter: {
    card: "summary_large_image",
    title: "TechStack: The engineering reading room",
    description:
      "The best writing from the teams building the internet, in one calm, searchable reading room.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#121212" },
  ],
  width: "device-width",
  initialScale: 1,
  // Required for env(safe-area-inset-*) to resolve on notched devices
  // (MobileNav bottom padding); content clears cutouts via those insets.
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  return (
    <html
      lang="en"
      className={`${dmSans.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <script id="techstack-theme-init" dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <AppShell user={user}>{children}</AppShell>
      </body>
    </html>
  );
}
