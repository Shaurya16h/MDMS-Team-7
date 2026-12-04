# MDMS Team 7

A local training application for customers, zone administrators and enterprise administrators. The React and TypeScript interface uses Vite, Axios and React Router. JSON Server stores the records in `db.json`.

## Run the application

Run `npm ci` once. Start `npm run server` in one terminal and `npm run dev` in a second terminal. Open the Vite address. The API listens on 127.0.0.1:3000. Vite forwards requests from `/api` to it.

| Area | Account in the checked-in training data |
| --- | --- |
| Enterprise | enterprise@example.test |
| North Zone | shany75@hotmail.com |
| Customer with bills and hourly readings | customer-1-1@example.com |
| Deactivated customer for the login demo | customer-1-11@example.com |

The seeded demo password is `Training2026`. Each account has its own salted password hash. Newly created accounts receive a randomly generated password. The addresses in the fixture are sample data.

## Demonstrate Phase 2

1. Open `/zone/meters` while signed out and sign in as the North Zone administrator. Refresh the filtered table, then try `/enterprise/users` to see Access denied.
2. Add a customer under User Management. Open `/dev/mailbox` to see the credentials message. Forgot password sends a link to the same preview. The link expires after 30 minutes and becomes unusable after a successful reset.
3. To import meters, upload a CSV whose header is `meterNumber,ownerId,address`. Use an existing customer ID from your zone. Review the per-row validation and confirm. Meter export includes all rows matching the active filters.
4. Choose meters and dates in Zone Reports and download the CSV. A customer can download or print an individual bill. Enterprise can export the filtered audit log as CSV or PDF.
5. To display the Enterprise Google Map, copy `.env.example` to `.env`, enter your trainer-issued browser Maps JavaScript API key, and restart Vite. Restrict that key to the Maps JavaScript API and your demo origin in Google Cloud. The map uses the cities and coordinates in the zone records.

**Email delivery uses option C from the brief.** The local training mailbox displays credentials and reset links without sending external email. Anyone running the demo can open this mailbox. Use fictional data. A server restart ends existing sessions. Records, preferences and password changes survive the restart.

## Data and checks

The checked-in database is ready to use. `npm run generate:data` replaces the fixture, including any edits made during a demo. Set the `MDMS_DB` environment variable to a separate file to generate or serve a disposable database. The seed includes 93 days of hourly samples for one meter in each initial zone. The charts use UTC dates. The original billing records are supplemented with monthly sample bills, and bill details show available daily meter readings.

Run `npm run build` for the TypeScript and production checks. Run `npm run lint` for the source checks. The implementation walkthrough and efficiency trade-offs are in `decisions.md`.
