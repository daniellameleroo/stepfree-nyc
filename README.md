# StepFree NYC

> **Work in progress.** The site runs locally and is being actively developed. Next up: live elevator and escalator outages from the MTA's real-time feed, automatic monthly data updates, and a public deployment.

**Can you get to the platform without stairs?** StepFree NYC shows which New York City subway stations have a step-free route and how often their elevators actually work, using the MTA's own open data.

A station can be listed as accessible and still leave a wheelchair user stuck when its elevator is out. This project puts both facts side by side: whether a step-free route exists, and how reliable it has been.

![StepFree NYC home page: the headline "Can you get to the platform without stairs?", a short summary of the numbers, and a map of New York drawn only with its 496 subway stops, the 166 step-free ones in blue](docs/screenshot-home.png)

## What you can do

- **Read the findings first.** The page opens like a news story: each section states one finding in its heading, backed by a chart.
- **Find a station** in a searchable, sortable table, filtered by borough and accessibility, or on a map with the subway lines in MTA colors.
- **Check reliability in plain language.** Elevator and escalator uptime over the last 12 months is labeled Reliable, Often out or Unreliable, with a 24-month chart for each station.
- **See where to go instead.** When a stop is not step-free but shares a station complex with one that is, the page names the step-free stops.
- **Compare boroughs** over time against the citywide average.
- **Share a station** with a link like `/?station=228`. Refreshing and the back button keep your place, and closing the station returns the map to the whole city.
- **Adjust the display** with larger text and a high-contrast mode, saved for your next visit.
- **Use it on a phone.** Charts redraw at the screen's width so their labels stay readable, and the station table becomes stacked rows.

![Station finder: search, borough and accessibility filters, and a table of stations with MTA-colored line bullets, accessibility, and elevator and escalator reliability](docs/screenshot-table.png)

![Map of all 496 stops on a light gray basemap, with subway lines in MTA colors, wheelchair markers on step-free stops and small dots on stairs-only stops](docs/screenshot-map.png)

![Station detail for 14 St-Union Sq: N, Q, R and W lines, fully accessible, elevators Reliable at 99.4% and escalators Unreliable at 70.9%, with a 24-month elevator uptime chart](docs/screenshot-detail.png)

![Ranked 100% stacked bars: share of fully, partially and not accessible stops in each borough, from Manhattan at 42% to Brooklyn at 26%](docs/screenshot-boroughs.png)

![Line chart of step-free platform availability by borough since 2018: the Bronx highlighted in blue, the citywide average dashed, other boroughs in gray](docs/screenshot-trend.png)

## What the data shows

- Out of **496** subway stops, **166 (33%)** are fully accessible and **8** are partially accessible.
- Access depends a lot on the borough: about **26%** of Brooklyn stops are fully accessible, compared with **42%** in Manhattan.
- When a step-free route exists, it usually works: in 2026, between **95% and 98%** of the time depending on the borough. But averages hide the worst stations. The elevators at **161 St-Yankee Stadium** worked only **56.9%** of the time over a year.
- The **Bronx** has had the least reliable step-free routes in most years, and dropped to **94.9%** in 2026 (January to September) while every other borough stayed above 97%.

## Accessibility

Accessibility is the point of this project, so the site is built to WCAG 2.1 AA:

- **Never color alone.** Step-free stops have a wheelchair-symbol marker and stairs-only stops are small dots. Reliability labels pair a shape, a word and a number. Train bullets use the MTA line colors, with dark text on light colors so every letter meets contrast rules.
- **A keyboard and screen-reader path for everything.** The map is a visual extra. The station table carries the same information, with a caption, column and row headers, and `aria-sort` on sortable columns.
- **Every chart has a written summary and a data table.** Chart graphics are hidden from screen readers so they hear the takeaway and can open the numbers. Hover details only add to what the text already says.
- **Focus management and live regions.** Opening a station moves focus to its details; closing it (or pressing Escape) returns focus to where you were. Search results and copied links are announced.
- **A typeface made for low vision.** Atkinson Hyperlegible, by the Braille Institute, keeps similar letters and numbers easy to tell apart.
- **Respects system settings** such as reduced motion and increased contrast.
- **Tested with axe-core** in every component test.

## Design and chart choices

The charts follow common data-visualization practice from newsrooms and research, not a dashboard template:

- **Ranked 100% stacked bars** for accessibility by borough. Every bar shares one baseline, so the step-free share compares by length, which people read accurately (Cleveland & McGill).
- **A dot plot** for the least reliable stations: position on a shared axis, with a dashed line at the 95% "reliable" threshold.
- **One line chart with emphasis** for the borough trend: the borough the heading is about in blue, the citywide average as a dashed reference line, the others in gray, and labels at the end of each line instead of a legend.
- **Headings state the finding** ("Manhattan has the most step-free stops. Brooklyn has the fewest."), computed from the data so they stay true when it updates.
- **Color is reserved for data.** One blue scale for accessibility, status colors for reliability (always with a shape and a word), and the MTA line colors. The palette was checked with a color-vision-deficiency validator.
- **Accessible charts** follow the Chartability checklist: a text takeaway, a data table and no meaning carried by color alone.

## How it works

```
data.ny.gov CSVs ──> Python ETL (pandas) ──> PostgreSQL ──> FastAPI ──> React + TypeScript
```

| Part | Tools |
|---|---|
| ETL | Python, pandas, SQLAlchemy Core |
| Database | PostgreSQL 16 in Docker |
| API | FastAPI, Pydantic |
| Frontend | React, TypeScript, Vite, TanStack Query, Leaflet (Esri light gray basemap), hand-built SVG charts |
| Tests | pytest (backend), Vitest, React Testing Library and vitest-axe (frontend) |

### API

| Endpoint | Returns |
|---|---|
| `GET /api/stations` | Every stop with accessibility, elevator uptime and escalator uptime |
| `GET /api/stations/{complex_id}/history` | Monthly elevator uptime for one station complex |
| `GET /api/rankings/least-reliable?limit=10&months=12` | Station complexes whose elevators worked the least |
| `GET /api/boroughs/summary` | Fully, partially and not accessible stops per borough |
| `GET /api/boroughs/trend` | Monthly step-free platform availability per borough |

Interactive docs are at `http://localhost:8001/docs` while the API is running.

## Data and caveats

Three open datasets the MTA publishes on [data.ny.gov](https://data.ny.gov):

- [MTA Subway Stations](https://data.ny.gov/d/39hk-dx4f): names, locations and ADA status
- [MTA NYCT Subway Elevator and Escalator Availability](https://data.ny.gov/d/rc78-7x78): monthly, per machine, since 2015
- [MTA Subway Accessible Station Platform Availability](https://data.ny.gov/d/thh2-syn7): monthly, per borough, since 2018
- [MTA Subway Service Lines](https://data.ny.gov/d/s692-irgq): line shapes drawn on the map

Things I found in the data and how the site handles them:

- **Elevators are reported per station complex, not per platform.** Park Place (2 3) shares a complex with Chambers St, Cortlandt St and World Trade Center, so it showed elevator uptime even though its own platforms are not step-free. The site now labels these numbers as complex-wide and names which stops in the complex are actually step-free.
- **"Accessible" and "working" count different stations.** The share of accessible stations counts every stop. Platform availability counts only stops that have a step-free route. The charts say which one they show.
- **Planned work counts as downtime.** I checked this in the data: months where every outage was planned still average 98.3% uptime, not 100%, and some machines were out for whole months during replacements.
- **The borough dataset has no Staten Island** and includes a "Systemwide" row, shown as the citywide average.
- **The data runs a few months behind.** This is history, not live status. For today's outages, use the MTA's [elevator and escalator status page](https://www.mta.info/elevator-escalator-status).

## Run it locally

You need Python 3.11+, Node 20+ and Docker.

```bash
git clone https://github.com/daniellameleroo/stepfree-nyc.git
cd stepfree-nyc

# 1. Database: copy the example settings and choose your own password
cp .env.example .env
docker compose up -d

# 2. Python setup
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# 3. Download the MTA data and load it into PostgreSQL
set -a; source .env; set +a      # makes DATABASE_URL available
python -m etl.load

# 4. Subway line shapes for the map (MTA Subway Service Lines), simplified from 9 MB to 0.1 MB
#    (already in the repo; only needed to refresh them)
curl -L -o frontend/public/subway-lines.geojson "https://data.ny.gov/api/v3/views/s692-irgq/query.geojson?accessType=DOWNLOAD"
python -m etl.simplify_lines

# 5. Start the API (http://localhost:8001)
uvicorn api.main:app --reload --port 8001
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

## Tests

```bash
pytest -q                  # backend: ETL cleaning and API endpoints
cd frontend && npm test    # frontend: components, behavior and axe accessibility checks
```

## Project structure

```
etl/        download, clean and load the MTA data (schema.py, load.py)
api/        FastAPI app and SQL queries
tests/      pytest tests for the ETL and API
frontend/   React app (components/, tests next to each component)
```

---

StepFree NYC is an independent project and is not affiliated with the MTA.
