# Home Controller

A Progressive Web App for controlling your home appliances and devices,
built on top of [Home Assistant](https://www.home-assistant.io/). Anything
Home Assistant can control — including devices linked through Google Home —
shows up here with live state and controls.

Built with React, TypeScript, and Vite; installable on your phone or desktop
as a PWA.

## Features

- **Live dashboard** — devices grouped by type (lights, switches, fans,
  climate, covers, media players, locks, vacuums, scenes, scripts, sensors)
  with real-time state updates over Home Assistant's WebSocket API.
- **Controls per device type** — toggles, brightness slider for dimmable
  lights, thermostat target temperature and HVAC mode, cover open/stop/close,
  media play/pause/skip, lock/unlock, vacuum start/dock, scene and script
  activation.
- **Search and filter** — find devices by name or narrow the dashboard to a
  single device type.
- **Resilient connection** — automatic reconnect with exponential backoff if
  Home Assistant restarts or the network drops.
- **Installable PWA** — web app manifest, icons, and a service worker that
  precaches the app shell so it launches instantly.

## Why Home Assistant (and how Google Home fits in)

Google does not offer a public web API for controlling arbitrary devices
linked to Google Home. Home Assistant bridges that gap: connect your
Google-Home-linked devices to Home Assistant (via their native integrations
or the Google Assistant SDK integration), and this app controls them through
Home Assistant's open WebSocket API.

## Getting started

### 1. Prerequisites

- A running [Home Assistant](https://www.home-assistant.io/installation/)
  instance reachable from the device you'll use the app on.
- A **long-lived access token**: in Home Assistant, go to your
  **Profile → Security → Long-lived access tokens → Create token**.

### 2. Run the app

```bash
npm install
npm run dev        # development server
npm run build      # production build (outputs dist/)
npm run preview    # serve the production build locally
```

Deploy the `dist/` folder to any static host (Netlify, Vercel, GitHub Pages,
or your own server) to install it as a PWA on your phone.

### 3. Connect

Open the app, enter your Home Assistant URL (e.g.
`http://homeassistant.local:8123`) and paste your access token. The
configuration is stored locally in your browser.

> **Mixed content note:** if the app is served over HTTPS, the browser
> requires your Home Assistant URL to be HTTPS too (e.g. via
> [Home Assistant Cloud](https://www.nabucasa.com/) or a reverse proxy with
> TLS). Over plain HTTP (e.g. on your LAN) an HTTP Home Assistant URL works
> fine.

### CORS

Home Assistant's WebSocket API accepts cross-origin connections by default,
so no `cors_allowed_origins` configuration is needed for this app.

## Project structure

```
src/
  ha/
    client.ts    Home Assistant WebSocket client (auth, subscribe, services)
    config.ts    Connection settings persistence (localStorage)
    types.ts     Entity types and domain helpers
  hooks/
    useHomeAssistant.ts   React hook: connection lifecycle + entity store
  components/
    SetupScreen.tsx   Connection settings form
    Dashboard.tsx     Grouped device grid with search/filter
    DeviceCard.tsx    Per-domain device controls
    icons.ts          Domain icon map
```
