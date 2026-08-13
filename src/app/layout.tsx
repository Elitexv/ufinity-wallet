import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import { WalletProvider } from "@/context/WalletContext";
import { NetworkProvider } from "@/context/NetworkContext";
import { WalletConnectProvider } from "@/context/WalletConnectContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ufinity Wallet",
  description: "A self-custody multi-chain wallet with built-in swaps",
};

// Stamps data-theme on <html> before React hydrates so there's no flash of
// the wrong theme. Must mirror ThemeContext's resolveInitialTheme() exactly.
const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem("ufinity.theme.v1");
    var theme = stored === "light" || stored === "dark"
      ? stored
      : (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-bg text-ink">
        <ThemeProvider>
          <WalletProvider>
            <NetworkProvider>
              <WalletConnectProvider>{children}</WalletConnectProvider>
            </NetworkProvider>
          </WalletProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
