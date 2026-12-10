import type { Metadata } from "next";
import { Suspense } from "react";
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme-provider";
import { ToastProvider } from "@/components/ui/toast";
import { StoreProvider } from "@/components/providers/store-provider";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const ibm = IBM_Plex_Sans_Arabic({
  weight: ["100", "200", "300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Golden Glaze | لوحة الإدارة",
  description: "إدارة متجر Golden Glaze للدونات",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={cn(
        "h-full",
        "antialiased",
        ibm.className,
        "font-sans",
        ibmPlexSans.variable,
      )}
      suppressHydrationWarning
    >
      <body className="min-h-screen flex flex-col">
        {/* The Redux store reads `Math.random()` while its module loads, which
            Cache Components cannot evaluate during prerendering. Suspending the
            client shell keeps that read at request time. */}
        <Suspense fallback={null}>
          <StoreProvider>
            <ThemeProvider
              attribute="class"
              defaultTheme="system"
              enableSystem
              disableTransitionOnChange
            >
              {children}
              <ToastProvider />
            </ThemeProvider>
          </StoreProvider>
        </Suspense>
      </body>
    </html>
  );
}
