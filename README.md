# pulseops-mobile

React Native (Expo + TypeScript + Expo Router) mobile companion app for **PulseOps** (`pulseops-uptime-saas`). Check service uptime, inspect historical ping latency logs, read Gemini AI incident diagnoses, and run live endpoint health checks from your phone.

---

## Screenshots

| Monitors List (`app/index.tsx`) | Monitor Detail & Ping Logs (`app/monitor/[id].tsx`) |
| --- | --- |
| ![Monitors List](screenshots/monitors-list.png) | ![Monitor Detail](screenshots/monitor-detail.png) |

---

## Screens & Features (3 Screens)

1. **Monitors List (`src/app/index.tsx`)**
   - Connects to PulseOps `GET /api/status/[slug]` via a typed REST client (`src/services/pulseopsApi.ts`).
   - Uses React Native `FlatList` + `RefreshControl` (pull-to-refresh), `UP`/`DOWN` status badges, `lastLatencyMs`, loading/empty states, and an inline backend URL / status slug switcher.
2. **Monitor Detail & Incidents (`src/app/monitor/[id].tsx`)**
   - Uses `SectionList` to display open/resolved `Incident` cards (including the **Gemini AI root-cause diagnosis**) and recent `PingLog` HTTP status codes and response times (`ms`).
3. **Quick Health Check (`src/app/check.tsx`)**
   - Lets you test any `http://` or `https://` URL, taps **Ping Now**, measures round-trip latency on the device in `ms`, and reports HTTP status codes with timeout (`8s` `AbortController`) and invalid-URL handling.

---

## Tech Stack

- **Expo + React Native + Expo Router** (`src/app/`)
- **TypeScript** (strict mode, zero `any` in `src/types/monitor.ts`)
- **Core React Native Primitives** (`SafeAreaView`, `View`, `Text`, `Pressable`, `TextInput`, `FlatList`, `SectionList`, `StyleSheet.create`)

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure `.env`** (copy `.env.example` to `.env`):
   ```env
   EXPO_PUBLIC_PULSEOPS_API_URL="https://your-pulseops-app.vercel.app"
   EXPO_PUBLIC_STATUS_SLUG="pavankumarbandikallu2001"
   ```
   *(For local testing on your phone with Expo Go, use your computer's LAN IP like `http://192.168.x.x:3000` while `pulseops-uptime-saas` is running.)*

3. **Run the app**
   ```bash
   npx expo start
   ```
   - Scan the QR code in **Expo Go** on Android/iOS, or press **`w`** to test in the browser.

---

## Demo Walkthrough (30s Screen Recording)

> Record a 30-second screen recording showing:
> 1. Opening **Monitors List** and pulling down to refresh live data from PulseOps.
> 2. Tapping a monitor to view **PingLog** latencies and **Gemini AI** incident diagnosis.
> 3. Opening **Quick Health Check** and running **Ping Now** on `https://api.github.com`.
