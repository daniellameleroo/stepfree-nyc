import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getLeastReliable, getStations, type Station } from "./api";
import Headline from "./components/Headline";
import HeroMap from "./components/HeroMap";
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
  // Same query as the ranking chart, so it's fetched once; gives the newest month in the data
  const ranking = useQuery({ queryKey: ["least-reliable"], queryFn: () => getLeastReliable(10) });
  const dataEnd = ranking.data
    ? new Date(`${ranking.data.period_end}T00:00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" })
    : null;

  // Remember what opened the panel (a Details button or the map), so closing it can put focus back there
  const opener = useRef<HTMLElement | null>(null);

  function selectStation(station: Station) {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelectedId(station.stop_id);
    const url = new URL(window.location.href);
    url.searchParams.set("station", station.stop_id);
    window.history.pushState(null, "", url);
  }

  function closeStation() {
    setSelectedId(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("station");
    window.history.pushState(null, "", url);
    // Keyboard and screen-reader users land back where they were, or at the top of the finder
    const target = opener.current?.isConnected ? opener.current : document.getElementById("find-heading");
    target?.focus();
  }

  // The browser's back and forward buttons move between stations you opened
  useEffect(() => {
    const onPop = () => setSelectedId(stationFromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // The tab title names the station, which also helps screen readers and shared links
  useEffect(() => {
    document.title = selected ? `${selected.name} (${selected.routes}), StepFree NYC` : "StepFree NYC";
  }, [selected]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <header className="masthead">
        <p className="wordmark">StepFree NYC</p>
        <nav aria-label="Sections">
          <a href="#findings">Findings</a>
          <a href="#find">Find your station</a>
          <a href="#method-heading">How we measure</a>
        </nav>
        <DisplaySettings />
      </header>

      <main id="main">
        <article className="story">
          <header className="story-head">
            <div className="story-head-text">
              <h1>Can you get to the platform without stairs?</h1>
              {stations.data && <Headline stations={stations.data} />}
              <p className="byline">
                Daniella Melero Pereira
                <br />
                MTA open data{dataEnd ? ` through ${dataEnd}` : ""}
              </p>
            </div>
            {stations.data && <HeroMap stations={stations.data} />}
          </header>

          {stations.isPending && <p role="status">Loading stations…</p>}
          {stations.isError && <p role="alert">Could not load stations. {stations.error.message}</p>}

          {stations.data && (
            <div id="findings">
              <BoroughChart stations={stations.data} />
            </div>
          )}
          <LeastReliable />
          <BoroughTrend />
        </article>

        {stations.data && (
          <section id="find" className="finder" aria-labelledby="find-heading">
            <h2 id="find-heading" tabIndex={-1}>Find your station</h2>
            <p className="finder-intro">
              Search for a stop to see whether it's step-free and how its elevators and escalators have done over the
              last year.
            </p>
            <StationList
              stations={stations.data}
              selectedComplexId={selected?.complex_id ?? null}
              onSelect={selectStation}
            />
            {selected && (
              <StationDetail
                key={selected.stop_id}
                station={selected}
                onClose={closeStation}
                complexStops={stations.data.filter(
                  (s) => s.complex_id === selected.complex_id && s.stop_id !== selected.stop_id,
                )}
              />
            )}
            <StationMap
              stations={stations.data}
              selectedComplexId={selected?.complex_id ?? null}
              onSelect={selectStation}
            />
          </section>
        )}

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