import type { Metadata } from "next";
import { connection } from "next/server";
import { cookies, headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { CustomerFooter } from "@/components/home/customer-footer";
import { CustomerFooterVisibility } from "@/components/home/customer-footer-visibility";
import { CustomerHeader } from "@/components/home/customer-header";
import { SignedOutToast } from "@/components/ui/signed-out-toast";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { ToastProvider } from "@/components/ui/toast-provider";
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

export const metadata: Metadata = {
  title: "Maqady Cinema",
  applicationName: "Maqady",
  description:
    "Discover movies, explore cinemas, and reserve your seats with Maqady.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const isAdminRoute =
    (await headers()).get("x-app-pathname")?.startsWith("/admin") ?? false;

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col" suppressHydrationWarning>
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
