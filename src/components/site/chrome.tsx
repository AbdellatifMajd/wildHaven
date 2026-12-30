import { Suspense } from "react";
import Link from "next/link";
import type { SiteSettingsData } from "@/modules/settings/settings.schema";
import { telHref, whatsappNumbers, whatsappUrl } from "@/utils/phone";
import { BRAND, NAV } from "./content";
import { getSections, getSiteSettings, type Sections } from "./data";
import { bookPath } from "./format";
import { getDictionary, LOCALES, localePath, type Dictionary, type Locale } from "./i18n";
import { Icon, LogoMark } from "./icon";
import { Rich } from "./parts";
import { officialPages } from "./profile-links";
import { localPlace } from "./seo-text";
import {
  BookLink,
  BookLinkFallback,
  LanguageLinks,
  LanguageLinksFallback,
  NavLinks,
  NavLinksFallback,
  type Languages,
  type NavItem,
} from "./site-nav";
import { WhatsappButton } from "./whatsapp";

/**
 * Header, footer and the ways to write to us that every page of the site has. <Suspense> only around
 * what needs the address of the page: React sends the content of a large boundary hidden, at the end
 * of the page (src/components/site/data.ts).
 */

const LANGUAGES = Object.fromEntries(LOCALES.map((locale) => [locale, getDictionary(locale).name])) as Languages;

/** The pages that have something to show (`sections`: null when it is not known). */
const pagesOf = (dict: Dictionary, sections: Sections | null): NavItem[] =>
  NAV.filter((item) => !("needs" in item) || sections?.[item.needs]).map(({ key, href }) => ({ href, label: dict.nav[key] }));

async function PageLinks({ locale, menuId }: { locale: Locale; menuId?: string }) {
  const items = pagesOf(getDictionary(locale), await getSections());
  return (
    <Suspense fallback={<NavLinksFallback items={items} locale={locale} />}>
      <NavLinks items={items} locale={locale} menuId={menuId} />
    </Suspense>
  );
}

/** `toHome`: the links lead to the home pages, not to the same page in the other language. */
function LanguageMenu({ locale, toHome = false }: { locale: Locale; toHome?: boolean }) {
  const props = { names: LANGUAGES, label: getDictionary(locale).nav.language, locale };
  if (toHome) return <LanguageLinksFallback {...props} />;
  return (
    <Suspense fallback={<LanguageLinksFallback {...props} />}>
      <LanguageLinks {...props} />
    </Suspense>
  );
}

function Brand({ locale }: { locale: Locale }) {
  return (
    <Link className="brand" href={localePath(locale, "/")} aria-label={getDictionary(locale).nav.homeLabel}>
      <LogoMark />
      <span>{BRAND}</span>
    </Link>
  );
}

/** WhatsApp in the header of the computers: always at hand, never over the page. */
async function HeaderWhatsapp({ dict }: { dict: Dictionary }) {
  const { whatsapp, whatsapp2 } = await getSiteSettings();
  return (
    <WhatsappButton
      numbers={whatsappNumbers(whatsapp, whatsapp2)}
      message={dict.whatsapp.hello}
      dict={dict}
      menuId="wa-nav"
      className="pill pill-outline nav-whatsapp"
    >
      <span>{dict.whatsapp.name}</span>
    </WhatsappButton>
  );
}

/**
 * Brand, pages, languages and the ways to write to us. Under 1120 px the pages and the languages are
 * in a menu; under 900 px the ways to write are in the bar at the bottom of the screen.
 * `isNotFound`: the 404 page is the same for every address and never reads the database.
 */
export function SiteHeader({ locale, isNotFound = false }: { locale: Locale; isNotFound?: boolean }) {
  const dict = getDictionary(locale);
  const { nav } = dict;
  const menu = `menu-${locale}`;
  const book = { locale, className: "pill pill-dark", children: nav.book };
  const links = (menuId?: string) =>
    isNotFound ? (
      <NavLinksFallback items={pagesOf(dict, null)} locale={locale} />
    ) : (
      <PageLinks locale={locale} menuId={menuId} />
    );
  return (
    <header className="nav">
      <div className="nav-row">
        <Brand locale={locale} />
        <nav className="nav-main" aria-label={nav.main}>
          {links()}
          <LanguageMenu locale={locale} toHome={isNotFound} />
        </nav>
        <div className={isNotFound ? "nav-actions nav-alone" : "nav-actions"}>
          {isNotFound ? (
            <BookLinkFallback {...book} />
          ) : (
            <>
              <HeaderWhatsapp dict={dict} />
              <Suspense fallback={<BookLinkFallback {...book} />}>
                <BookLink {...book} />
              </Suspense>
            </>
          )}
        </div>
        <button type="button" className="menu-button" popoverTarget={menu}>
          <Icon name="menu" />
          <span>{nav.menu}</span>
        </button>
      </div>
      <nav id={menu} popover="auto" className="menu" aria-label={nav.menu}>
        {links(menu)}
        <LanguageMenu locale={locale} toHome={isNotFound} />
      </nav>
    </header>
  );
}

function FooterContact({ settings, dict }: { settings: SiteSettingsData; dict: Dictionary }) {
  const { phones, email } = settings;
  return (
    <div>
      <h2>{dict.footer.contact}</h2>
      <ul>
        {whatsappNumbers(settings.whatsapp, settings.whatsapp2).map((number) => (
          <li key={number}>
            <a href={whatsappUrl(number, dict.whatsapp.hello)} target="_blank" rel="noopener">
              WhatsApp {number}
            </a>
          </li>
        ))}
        {phones.map((phone) => (
          <li key={phone}>
            <a href={telHref(phone)}>
              {dict.footer.phone} {phone}
            </a>
          </li>
        ))}
        {email && (
          <li>
            <a href={`mailto:${email}`}>{email}</a>
          </li>
        )}
        {officialPages(settings.profiles).map(({ name, url }) => (
          <li key={name}>
            <a href={url} target="_blank" rel="noopener">
              {name}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SiteFooter({ settings, sections, locale }: { settings: SiteSettingsData; sections: Sections; locale: Locale }) {
  const dict = getDictionary(locale);
  const { footer, nav } = dict;
  const pages = [...pagesOf(dict, sections), ...(sections.reviews ? [{ href: "/reviews", label: nav.reviews }] : [])];
  return (
    <footer className="footer on-dark">
      <div className="footer-grid">
        <div className="footer-about">
          <Brand locale={locale} />
          <p>{footer.tagline}</p>
          {settings.place && <address>{localPlace(settings.place, locale)}</address>}
        </div>
        <nav aria-label={nav.footer}>
          <h2>{footer.explore}</h2>
          <ul>
            {pages.map(({ href, label }) => (
              <li key={href}>
                <Link href={localePath(locale, href)}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <FooterContact settings={settings} dict={dict} />
      </div>
      <div className="footer-end">
        <p>
          {BRAND}
          {settings.licence && ` · ${footer.licence} ${settings.licence}`}
        </p>
        <Link href={localePath(locale, "/privacy")}>{footer.privacy}</Link>
        <LanguageMenu locale={locale} />
      </div>
    </footer>
  );
}

/** Footer, then the bar that stays at the bottom of the phones: "Request a booking" and WhatsApp. */
export async function SiteEnd({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const [settings, sections] = await Promise.all([getSiteSettings(), getSections()]);
  return (
    <>
      <SiteFooter settings={settings} sections={sections} locale={locale} />
      <aside className="reach contact-bar" aria-label={dict.footer.contact}>
        <Link className="pill pill-dark" href={bookPath(locale)}>
          {dict.trip.book}
        </Link>
        <WhatsappButton
          numbers={whatsappNumbers(settings.whatsapp, settings.whatsapp2)}
          message={dict.whatsapp.hello}
          dict={dict}
          menuId="wa-bar"
          className="pill pill-outline"
        />
      </aside>
    </>
  );
}

/** Last band of the pages: how to write to us. */
export function BookingCall({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  return (
    <section className="call on-dark">
      <div>
        <h2>
          <Rich text={dict.call.title} />
        </h2>
        <p>{dict.call.text}</p>
      </div>
      <div className="actions">
        <Link className="pill pill-light" href={bookPath(locale)}>
          {dict.call.book}
        </Link>
        <CallWhatsapp dict={dict} />
      </div>
    </section>
  );
}

async function CallWhatsapp({ dict }: { dict: Dictionary }) {
  const { whatsapp, whatsapp2 } = await getSiteSettings();
  return (
    <WhatsappButton
      numbers={whatsappNumbers(whatsapp, whatsapp2)}
      message={dict.whatsapp.hello}
      dict={dict}
      menuId="wa-call"
      className="pill pill-ghost"
    />
  );
}
