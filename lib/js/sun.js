/**
 * Sunrise / sunset helpers, based on the weather forecast's "tide" data.
 * Used for the sunrise/sunset complication and for automatic night (red) mode.
 */

/** Fallback night window when no sun data has synced yet: 19:00 - 07:00. */
const FALLBACK_NIGHT_START = 19 * 60;
const FALLBACK_NIGHT_END = 7 * 60;

function forecastOf(weatherSensor) {
  // firmware 4.2 names it getForecast(); the typings (and older levels) getForecastWeather()
  return typeof weatherSensor.getForecast === 'function'
    ? weatherSensor.getForecast() : weatherSensor.getForecastWeather();
}

/** Today's forecast: { high, low, index } (index as the current-weather icons), or null. */
export function todayForecast(weatherSensor) {
  try {
    const f = forecastOf(weatherSensor);
    const d = f && f.forecastData;
    if (!d || !d.count || !d.data || !d.data[0]) return null;
    const { high, low, index } = d.data[0];
    if (high === undefined || low === undefined || (high === 0 && low === 0 && index === 0)) return null;
    return { high, low, index: index || 0 };
  } catch (e) {
    return null;
  }
}

function sunTimes(weatherSensor) {
  try {
    const forecast = forecastOf(weatherSensor);
    const tide = forecast && forecast.tideData;
    if (!tide || !tide.count || !tide.data || !tide.data[0]) return null;
    const { sunrise, sunset } = tide.data[0];
    if (!sunrise || !sunset) return null;
    const rise = sunrise.hour * 60 + sunrise.minute;
    const set = sunset.hour * 60 + sunset.minute;
    // missing or equal times aren't a day (near the poles the sun may not rise or set at all)
    if (!(rise >= 0 && set >= 0) || rise === set) return null;
    return { rise, set, sunrise, sunset };
  } catch (e) {
    return null;
  }
}

/**
 * True while the sun is up at `now` (minutes since midnight). In a northern summer it can
 * set after midnight, so the day runs over midnight when the sunset is the earlier time.
 */
function isDay(t, now) {
  return t.rise < t.set ? now >= t.rise && now < t.set : now >= t.rise || now < t.set;
}

/** True between sunset and sunrise (or 19:00-07:00 without data). */
export function isNight(weatherSensor, timeSensor) {
  const now = (timeSensor.hour || 0) * 60 + (timeSensor.minute || 0);
  const t = weatherSensor ? sunTimes(weatherSensor) : null;
  return !isDay(t || { rise: FALLBACK_NIGHT_END, set: FALLBACK_NIGHT_START }, now);
}

/** The next sunrise or sunset: { type, hour, minute } or null. */
export function nextSunEvent(weatherSensor, timeSensor) {
  const t = sunTimes(weatherSensor);
  if (!t) return null;
  const now = (timeSensor.hour || 0) * 60 + (timeSensor.minute || 0);
  const day = isDay(t, now);
  const ev = day ? t.sunset : t.sunrise;
  return { type: day ? 'sunset' : 'sunrise', hour: ev.hour, minute: ev.minute };
}
