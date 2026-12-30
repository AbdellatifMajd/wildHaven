import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { SITE_FONTS } from "@/components/site/fonts";
import "../(site)/site.css";

export const metadata: Metadata = { title: "Aperçu · Wild Haven", robots: { index: false, follow: false } };

export const viewport: Viewport = { themeColor: "#FAFAF8", viewportFit: "cover" };

/** The frame of the live preview: a page of the dashboard, with the styles of the public site only. */
export default function PreviewLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={SITE_FONTS}>
      <body>{children}</body>
    </html>
  );
}
