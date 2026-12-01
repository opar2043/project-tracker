import { Poppins } from "next/font/google";
import { AppToaster } from "@/components/AppToaster";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata = {
  title: process.env.NEXT_PUBLIC_APP_NAME || "Project Tracker",
  // Resized on request from the one logo file.
  icons: { icon: "/_next/image?url=%2Flogo.png&w=64&q=75" },
  description: "Track your projects, issues and due dates.",
};

export default function RootLayout({ children }) {
  return (
    // The theme script sets the class before React hydrates.
    <html
      lang="en"
      className={`${poppins.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        <AppToaster />
      </body>
    </html>
  );
}
