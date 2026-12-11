import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { cookies, headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { CustomerFooter } from "@/components/home/customer-footer";
import { CustomerFooterVisibility } from "@/components/home/customer-footer-visibility";
import { CustomerHeader } from "@/components/home/customer-header";
import { IconAnimator } from "@/components/ui/icons";
import { SignedOutToast } from "@/components/ui/signed-out-toast";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { ToastProvider } from "@/components/ui/toast-provider";
import { isPublicAdminPage } from "@/lib/auth/public-admin-pages";
import { ACCOUNT_KIND_COOKIE } from "@/lib/auth/session-tokens";
import { getHomeData } from "@/lib/home/service";
import { QueryProvider } from "./providers";
import "./globals.css";

async function FooterWithCinemaData() {
  await connection();
  const result = await getHomeData();
  return <CustomerFooter cinemas={result.ok ? result.data.cinemas : []} />;
}

async function HeaderWithAuthState() {
  await connection();
  const sessionCookies = await cookies();
  const isAuthenticated = sessionCookies.has("maqady_access_token");
  const isStaff = sessionCookies.get(ACCOUNT_KIND_COOKIE)?.value === "staff";
  return (
    <CustomerHeader isAuthenticated={isAuthenticated} isStaff={isStaff} />
  );
}

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_DESCRIPTION =
  "Movies now showing across Cairo and Giza. Pick a cinema and a showtime, choose your seats and book in seconds with Maqady.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "Maqady · Book cinema tickets in Cairo",
  applicationName: "Maqady",
  description: SITE_DESCRIPTION,
  keywords: ["Maqady", "cinema", "movie tickets", "Cairo", "Giza", "showtimes", "seat booking"],
  openGraph: {
    type: "website",
    siteName: "Maqady",
    title: "Maqady · Book cinema tickets in Cairo",
    description: SITE_DESCRIPTION,
    locale: "en_EG",
  },
  twitter: {
    card: "summary_large_image",
    title: "Maqady · Book cinema tickets in Cairo",
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = { themeColor: "#111214", colorScheme: "dark" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const pathname = (await headers()).get("x-app-pathname") ?? "";
  // The staff set-password page opens signed out, so it keeps the public header and footer.
  const isAdminRoute = pathname.startsWith("/admin") && !isPublicAdminPage(pathname);

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col" suppressHydrationWarning>
        <IconAnimator />
        <QueryProvider>
          <ThemeProvider>
            <ToastProvider>
              <Suspense
                fallback={
                  <CustomerHeader isAuthenticated={false} isStaff={false} />
                }
              >
                {!isAdminRoute && <HeaderWithAuthState />}
              </Suspense>
              {!isAdminRoute && <SignedOutToast />}
              <div className="flex flex-1 flex-col">{children}</div>
              {!isAdminRoute && (
                <CustomerFooterVisibility>
                  <Suspense fallback={<CustomerFooter cinemas={[]} />}>
                    <FooterWithCinemaData />
                  </Suspense>
                </CustomerFooterVisibility>
              )}
            </ToastProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
