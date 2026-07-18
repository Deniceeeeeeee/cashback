import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cashback Lens",
  description: "See what your cashback really earned."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
