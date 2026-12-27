import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from "react-leaflet";
import { percent, type Station } from "../api";
import LineBullets from "./LineBullets";
import SubwayLines from "./SubwayLines";

interface Props {
  stations: Station[];
  selectedComplexId: number | null;
  onSelect: (station: Station) => void;
}

const NYC_CENTER: [number, number] = [40.73, -73.94];
const NYC_ZOOM = 11;

// The wheelchair symbol (Material Icons "accessible", Apache 2.0), drawn inside step-free markers
const WHEELCHAIR =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm7 7v-2c-1.54.02-3.09-.75-4.07-1.83l-1.29-1.43c-.17-.19-.38-.34-.61-.45-.01 0-.01-.01-.02-.01H13c-.35-.2-.75-.3-1.19-.26C10.76 5.11 10 6.04 10 7.09V13c0 1.1.9 2 2 2h5v5h2v-5.5c0-1.1-.9-2-2-2h-3v-3.45c1.29 1.07 3.25 1.94 5 1.95zm-6.17 5c-.41 1.16-1.52 2-2.83 2-1.66 0-3-1.34-3-3 0-1.31.84-2.41 2-2.83V12.1c-2.28.46-4 2.48-4 4.9 0 2.76 2.24 5 5 5 2.42 0 4.44-1.72 4.9-4h-2.07z"/></svg>';

// Moves the map to the selected station. Lives inside <MapContainer> so it can use useMap().
function FollowSelected({ station }: { station: Station | undefined }) {
  const map = useMap();
  const hadStation = useRef(false);
  useEffect(() => {
    // Respect "reduce motion": jump instead of animating
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const move = (target: [number, number], zoom: number) =>
      reduceMotion ? map.setView(target, zoom) : map.flyTo(target, zoom, { duration: 0.8 });

    if (station) {
      move([station.latitude, station.longitude], 15);
      hadStation.current = true;
    } else if (hadStation.current) {
      move(NYC_CENTER, NYC_ZOOM); // panel closed: go back to the whole city
      hadStation.current = false;
    }
  }, [station, map]);
  return null;
}

// Step-free stops get a marker with the wheelchair symbol; stairs-only stops are small gray dots
function makeIcon(station: Station, selected: boolean) {
  const step = station.ada !== 0;
  const size = step ? 22 : 9;
  return L.divIcon({
    className: "", // remove Leaflet's default white box
    html: `<span class="pin pin-${station.ada}${selected ? " is-selected" : ""}">${step ? WHEELCHAIR : ""}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export default function StationMap({ stations, selectedComplexId, onSelect }: Props) {
  const [stepFreeOnly, setStepFreeOnly] = useState(false);
  const shown = stepFreeOnly ? stations.filter((s) => s.ada !== 0) : stations;
  // Draw stairs-only stops first so step-free markers sit on top
  const ordered = [...shown].sort((a, b) => (a.ada === 0 ? 0 : 1) - (b.ada === 0 ? 0 : 1));

  return (
    <figure className="map-figure" aria-labelledby="map-caption">
      <div className="map-top">
        <div>
          <h3 className="map-heading">All {stations.length} stops on a map</h3>
          <p id="map-caption" className="map-note">
            Hover or click a stop for details. The table above has the same stations and works with a keyboard and
            screen reader.
          </p>
        </div>
        <fieldset className="toggle">
          <legend className="visually-hidden">Stations shown on the map</legend>
          <label className={!stepFreeOnly ? "is-on" : undefined}>
            <input type="radio" name="map-filter" checked={!stepFreeOnly} onChange={() => setStepFreeOnly(false)} />
            All stations
          </label>
          <label className={stepFreeOnly ? "is-on" : undefined}>
            <input type="radio" name="map-filter" checked={stepFreeOnly} onChange={() => setStepFreeOnly(true)} />
            Step-free only
          </label>
        </fieldset>
      </div>

      <MapContainer center={NYC_CENTER} zoom={NYC_ZOOM} maxZoom={16} className="map" scrollWheelZoom={false}>
        <TileLayer
          // Esri's light gray canvas: free, no API key, and quiet so the subway lines and stations stand out
          attribution="Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors"
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
          maxZoom={16}
        />
        <TileLayer
          // Street and place names on top, from the same service
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
          maxZoom={16}
        />
        <SubwayLines />
        <FollowSelected station={stations.find((s) => s.complex_id === selectedComplexId)} />
        {ordered.map((s) => (
          <Marker
            key={s.stop_id}
            position={[s.latitude, s.longitude]}
            icon={makeIcon(s, s.complex_id === selectedComplexId)}
            alt={`${s.name}: ${s.ada_label}`}
            keyboard={false} // 496 tab stops would trap keyboard users; they use the station table
            eventHandlers={{ click: () => onSelect(s) }}
          >
            <Tooltip direction="top" offset={[0, s.ada !== 0 ? -12 : -6]} className="map-tip">
              <strong>{s.name}</strong>
              <span className="map-tip-row"><LineBullets routes={s.routes} /></span>
              <span className="map-tip-row">
                <span className={`badge badge-${s.ada}`}>{s.ada_label}</span>
              </span>
              {s.elevator_uptime !== null && (
                <span className="map-tip-row muted">Elevators worked {percent(s.elevator_uptime)} of the last year</span>
              )}
            </Tooltip>
          </Marker>
        ))}
      </MapContainer>

      <figcaption className="map-legend">
        <span><span className="pin pin-1 pin-key" dangerouslySetInnerHTML={{ __html: WHEELCHAIR }} /> Fully step-free</span>
        <span><span className="pin pin-2 pin-key" dangerouslySetInnerHTML={{ __html: WHEELCHAIR }} /> Step-free to some platforms</span>
        <span><span className="pin pin-0" /> Stairs only</span>
        <span><span className="line-key" /> Subway lines in MTA colors</span>
      </figcaption>
    </figure>
  );
}
