// Shared browser-test setup: fixed clock and deterministic, offline API responses.
export const NOW = new Date('2026-06-15T08:00:00+03:30');

const series = (name, n) =>
  Array.from({ length: n }, (_, i) =>
    /weather_?code/.test(name) ? [0, 2, 3, 61][i % 4] : /direction/.test(name) ? (i * 17) % 360 :
    /pressure/.test(name) ? 1010 + (i % 9) : /sunrise/.test(name) ? '2026-06-15T05:00' :
    /sunset/.test(name) ? '2026-06-15T19:30' : /is_day/.test(name) ? 1 : ((i * 7) % 23) / 2);

const day = (i) => new Date(Date.UTC(2026, 5, 15 + i)).toISOString().slice(0, 10);

function openMeteo(url) {
  const q = url.searchParams;
  const past = q.get('start_date');
  const days = past ? Math.round((Date.parse(q.get('end_date')) - Date.parse(past)) / 864e5) + 1 : Number(q.get('forecast_days') || 7);
  const date = past ? (i) => new Date(Date.parse(past) + i * 864e5).toISOString().slice(0, 10) : day;
  const block = (key, times) => {
    const names = (q.get(key) || '').split(',').filter(Boolean);
    const models = (q.get('models') || '').split(',').filter(Boolean);
    const out = { time: times };
    for (const n of names) {
      out[n] = series(n, times.length);
      if (models.length > 1) for (const m of models) out[`${n}_${m}`] = series(n, times.length);
    }
    return out;
  };
  const hours = Array.from({ length: days * 24 }, (_, i) => `${date(Math.floor(i / 24))}T${String(i % 24).padStart(2, '0')}:00`);
  const one = {
    latitude: 37.5, longitude: 57.3, utc_offset_seconds: 12600, timezone: 'Asia/Tehran',
    current: { time: hours[8], temperature_2m: 20, weather_code: 1, wind_speed_10m: 10 },
    hourly: block('hourly', hours), daily: block('daily', Array.from({ length: days }, (_, i) => date(i))),
  };
  const n = (q.get('latitude') || '').split(',').length;
  return n > 1 ? Array(n).fill(one) : one;
}

export async function preparePage(context) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.setFixedTime(NOW);
  await page.route(/^https?:/, async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname.endsWith('open-meteo.com') && !url.hostname.startsWith('geocoding')) return route.fulfill({ json: openMeteo(url) });
    if (url.hostname === 'api.met.no') {
      const timeseries = Array.from({ length: 120 }, (_, i) => ({
        time: new Date(NOW.getTime() + i * 36e5).toISOString(),
        data: { instant: { details: { air_temperature: 15 + (i % 10), wind_speed: 3 } }, next_1_hours: { details: { precipitation_amount: 0 } } },
      }));
      return route.fulfill({ json: { properties: { timeseries } } });
    }
    return route.abort();
  });
  return { page, errors };
}
