import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Krisis — AI Emergency Triage Command Center",
  description:
    "Multilingual, explainable, human-verified emergency triage command center for disaster control rooms.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="krisis-shell">{children}</body>
    </html>
  );
}
