# QLESS — Smart Bank Queue Management App

> *"Book Your Token, Skip the Wait."*

A mobile-first, Stitch-aligned prototype built with **React, TypeScript, Vite, Tailwind CSS, React Router, and Vitest**.

Demo only. Not affiliated with any bank. Branches and queue data are sample data labelled **Demo Data**. No real bank connections exist, and the app never collects Aadhaar, bank account numbers, PINs, or UPI credentials.

---

## Features

- **Customer Flow (Mobile-first bottom nav):**
  Splash → Login / Register → State → City → Area → Bank → Branch → Service (7 services) → Waiting Time Range → Confirmation → Live Tracking → Dashboard & History.
  - One active token per customer with cancel confirmation modal.
  - Turn-approaching alert when **3 or fewer** people are ahead.
  - Emergency priority request with a reason.
- **Staff Flow (Desktop sidebar + mobile menu, branch-scoped):**
  Separate login (`sessionStorage` per tab so customer & staff can stay logged in simultaneously), live waiting queue, Call Next, Start Serving, Completed, Absent, multi-counter Open / Pause / Close with assigned service editing, and Emergency Management with a timestamped decision log.
- **Live Cross-Tab Queue Engine:**
  - `localStorage` + `BroadcastChannel` (`qless_sync_v1`) syncs changes instantaneously across open tabs.
  - Atomic locking via Web Locks API prevents two counters from claiming the same token.
  - Wait estimates always display as an **80%–125% range** (never a single exact promise).
  - No eligible open counter displays **`Queue paused`**.
- **Network Resilience:**
  Shows Online / Offline / Server Unreachable status, `Last updated` timestamp, stale warnings, disabled mutating actions when offline, automatic resync on reconnect, and a **Simulate Server Failure** toggle on `/network`.

---

## Demo Logins

| Role | Email / ID | Password | Scope |
| :--- | :--- | :--- | :--- |
| Customer | `asha@demo.qless` | `demo1234` | Customer app (can book & track) |
| Customer | `rohan@demo.qless` | `demo1234` | Customer app |
| Staff | `staff.tnagar@demo.qless` | `staff1234` | State Bank of India — Chennai, T. Nagar |
| Staff | `staff.bnb@demo.qless` | `staff1234` | State Bank of India — Andheri West |
| Staff | `staff.stb@demo.qless` | `staff1234` | Indian Bank — Bandra East |

*(You can also register a new demo customer account directly from `/auth`.)*

---

## Quick Start

```bash
npm install
npm run dev
```

Run unit tests for the queue logic:

```bash
npm test
```

Production build:

```bash
npm run build
```

---

## Testing Live Two-Tab Sync

1. Open the running app URL in **Tab 1**, sign in as **Asha Mehta** (`asha@demo.qless` / `demo1234`), and book a token at **State Bank of India — Andheri West** (or **Chennai, T. Nagar**).
2. Open the same URL in **Tab 2**, click **Staff Console Login**, and sign in as **Priya Nair** (`staff.bnb@demo.qless` / `staff1234`).
3. Confirm the newly booked token appears immediately in Tab 2's **Live Waiting Queue**.
4. In Tab 2, pause/open counters, approve an emergency request, click **Call Next Customer**, then mark **Completed** or **Absent**. Observe Tab 1 update position, wait range, and turn-approaching alerts in real time.

---

## Swapping the Mock Data Layer for Supabase

All screens and contexts talk exclusively through the `QueueRepository` interface in `src/data/repository.ts`.

To migrate to Supabase:
1. Create a `src/data/supabaseRepository.ts` implementing `QueueRepository`.
2. Replace `localStorage` reads/writes with Supabase Postgres queries and atomic RPC calls (e.g., `SELECT ... FOR UPDATE SKIP LOCKED` for `callNextToken`).
3. Replace `BroadcastChannel` inside `subscribe()` with Supabase Realtime (`supabase.channel(...).on('postgres_changes', ...)`).
4. Replace `sessionStorage` auth methods with `supabase.auth`.
5. Export the new instance from `src/data/mockRepository.ts` (or a dedicated `src/data/index.ts`).
