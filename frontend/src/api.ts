export interface Station {
  stop_id: string;
  complex_id: number;
  name: string;
  borough: string;
  routes: string;
  latitude: number;
  longitude: number;
  ada: number; // 0 = not accessible, 1 = fully, 2 = partially
  ada_label: string;
  ada_notes: string | null;
  elevator_uptime: number | null;
  escalator_uptime: number | null; // last 12 months, 0 to 1
}

export interface RankedStation {
  complex_id: number;
  name: string;
  borough: string;
  elevator_uptime: number;
  unscheduled_outages: number;
  entrapments: number;
  elevators: number;
}

export interface Ranking {
  period_start: string;
  period_end: string;
  stations: RankedStation[];
}

export interface MonthPoint {
  month: string;
  elevator_uptime: number;
  unscheduled_outages: number;
  entrapments: number;
}

export interface BoroughSummary {
  borough: string;
  total: number;
  fully_accessible: number;
  partially_accessible: number;
  not_accessible: number;
  percent_fully_accessible: number;
}

async function get<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export const getStations = () => get<Station[]>("/api/stations");
export const getLeastReliable = (limit = 10) => get<Ranking>(`/api/rankings/least-reliable?limit=${limit}`);
export const getStationHistory = (complexId: number) => get<MonthPoint[]>(`/api/stations/${complexId}/history`);
export const getBoroughSummary = () => get<BoroughSummary[]>("/api/boroughs/summary");

// Shared helper: 0.569 -> "56.9%"
export const percent = (value: number) => `${(value * 100).toFixed(1)}%`;

export interface BoroughMonth {
  month: string;
  borough: string;
  availability: number;
}

export const getBoroughTrend = () => get<BoroughMonth[]>("/api/boroughs/trend");