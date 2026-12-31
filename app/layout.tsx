import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";
import "./globals.css";

import BasketToast from "@/components/BasketToast";
import JsonLd from "@/components/JsonLd";
import { BasketProvider } from "@/components/providers/BasketProvider";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import SiteChrome from "@/components/site/SiteChrome";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import {
  INDEX_ROBOTS,
  absUrl,
  defaultOgImage,
  jsonLdGraph,
  organizationLd,
  websiteLd,
} from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  keywords: [
    "global B2B industrial sourcing marketplace",
    "heavy machinery RFQ platform",
    "multi-dealer industrial quotes",
    "cross-border heavy equipment sourcing",
    "industrial MRO procurement portal",
    "heavy machinery ecommerce",
    "heavy machinery equipment company",
    "B2B heavy machinery",
    "CNC spare parts distributors",
    "servo drives and PLC controls",
    "hydraulics and pneumatics suppliers",
    "structural steel and heavy materials",
    "material handling equipment quotes",
    "multi-sourcing industrial suppliers",
    "verified OEM and aftermarket spares",
    "obsolete industrial parts global sourcing",
    "traceable industrial supply chain",
    "FirmExpo Ecom",
  ],
  authors: [{ name: site.parentName, url: site.parentUrl }],
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    url: site.url,
    locale: site.locale,
    images: [
      {
        url: defaultOgImage().url,
        width: 1200,
        height: 630,
        alt: defaultOgImage().alt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    images: [{ url: absUrl("/og"), alt: defaultOgImage().alt }],
  },
  robots: INDEX_ROBOTS,
};

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: site.themeColor,
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let user: SessionUser | null = null;
  try {
    user = await getSessionUser();
  } catch (error) {
    console.error("Session lookup failed in root layout:", error);
  }

  return (
    <html lang={site.language}>
      <body className="min-h-screen bg-paper text-ink antialiased">
        <JsonLd data={jsonLdGraph(organizationLd(), websiteLd())} />
        <BasketProvider>
          <div className="flex min-h-screen flex-col">
            <SiteChrome header={<Header user={user} />} footer={<Footer />}>
              {children}
            </SiteChrome>
            <BasketToast />
          </div>
        </BasketProvider>
      </body>
    </html>
  );
}
