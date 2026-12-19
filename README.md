# Saathi Everywhere 2.0

Saathi is a mobile-first, installable demonstration for six regions across hill and forest, island, and desert communities. A visitor can explore immediately. Open the profile menu and choose My household to configure members, terrain, connectivity and consent. The initial region is Eastern Himalayas and the initial language is English.

## Run the application

Use Node 24. Install dependencies at the repository root.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

With no DATABASE_URL, local development uses a file-backed PGlite database in the ignored .pgdata directory. The default port is 3000. Use an empty saathi schema name and PostgreSQL 15 or later. The first migration creates its own private schema and the saathi_app role. Only run the migration with a database owner who can create these objects. The schema is in server/db. Sync uses an opaque random cookie and a matching per-household request token. The PostgreSQL adapter scopes household operations to a transaction and the non-superuser application role. The staff table policies are tested separately from the device classroom.

To build and run the production client with Express, use the following commands.

```sh
npm test
npm run build
node tests/artifact.mjs
npm start
```

On Replit, use the same installation, DB initialization, build, and start commands. Configure the secrets and APP_ORIGIN with the project's HTTPS origin. Keep the platform-assigned PORT. Use persistent PostgreSQL for hosted Express. Do not commit a local .env or database. PWA installation needs HTTPS or localhost. Load the production site online once and wait for the service worker to activate before testing offline reloads.

## GitHub, Vercel, Render and Supabase

The repository root contains the Vite frontend, the Express API and the PostgreSQL migration. Both deployments track the main branch. No database password, privileged token or model key belongs in Git or in a browser variable.

1. Push this repository to GitHub. Give the Vercel and Render integrations access to that repository.
2. In Supabase, first check that the saathi schema and the saathi_app and saathi_runtime roles are unused. With the migration owner connection configured locally in DATABASE_URL, run `npm run db:migrate` and `npm run db:seed`. Apply `server/db/runtime.sql` once as the owner and assign a random password privately to saathi_runtime. Keep the schema outside the Data API's exposed schema list.
3. Create a Render Node web service from the root. Choose the free instance, use `npm ci --omit=dev` to build, `npm start` to start, and `/healthz` for health checks. Set API_ONLY=true, NODE_ENV=production, APP_ORIGIN to the exact Vercel HTTPS origin without a trailing slash, and DATABASE_URL to the TLS-verified Supabase pooler connection string for saathi_runtime. Use the pooler host and port shown under Connect, with the project reference after the login name. Without a database, API-only mode serves practice guides and disables cloud writes.
4. Verify the API destination in `vercel.json` matches your provisioned Render URL before import. Import the same repository into Vercel from the root. The project builds with `npm run build:web` and serves `dist/client`. The /api rewrite forwards requests to Render on the same browser origin. The last rewrite supports direct links to app screens.
5. Check Render /healthz and the frontend /api/health. Both should report ok and sync when PostgreSQL is connected. Reload /learn, /chat and /services directly to check single-page routing. Test optional sync with a disposable practice household, then erase it from the application.

For a Supabase shared pooler, the server uses `verify-full` and the [Supabase Root 2021 public certificate](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt) from the database dashboard. Refresh `server/db/supabase-root-2021.crt` if Supabase rotates this certificate or before its April 2031 expiry.

## Other deployment targets and configuration

The managed site uses a bundled Cloudflare Worker with the same application handler and a D1 DB binding. The Worker serves the exact generated browser files. The managed deployment applies the SQLite migration in drizzle. On this target, scoped queries provide session isolation. The PostgreSQL schema and RLS tests apply to the Express target.

- GEMINI_API_KEY enables optional server-side Gemini. The default GEMINI_MODEL is gemini-2.5-flash. The household must also opt in to question or crop photo processing through Settings. With no key the offline guide uses deterministic lookup. Questionnaire decisions, scoring, emergency escalation and routes always use code.
- ADMIN_API_KEY gates POST /api/admin/alerts and /api/admin/alerts/ingest via X-Admin-Key. Use a long random secret from a secret manager. Never expose it to the client. Leave unset to disable publishing alerts.
- ALERT_FEED_URL must be an HTTPS URL whose exact hostname appears in ALERT_SOURCE_ALLOWLIST. Configure trusted domains only. The feed accepts one CAP XML alert or a JSON record or array using region codes EH, EG, SU, AN, WR, ET. Worker and Node support the same parser. Ingestion needs an administrator request. No public alert feed has been activated.
- APP_ORIGIN enables an explicit Express CORS origin. Cookies are HttpOnly and SameSite Strict. Sessions use two random UUIDs, a server-side digest and a separate sync token. No shared cookie signing key is required.
- The app throttles requests within each running instance. For multi-instance use, configure a shared rate limiter and review production origin, session, retention and access rules.

## Content and privacy

All sample schools, prices, facilities, shelters, routes, alert scenarios, crop timings and civic timelines are illustrative. Never use sample times or routes to obtain emergency help. The app does not contact dispatchers, medical providers, volunteer networks or government offices. Calling opens the device dialler. A saved request remains a personal reminder. Use official sources and qualified professionals for current decisions.

All 24 original lessons have three concepts, an example, a recap and five questions. These are selected maths and science topics and do not constitute a full syllabus. There are 18 fictional schools, 24 facility examples, 12 routes with 40 scheduled departures, 20 service guides, 12 sample support categories, 10 exercises, six crop calendars, 15 sample prices and 60 reference notes. Knowledge notes are original learning prompts. Their date denotes editorial review of the example, not certification of a real office or a published regulation. Official links provide starting points for verification.

- Emergency assistance in India — [ERSS](https://112.gov.in/)
- Disaster warnings — [NDMA Sachet](https://sachet.ndma.gov.in/)
- Snakebite guidance — [WHO](https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment)
- First aid — [British Red Cross](https://www.redcross.org.uk/first-aid/learn-first-aid) and [American Red Cross](https://www.redcross.org/take-a-class/resources/learn-first-aid/heat-stroke)
- Maternal danger signs — [CDC](https://www.cdc.gov/hearher/maternal-warning-signs/index.html)
- Teleconsultation — [eSanjeevani](https://esanjeevani.mohfw.gov.in/)
- Service and scheme discovery — [National Government Services Portal](https://services.india.gov.in/), [myScheme](https://www.myscheme.gov.in/) and [National Scholarship Portal](https://scholarships.gov.in/)
- Agricultural extension — [ICAR](https://icar.gov.in/)

The default storage is IndexedDB. The optional sync queue sends only selected structured activities after consent and retries while the app is open. Diary notes, plot boundaries, message history and wallet data are kept out of sync. A PIN-based AES-GCM wallet stores record labels and reminders. Other local records are readable to people with access to the browser. Use anonymous labels. Device clearing can destroy local records. Use Settings to erase a household and its synced activity while the session is valid.

## Coverage and limits

The main navigation, terrain choices and selected prompts include English, Hindi, Bengali, Odia and Santali. The lesson library and many forms are in English. Hindi is a limited fallback. Native-speaker review is required, especially for Santali and emergency wording. Speech relies on browser support and may use network services. The keyword symptom guide cannot detect every emergency or language variation.

The locally stored classroom has class codes, assignments, notices and attendance. It does not authenticate school staff or distribute work to other devices. Mitra mode is for supervised local use. It does not establish an authenticated remote volunteer session. Status reports, follow-up reminders and impact summaries are device-scoped. The farm map uses a generated practice image and permits GPS recording. The hazard diagram and 32-bar charts are exercises. The lightweight landscape and optional WebGL particles replace streaming video and fully modelled terrain. The optional online AI integration requires testing with configured credentials. General chat photos are preview-only. The crop guide accepts JPEG and WebP snapshots. No bank details or government IDs are needed.

Some extended APIs, question formats, role workflows, analytics measures, animations and translations in the engineering brief remain incomplete. Before community use, arrange clinical review, validated local datasets, staff authentication, protected device sessions, agreed provider integrations, offline field trials, privacy and accessibility audits. The automated checks cover server operations, household and teacher SQL policies, emergency cases, lesson structure, encryption and precache completeness. A physical offline device test, Lighthouse score and live Gemini verification are still outstanding.

## Three-minute walkthrough

1. **0–25 seconds.** Cache the production site. Choose Pathshala, select Grade 6, open a lesson and use Practise. Try the question again offline.
2. **25–50 seconds.** In Krishi Map select Add plot, tap three corners, give the plot a nickname and save. Open Crop watch to pair a sample leaf image with a visible observation.
3. **50–70 seconds.** Open Swasthya Setu and the symptom guide. Use the test phrase “snake bite” to review the emergency card without dialling.
4. **70–95 seconds.** Switch to Islands on Home, choose Gati, then Find routes. Inspect the ferry, transfer time, fare and hazard notice.
5. **95–115 seconds.** Open Sachet. With permission from people nearby, start the audible practice drill, silence it and acknowledge it. Review the family plan.
6. **115–145 seconds.** In Seva Kendra check a residence certificate and save its checklist. Draft a complaint, edit missing facts and confirm locally to enable export.
7. **145–180 seconds.** Open Ask Saathi, type or say “Plan a journey” and open the resulting travel card. Switch terrain to compare. Review recorded activities under My impact.
