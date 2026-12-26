import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getStations, type Station } from "./api";
import Headline from "./components/Headline";
import BoroughChart from "./components/BoroughChart";
import LeastReliable from "./components/LeastReliable";
import StationDetail from "./components/StationDetail";
import StationList from "./components/StationList";
import StationMap from "./components/StationMap";
import BoroughTrend from "./components/BoroughTrend";
import Methodology from "./components/Methodology";
import DisplaySettings from "./components/DisplaySettings";

// Reads ?station=R23 from the address bar
const stationFromUrl = () => new URLSearchParams(window.location.search).get("station");

export default function App() {
  const stations = useQuery({ queryKey: ["stations"], queryFn: getStations });
  // We store only the stop ID; the URL is the source of truth, so links can be shared
  const [selectedId, setSelectedId] = useState<string | null>(stationFromUrl);
  const selected = stations.data?.find((s) => s.stop_id === selectedId) ?? null;

  function selectStation(station: Station) {
    setSelectedId(station.stop_id);
    const url = new URL(window.location.href);
    url.searchParams.set("station", station.stop_id);
    window.history.pushState(null, "", url);
  }

  // The browser's back and forward buttons move between stations you opened
  useEffect(() => {
    const onPop = () => setSelectedId(stationFromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // The tab title names the station, which also helps screen readers and shared links
  useEffect(() => {
    document.title = selected ? `${selected.name} (${selected.routes}) · StepFree NYC` : "StepFree NYC";
  }, [selected]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <header className="topbar">
        <div className="topbar-inner">
          <p className="brand">
            <span className="brand-mark" aria-hidden="true">SF</span> StepFree NYC
          </p>
          <p className="topbar-note">Subway accessibility, from MTA open data</p>
          <DisplaySettings />
        </div>
      </header>

      <main id="main" className="page">
        <h1>Can you get to the platform without stairs?</h1>
        <p className="lede">
          Only some New York City subway stops have a step-free route, and their elevators don't always work.
          Find a station, check how reliable its elevators have been, and see how each borough compares.
        </p>
        {stations.data && <Headline stations={stations.data} />}

        {stations.isPending && <p role="status">Loading stations…</p>}
        {stations.isError && <p role="alert">Could not load stations. {stations.error.message}</p>}

        {stations.data && (
          <>
            <StationMap
              stations={stations.data}
              selectedComplexId={selected?.complex_id ?? null}
              onSelect={selectStation}
            />
            {selected && (
              <StationDetail
                key={selected.stop_id}
                station={selected}
                complexStops={stations.data.filter(
                  (s) => s.complex_id === selected.complex_id && s.stop_id !== selected.stop_id,
                )}
              />
            )}
            <StationList
              stations={stations.data}
              selectedComplexId={selected?.complex_id ?? null}
              onSelect={selectStation}
            />
          </>
        )}

        <div className="chart-grid">
          <LeastReliable />
          <BoroughChart />
        </div>

        <BoroughTrend />
        <Methodology />

        <p className="visually-hidden" role="status" aria-live="polite">
          {selected ? `Selected ${selected.name}, ${selected.ada_label.toLowerCase()}.` : ""}
        </p>
      </main>
      <footer className="footer">
        <p>
          Data: MTA Subway Stations, MTA NYCT Subway Elevator and Escalator Availability, and MTA Subway Accessible
          Station Platform Availability, published on data.ny.gov. StepFree NYC is an independent project and is not
          affiliated with the MTA.
        </p>
      </footer>
    </>
  );
}