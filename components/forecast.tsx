import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Snowflake,
  Sun,
} from 'lucide-react';
import { condition, degrees, type Forecast } from '@/lib/weather';
function Sky({ code }: { code: number }) {
  const Icon =
    code === 0
      ? Sun
      : code <= 2
        ? CloudSun
        : code === 3
          ? Cloud
          : code <= 48
            ? CloudFog
            : code <= 67 || (code >= 80 && code <= 82)
              ? CloudRain
              : code < 95
                ? Snowflake
                : CloudLightning;
  return <Icon aria-label={condition(code)} strokeWidth={1.45} />;
}
export function ForecastView({
  data,
  fahrenheit,
  toggle,
  morning,
  pin,
}: {
  data: Forecast;
  fahrenheit: boolean;
  toggle: () => void;
  morning: boolean;
  pin: () => void;
}) {
  const temperature = (n: number) => degrees(n, fahrenheit);
  return (
    <div className="forecast-view">
      <h2>
        {data.city} {data.country && <small>· {data.country}</small>}
      </h2>
      <div className="current-weather">
        <Sky code={data.code} />
        <button
          onClick={toggle}
          aria-label={fahrenheit ? 'Switch to Celsius' : 'Switch to Fahrenheit'}
        >
          {temperature(data.temperature)}
          <small>{fahrenheit ? 'F' : 'C'}</small>
        </button>
      </div>
      <p>{condition(data.code)}</p>
      <ol>
        {data.days.map((d, i) => (
          <li key={d.date}>
            {i
              ? new Date(d.date + 'T12:00:00').toLocaleDateString('en', {
                  weekday: 'short',
                })
              : 'Today'}
            <Sky code={d.code} />
            <span>
              {temperature(d.high)} <span>{temperature(d.low)}</span>
            </span>
          </li>
        ))}
      </ol>
      <footer>
        <label>
          <input type="checkbox" checked={morning} onChange={pin} /> Show on
          mornings
        </label>
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo
        </a>
      </footer>
    </div>
  );
}
