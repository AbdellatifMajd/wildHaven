import type { ReactNode } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { BRAND, HOME_PHOTO } from "@/components/site/content";
import { getSiteSettings } from "@/components/site/data";
import { localePath, photoOf, type Dictionary, type Locale } from "@/components/site/i18n";
import { reviewFormWords } from "@/components/site/i18n/review-form";
import { getI18n } from "@/components/site/i18n/server";
import { fill } from "@/components/site/journey/fill";
import { Rich } from "@/components/site/parts";
import { PrivacyNote } from "@/components/site/privacy-note";
import { officialPages, ProfileLinks } from "@/components/site/profile-links";
import { ReviewForm } from "@/components/site/review-form";
import { ReviewWithdrawal } from "@/components/site/review-withdrawal";
import { ownTitle } from "@/components/site/seo-text";
import { WhatsappButton } from "@/components/site/whatsapp";
import { inviteService, type OpenedLink } from "@/modules/reviews";
import type { SiteSettingsData } from "@/modules/settings/settings.schema";
import { whatsappNumbers } from "@/utils/phone";
import "../../../styles/review-form.css";

/**
 * Personal page of a traveller: writes one review, then says where it stands and withdraws it. Made
 * for each visit and never kept (no-store). No generateStaticParams: each address, even an invented
 * one, would be written to the disk.
 */
export const instant = false;

/** The same for every link: WhatsApp shows it to whoever sees the message. */
export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getI18n();
  const { searchTitle, searchDescription } = reviewFormWords(locale);
  const title = ownTitle(searchTitle);
  const { src, alt } = photoOf(dict, HOME_PHOTO);
  return {
    title: { absolute: title },
    description: searchDescription,
    robots: { index: false, follow: false },
    // The address is a key: no other site ever receives it.
    referrer: "no-referrer",
    openGraph: { siteName: BRAND, type: "website", locale: dict.ogLocale, title, description: searchDescription, images: [{ url: src, alt }] },
  };
}

type PartProps = { locale: Locale; dict: Dictionary; settings: SiteSettingsData };

/** Not <PageHead>: its trail writes the address of the page in the structured data. */
const Head = ({ title, children }: { title: string; children: ReactNode }) => (
  <header className="page-head">
    <h1 className="display">
      <Rich text={title} />
    </h1>
    <p className="lead">{children}</p>
  </header>
);

/** The ways to write to the team. */
function WriteToUs({ text, dict, settings: { whatsapp, whatsapp2, email } }: { text: string } & Omit<PartProps, "locale">) {
  return (
    <div className="review-write">
      <p>{text}</p>
      <div className="actions">
        <WhatsappButton
          numbers={whatsappNumbers(whatsapp, whatsapp2)}
          message={dict.whatsapp.hello}
          dict={dict}
          menuId="wa-review"
          className="pill pill-outline"
        />
        {email && (
          <a className="pill pill-outline" href={`mailto:${email}`}>
            {email}
          </a>
        )}
      </div>
    </div>
  );
}

function Writing({ token, trip, locale, settings }: PartProps & { token: string; trip: string }) {
  const words = reviewFormWords(locale);
  const { next } = words;
  const pages = officialPages(settings.profiles, ["google", "tripadvisor"]);
  const elsewhere = pages.length > 0 && (
    <div>
      <p>{words.elsewhere}</p>
      <ProfileLinks pages={pages} />
    </div>
  );
  return (
    <>
      <Head title={fill(words.title, { trip })}>{words.lead}</Head>
      <div className="book">
        <noscript>
          <p className="form-error">{words.noScript}</p>
        </noscript>
        <ReviewForm token={token} locale={locale} words={words.form} afterwards={elsewhere}>
          <PrivacyNote settings={settings} use={words.privacy} locale={locale} />
        </ReviewForm>
        <aside className="book-side" aria-label={next.title}>
          <h2>{next.title}</h2>
          <ol>
            {next.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </aside>
      </div>
    </>
  );
}

type WrittenProps = PartProps & { token: string; trip: string; link: Extract<OpenedLink, { kind: "review" }> };

function Written({ token, trip, link: { id, state, reason }, ...page }: WrittenProps) {
  const { title, written, withdrawal } = reviewFormWords(page.locale);
  // An old row may have been refused without a reason.
  const isExplained = state === "REFUSED" && reason && reason !== "WITHDRAWN";
  return (
    <>
      <Head title={fill(title, { trip })}>
        {isExplained ? fill(written.REFUSED, { reason: written.reasons[reason] }) : written[state === "APPROVED" ? state : "PENDING"]}
      </Head>
      <div className="review-state">
        {state === "APPROVED" && (
          <a className="pill pill-dark" href={`${localePath(page.locale, "/reviews")}#${id}`}>
            {written.see}
          </a>
        )}
        {isExplained && <WriteToUs text={written.mistake} {...page} />}
        <ReviewWithdrawal token={token} words={withdrawal} />
      </div>
    </>
  );
}

function Closed({ locale, ...page }: PartProps) {
  const { closed } = reviewFormWords(locale);
  return (
    <>
      <Head title={closed.title}>{closed.lead}</Head>
      <div className="review-state">
        <WriteToUs text={closed.text} {...page} />
      </div>
    </>
  );
}

export default async function ReviewPage({ params }: PageProps<"/[lang]/review/[token]">) {
  await connection();
  const [{ token }, { locale, dict }, settings] = await Promise.all([params, getI18n(), getSiteSettings()]);
  const link = await inviteService.open(token);
  const page = { locale, dict, settings };
  return (
    <main id="content">
      {link.kind === "form" && <Writing token={token} trip={link.trip[locale].title} {...page} />}
      {link.kind === "review" && <Written token={token} trip={link.trip[locale].title} link={link} {...page} />}
      {link.kind === "closed" && <Closed {...page} />}
    </main>
  );
}
