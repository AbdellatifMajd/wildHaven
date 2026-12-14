import { Fragment } from "react";
import Link from "next/link";
import type { SiteSettingsData } from "@/modules/settings/settings.schema";
import { telHref, whatsappUrl } from "@/utils/phone";
import { BRAND, CONDITIONS, NAV, WHATSAPP_HELLO, type SitePhoto } from "./content";
import { ParallaxHero, StickyNav } from "./motion";
import { NavLinks } from "./nav-links";
import { Band, LogoMark, Photo } from "./parts";

export function SiteHeader() {
  return (
    <StickyNav>
      <Link className="brand" href="/">
        <LogoMark />
        <span>{BRAND}</span>
      </Link>
      <NavLinks />
      <Link className="btn btn-green nav-cta" href="/book">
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
    <>
      <div className="peaks" aria-hidden="true" />
      <footer className="footer">
        <div className="footer-top">
          <div className="footer-title">
            <LogoMark big />
            <h2>Start in Ouirgane</h2>
          </div>
          <Link className="btn btn-gold" href="/book">
            Book a trip
          </Link>
        </div>
        <div className="footer-links">
          <Link href="/">Home</Link>
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
          <Link href="/book">Book a trip</Link>
        </div>
        <p>
          {BRAND}
          {place && `, ${place}`}.
          {phones.length > 0 && (
            <>
              {" "}
              Phone <PhoneLinks phones={phones} />.
            </>
          )}
          {whatsapp && (
            <>
              {" "}
              WhatsApp{" "}
              <a href={whatsappUrl(whatsapp, WHATSAPP_HELLO)} target="_blank" rel="noopener">
                {whatsapp}
              </a>
              .
            </>
          )}
          {email && (
            <>
              {" "}
              Email <a href={`mailto:${email}`}>{email}</a>.
            </>
          )}
        </p>
      </footer>
    </>
  );
}

export function PageHero({
  title,
  lede,
  photo,
  compact = false,
}: {
  title: string;
  lede: string;
  photo: SitePhoto;
  /** Short banner, for pages where the content (a form) must start above the fold. */
  compact?: boolean;
}) {
  return (
    <>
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
          <h1>{title}</h1>
          <p>{lede}</p>
        </div>
      </ParallaxHero>
      <Band />
    </>
  );
}

export function Conditions() {
  return (
    <section className="section sand">
      <h2>Before you come</h2>
      <div className="cols">
        {CONDITIONS.map((item) => (
          <div key={item.title} className="col">
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
