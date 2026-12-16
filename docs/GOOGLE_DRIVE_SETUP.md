# Google Drive backup setup

XPENG Analytics can optionally save the latest portable `.xpeng` history in a
visible **XPENG Analytics** folder in the user's own Google Drive. The static
site uses Google Identity Services
directly; there is no XPENG Analytics backend and no client secret.

## Existing production configuration

Users can reconnect from the application with their usual account. Keep the existing Google Cloud project, Drive API, consent screen, web client and authorised production origin. Do not register public staging or expand permissions. Real integration tests require isolated accounts and a separately authorised test environment.

Use these public branding URLs:

- homepage: `https://josepinto1989.github.io/xpeng-analytics/`
- privacy policy: `https://josepinto1989.github.io/xpeng-analytics/privacy.html`

The privacy page is shipped from `web/public/privacy.html` and is linked from
both application footers. Keep it aligned with `PRIVACY.md` whenever the data
or network model changes.

The application requests only:

`https://www.googleapis.com/auth/drive.file`

This non-sensitive scope limits the app to files it creates or that the user
explicitly opens with it. Do not request full Drive access.

## Local development

Copy `web/.env.example` to `web/.env.local` and set:

```text
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
```

For a dedicated loopback simulation, set VITE_RELEASE_CHANNEL=production in the shell. Run `pnpm dev` from `web` and use an exact origin registered in the OAuth
client. `.env.local` is ignored by Git. A browser OAuth client ID is public
configuration; a client secret must never be added to this repository or to a
Vite environment variable.

## GitHub Pages

Keep the existing repository Actions variable `GOOGLE_CLIENT_ID` containing the
same browser client ID. Only the production repository exposes it to Vite as
`VITE_GOOGLE_CLIENT_ID` during the static build.

## Runtime security model

- Access tokens stay in JavaScript memory and disappear when the tab closes.
- Tokens, Google email addresses, and passwords are never written to local
  storage or included in `.xpeng` files. The account name and email are read
  into tab memory only so the interface can identify the connected account.
- The user permission ID verified by about.get scopes cached destination hints. Access tokens and email addresses remain in memory. A new connection suspends previous work, including in other tabs. Consent for sending the current history, RAW and GPS is separate and session-only.
- After verifying a save, the app keeps the latest two matching history backups and moves older matching copies, including existing ones, to Drive trash. It checks the new file checksum, vehicle model and source hashes. Unverified copies stay in place. Monitor account quota. Staging does not load the OAuth client.
- If the user separately enables original-export archiving, the app creates a
  `Raw Files` subfolder and uploads only successfully recognised XPENG ZIPs.
  Each retained file is preserved byte for byte and marked with its SHA-256
  digest so duplicates can be skipped. With ZIP archiving enabled, each XPENG ZIP import, including a repeat, reviews the entire set of matching ZIPs in Raw Files. As in 2.8, the app prefers one day of overlap and moves files whose date ranges are fully covered by retained ZIPs to Drive trash. This automatic check uses dates without comparing individual measurements. Trashed ZIPs may contain unique data. Keep independent originals if you need every reading. Each distinct GPX is kept.
- Original ZIP archiving is disabled by default and independent of automatic
  `.xpeng` updates. Originals may contain VIN and complete raw telemetry and use
  the user's Google Drive quota.
- GPX source archiving is a second disabled-by-default preference. Recognised
  `.gpx` files and GPX ZIPs are preserved in `Original GPX files`, deduplicated
  by SHA-256, and never enabled automatically with XPENG ZIP archiving.
- Uploads use a resumable session. After a recoverable interruption, the app
  asks Google how many bytes were accepted and continues from that position.
- The current copy can be restored on another computer after a fresh Google
  authorisation.
- Automatic updates operate only while the current tab remains authorised.
  A later visit may require the user to connect again.
- Disconnecting revokes the current token when possible; it does not delete
  the user's Drive file.
- The `.xpeng` file is compressed but not encrypted. Google Drive receives and
  stores it only after the user enables this optional feature.

## Destination policy

New uploads use the 2.8 folder lookup. A saved folder ID belongs to one account. Otherwise the app looks up XPENG Analytics by name and checks the parent for Raw Files, Original XPENG exports and Original GPX files. A new copy checks ownedByMe and shared on the destination before sending and checks the uploaded object. It does not request root metadata, owner permission IDs or an inventory of previous backups. Keep existing copies private and check sharing in Drive. Manual deletion of individual originals retains the more extensive hierarchy and permission checks.

## Troubleshooting sync in 3.0.4

Local diagnostic codes start with D. ROOT identifies the root lookup, LIST the file inventory, MAIN the application folder, ZIP or GPS an archive folder, FILE a managed file and ACL an access list. The suffix identifies an HTTP status or a failed check. A code is enough for troubleshooting. Never send tokens or private files.

## Outstanding live integration validation

Follow the [Drive validation scenarios](audit/RC4_MANUAL.md) with two isolated test accounts. Replacing a history or disconnecting suspends consent. Automatic upload of a rebuilt history requires a new decision.
