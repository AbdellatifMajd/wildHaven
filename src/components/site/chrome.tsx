import { Fragment, Suspense, type ReactNode } from "react";
import Link from "next/link";
import type { SiteSettingsData } from "@/modules/settings/settings.schema";
import { telHref, whatsappUrl } from "@/utils/phone";
import { BRAND, CONDITIONS, NAV, WHATSAPP_HELLO, type SitePhoto } from "./content";
import { ParallaxHero, StickyNav } from "./motion";
import { NavLinks, NavLinksFallback } from "./nav-links";
import { LogoMark, Photo } from "./parts";

/** Links on the left, brand in the middle, "Book a trip" on the right (phones: links below). */
export function SiteHeader() {
  return (
    <StickyNav>
      <Suspense fallback={<NavLinksFallback />}>
        <NavLinks />
      </Suspense>
      <Link className="brand" href="/" aria-label={`${BRAND}, home`}>
        <LogoMark />
        <span>{BRAND}</span>
      </Link>
      <Link className="pill pill-outline nav-cta" href="/book">
        Book a trip
      </Link>
    </StickyNav>
  );
}

/** "+212 672 470 231 or +212 682 966 567" as tel: links. */
export function PhoneLinks({ phones }: { phones: readonly string[] }) {
  return phones.map((phone, index) => (
    <Fragment key={phone}>
      {index > 0 && " or "}
      <a href={telHref(phone)}>{phone}</a>
    </Fragment>
  ));
}

export function SiteFooter({ settings }: { settings: SiteSettingsData }) {
  const { place, phones, whatsapp, email } = settings;
  return (
    <footer className="footer">
      <div className="footer-top">
        <p className="eyebrow eyebrow-light">Ready when you are</p>
        <h2>
          Start in <em>Ouirgane</em>
        </h2>
        <div className="footer-actions">
          <Link className="pill pill-light" href="/book">
            Book a trip
          </Link>
          {whatsapp && (
            <a className="pill pill-ghost" href={whatsappUrl(whatsapp, WHATSAPP_HELLO)} target="_blank" rel="noopener">
              Write on WhatsApp
            </a>
          )}
        </div>
      </div>
      <div className="footer-bottom">
        <Link className="brand brand-light" href="/">
          <LogoMark />
          <span>{BRAND}</span>
        </Link>
        <nav className="footer-links" aria-label="Footer">
          <Link href="/">Home</Link>
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
          <Link href="/book">Book a trip</Link>
        </nav>
        <address className="footer-contact">
          {place && <span>{place}</span>}
          {phones.length > 0 && (
            <span>
              Phone <PhoneLinks phones={phones} />
            </span>
          )}
          {whatsapp && (
            <span>
              WhatsApp{" "}
              <a href={whatsappUrl(whatsapp, WHATSAPP_HELLO)} target="_blank" rel="noopener">
                {whatsapp}
              </a>
            </span>
          )}
          {email && (
            <span>
              Email <a href={`mailto:${email}`}>{email}</a>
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
  photo: SitePhoto;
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

export function Conditions() {
  return (
    <section className="section conditions">
      <p className="eyebrow">Good to know</p>
      <h2 className="title-center">
        Before <em>you come</em>
      </h2>
      <div className="cols">
        {CONDITIONS.map((item, index) => (
          <div key={item.title} className="col">
            <span className="col-index">{String(index + 1).padStart(2, "0")}</span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
