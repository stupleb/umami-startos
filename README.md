<p align="center">
  <img src="icon.png" alt="Umami Logo" width="21%">
</p>

# Umami on StartOS

> Everything not listed in this document should behave the same as upstream Umami.
> If a feature, setting, or behavior is not mentioned here, the upstream
> documentation is accurate and fully applicable — see the Documentation section of
> `instructions.md` for links.

[Umami](https://github.com/umami-software/umami) is a cookie-free web analytics dashboard. This
package runs it with its own PostgreSQL database and splits it across two interfaces: the
dashboard, and a tracker-only proxy that is the one part visitors' browsers need to reach.

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

Three upstream images, unmodified, for x86_64 and aarch64.

| Subcontainer | Image                          | Runs                                                                                                            |
| ------------ | ------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `postgres`   | `postgres` (Alpine)            | PostgreSQL, listening on `127.0.0.1` only                                                                       |
| `umami`      | `ghcr.io/umami-software/umami` | the `migrate` oneshot (`scripts/check-db.js`), then the image's own entrypoint, serving port 3000               |
| `nginx`      | `nginx` (Alpine)               | a reverse proxy on ports 3001 and 3002 that forwards only the tracker paths to Umami, using `assets/nginx.conf` |

Start order: `pg-recover` (removes a stale `postmaster.pid`) → `postgres` → `migrate` (applies
Umami's database migrations) → `admin-password` (checks the admin account's password and applies a
pending one) → `umami` → `tracker`. Umami's own start script is told to skip the migration it
would otherwise repeat (`SKIP_DB_CHECK`).

## Volume and Data Layout

Two volumes. Umami itself writes nothing outside its database.

| Volume    | Mounted at                          | Holds                                                                              |
| --------- | ----------------------------------- | ---------------------------------------------------------------------------------- |
| `startos` | not mounted                         | `store.json`: the generated secrets, the admin password's hash and the Tracker URL |
| `db`      | `/var/lib/postgresql` in `postgres` | the PostgreSQL cluster: every website, user, event                                 |

The GeoLite2 City database that turns visitor IPs into countries and cities ships inside the
Umami image, so it is as current as the image.

## File Models

One file model, `store.json` on the `startos` volume, which holds StartOS-side state rather than
Umami configuration.

| Key                      | Seeded                                                                    | Rewritten by                                                                                |
| ------------------------ | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `postgresPassword`       | at every init, if missing                                                 | never                                                                                       |
| `appSecret`              | at every init, if missing                                                 | never                                                                                       |
| `twoFactorEncryptionKey` | at every init, if missing (64 hex characters)                             | never                                                                                       |
| `adminPasswordHash`      | by **Set Admin Password**                                                 | **Set Admin Password**                                                                      |
| `adminPasswordPending`   | by **Set Admin Password**                                                 | **Set Admin Password**, and the `admin-password` oneshot once the hash reaches the database |
| `adminUsername`          | by **Set Admin Password** (`admin` until a password reaches the database) | **Set Admin Password** and the `admin-password` oneshot, from the account's current name    |
| `trackerUrl`             | by **Set Tracker URL**                                                    | **Set Tracker URL**                                                                         |

`appSecret` signs Umami's logins and salts its visitor hashing; `twoFactorEncryptionKey`
encrypts two-factor secrets in the database.

A hand edit to the three secrets or `trackerUrl` restarts the service; the admin keys are read at
the next start:

- `postgresPassword`: PostgreSQL keeps the password it was created with, so Umami can no longer
  connect.
- `appSecret`: signs everyone out and splits the current period's unique visitors.
- `twoFactorEncryptionKey`: makes enrolled two-factor codes undecryptable.
- `adminPasswordHash`: written to the account only while `adminPasswordPending` is `true` or the
  account still accepts `umami`; it must be a bcrypt hash.
- `adminUsername`: shown by **Set Admin Password** only; Umami never reads it.
- `trackerUrl`: used while the Tracker has an HTTPS address on its hostname, at that address's
  current port; otherwise Umami gets the preferred address and the **Set Tracker URL** task
  returns.

Umami is configured entirely by environment variables, set on every start and not editable:

| Variable                                  | Value                                                       |
| ----------------------------------------- | ----------------------------------------------------------- |
| `DATABASE_URL`                            | the local PostgreSQL                                        |
| `APP_SECRET`, `TWO_FACTOR_ENCRYPTION_KEY` | from `store.json`                                           |
| `CLIENT_IP_HEADER`                        | `x-forwarded-for`                                           |
| `DISABLE_TELEMETRY`                       | `1`                                                         |
| `DISABLE_UPDATES`                         | `1`                                                         |
| `PRIVATE_MODE`                            | `1`                                                         |
| `HOSTNAME`, `PORT`                        | `0.0.0.0`, `3000`                                           |
| `SKIP_DB_CHECK`                           | `1` on the `umami` daemon; the `migrate` oneshot has run it |
| `LINKS_URL`, `PIXELS_URL`                 | the Tracker URL followed by `/q` and `/p`                   |
| `TRACKER_SCRIPT_NAME`                     | the Tracker URL followed by `/script.js`                    |

`CLIENT_IP_HEADER` makes Umami read the visitor's IP only from `X-Forwarded-For`, which the
StartOS proxy overwrites with the real source address. Left unset, Umami would trust headers such
as `True-Client-IP` and `X-Real-IP` that any visitor can forge. On the internal tracker port no
proxy sits in front, so the calling service supplies the header. `PRIVATE_MODE` turns off
telemetry, the update check and the referrer favicons Umami would otherwise load from DuckDuckGo
in the dashboard viewer's browser.

The Tracker URL variables are set on the `umami` daemon only, and left unset while the Tracker
has no HTTPS address. Umami prints a `TRACKER_SCRIPT_NAME` that starts with `http` unchanged in a
website's tracking code, and appends a slug to `LINKS_URL` and `PIXELS_URL`. The script is still
served at `/script.js`.

`assets/nginx.conf` is shipped in the package and read-only.

## Dependencies

None.

## Network Access and Interfaces

Two interfaces on two separate hosts, so a domain added to one never reaches the other.

| Interface | Id        | Type  | Port | Serves                                                                                                                                                            |
| --------- | --------- | ----- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard | `ui`      | `ui`  | 3000 | all of Umami: the dashboard, login, API, share pages                                                                                                              |
| Tracker   | `tracker` | `api` | 3001 | `/script.js`, `/api/send`, `/recorder.js`, `/api/record`, `/api/websites/<id>/recorder` (replay settings), `/p/…` (pixels), `/q/…` (links); 404 for anything else |

Visitors' browsers load `/script.js` from the Tracker and post to `/api/send` on the same host.

The StartOS proxy adds `X-Forwarded-For` on both interfaces; nginx passes it through unchanged.

### Internal tracker port

Port 3002, on host `internal-tracker`, serves the same paths as the Tracker. It is bound without
an interface, so only other services on this server reach it, at its bridge address; it is never on
the LAN or a domain. No StartOS proxy sits in front of it, so Umami takes the visitor's address
from whatever `X-Forwarded-For` the calling service sends: a dependent must set that header to its
visitor's address. Any service on the server can send visits with any address on this port.

A dependent imports `internalTrackerHostId` and `internalTrackerPort` from `startos/utils.ts` and
resolves the address with `sdk.host.getBridgeAddress`.

## Installation and First-Run Flow

Install generates the database password, `APP_SECRET` and `TWO_FACTOR_ENCRYPTION_KEY`, and raises
a critical task to run **Set Admin Password**, so the service cannot start before an admin
password exists, and an important one to run **Set Tracker URL**.

Umami's first migration seeds an `admin` account with the password `umami`. On every start the
package runs the migrations itself, then reads the account's password hash from the database
before the Umami daemon opens its port. It writes the stored hash to the account when a password
is pending or when the account still accepts `umami`, and fails the start when the account
accepts `umami` and no password has been set. The default password is therefore never reachable.

The package keeps only the password's bcrypt hash, in the format Umami writes itself. The
password is shown once, by the action that generates it.

## Actions

**Set Admin Password** (`set-admin-password`) — generates a 32-character password for the
built-in admin account, stores it, and returns the username and password.

- **When to run it:** at install (the task asks for it), or when the admin password is lost.
- **What it changes:** the admin's password in Umami's database, and `adminPasswordHash` in
  `store.json`. It targets the account Umami seeded at install by its id, so it still works after
  the account is renamed in Umami.
- **Cost:** seconds; no restart. While the database is running it applies the password at once;
  otherwise it marks it pending and the next start applies it.
- **Repeat safety:** every run replaces the previous password. Umami signs that account out of
  every session. Its API keys keep working, and two-factor authentication on it is left as it
  is.
- **Failure:** if that account has been deleted inside Umami, it fails with "The Umami admin
  account no longer exists"; sign in as another admin and manage users from Umami instead. Run
  while Umami is stopped, the action cannot tell: the next start logs the same message, leaves
  the password pending, and starts Umami anyway.

**Set Tracker URL** (`set-tracker-url`) — offers the Tracker's HTTPS addresses and stores the one
Umami shows in a website's tracking code and builds link and pixel URLs on.

- **When to run it:** once the Tracker has the address your sites' visitors use (the task asks),
  and whenever that address changes.
- **What it changes:** `trackerUrl` in `store.json`, and with it `LINKS_URL`, `PIXELS_URL` and
  `TRACKER_SCRIPT_NAME`.
- **Cost:** the service restarts to apply it.
- **Repeat safety:** every run replaces the choice. The choice follows its hostname to whatever
  port the Tracker serves it on. While the Tracker has no HTTPS address on that hostname, Umami
  gets the preferred one (a public domain, else the `.local` address), and the chosen hostname is
  used again if it comes back.

## Tasks

**Set Admin Password** — `critical`, raised at install while `store.json` holds no admin
password hash. Running the action clears it, and it does not come back: later runs only rotate
the password.

**Set Tracker URL** — `important`, raised while no Tracker URL is stored or the Tracker has no
HTTPS address on the stored one's hostname, pre-filled with the preferred address. Choosing an
address, or that hostname coming back, clears it. Umami keeps running meanwhile.

## Health Checks

Two checks are shown in the UI, one per daemon a user reaches. Each reports Starting until its
grace period ends.

| Check     | Probes                                                 | Grace period | Failure means                                                                                                          |
| --------- | ------------------------------------------------------ | ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Dashboard | `GET /api/heartbeat` on port 3000, retried three times | 60 s         | Umami is not serving. Its log shows why; a failed `migrate` or `admin-password` oneshot keeps it from starting at all. |
| Tracker   | nginx listening on port 3001                           | 10 s         | nginx did not start. It only starts once the Dashboard check passes.                                                   |

PostgreSQL has an internal readiness check (`pg_isready`, also retried three times) that gates
the rest and is not shown in the UI. Both retries exist because one failed poll stops every
daemon that depends on the checked one.

## Backups and Restore

The database is dumped with `pg_dump` and replayed on restore; its files are never copied. The
`startos` volume is backed up whole, so the restored instance keeps its secrets, its admin
password hash, its Tracker URL and its two-factor encryption key, all matching the restored
database.

Nothing is excluded, and a restored instance needs no further steps.

## Limitations and Differences

What works differently from a standard Umami install, or isn't available.

1. The session replay snippet uses the address the dashboard was opened on. Replace that address
   with the Tracker's before pasting it into a site.
2. Share pages (`/share/…`) are served only by the Dashboard interface; the Tracker does not
   forward them.
3. Telemetry, the update notice and referrer favicons are off and cannot be turned on.
4. The tracker script and collect endpoint keep their default paths, `/script.js` and
   `/api/send`; renaming them is not exposed.
5. No Redis, ClickHouse, Kafka or MCP endpoint, and no `BASE_PATH`: Umami runs at the root of
   each interface.

---

## Quick Reference for AI Consumers

```yaml
package_id: umami
image: ghcr.io/umami-software/umami
architectures: [x86_64, aarch64]
subcontainers: [postgres, umami, nginx]
volumes:
  startos: not mounted (store.json)
  db: /var/lib/postgresql
file_models:
  - startos/store.json
startos_managed_env_vars:
  - DATABASE_URL
  - APP_SECRET
  - TWO_FACTOR_ENCRYPTION_KEY
  - CLIENT_IP_HEADER
  - DISABLE_TELEMETRY
  - DISABLE_UPDATES
  - PRIVATE_MODE
  - HOSTNAME
  - PORT
  - SKIP_DB_CHECK
  - LINKS_URL
  - PIXELS_URL
  - TRACKER_SCRIPT_NAME
dependencies: none
interfaces:
  ui: { type: ui, port: 3000 }
  tracker: { type: api, port: 3001 } # 3002 on host internal-tracker serves the same paths, bridge-only, no interface
actions:
  - set-admin-password
  - set-tracker-url
tasks:
  - { action: set-admin-password, severity: critical }
  - { action: set-tracker-url, severity: important }
health_checks:
  - umami
  - tracker
```
