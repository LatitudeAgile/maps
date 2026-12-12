// The "River gauges" page of the panel: each of the five gauges' latest height and flow, a bar of
// its own level bands with a marker at its flow, and the weather there. Opened from the River
// levels block's header. The page loads its own readings, apart from the river's 48 hours.
import "@esri/calcite-components/components/calcite-action";
import "@esri/calcite-components/components/calcite-button";
import "@esri/calcite-components/components/calcite-flow-item";
import "@esri/calcite-components/components/calcite-icon";
import "@esri/calcite-components/components/calcite-link";
import "@esri/calcite-components/components/calcite-notice";
import { bandAtGauge, barPosition, barSegments, loadLatestReadings, type GaugeReading } from "./gauges.ts";
import { GAUGES } from "./levels.ts";
import { loadWeather, type Weather } from "./weather.ts";

export const STYLE = `
  .gauges { display: flex; flex-direction: column; gap: var(--calcite-spacing-xl); padding: var(--calcite-spacing-md); }
  .gauges calcite-notice { margin: 0; }
  .gauge { display: flex; flex-direction: column; gap: var(--calcite-spacing-xxs); }
  .gauge-head, .gauge-status, .gauge-foot { display: flex; align-items: baseline; justify-content: space-between; gap: var(--calcite-spacing-sm); }
  .gauge-name { margin: 0; font-size: var(--calcite-font-size-1); font-weight: var(--calcite-font-weight-bold); color: var(--calcite-color-text-1); }
  .gauge-weather { display: inline-flex; align-items: center; gap: var(--calcite-spacing-xxs); color: var(--calcite-color-text-2); font-variant-numeric: tabular-nums; }
  .gauge-weather calcite-icon { align-self: center; }
  .gauge-band { font-size: var(--calcite-font-size--1); font-weight: var(--calcite-font-weight-bold); text-transform: uppercase; letter-spacing: 0.03em; color: var(--calcite-color-text-1); }
  .gauge-height { font-size: var(--calcite-font-size-2); font-weight: var(--calcite-font-weight-bold); color: var(--calcite-color-text-1); font-variant-numeric: tabular-nums; }
  .gauge-height small { font-size: var(--calcite-font-size--1); font-weight: var(--calcite-font-weight-medium); margin-inline-start: 2px; }
  .gauge-bar { position: relative; padding-block: 4px; }
  .gauge-bands { display: flex; height: 22px; border-radius: 11px; overflow: hidden; border: 1px solid var(--calcite-color-border-1); }
  .gauge-marker {
    position: absolute; inset-block: 0; width: 4px; border-radius: 2px;
    background: #fff; box-shadow: 0 0 0 1.5px rgb(0 0 0 / 0.75);
  }
  .gauge-foot { color: var(--calcite-color-text-3); font-size: var(--calcite-font-size--1); font-variant-numeric: tabular-nums; }
  .gauges-note { margin: 0; color: var(--calcite-color-text-3); font-size: var(--calcite-font-size--1); }
`;

const formatUpdated = (time: Date): string => time.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const formatCfs = (cfs: number): string => cfs.toLocaleString([], { maximumFractionDigits: 1 });
const stationUrl = (id: string): string => `https://waterdata.usgs.gov/monitoring-location/${id}/`;

type LoadState = "loading" | "ready" | "failed";

export class GaugesPage {
  readonly element: HTMLCalciteFlowItemElement;
  #body: HTMLElement;
  #refresh: HTMLCalciteActionElement;
  #abort: AbortController | undefined;
  #state: LoadState = "loading";
  #readings: GaugeReading[] = [];
  /** The weather by gauge id, as each arrives; a gauge without it shows none. */
  #weather = new Map<string, Weather>();

  constructor() {
    this.element = document.createElement("calcite-flow-item");
    this.element.className = "gauges-page";
    this.element.heading = "River gauges";
    this.element.description = "Latest readings from the five USGS gauges";
    this.#refresh = document.createElement("calcite-action");
    this.#refresh.slot = "header-actions-end";
    this.#refresh.icon = "refresh";
    this.#refresh.text = "Refresh the gauges";
    this.#refresh.addEventListener("click", () => void this.load());
    this.#body = document.createElement("div");
    this.#body.className = "gauges";
    this.element.append(this.#refresh, this.#body);
    this.#render();
  }

  /** Fetches the readings and the weather, replacing any load in flight. */
  async load(): Promise<void> {
    this.stop();
    const abort = new AbortController();
    this.#abort = abort;
    this.#state = "loading";
    this.#render();
    // The weather comes in gauge by gauge, apart from the readings; a gauge's failure only leaves
    // its weather out.
    for (const gauge of GAUGES) {
      loadWeather(gauge.coord[1], gauge.coord[0], abort.signal).then(
        (weather) => {
          if (abort.signal.aborted) return;
          this.#weather.set(gauge.id, weather);
          this.#render();
        },
        (error) => {
          if (!abort.signal.aborted) console.warn(`[buffalo-river] Couldn't load the weather at ${gauge.name}:`, error);
        },
      );
    }
    try {
      const readings = await loadLatestReadings(abort.signal);
      if (abort.signal.aborted) return;
      this.#readings = readings;
      this.#state = "ready";
    } catch (error) {
      if (abort.signal.aborted) return;
      console.warn("[buffalo-river] Couldn't load the latest gauge readings:", error);
      this.#state = "failed";
    } finally {
      if (this.#abort === abort) this.#abort = undefined;
    }
    this.#render();
  }

  /** Cancels any requests in flight, when the page closes or the element is removed. */
  stop(): void {
    this.#abort?.abort();
    this.#abort = undefined;
  }

  #render(): void {
    this.element.loading = this.#state === "loading";
    this.#refresh.disabled = this.#state === "loading";
    const parts: HTMLElement[] = [];
    if (this.#state === "failed") parts.push(this.#failureNotice());
    if (this.#state === "ready") parts.push(...this.#readings.map((reading) => this.#gaugeCard(reading)));
    const note = document.createElement("p");
    note.className = "gauges-note";
    note.textContent =
      "Each bar shows that gauge's own level bands, the flows the river's colours are worked out from. Weather is the National Weather Service's forecast for this hour.";
    parts.push(note);
    this.#body.replaceChildren(...parts);
  }

  #gaugeCard({ gauge, cfs, heightFt, time }: GaugeReading): HTMLElement {
    const card = document.createElement("section");
    card.className = "gauge";

    const head = document.createElement("div");
    head.className = "gauge-head";
    const name = document.createElement("h3");
    name.className = "gauge-name";
    const link = document.createElement("calcite-link");
    link.href = stationUrl(gauge.id);
    link.target = "_blank";
    link.rel = "noopener";
    link.title = `${gauge.name} on USGS Water Data`;
    link.textContent = gauge.name;
    name.append(link);
    head.append(name);
    const weather = this.#weather.get(gauge.id);
    if (weather) head.append(weatherElement(weather));

    const band = cfs === undefined ? undefined : bandAtGauge(gauge, cfs);
    const status = document.createElement("div");
    status.className = "gauge-status";
    const bandName = document.createElement("span");
    bandName.className = "gauge-band";
    bandName.textContent = band?.label ?? "No recent flow";
    if (band) bandName.title = band.guidance;
    const height = document.createElement("span");
    height.className = "gauge-height";
    if (heightFt !== undefined) {
      const unit = document.createElement("small");
      unit.textContent = "ft";
      height.append(heightFt.toFixed(1), unit);
    }
    status.append(bandName, height);

    const bar = document.createElement("div");
    bar.className = "gauge-bar";
    bar.setAttribute("role", "img");
    const described = [gauge.name, band?.label, heightFt === undefined ? undefined : `${heightFt.toFixed(1)} feet`, cfs === undefined ? undefined : `${formatCfs(cfs)} cubic feet per second`];
    bar.setAttribute("aria-label", described.filter(Boolean).join(", "));
    const bands = document.createElement("div");
    bands.className = "gauge-bands";
    for (const { band: segmentBand, share } of barSegments(gauge)) {
      const segment = document.createElement("div");
      segment.style.background = segmentBand.color;
      segment.style.width = `${share * 100}%`;
      bands.append(segment);
    }
    bar.append(bands);
    if (cfs !== undefined) {
      const marker = document.createElement("div");
      marker.className = "gauge-marker";
      const at = `${barPosition(gauge, cfs) * 100}%`;
      // Shifted back by the same share of its own width, so it stays on the bar at either end.
      marker.style.left = at;
      marker.style.transform = `translateX(-${at})`;
      bar.append(marker);
    }

    const foot = document.createElement("div");
    foot.className = "gauge-foot";
    const updated = document.createElement("span");
    updated.textContent = time ? `Updated ${formatUpdated(time)}` : "No recent reading";
    const flow = document.createElement("span");
    flow.textContent = cfs === undefined ? "" : `Flow ${formatCfs(cfs)} cfs`;
    foot.append(updated, flow);

    card.append(head, status, bar, foot);
    return card;
  }

  #failureNotice(): HTMLCalciteNoticeElement {
    const notice = document.createElement("calcite-notice");
    notice.kind = "warning";
    notice.icon = true;
    notice.open = true;
    notice.width = "full";
    const title = document.createElement("div");
    title.slot = "title";
    title.textContent = "Gauge readings are unavailable";
    const message = document.createElement("div");
    message.slot = "message";
    message.textContent = "The latest USGS readings couldn't be loaded.";
    const retry = document.createElement("calcite-button");
    retry.slot = "actions-end";
    retry.appearance = "transparent";
    retry.kind = "neutral";
    retry.iconStart = "refresh";
    retry.textContent = "Retry";
    retry.addEventListener("click", () => void this.load());
    notice.append(title, message, retry);
    return notice;
  }
}

function weatherElement(weather: Weather): HTMLElement {
  const element = document.createElement("span");
  element.className = "gauge-weather";
  const label = `${weather.forecast}, ${weather.temperature}°${weather.unit}`;
  element.title = label;
  element.setAttribute("role", "img");
  element.setAttribute("aria-label", label);
  const icon = document.createElement("calcite-icon");
  icon.icon = weather.icon;
  icon.scale = "m";
  const temperature = document.createElement("span");
  temperature.textContent = `${weather.temperature}°`;
  element.append(icon, temperature);
  return element;
}
