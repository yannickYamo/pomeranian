// The still image of the default workshop, light and dark, with its labels as real text on
// top. It is the loading state, and the whole scene where WebGL is missing. The labels sit
// where the live camera would put them; a set of stations the picture does not show gets
// its labels in a row instead, so no label points at the wrong thing.
import { DEFAULT_STATIONS, type Station } from "./data";
import { StationPill } from "./label";
import { labelAnchor, project } from "./layout";
import type { Palette } from "./palette";
import stillDark from "./diorama-dark.webp";
import stillLight from "./diorama-light.webp";

const matchesPicture = (stations: Station[]) =>
  stations.length === DEFAULT_STATIONS.length && stations.every((s, i) => s.kind === DEFAULT_STATIONS[i].kind);

type StillProps = { stations: Station[]; palette: Palette; size: { width: number; height: number } };

export function StillFrame({ stations, palette, size }: StillProps) {
  const tone = (i: number) => palette.tones[i % palette.tones.length];
  const placed = matchesPicture(stations);
  return (
    <div className="absolute inset-0">
      <picture>
        <source srcSet={stillDark} media="(prefers-color-scheme: dark)" />
        <img src={stillLight} alt="" width={1404} height={878} className="size-full object-contain" decoding="async" />
      </picture>
      {placed && size.width > 0
        ? stations.map((station, i) => {
            const at = project(labelAnchor(i, stations.length, station.kind, size.width), size.width, size.height);
            return (
              <span key={i} className="absolute" style={{ left: at.x, top: at.y }}>
                <StationPill label={station.label} figure={station.figure} tone={tone(i)} />
              </span>
            );
          })
        : null}
      {!placed && (
        <div className="absolute inset-x-3 top-3 flex flex-wrap gap-2">
          {stations.map((station, i) => (
            <StationPill key={i} label={station.label} figure={station.figure} tone={tone(i)} anchored={false} />
          ))}
        </div>
      )}
    </div>
  );
}
