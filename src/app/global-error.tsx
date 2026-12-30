"use client";

import { usePathname } from "next/navigation";
import { localePath, splitLocale } from "@/components/site/i18n/config";

/** Written here: the dictionaries are large, and the database may be the thing that fails. */
const TEXTS = {
  en: { title: "This page could not be shown", text: "The problem is on our side. Please try again in a moment.", retry: "Try again", home: "Home page" },
  fr: { title: "La page n’a pas pu s’afficher", text: "Le problème vient de notre côté. Réessayez dans un instant.", retry: "Réessayer", home: "Page d’accueil" },
  es: { title: "No se ha podido mostrar la página", text: "El problema es nuestro. Inténtalo de nuevo en un momento.", retry: "Reintentar", home: "Página de inicio" },
};

/** Its own few styles: a style sheet imported here would be downloaded by every page, the dashboard included. */
const STYLES = `
body{margin:0;color:#161714;background:#FAFAF8;font:1rem/1.6 system-ui,sans-serif}
main{box-sizing:border-box;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:20px;max-width:46rem;min-height:100vh;margin:auto;padding:48px 20px}
h1{margin:0;font:400 clamp(2rem,6vw,3.25rem)/1.15 Georgia,serif}
p{margin:0;color:#5F5B52;font-size:1.125rem}
div{display:flex;flex-wrap:wrap;gap:12px}
button,a{box-sizing:border-box;min-height:48px;padding:11px 24px;border:1px solid #2D5016;border-radius:99px;font:inherit;text-decoration:none;cursor:pointer}
button{color:#FAFAF8;background:#2D5016}
a{color:#2D5016}
:focus-visible{outline:3px solid #7A6129;outline-offset:3px}
`;

/**
 * Replaces the whole page, header and footer included (they read the database too), on the public
 * site and in the dashboard, whose screens have their own page for the errors they meet once open.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const pathname = usePathname();
  const isDashboard = /^\/(admin|login)(\/|$)/.test(pathname);
  const locale = isDashboard ? "fr" : splitLocale(pathname).locale;
  const texts = TEXTS[locale];
  return (
    <html lang={locale}>
      <body>
        <title>{texts.title}</title>
        <style>{STYLES}</style>
        <main>
          <h1>{texts.title}</h1>
          <p>{texts.text}</p>
          <div>
            <button type="button" onClick={() => retry()}>
              {texts.retry}
            </button>
            {/* A complete load: the application itself may be what failed. */}
            <a href={isDashboard ? "/admin" : localePath(locale, "/")}>
              {texts.home}
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
