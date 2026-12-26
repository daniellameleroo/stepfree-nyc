import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getStations, type Station } from "./api";
import Headline from "./components/Headline";
import BoroughChart from "./components/BoroughChart";
import LeastReliable from "./components/LeastReliable";
import StationDetail from "./components/StationDetail";
import StationList from "./components/StationList";
import StationMap from "./components/StationMap";

export default function App() {
  const stations = useQuery({ queryKey: ["stations"], queryFn: getStations });
  const [selected, setSelected] = useState<Station | null>(null);

  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <header className="topbar">
        <div className="topbar-inner">
          <p className="brand">
            <span className="brand-mark" aria-hidden="true">SF</span> StepFree NYC
          </p>
          <p className="topbar-note">Subway accessibility, from MTA open data</p>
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
              onSelect={setSelected}
            />
            {selected && (
              <StationDetail
                key={selected.complex_id}
                station={selected}
                complexStops={stations.data.filter(
                  (s) => s.complex_id === selected.complex_id && s.stop_id !== selected.stop_id,
                )}
              />
            )}
            <StationList
              stations={stations.data}
              selectedComplexId={selected?.complex_id ?? null}
              onSelect={setSelected}
            />
          </>
        )}

        <div className="chart-grid">
          <LeastReliable />
          <BoroughChart />
        </div>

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