import type { Metadata } from "next";
import "./globals.css";
import { Theme } from "@/components/theme";
export const metadata: Metadata = {
  title: "CipherLab",
  description: "Interactive cybersecurity education",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Theme />
        {children}
      </body>
    </html>
  );
}
