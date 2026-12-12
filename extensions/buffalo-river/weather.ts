// The weather at a point, from the National Weather Service's hourly forecast (api.weather.gov:
// public, no key). The River gauges page shows it beside each gauge. No UI here.

const POINTS_URL = "https://api.weather.gov/points";

export interface Weather {
  /** Degrees, in `unit`. */
  temperature: number;
  unit: string;
  /** The forecast in words, such as "Mostly Sunny". */
  forecast: string;
  /** A Calcite icon for the forecast. */
  icon: WeatherIcon;
}

/** The Calcite icons a forecast is shown with. */
export type WeatherIcon =
  | "brightness"
  | "moon"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "light-rain"
  | "rain"
  | "light-snow"
  | "snow"
  | "rain-snow"
  | "rain-thunder"
  | "snow-thunder"
  | "wind"
  | "thermometer";

interface PointResponse {
  properties?: { forecastHourly?: string };
}

interface HourlyResponse {
  properties?: {
    periods?: { endTime?: string; temperature?: number; temperatureUnit?: string; shortForecast?: string; isDaytime?: boolean }[];
  };
}

/** Each point's hourly forecast URL. It's fixed for a point, so it's looked up once a session. */
const hourlyUrls = new Map<string, Promise<string>>();

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, headers: { Accept: "application/geo+json" } });
  if (!response.ok) throw new Error(`Weather request failed: HTTP ${response.status}`);
  return (await response.json()) as T;
}

function hourlyUrlFor(latitude: number, longitude: number, signal: AbortSignal): Promise<string> {
  // The API redirects for more than four decimal places.
  const key = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
  let url = hourlyUrls.get(key);
  if (!url) {
    url = getJson<PointResponse>(`${POINTS_URL}/${key}`, signal).then((point) => {
      const hourly = point.properties?.forecastHourly;
      if (!hourly) throw new Error(`No hourly forecast for ${key}`);
      return hourly;
    });
    // A failure isn't kept, so the next try asks again.
    url.catch(() => hourlyUrls.delete(key));
    hourlyUrls.set(key, url);
  }
  return url;
}

/** The forecast hour that's under way now at a point. */
export async function loadWeather(latitude: number, longitude: number, signal: AbortSignal): Promise<Weather> {
  const hourly = await getJson<HourlyResponse>(await hourlyUrlFor(latitude, longitude, signal), signal);
  const periods = hourly.properties?.periods ?? [];
  const now = Date.now();
  const period = periods.find((p) => p.endTime && Date.parse(p.endTime) > now) ?? periods[0];
  if (!period || typeof period.temperature !== "number") throw new Error("The forecast has no temperature");
  const forecast = period.shortForecast ?? "";
  return {
    temperature: period.temperature,
    unit: period.temperatureUnit ?? "F",
    forecast,
    icon: weatherIcon(forecast, period.isDaytime ?? true),
  };
}

/** The Calcite icon nearest a forecast's words. The first match wins, so the order matters. */
function weatherIcon(forecast: string, isDaytime: boolean): WeatherIcon {
  const text = forecast.toLowerCase();
  const has = (...words: string[]) => words.some((word) => text.includes(word));
  if (has("thunder")) return has("snow") ? "snow-thunder" : "rain-thunder";
  if (has("sleet", "freezing", "wintry") || (has("snow") && has("rain"))) return "rain-snow";
  if (has("snow", "flurries")) return has("light", "flurries", "chance", "slight") ? "light-snow" : "snow";
  if (has("rain", "showers", "drizzle")) return has("light", "drizzle", "chance", "slight") ? "light-rain" : "rain";
  if (has("fog", "haze", "smoke", "dust")) return "fog";
  if (has("partly", "mostly sunny", "mostly clear")) return "partly-cloudy";
  if (has("cloudy", "overcast")) return "cloudy";
  if (has("sunny", "clear", "fair")) return isDaytime ? "brightness" : "moon";
  if (has("wind", "breezy", "blustery")) return "wind";
  return "thermometer";
}
