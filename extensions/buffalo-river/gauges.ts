// The River gauges page's model: each gauge's latest height and flow from USGS, the band its flow
// is in, and where a flow sits on that gauge's own bar. No UI here.
import { GAUGES, LEVEL_BANDS, type Gauge, type LevelBand } from "./levels.ts";

const LATEST_URL = "https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items";
const DISCHARGE_PARAMETER = "00060";
const HEIGHT_PARAMETER = "00065";

/** One gauge's newest readings. Either may be missing when the gauge hasn't reported it. */
export interface GaugeReading {
  gauge: Gauge;
  /** Discharge in cubic feet per second. */
  cfs: number | undefined;
  /** Gauge height (stage) in feet. */
  heightFt: number | undefined;
  /** The newer of the two readings' times. */
  time: Date | undefined;
}

interface LatestPage {
  features?: {
    properties?: { monitoring_location_id?: string; parameter_code?: string; value?: string | number; time?: string };
  }[];
}

/** The newest height and flow at each of the five gauges, upstream first. One request. */
export async function loadLatestReadings(signal: AbortSignal): Promise<GaugeReading[]> {
  const params = new URLSearchParams({
    f: "json",
    skipGeometry: "true",
    properties: "monitoring_location_id,parameter_code,value,time",
    monitoring_location_id: GAUGES.map((g) => g.id).join(","),
    parameter_code: `${DISCHARGE_PARAMETER},${HEIGHT_PARAMETER}`,
  });
  const response = await fetch(`${LATEST_URL}?${params}`, { signal });
  if (!response.ok) throw new Error(`USGS latest readings request failed: HTTP ${response.status}`);
  const page = (await response.json()) as LatestPage;
  const readings = new Map<string, GaugeReading>(GAUGES.map((gauge) => [gauge.id, { gauge, cfs: undefined, heightFt: undefined, time: undefined }]));
  for (const feature of page.features ?? []) {
    const { monitoring_location_id: id, parameter_code: parameter, value, time } = feature.properties ?? {};
    const reading = id ? readings.get(id) : undefined;
    const number = typeof value === "number" ? value : Number.parseFloat(value ?? "");
    const at = time ? new Date(time) : undefined;
    if (!reading || !Number.isFinite(number)) continue;
    if (parameter === DISCHARGE_PARAMETER) reading.cfs = number;
    else if (parameter === HEIGHT_PARAMETER) reading.heightFt = number;
    else continue;
    if (at && !Number.isNaN(at.getTime()) && (!reading.time || at > reading.time)) reading.time = at;
  }
  return [...readings.values()];
}

/** The band `cfs` is in at `gauge`, by the gauge's own discharge ranges. */
export function bandAtGauge(gauge: Gauge, cfs: number): LevelBand {
  const index = gauge.ranges.findIndex((range) => cfs >= range.min && cfs < range.max);
  return LEVEL_BANDS[index === -1 ? LEVEL_BANDS.length - 1 : index];
}

/**
 * A gauge's bar runs on a log scale of flow, from a tenth of its Low threshold to twice its Flood
 * threshold, so each band's share of the bar follows that gauge's own ranges, and a small change at
 * low water shows as clearly as a large one at high water.
 */
function scaleOf(gauge: Gauge): { min: number; max: number } {
  return { min: gauge.ranges[0].max / 10, max: gauge.ranges[gauge.ranges.length - 1].min * 2 };
}

/** Where `cfs` sits on `gauge`'s bar, from 0 to 1. */
export function barPosition(gauge: Gauge, cfs: number): number {
  const { min, max } = scaleOf(gauge);
  const share = Math.log(Math.max(cfs, Number.MIN_VALUE) / min) / Math.log(max / min);
  return Math.max(0, Math.min(1, share));
}

/** Each band's share of `gauge`'s bar, Very Low to Flood; they add up to 1. */
export function barSegments(gauge: Gauge): { band: LevelBand; share: number }[] {
  const stops = [0, ...gauge.ranges.slice(0, -1).map((range) => barPosition(gauge, range.max)), 1];
  return LEVEL_BANDS.map((band, i) => ({ band, share: stops[i + 1] - stops[i] }));
}
