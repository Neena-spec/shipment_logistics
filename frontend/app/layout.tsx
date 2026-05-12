import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Logistics Intelligence",
  description: "AI-powered logistics risk and shipment intelligence platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
