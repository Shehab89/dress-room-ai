# Connecting Google Calendar

The Plans page has a **Connect Google Calendar** button. Google shows its own
permission screen, and the app then reads event titles and start times for the
next 60 days, read-only, straight from the browser. Nothing is stored on a
server.

## Set it up (about 10 minutes)

1. Open <https://console.cloud.google.com/> and create a project (or reuse one).
2. **APIs & Services → Library**: enable **Google Calendar API**.
3. **APIs & Services → OAuth consent screen** (Google Auth Platform):
   - App name "Dress Room", your support email, and the app's privacy page.
   - Data access / scopes: add `https://www.googleapis.com/auth/calendar.events.readonly`.
   - Audience: while testing, add your own Google account under **Test users**.
4. **Credentials → Create credentials → OAuth client ID → Web application**.
   Under **Authorised JavaScript origins** add `http://localhost:3000` and the
   live site address. No redirect URI is needed.
5. Put the client ID in `web/.env.local` (and in the hosting provider's
   environment variables):

   ```
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=1234-abc.apps.googleusercontent.com
   ```

6. Rebuild the web app.

## Before a public launch

`calendar.events.readonly` is a sensitive scope. Up to 100 test users can use
it straight away; for everyone else Google asks for app verification (a privacy
policy, a short screen recording of how the data is used, and a review that
usually takes a few days to a few weeks). Until then, people outside the test
list see an "unverified app" warning.

## Other calendars

- **Apple iCloud** has no browser permission flow. People import an `.ics` file
  (the "Import a file" link). A native iPhone app would use the system calendar
  permission instead (EventKit).
- **Outlook / Microsoft 365** can be added the same way as Google with Microsoft
  sign-in (MSAL) and the `Calendars.Read` permission. Not built yet.
