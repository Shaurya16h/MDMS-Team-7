# MDMS Phase 1 decisions

## Branch and teammate work

The fork and upstream `main` matched at `ebe7d57` when I started. I based `feature/auth-utility-zone-admin` on the upstream enterprise feature commit `6ede318` because it already provided React Router, Recharts, a shared sidebar and header, and the team's larger JSON Server fixture. This gives the new screens the same navigation and data as the enterprise pages. The branch therefore includes that enterprise commit in its history. The old enterprise URLs redirect to their `/enterprise` equivalents, so existing bookmarks still work.

## Shared fields and form validation

`src/shared/components/forms/Fields.tsx` exports Input, Select, Toggle, and PasswordInput. Each form supplies its own rules and passes an error message to the field. The fields handle the label, hint, and error markup consistently. `useId` gives screen readers a reliable link between the input and its message, even when a page renders multiple copies of a field. Password visibility and checkbox state stay in the browser.

In a controlled field, React state tracks the value as the user types. Login and reset use this pattern so a shown error can update as the user corrects it. Meter and settings forms read all the fields together with `FormData` when the user submits. This keeps each form short and avoids state updates on every edit where live validation adds little. The reset rule requires at least eight characters, including a letter and a number. The three demo-role links are available directly from login. Sign-in, resend, and reset use local React state, so they work without waiting for a network request.

## Routing and feedback

`src/app/routes.tsx` holds the route paths. React Router nests the Zone, Enterprise, and End-user entries under the same layout. Each role gets its links from one menu configuration. Page code loads when needed, and a shared skeleton is shown while the route or its data is loading. A route error element shows 404 for a missing record and 500 for an unexpected request failure. The unknown URL, maintenance, and access-denied screens can also be opened directly.

## How zone data gets to a screen

`zoneService.ts` contains the typed Axios GET requests. `zoneLoaders.ts` reads the URL and asks those services for the data a page needs. The page reads the result with `useLoaderData`. For example, the meter page reads the search, status, and page number from the URL and sends them to JSON Server along with the demo zone ID. JSON Server returns up to eight rows and the matching row count. Bookmarking or going back to a filtered page restores its query. The router passes an abort signal to Axios so a slow request can be cancelled when the user navigates away.

All Zone Admin screens use zone ID 1, North Zone in the included fixture. Every list and details lookup includes that ID. In a later phase, the authenticated user's zone would supply this value. The customer view fetches meters for the customers on the current page and for the selected customer. Reports fetch only readings for the chosen zone, dates, and meter. A JavaScript Map groups readings by date or meter in one pass per summary. The dashboard compares average daily usage in the latest sample month with the average across available sample days. It uses the last seven or thirty sample days for the chart.

The zone screens share a typed data table, page headings, badges, and stat cards. Tables keep their row-specific rendering in the feature page. Recharts draws the trend charts using the same library as the enterprise screens.

## Demo data and GET-only behavior

The original enterprise fixture had meter owner names without a customer ID and some alerts linked to a different zone than their meter. `scripts/add-zone-demo-data.mjs` now gives every meter an owner in its own zone, adds a sample admin where needed, supplies at least 12 customers with meters per zone, and derives the cumulative reading history from each meter's latest reading. It also adds per-zone thresholds and channel preferences. Existing collection names and record IDs are kept. The End-user starter still reads `dailyData`, `weeklyData`, and `monthlyData`, so the generator includes the original starter samples.

The standard server command starts JSON Server in read-only mode. Zone forms show validation results, and meter status actions show previews. The enterprise pages use the same Axios instance for GET requests, with the inherited write actions removed or converted to previews. The shared login has no account lookup or email integration. The original billing fixture still needs full billing histories and hourly data for the broader team demo.

## Run locally

1. Run `npm ci` from the repository root.
2. Run `npm run server` in one terminal and `npm run dev` in a second.
3. Open the Vite URL and choose **Zone admin** from the login page. Use **Forgot password?** to walk through a demo reset.
4. Run `npm run build` and `npm run lint` to check the project.


# Phase 2 decisions

## Where this branch starts

The GitHub fork is Shaurya16h/MDMS-Team-7. Main at `a8311db` contains the merged Phase 1 enterprise pages, zone loaders, form components, sample database and seed scripts. Its login offered role links, its server allowed reads only, and its End-user router exposed one dashboard. The older local checkout had uncommitted changes. This feature branch starts from the pushed commit in a separate checkout. The earlier Phase 1 notes above describe the historical implementation.

## Follow one sign-in from start to finish

1. **The form** in `src/features/auth/pages/AuthPages.tsx` checks the email and sends the email and password to the local JSON Server application through Axios. It disables submit while waiting and displays the server's reason if the sign-in fails.
2. **The server** in `scripts/server.mjs` looks up the normalized email. The seed saved a separate random salt and a scrypt hash for each account. The server uses the same salt to hash the submitted password and compares the results. Only an active account with a matching password receives a random session token. Password hashing costs processing time deliberately, at login, account creation and password changes.
3. **The browser** stores this token in session storage. Remember me uses local storage so the same browser can reopen the session. Only the server knows which account a token represents. Axios attaches the token on later requests. A server restart clears its in-memory session table. Logout removes the token at both ends.
4. **React Context** makes the signed-in user's public fields available to each protected page. For example, the header reads the user's name and the table reads the user's zone. This avoids passing those values through every component. The small subscription in `session.ts` lets React update the header when a profile change or logout comes from outside the component tree.
5. **A refresh** clears React's memory. The route loader asks the server for the current account using the stored token. Concurrent loaders share this one pending lookup. A signed-out visitor goes to Login with the requested path and query saved. A successful sign-in can return to that path within the account's area.
6. **A role guard** runs before a protected loader asks for records. React Router can run parent and child loaders together, so protecting only the layout would allow an early child request. The API checks the current account on every protected request too. A customer receives owned meter records and bills. A zone administrator receives records for the assigned zone. An enterprise administrator can manage the whole organisation. Existing Admin records map to Zone, the explicit Enterprise account maps to Enterprise, and the remaining legacy roles receive the restricted End-user view.

## Follow one database change

When a zone administrator adds a customer, the browser sends the form values. The server derives the zone from the session, validates the email, creates the account, generates a temporary password, records a local credentials email and appends an audit record. These related changes share a single database write. The table then requests its current page again. Creating a zone follows the same pattern for its assigned administrator and initial thresholds.

Meter writes resolve the selected owner against the zone before saving. Deactivation keeps the record ID so existing reports and bills still reference it. User deactivation and password reset invalidate existing sessions on the server. Profile password changes verify the current password. Activation and deactivation update the dates used by the year selector. Historical seed records contain one creation and deactivation date, so repeated cycles of deactivation and reactivation cannot be reconstructed from those two fields alone.

## Password reset and local email

The brief allows a local preview mailbox. It lets the team demonstrate credentials and clickable reset links without configuring SMTP or putting mail credentials in the React application. Forgot password shows the same confirmation for every submitted email. Reset records store a digest of the random link token, its expiry, its user and its used flag. A successful reset consumes the user's outstanding links. The demonstration mailbox itself contains usable links and temporary passwords. Its contents belong on the local training machine.

## Why the tables and reports share code

`Records.tsx` uses the address bar for search terms, filters, sort order and page. Refreshing or sharing an address reproduces the same view. The API applies ownership restrictions before sorting or paging and returns the total number of matches separately. The browser usually receives ten rows. JSON Server keeps the fixture in memory, so filtering still scans the collection and sorting still costs time as the fixture grows. A database-backed service could later index zone, owner and date without changing the screens.

The CSV importer parses headers and quoted values with PapaParse. The server checks each row against the current data and checks for repeated meter numbers inside the file. Confirmation checks the batch again and saves all valid rows together only when the entire file passes. This avoids half-imported files and repeated writes of the full JSON fixture. CSV and PDF exporters load their document libraries when requested. Exports use the table filters across all matching pages.

## Why hourly samples are limited

The seed keeps 93 days of hourly consumption for one meter in each of ten zones, or 22,320 readings. One meter per zone gives all zones chart data while keeping the fixture practical to share. Other customers can legitimately have an empty hourly chart. The seed retains existing IDs and supplements customer bill histories. Reports and charts sum measured intervals. Bills retain their stored amounts.

`usage.ts` chooses the UTC boundaries of the selected calendar period, creates its empty buckets, and adds each reading to one bucket. It visits the matching readings once. A day has 24 hours, a week starts on Monday, a month has five week buckets and a year has twelve months. Separating this calculation from Recharts makes the totals independently checkable. The Google Map uses seeded coordinates and API-backed zone statistics. A trainer-issued key enables live map tiles.

## What to change in later phases

A teammate adding a new role should start with the server's area mapping and visibility rules, then update routes and menus. A teammate adding a table should define its columns and filters and reuse the existing paging and export behavior. The JSON file supports a local, single-server demo. Each mutation serializes the fixture. A shared deployment would need transactional storage, persistent server-managed sessions and private mail delivery. Saving the retention and session policy values prepares their configuration for later enforcement.
