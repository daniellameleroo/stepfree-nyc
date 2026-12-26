import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import type { Station } from "../api";
import { useEffect } from "react";


interface Props {
  stations: Station[];
  selectedComplexId: number | null;
  onSelect: (station: Station) => void;
}

const NYC_CENTER: [number, number] = [40.73, -73.94];

// Each accessibility level gets its own SHAPE, not just a color (WCAG 1.4.1)
function markerClass(ada: number): string {
  // YOUR TURN: return the right CSS class for each accessibility level:
  //   ada 1 (fully accessible)     -> "marker marker-full"
  //   ada 2 (partially accessible) -> "marker marker-partial"
  //   anything else (0)            -> "marker marker-none"
  return "marker marker-none";
}
// Moves the map to the selected station. Lives inside <MapContainer> so it can use useMap().
function FollowSelected({ station }: { station: Station | undefined }) {
  const map = useMap();
  useEffect(() => {
    if (!station) return;
    const target: [number, number] = [station.latitude, station.longitude];
    // Respect "reduce motion": jump instead of animating
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) map.setView(target, 15);
    else map.flyTo(target, 15, { duration: 0.8 });
  }, [station, map]);
  return null;
}

function makeIcon(station: Station, selected: boolean) {
  return L.divIcon({
    className: "", // remove Leaflet's default white box
    html: `<span class="${markerClass(station.ada)}${selected ? " is-selected" : ""}"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

export default function StationMap({ stations, selectedComplexId, onSelect }: Props) {
  return (
    <figure className="map-figure" aria-labelledby="map-caption">
      <h2 className="map-heading">Station map</h2>
      <p id="map-caption" className="map-note">
        Map of {stations.length} subway stops by accessibility. The station list below has the same information
        and works with a keyboard and screen reader.
      </p>
      <MapContainer center={NYC_CENTER} zoom={11} className="map" scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
       <FollowSelected station={stations.find((s) => s.complex_id === selectedComplexId)} />
        {stations.map((s) => (
          <Marker
            key={s.stop_id}
            position={[s.latitude, s.longitude]}
            icon={makeIcon(s, s.complex_id === selectedComplexId)}
            title={`${s.name}: ${s.ada_label}`}
            alt={`${s.name}: ${s.ada_label}`}
            keyboard={false} // 496 tab stops would trap keyboard users; they use the station list
            eventHandlers={{ click: () => onSelect(s) }}
          />
        ))}
      </MapContainer>
      <figcaption className="map-legend">
        <span><span className="marker marker-full" aria-hidden="true" /> Fully accessible</span>
        <span><span className="marker marker-partial" aria-hidden="true" /> Partially accessible</span>
        <span><span className="marker marker-none" aria-hidden="true" /> Not accessible</span>
      </figcaption>
    </figure>
  );
}