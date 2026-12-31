import type { Metadata } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { PwaRegistry } from "@/components/PwaRegistry";
import { ErrorListener } from "@/components/ErrorListener";
import OfflineBanner from "@/components/layout/OfflineBanner";
import ContriAssistant from "@/components/ContriAssistant";
import NextTopLoader from "nextjs-toploader";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://www.contritrack.app";

const SITE_TITLE = "ContriTrack | Academic Collaboration & Contribution Analytics";
const SITE_DESCRIPTION =
  "Because group projects deserve accountability. Track real contributions, GitHub activity, team collaboration, and project performance with beautiful proof-based reports and analytics.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Homepage canonical. Child segments override with their own path via
  // their layout.tsx metadata (about, faq, docs, hubs, demo, ...).
  alternates: { canonical: "/" },
  manifest: "/manifest.json",
  applicationName: "ContriTrack",
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  keywords: [
    "ContriTrack",
    "academic collaboration",
    "contribution tracking",
    "GitHub integration",
    "group projects",
    "student accountability",
    "team telemetry",
    "Jain's Fairness Index",
    "professor dashboard",
    "student project management",
    "capstone project tracker",
    "peer reviews",
    "developer API",
    "university hubs",
  ],
  authors: [{ name: "Manisa Nayak", url: "https://github.com/Khushi1310-nayak" }],
  creator: "Manisa Nayak",
  publisher: "ContriTrack",
  category: "education",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "ContriTrack",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  verification: {
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
      : {}),
    other: {
      "explee-site-verification": "e5923f83413f94cd8b7e29f9e0171d13",
    },
  },
  appleWebApp: {
    capable: true,
    title: "ContriTrack",
    statusBarStyle: "black-translucent"
  }
};

export const viewport = {
  themeColor: "#1b1c2b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "ContriTrack",
      url: SITE_URL,
      logo: `${SITE_URL}/api/icon?size=512`,
      founder: { "@type": "Person", name: "Manisa Nayak" },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "ContriTrack",
      description: SITE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: "ContriTrack",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      url: SITE_URL,
      description:
        "Academic collaboration and contribution analytics platform: tracks GitHub commits, Kanban tasks, meetings, and team fairness with proof-based reports for students and professors.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      featureList: [
        "GitHub contribution tracking",
        "Jain's Fairness Index scoring",
        "Kanban sprint board",
        "Meeting attendance tracking",
        "AI collaboration insights",
        "Professor-ready PDF and CSV reports",
        "Academic hubs observatory",
        "Developer REST API",
      ],
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col font-sans bg-[#1b1c2b] text-white selection:bg-[#F2C1A3] selection:text-[#1b1c2b] overflow-x-hidden" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <AuthProvider>
          <NextTopLoader color="#F2C1A3" showSpinner={false} height={3} />
          <PwaRegistry />
          <ErrorListener />
          <OfflineBanner />
          {children}
          <ContriAssistant />
        </AuthProvider>
      </body>
    </html>
  );
}
