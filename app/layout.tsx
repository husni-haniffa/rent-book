import {ClerkProvider} from "@clerk/nextjs";
import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "RentBook | Rental property management",
  description:
    "Manage your properties and keep track of rent digitally with RentBook.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <ClerkProvider>
          <Providers>{children}</Providers>
          <Toaster richColors position="top-center"/>
        </ClerkProvider>
      </body>
    </html>
  );
}