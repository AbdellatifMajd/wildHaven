import { BookingCall } from "@/components/site/chrome";
import { ABOUT_PHOTO } from "@/components/site/content";
import { getSections, getSiteSettings, getTeam, getTeamLanguages, type Member } from "@/components/site/data";
import { localePath, photoOf, type Locale } from "@/components/site/i18n";
import { aboutWords } from "@/components/site/i18n/about";
import { getI18n } from "@/components/site/i18n/server";
import { JsonLd } from "@/components/site/json-ld";
import { langOf } from "@/components/site/localize";
import { Band, Lines, More, PageHead, Paragraphs } from "@/components/site/parts";
import { CARD_SIZES, Photo } from "@/components/site/photo";
import { officialPages, ProfileLinks } from "@/components/site/profile-links";
import { pageMetadata, teamSchema } from "@/components/site/seo";
import { ownTitle, wholeSentences } from "@/components/site/seo-text";
import { spokenLanguages, teamPresentation } from "@/components/site/team";

export const instant = false;

export async function generateMetadata() {
  const { locale, dict } = await getI18n();
  const [{ about }, languages] = await Promise.all([getSiteSettings(), getTeamLanguages()]);
  return pageMetadata({
    locale,
    title: ownTitle(aboutWords(locale).searchTitle),
    description: wholeSentences(teamPresentation(about, locale).text),
    path: "/about",
    image: photoOf(dict, ABOUT_PHOTO),
    languages,
  });
}

function Person({ member, locale }: { member: Member; locale: Locale }) {
  const words = aboutWords(locale);
  return (
    <li className="person">
      {member.photo && (
        <div className="photo">
          <Photo src={member.photo} alt={member.name} position="50% 25%" sizes={CARD_SIZES} />
        </div>
      )}
      <div className="person-text">
        <h3>{member.name}</h3>
        {member.role && (
          <p className="kicker" lang={langOf(member, "role")}>
            {member.role}
          </p>
        )}
        {member.languages.length > 0 && <p>{words.speaks(spokenLanguages(member.languages, locale))}</p>}
        {member.bio && (
          <div lang={langOf(member, "bio")}>
            <Paragraphs text={member.bio} />
          </div>
        )}
        {member.certifications.length > 0 && (
          <div>
            <h4>{words.certifications}</h4>
            <Lines text={member.certifications.join("\n")} />
          </div>
        )}
      </div>
    </li>
  );
}

/** The team. While nothing is written about it, src/proxy.ts answers that the page does not exist. */
export default async function AboutPage() {
  const { locale, dict } = await getI18n();
  const words = aboutWords(locale);
  const [settings, team, { reviews }] = await Promise.all([getSiteSettings(), getTeam(locale), getSections()]);
  const presentation = teamPresentation(settings.about, locale);
  const pages = officialPages(settings.profiles);
  const isPartlyEnglish = presentation.lang || team.some(({ english }) => english.includes("role") || english.includes("bio"));
  return (
    <main id="content">
      <JsonLd data={teamSchema(settings, team, locale)} />
      <PageHead crumbs={[{ name: dict.nav.about, path: "/about" }]} title={words.title} locale={locale}>
        {isPartlyEnglish && <p className="page-notice">{dict.trip.untranslated}</p>}
      </PageHead>
      <section className="band duo">
        <div className="photo">
          <Photo {...photoOf(dict, ABOUT_PHOTO)} sizes="(min-width: 1240px) 580px, (min-width: 860px) 46vw, 92vw" isMain />
        </div>
        <div className="duo-text">
          <div className="trip-text" lang={presentation.lang}>
            <Paragraphs text={presentation.text} />
          </div>
          {settings.licence && (
            <p className="note">
              {dict.footer.licence} {settings.licence}
            </p>
          )}
          {reviews && <More href={localePath(locale, "/reviews")}>{dict.home.allReviews}</More>}
        </div>
      </section>
      {team.length > 0 && (
        <Band title={words.team} tone="paper">
          <ul className="people">
            {team.map((member) => (
              <Person key={member.id} member={member} locale={locale} />
            ))}
          </ul>
        </Band>
      )}
      {pages.length > 0 && (
        <Band title={words.profiles}>
          <ProfileLinks pages={pages} />
        </Band>
      )}
      <BookingCall locale={locale} />
    </main>
  );
}
