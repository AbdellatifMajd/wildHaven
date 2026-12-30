import { googleMapPage } from "@/utils/google-map";
import type { Trip } from "./trip";
import { getDictionary, type Dictionary, type Locale } from "./i18n";
import { googleMapsUrl, isDrawable, journeyDays, type JourneyLeg, type JourneyStop } from "./journey/journey";
import { JourneyLegend } from "./journey/journey-legend";
import { JourneySketch } from "./journey/journey-sketch";
import { GoogleMapPanel, MapPanel, type PanelStop } from "./journey/map-panel";

const duration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours > 0 && `${hours} h`, rest > 0 && `${rest} min`].filter(Boolean).join(" ");
};

/** "On foot", "4.9 km", "↑ 850 m": only what the dashboard gives. */
function legFacts(leg: JourneyLeg, dict: Dictionary) {
  const number = (value: number) => value.toLocaleString(dict.dateLocale, { maximumFractionDigits: 1 });
  return [
    dict.map.modes[leg.mode],
    leg.distanceKm && `${number(leg.distanceKm)} km`,
    leg.durationMin && duration(leg.durationMin),
    leg.ascentM && `↑ ${number(leg.ascentM)} m`,
    leg.descentM && `↓ ${number(leg.descentM)} m`,
  ];
}

const toPanelStop = (stop: JourneyStop, dict: Dictionary, withDay: boolean): PanelStop => ({
  ...stop,
  facts: [
    withDay && dict.trip.day(stop.day),
    ...(stop.leg ? legFacts(stop.leg, dict) : []),
    stop.altitudeM && `${stop.altitudeM.toLocaleString(dict.dateLocale)} m`,
    stop.leg?.kind && dict.map.kinds[stop.leg.kind],
    !stop.position && dict.map.unconfirmed,
  ]
    .filter(Boolean)
    .join(" · "),
});

/** The map of a trip: the one made with Google My Maps when there is one, or the site's own. */
export function TripMap({ trip, locale }: { trip: Trip; locale: Locale }) {
  const { journey, googleMap } = trip;
  if (!journey && !googleMap) return null;
  const dict = getDictionary(locale);
  const labels = dict.map;
  if (!googleMap && journey && !isDrawable(journey.stops)) {
    // The starting point is all there is to show.
    if (!journey.start) return null;
    return (
      <section>
        <h2>{dict.trip.start}</h2>
        {trip.startPoint && <p>{trip.startPoint}</p>}
        <a className="more" href={googleMapsUrl(journey.start)} target="_blank" rel="noopener">
          {labels.startLink}
        </a>
      </section>
    );
  }
  const sketch = journey && <JourneySketch stops={journey.stops} label={labels.sketch} />;
  const days = journeyDays(journey?.stops ?? []);
  return (
    <section>
      <h2>{labels.title}</h2>
      {googleMap ? (
        <GoogleMapPanel
          src={googleMap}
          pageUrl={googleMapPage(googleMap)}
          privacyUrl={`https://policies.google.com/privacy?hl=${locale}`}
          title={labels.controls.title}
          labels={labels}
        >
          {sketch}
        </GoogleMapPanel>
      ) : (
        journey && (
          <MapPanel
            stops={journey.stops.map((stop) => toPanelStop(stop, dict, days.length > 1))}
            labels={labels}
            days={Object.fromEntries(days.map((day) => [day, dict.trip.day(day)]))}
            startUrl={journey.start && googleMapsUrl(journey.start)}
            sketch={sketch}
            legend={<JourneyLegend stops={journey.stops} labels={labels} />}
          />
        )
      )}
      <p className="note map-note">
        {!googleMap && journey && !journey.isComplete && `${labels.illustrative} `}
        {labels.orientation}{" "}
        {journey && (
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
            © OpenStreetMap
          </a>
        )}
      </p>
    </section>
  );
}
