import { Fragment, Suspense, type ReactNode } from "react";
import Link from "next/link";
import type { SiteSettingsData } from "@/modules/settings/settings.schema";
import { telHref, whatsappNumbers, whatsappUrl } from "@/utils/phone";
import { BRAND, CONDITIONS, NAV } from "./content";
import { bookPath } from "./format";
import { getDictionary, localePath, type Locale } from "./i18n";
import { LanguageSwitcher, LanguageSwitcherFallback } from "./language-switcher";
import { ParallaxHero, StickyNav } from "./motion";
import { NavLinks, NavLinksFallback } from "./nav-links";
import { LogoMark, Photo, Rich } from "./parts";

/** Links on the left, brand in the middle, languages and "Book a trip" on the right (phones: links below). */
export function SiteHeader({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  return (
    <StickyNav label={dict.nav.main}>
      <Suspense fallback={<NavLinksFallback locale={locale} />}>
        <NavLinks locale={locale} />
      </Suspense>
      <Link className="brand" href={localePath(locale, "/")} aria-label={dict.nav.homeLabel}>
        <LogoMark />
        <span>{BRAND}</span>
      </Link>
      <div className="nav-end">
        <Suspense fallback={<LanguageSwitcherFallback locale={locale} />}>
          <LanguageSwitcher locale={locale} />
        </Suspense>
        <Link className="pill pill-outline nav-cta" href={bookPath(locale)}>
          <span className="cta-long">{dict.nav.book}</span>
          <span className="cta-short">{dict.nav.bookShort}</span>
        </Link>
      </div>
    </StickyNav>
  );
}

/** "+212 672 470 231 or +212 682 966 567" as tel: links. */
export function PhoneLinks({ phones, or }: { phones: readonly string[]; or: string }) {
  return phones.map((phone, index) => (
    <Fragment key={phone}>
      {index > 0 && or}
      <a href={telHref(phone)}>{phone}</a>
    </Fragment>
  ));
}

export function SiteFooter({ settings, locale }: { settings: SiteSettingsData; locale: Locale }) {
  const { place, phones, email } = settings;
  const numbers = whatsappNumbers(settings.whatsapp, settings.whatsapp2);
  const dict = getDictionary(locale);
  return (
    <footer className="footer">
      <div className="footer-top">
        <p className="eyebrow eyebrow-light">{dict.footer.eyebrow}</p>
        <h2>
          <Rich text={dict.footer.title} />
        </h2>
        <div className="footer-actions">
          <Link className="pill pill-light" href={bookPath(locale)}>
            {dict.nav.book}
          </Link>
          {numbers.map((number) => (
            <a key={number} className="pill pill-ghost" href={whatsappUrl(number, dict.whatsappHello)} target="_blank" rel="noopener">
              {dict.footer.whatsapp}{numbers.length > 1 && " · " + number}
            </a>
          ))}
        </div>
      </div>
      <div className="footer-bottom">
        <Link className="brand brand-light" href={localePath(locale, "/")}>
          <LogoMark />
          <span>{BRAND}</span>
        </Link>
        <nav className="footer-links" aria-label={dict.nav.footer}>
          <Link href={localePath(locale, "/")}>{dict.nav.home}</Link>
          {NAV.map((item) => (
            <Link key={item.href} href={localePath(locale, item.href)}>
              {dict.nav[item.key]}
            </Link>
          ))}
          <Link href={bookPath(locale)}>{dict.nav.book}</Link>
        </nav>
        <address className="footer-contact">
          {place && <span>{place}</span>}
          {phones.length > 0 && (
            <span>
              {dict.footer.phone} <PhoneLinks phones={phones} or={dict.or} />
            </span>
          )}
          {numbers.length > 0 && (
            <span>
              WhatsApp{" "}
              {numbers.map((number, index) => (
                <Fragment key={number}>
                  {index > 0 && dict.or}
                  <a href={whatsappUrl(number, dict.whatsappHello)} target="_blank" rel="noopener">
                    {number}
                  </a>
                </Fragment>
              ))}
            </span>
          )}
          {email && (
            <span>
              {dict.footer.email} <a href={`mailto:${email}`}>{email}</a>
            </span>
          )}
        </address>
      </div>
    </footer>
  );
}

export function PageHero({
  title,
  lede,
  photo,
  eyebrow,
  compact = false,
}: {
  title: string;
  /** Text under the title; may hold a <Suspense> part that streams in (e.g. a count from the database). */
  lede: ReactNode;
  /** Photo with its alt text in the page's language (`photoOf` for the site's fixed photos). */
  photo: { src: string; alt: string; position?: string };
  eyebrow?: string;
  /** Short banner, for pages where the content (a form) must start above the fold. */
  compact?: boolean;
}) {
  return (
    <ParallaxHero className={compact ? "hero hero-page hero-compact" : "hero hero-page"}>
      <div className="hero-media">
        <Photo
          src={photo.src}
          alt={photo.alt}
          position={photo.position}
          sizes="100vw"
          eager
          preload
          className="hero-zoom"
        />
      </div>
      <div className="hero-shade" />
      <div className="hero-text">
        {eyebrow && <p className="eyebrow eyebrow-light">{eyebrow}</p>}
        <h1>{title}</h1>
        <p className="hero-lede">{lede}</p>
      </div>
    </ParallaxHero>
  );
}

export function Conditions({ locale }: { locale: Locale }) {
  const { conditions } = getDictionary(locale);
  return (
    <section className="section conditions">
      <p className="eyebrow">{conditions.eyebrow}</p>
      <h2 className="title-center">
        <Rich text={conditions.title} />
      </h2>
      <div className="cols">
        {CONDITIONS.map((key, index) => (
          <div key={key} className="col">
            <span className="col-index">{String(index + 1).padStart(2, "0")}</span>
            <h3>{conditions[key].title}</h3>
            <p>{conditions[key].text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
