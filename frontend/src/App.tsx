import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getStations, type Station } from "./api";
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
        <p className="brand">StepFree NYC</p>
      </header>

      <main id="main" className="page">
        <h1>Can you get to the platform without stairs?</h1>

        {stations.isPending && <p role="status">Loading stations…</p>}
        {stations.isError && <p role="alert">Could not load stations. {stations.error.message}</p>}

        {stations.data && (
          <>
            <StationMap
              stations={stations.data}
              selectedComplexId={selected?.complex_id ?? null}
              onSelect={setSelected}
            />
            {selected && <StationDetail key={selected.complex_id} station={selected} />}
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

        <p role="status" aria-live="polite">
          {selected ? `Selected ${selected.name}, ${selected.ada_label.toLowerCase()}.` : ""}
        </p>
      </main>
    </>
  );
}