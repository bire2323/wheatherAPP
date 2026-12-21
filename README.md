# Live Weather Dashboard

A React 19 and Tailwind CSS v4 weather dashboard powered by OpenWeatherMap.

## Setup

1. Copy `.env.example` to `.env`.
2. Set `VITE_OPENWEATHER_API_KEY` to an OpenWeatherMap API key.
3. Run `npm install`.
4. Run `npm run dev`.

The browser exposes Vite `VITE_` variables. For production, use a backend or serverless proxy to protect a secret API key.

## Scripts

- `npm run dev` - start the development server
- `npm run build` - create a production build
- `npm run lint` - run ESLint
- `npm test` - run weather calculations, unit, notification, and timezone tests

## Forecast intelligence

The Forecast view charts temperature and feels-like values for the next 24 hours, daily high/low ranges, and forecast precipitation probability and amounts. Calendar dates and local times use an IANA timezone resolved from the forecast coordinates, including daylight-saving transitions. The calendar is limited to the OpenWeatherMap 5-day / 3-hour forecast window; it is not a long-range forecast.

The dashboard derives summaries and trend notes from the returned current and forecast measurements. Historical observations are not available through the configured endpoints and are not synthesized. The current UV endpoint does not provide daily maximum UV. Official weather alerts require an eligible One Call subscription, which has not been verified. Weather Maps 2.0 tile requests returned HTTP 401 for this account, so the map remains unavailable rather than displaying decorative or simulated layers.

Browser notifications require the user to select notification preferences and explicitly grant browser permission. They are evaluated only while the dashboard is open; this application does not include a service worker for background notifications.
