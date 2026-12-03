# Umami

## Documentation

- [Umami documentation](https://docs.umami.is) — adding websites, the tracker, reports and the dashboard

## What you get on StartOS

Two interfaces:

- **Dashboard** — where you sign in, add your websites and read their statistics. It doesn't need
  a public address; keep it on your LAN, Tor or VPN.
- **Tracker** — serves only the tracking script and the endpoints it reports to. This is the
  address your sites' visitors load, so it needs a public domain.

## Getting set up

1. **Run Set Admin Password.** StartOS asks for it before Umami can start. Copy the username
   and password it shows.
2. **Start Umami and sign in** on the **Dashboard** interface.
3. **Give the Tracker a public domain.** On the **Tracker** interface, add a public domain. Pick a
   name that doesn't start with `umami.`: ad blockers block tracking scripts from hosts named
   that way. Something like `stats.example.com` works.
4. **Run Set Tracker URL** and choose that domain. StartOS asks for it. Umami restarts to apply
   it.
5. **Add a website.** In the dashboard, click **Websites**, then **Add website**, and enter its
   name and domain.
6. **Copy the tracking code.** Click **Edit** on the website and copy the code under
   **Tracking code**. It loads the script from your Tracker:

   ```text
   <script defer src="https://stats.example.com/script.js" data-website-id="…"></script>
   ```

7. **Paste it into your site's `<head>`.** In Ghost, open **Settings**, find **Code injection**,
   and paste it into **Site header**.
8. **Visit your site.** The visit shows up in the dashboard within a few seconds.

## Using Umami

### Actions

- **Set Admin Password** — generates a new password for the admin account and shows it. Run it
  again whenever you lose the password. Each run replaces the previous password and signs the
  account out everywhere; its API keys keep working.
- **Set Tracker URL** — chooses the Tracker address Umami puts in tracking codes and in link and
  pixel URLs. Run it again if you give the Tracker a different domain.

### Your own visits

To keep your own visits out of the statistics, follow Umami's
[Exclude my own visits](https://docs.umami.is/docs/exclude-my-own-visits) guide.

### Replays, links and pixels

Session replays, heatmaps, links and pixels work through the Tracker too. Links and pixels already
use your Tracker's address. The session replay snippet uses the dashboard's address; swap in your
Tracker's public domain before you use it.
