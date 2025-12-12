import type { Metadata } from "next";
import { Inter } from "next/font/google";

import "./globals.css";
import { ThemeProvider } from "./provider";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Muhammad Areeb - MERN & Next.js Full Stack Developer | 5+ Years Experience",
  description: "Experienced Full Stack Developer specializing in MERN stack and Next.js. 5 years of coding expertise in web & mobile development. Worked remotely with international companies. Open to remote opportunities.",
  keywords: ["Muhammad Areeb", "Full Stack Developer", "MERN Stack", "Next.js Developer", "React Developer", "Remote Developer", "Web Development", "Mobile Development"],
  authors: [{ name: "Muhammad Areeb" }],
  creator: "Muhammad Areeb",
  publisher: "Muhammad Areeb",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://yourdomain.com",
    title: "Muhammad Areeb - Full Stack Developer",
    description: "Full Stack Developer with 5+ years experience in MERN stack & Next.js. Available for remote opportunities.",
    siteName: "Muhammad Areeb Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Muhammad Areeb - Full Stack Developer",
    description: "MERN & Next.js Full Stack Developer | 5+ Years Experience | Remote Work",
    creator: "@areebqureshi",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" }
    ],
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
