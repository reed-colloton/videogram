export type Forecast = {
  city: string;
  country: string;
  temperature: number;
  code: number;
  days: { date: string; high: number; low: number; code: number }[];
};
export function condition(code: number) {
  if (code === 0) return 'Clear';
  if (code <= 2) return 'Partly cloudy';
  if (code === 3) return 'Cloudy';
  if (code <= 48) return 'Fog';
  if (code <= 57) return 'Drizzle';
  if (code <= 67 || (code >= 80 && code <= 82)) return 'Rain';
  if (code < 95) return 'Snow';
  return 'Thunderstorms';
}
export const degrees = (c: number, fahrenheit: boolean) =>
  Math.round(fahrenheit ? c * 1.8 + 32 : c) + '°';
export function weatherSummary(data: Forecast, fahrenheit: boolean) {
  const unit = fahrenheit ? 'F' : 'C';
  const today = data.days[0];
  return `It’s ${degrees(data.temperature, fahrenheit)}${unit} and ${condition(data.code).toLowerCase()} in ${data.city}, with a high of ${degrees(today.high, fahrenheit)}${unit} today.`;
}
export async function forecast(
  city: string,
  signal: AbortSignal,
): Promise<Forecast> {
  const name = city.trim();
  if (!name || name.length > 80) throw new Error('Which city should I check?');
  async function request(url: string) {
    const response = await fetch(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
    });
    if (!response.ok) throw new Error('Forecast unavailable.');
    return response.json();
  }
  const places = await request(
    'https://geocoding-api.open-meteo.com/v1/search?' +
      new URLSearchParams({ name, count: '1', language: 'en', format: 'json' }),
  );
  const place = places.results?.[0];
  if (
    !place ||
    typeof place.name !== 'string' ||
    !Number.isFinite(place.latitude) ||
    !Number.isFinite(place.longitude)
  )
    throw new Error('City not found.');
  const { current, daily } = await request(
    'https://api.open-meteo.com/v1/forecast?' +
      new URLSearchParams({
        latitude: place.latitude,
        longitude: place.longitude,
        current: 'temperature_2m,weather_code',
        daily: 'temperature_2m_max,temperature_2m_min,weather_code',
        timezone: 'auto',
        forecast_days: '5',
      }),
  );
  const days = Array.from({ length: 5 }, (_, i) => ({
    date: String(daily.time[i]),
    high: daily.temperature_2m_max[i] as number,
    low: daily.temperature_2m_min[i] as number,
    code: daily.weather_code[i] as number,
  }));
  if (
    ![
      current.temperature_2m,
      current.weather_code,
      ...days.flatMap((d) => [d.high, d.low, d.code]),
    ].every(Number.isFinite) ||
    days.some((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d.date))
  )
    throw new Error('Missing forecast.');
  return {
    city: place.name,
    country: String(place.country_code || ''),
    temperature: current.temperature_2m,
    code: current.weather_code,
    days,
  };
}
