import { fetchLiveTaipeiWeather } from '../core/weather.js?v=2026.12.22-1';
import { fetchLiveYouBike } from '../core/youbike.js?v=2026.12.22-1';

const WEATHER_POLL_MS = 15 * 60 * 1000;
const YOUBIKE_POLL_MS = 2 * 60 * 1000;
const ONBOARDED_KEY = 'exitbite_onboarded_v1';

/**
 * Non-blocking live neighborhood feeds: Open-Meteo Taipei weather + YouBike 2.0 station counts.
 */
export function startLiveFeeds({ getZones, onWeatherUpdated, onYouBikeUpdated }) {
  let lastWeatherFetchAt = 0;
  let lastYouBikeFetchAt = 0;

  const refreshWeather = ({ force = false } = {}) => {
    if (!force && document.hidden) return;
    lastWeatherFetchAt = Date.now();
    fetchLiveTaipeiWeather().then((ok) => {
      if (ok && typeof onWeatherUpdated === 'function') {
        onWeatherUpdated();
      }
    });
  };

  const refreshYouBike = ({ force = false } = {}) => {
    if (!force && document.hidden) return;
    lastYouBikeFetchAt = Date.now();
    fetchLiveYouBike(getZones()).then((ybMap) => {
      if (ybMap && typeof onYouBikeUpdated === 'function') {
        onYouBikeUpdated(ybMap);
      }
    });
  };

  refreshWeather({ force: true });
  refreshYouBike({ force: true });
  const weatherTimer = setInterval(() => refreshWeather(), WEATHER_POLL_MS);
  const youbikeTimer = setInterval(() => refreshYouBike(), YOUBIKE_POLL_MS);

  const onVisibilityChange = () => {
    if (document.hidden) return;
    const now = Date.now();
    if (now - lastYouBikeFetchAt >= YOUBIKE_POLL_MS) {
      refreshYouBike();
    }
    if (now - lastWeatherFetchAt >= WEATHER_POLL_MS) {
      refreshWeather();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  return {
    refreshWeather,
    refreshYouBike,
    dispose() {
      clearInterval(weatherTimer);
      clearInterval(youbikeTimer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    },
  };
}

/**
 * First-visit onboarding micro-hint (auto-fades after 4.5s or first interaction).
 */
export function initOnboardingHint(onboardingHintEl) {
  if (!onboardingHintEl) return;
  let alreadyOnboarded = false;
  try {
    alreadyOnboarded = Boolean(window.localStorage.getItem(ONBOARDED_KEY));
  } catch {
    alreadyOnboarded = false;
  }
  if (alreadyOnboarded) return;

  try {
    window.localStorage.setItem(ONBOARDED_KEY, '1');
  } catch {
    // Ignore storage errors
  }
  onboardingHintEl.hidden = false;
  requestAnimationFrame(() => onboardingHintEl.classList.add('show'));

  let dismissed = false;
  let hintTimer = null;
  const dismissHint = () => {
    if (dismissed) return;
    dismissed = true;
    if (hintTimer) clearTimeout(hintTimer);
    onboardingHintEl.classList.remove('show');
    window.removeEventListener('pointerdown', dismissHint);
    window.removeEventListener('keydown', dismissHint);
    setTimeout(() => {
      onboardingHintEl.hidden = true;
    }, 320);
  };
  hintTimer = setTimeout(dismissHint, 4500);
  window.addEventListener('pointerdown', dismissHint, { once: true, passive: true });
  window.addEventListener('keydown', dismissHint, { once: true });
}
