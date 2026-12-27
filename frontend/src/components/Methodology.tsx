import { useQuery } from "@tanstack/react-query";
import { getLeastReliable } from "../api";

const monthYear = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" });

// Plain-language answers to "where do these numbers come from?"
// Uses <details> so each answer is one click away and works with keyboards and screen readers.
export default function Methodology() {
  // Same query as the ranking chart, so React Query reuses the cached answer instead of fetching again
  const ranking = useQuery({ queryKey: ["least-reliable"], queryFn: () => getLeastReliable(10) });
  const period = ranking.data
    ? `${monthYear(ranking.data.period_start)} to ${monthYear(ranking.data.period_end)}`
    : "the most recent 12 months of data";

  return (
    <section className="methodology" aria-labelledby="method-heading">
      <h2 id="method-heading">How we measure this</h2>

      <details>
        <summary>What does "fully accessible" mean?</summary>
        <p>
          It is the MTA's own label. A fully accessible station has a step-free route, using elevators or ramps,
          from the street to every platform. A partially accessible station has a step-free route to only some
          platforms or directions. It says nothing about whether the elevators are working today.
        </p>
      </details>

      <details>
        <summary>What is "uptime"?</summary>
        <p>
          The share of hours an elevator or escalator was working out of the hours it should have been. We average
          every machine in a station over {period}. Planned work, like an elevator being replaced, counts as time out
          of service, because riders can't use it either way.
        </p>
      </details>

      <details>
        <summary>What do Reliable, Often out and Unreliable mean?</summary>
        <p>
          Reliable is 95% uptime or more. Often out is 85% to 95%. Unreliable is under 85%. To put that in days:
          90% uptime means a station's elevators were out about 3 days a month.
        </p>
      </details>

      <details>
        <summary>Why does a station that isn't accessible show elevator uptime?</summary>
        <p>
          The MTA reports elevators per station complex, not per platform. Some complexes join several stations, like
          Park Place, Chambers St, Cortlandt St and World Trade Center. Every stop in a complex gets the same number, so
          we name which stops in the complex are actually step-free.
        </p>
      </details>

      <details>
        <summary>Why are elevators and escalators separate?</summary>
        <p>
          Only elevators make a station step-free for wheelchair users. Escalators help people with strollers, canes or
          trouble with long stairs, but a working escalator does not make a station accessible.
        </p>
      </details>

      <details>
        <summary>Where does the data come from?</summary>
        <p>Four open datasets the MTA publishes on data.ny.gov:</p>
        <ul>
          <li><a href="https://data.ny.gov/d/39hk-dx4f">MTA Subway Stations</a>, for names, locations and accessibility</li>
          <li><a href="https://data.ny.gov/d/rc78-7x78">MTA NYCT Subway Elevator and Escalator Availability</a>, monthly per machine</li>
          <li><a href="https://data.ny.gov/d/thh2-syn7">MTA Subway Accessible Station Platform Availability</a>, monthly per borough</li>
          <li><a href="https://data.ny.gov/d/s692-irgq">MTA Subway Service Lines</a>, the line shapes on the map</li>
        </ul>
        <p>The MTA publishes this data with a delay of a few months, so the newest month here is not this month.</p>
      </details>

      <p className="callout">
        This page shows history, not today. Before you travel, check the MTA's{" "}
        <a href="https://www.mta.info/elevator-escalator-status">live elevator and escalator status</a>.
      </p>
    </section>
  );
}