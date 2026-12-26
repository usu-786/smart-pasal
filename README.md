# SajiloBiz

**Your Business. Your Voice. One Simple Platform.**

SajiloBiz is a universal business-management app for Nepal — a shop, restaurant,
clinic, school, workshop, farm, agency or startup can all run on it. Pick your business
type during setup and the app turns on the right tools. The interface is picture-first,
bilingual (English / नेपाली), works offline, and includes a voice assistant that answers
in Nepali, English or Hindi.

This repository contains **Phase 1** of the platform: business registration, industry
selection, a universal dashboard, module activation, adaptive navigation, settings, and
the first version of the voice assistant.

## What is working in Phase 1

| Area | Status |
| --- | --- |
| Rebrand to SajiloBiz (app, landing, admin, PWA icons, manifest) | Done |
| Business registration + 6-step setup wizard | Done |
| 16 industry presets with recommended modules | Done |
| Module activation (wizard + Settings) with live navigation filtering | Done |
| Universal dashboard (tiles, alerts, stats, charts, categories filtered by active modules) | Done |
| Industry-aware product categories | Done |
| Voice assistant: page navigation, real-data questions, add-customer with confirmation | Done (deterministic, no LLM yet) |
| Offline PWA + service worker | Done |

Voice uses the browser Speech Recognition and Speech Synthesis APIs. When a browser
does not support voice, the same panel accepts typed commands.

## The 16 business types

Retail shop · Restaurant & café · Hospital & clinic · School & tuition · Manufacturing ·
Construction · Wholesale & distribution · Agriculture & farm · Transport & logistics ·
IT & services · Real estate · Salon & beauty · Online shop · Travel & tours ·
Freelance & agency · Startup

Each preset enables only modules that already work in the app, so there are no dead
buttons. Everything can be changed later in **Settings → Business type & modules**.

## Modules

| Module | What it does |
| --- | --- |
| Dashboard | Today's money, alerts, shortcuts, charts — filtered to active modules |
| Inventory | Stock overview, low/out lists, warehouse value |
| Products | Items with photos, units (pcs / kg), prices, barcode |
| Sales (POS) | Billing, cash / eSewa / Khalti, udhar, bill printing with bank QR |
| Purchases | Buying stock, supplier bills, payments |
| Assemblies / Adjustments / Packages / Shipments | Kit building, stock corrections, repacking, deliveries |
| Customers | Directory, ledger, udhar balance |
| Suppliers | Directory, payable balance |
| Udhar / Debit | Credit given to customers, money owed to suppliers |
| Employees / Attendance | Staff, attendance and salary |
| Expenses | Shop expenses by category |
| Reports | Sales, profit, stock, exports |
| Gallery | Business photos |
| Settings | Profile, language, theme, bank + QR, business type + modules, setup guide |
| Voice assistant | Open pages, read live numbers, add a customer after confirmation |

Dashboard and Settings are always on. The default business type is **Retail shop**.

## Voice assistant — example commands

English: `today's sales`, `low stock`, `how much udhar?`, `how many customers?`,
`add customer Sita`, `open reports`.

नेपाली: `आजको बिक्री`, `स्टक कम`, `कति उधारो?`, `ग्राहक सीता थप`, `रिपोर्ट खोल`.

हिन्दी: `आज की बिक्री`, `कम स्टॉक`, `कितना उधार?`, `ग्राहक सीता जोड़ो`, `रिपोर्ट खोलो`.

Rules built into the assistant:

- It only reads data that is already saved. It never invents numbers.
- If a module is turned off it says so instead of pretending.
- Adding a customer always asks for confirmation before saving.
- Commands are typed or spoken; nothing is sent to an LLM in Phase 1.

## Run it locally

Requires Node.js 20+.

### 1. Static demo (simplest)

```bash
node serve.mjs
```

Open `http://127.0.0.1:8091/index.html`. Demo login: `demo@smartpasal.com` / `demo123`.
Demo data lives in the browser only.

### 2. Full app with accounts and server storage

1. Create a free Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Copy `.env.example` to `.env` and fill in your Supabase URL, anon key and service key.
   Keys stay on this machine — never commit `.env`.
3. Start the server:

```bash
node server.mjs
```

Open `http://127.0.0.1:8091/`. New signups are **pending** until a superadmin approves
them in `admin.html`. The superadmin signs in through the same form and is redirected
automatically.

Windows launcher: `start-smartpasal.cmd` (keep the filename; it is referenced by the
deployed server).

## Install as an app

Open the site in Chrome or Edge → install / “Add to Home screen”. The PWA manifest,
icons and service worker (`sajilobiz-v22`) provide an offline shell. Data is stored in
the browser when running in demo mode and synced to the server when accounts are used.

## Project structure

```
index.html                 app + landing page
admin.html                 superadmin console
style.css                  app styles (dashboard, setup, voice, modules)
landing.css / auth.css     marketing + auth styles
admin.css                  admin console styles
manifest.webmanifest       PWA manifest
sw.js                      service worker (offline shell)

js/01-i18n.js              English / Nepali strings
js/02-core.js              storage, helpers, API client
js/03-demo-data.js         demo business data
js/04-data.js              data layer + derived totals
js/05b-industry.js         module registry, 16 industries, categories, presets
js/05-auth.js              login / signup / logout
js/06-nav.js               shell, dynamic navigation, routing
js/07-ui.js                toasts, modals, theme
js/08-landing.js           landing page
js/09a-shop.js             dashboard, inventory, products
js/09b-sales.js            POS + purchases
js/09c-people.js           customers, suppliers, udhar, debit
js/09d-staff.js            employees, attendance, expenses
js/09e-reports.js          reports, gallery, settings (+ module card)
js/09f-setup.js            bank QR + 6-step setup wizard
js/09g-inventory.js        assemblies, adjustments, packages, shipments
js/09h-voice.js            voice assistant (EN / NE / HI)
js/10-export.js            CSV / JSON export
js/11-boot.js              boot, auth screen, notifications

js/admin*.js               superadmin console
server.mjs                 Node API + static server
serve.mjs                  static-only server
lib/store-*.mjs            memory / Supabase stores
supabase/schema.sql        database schema
assets/brand, assets/icons brand + PWA images
```

Private files (`.env`, `lib/`, `supabase/`, `server.mjs`, `package.json`) are never
served publicly by the production server.

## Testing checklist

1. `node serve.mjs` and open the app on desktop and a phone-width window.
2. Sign in with the demo account and choose **Settings → Open setup guide**.
3. Walk all six steps: business type → profile + staff/branch count → modules → products
   → staff → bank. Confirm “Skip this step” is available on every optional step.
4. Finish setup. Check that the sidebar only shows the modules you enabled and that the
   dashboard hides tiles, stats and alert tabs for disabled modules.
5. In Settings, switch business type (for example School), save, and confirm the menu
   updates immediately. Re-enable a module and confirm it reappears.
6. Open the voice panel (mic button). Type `today's sales`, `low stock`, and
   `add customer Test`. Confirm the customer prompt appears and nothing is saved until
   you tap **Yes, add**.
7. Switch the voice language to नेपाली and try `आजको बिक्री`; switch to हिन्दी and try
   `आज की बिक्री`.
8. Switch the whole app to Nepali (Settings → Language) and repeat steps 3–6.
9. Reload while offline (DevTools → Network → Offline) and confirm the app shell opens.

## Security notes

- Passwords are stored as scrypt hashes only; plaintext passwords are never stored or
  printed.
- The service-role / Supabase secret belongs in `.env` on this machine only. It must
  never be placed in front-end code or shared in chat.
- All critical writes (bills, purchases, payments, edits, customer creation) go through
  confirmation or an explicit save action.

## Roadmap (next phases)

1. AI assistant with real tool-calling and conversation memory.
2. Photo/OCR-assisted onboarding and product entry.
3. More industries and deeper per-industry forms.
4. Multi-branch management and role-based permissions.
5. Native Android/tablet build (Flutter) sharing the same API.
6. Advanced AI BI reports with export and scheduled summaries.
7. SaaS tiers and billing.
