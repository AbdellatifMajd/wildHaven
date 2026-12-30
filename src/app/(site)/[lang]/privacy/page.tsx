import type { ReactNode } from "react";
import { AudienceButton } from "@/components/site/audience-button";
import { BRAND, HOME_PHOTO } from "@/components/site/content";
import { getSiteSettings } from "@/components/site/data";
import { longDate } from "@/components/site/format";
import { photoOf } from "@/components/site/i18n";
import { PRIVACY_DATE, privacyWords } from "@/components/site/i18n/privacy";
import { getI18n } from "@/components/site/i18n/server";
import { PageHead } from "@/components/site/parts";
import { pageMetadata } from "@/components/site/seo";
import { ownTitle } from "@/components/site/seo-text";
import { telHref } from "@/utils/phone";

export const instant = false;

export async function generateMetadata() {
  const { locale, dict } = await getI18n();
  const words = privacyWords(locale);
  return pageMetadata({
    locale,
    title: ownTitle(words.searchTitle),
    description: words.searchDescription,
    path: "/privacy",
    image: photoOf(dict, HOME_PHOTO),
  });
}

function Section({ title, text, children }: { title: string; text: readonly string[]; children?: ReactNode }) {
  return (
    <>
      <h2>{title}</h2>
      {text.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {children}
    </>
  );
}

/** What the site does with the visitors' information. What the owner has not written in the settings is left out. */
export default async function PrivacyPage() {
  const { locale, dict } = await getI18n();
  const words = privacyWords(locale);
  const {
    legal,
    email,
    phones: [phone],
  } = await getSiteSettings();
  const { who, requests, reviews, visits, services, security, access, rights } = words;

  return (
    <main id="content">
      <PageHead crumbs={[{ name: dict.footer.privacy, path: "/privacy" }]} title={words.title} lead={words.lead} locale={locale} />
      <div className="band">
        <div className="prose">
          <Section title={who.title} text={[who.responsible(legal.name || BRAND, legal.address), legal.cndp && who.declared(legal.cndp)].filter(Boolean)}>
            {(email || phone) && (
              <p>
                {who.contact} <a href={email ? `mailto:${email}` : telHref(phone)}>{email || phone}</a>
              </p>
            )}
          </Section>
          <Section {...requests} />
          <Section {...reviews} />
          <Section title={visits.title} text={visits.text}>
            <AudienceButton words={visits} />
          </Section>
          <Section title={services.title} text={services.text}>
            <p>
              <a href="https://policies.google.com/privacy" rel="noopener">
                {services.google}
              </a>
            </p>
          </Section>
          <Section {...security} />
          <Section title={access.title} text={[access.text(legal.hosting)]} />
          <Section {...rights} />
          <p className="updated">
            {words.updated} <time dateTime={PRIVACY_DATE}>{longDate(PRIVACY_DATE, locale)}</time>.
          </p>
        </div>
      </div>
    </main>
  );
}
