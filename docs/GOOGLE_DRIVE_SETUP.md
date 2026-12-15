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
- Every save creates a new file. Previous files remain available by ID. Monitor account quota. Staging does not load the OAuth client.
- If the user separately enables original-export archiving, the app creates a
  `Raw Files` subfolder and uploads only successfully recognised XPENG ZIPs.
  Each retained file is preserved byte for byte and marked with its SHA-256
  digest so duplicates can be skipped. Optional ZIP optimization requests permission to download originals for local comparison. Only after separate confirmation can it move verified redundant ZIPs to Drive trash. It excludes GPX and history backups.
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

Use one XPENG Analytics folder directly under My Drive. Keep Raw Files (or the legacy Original XPENG exports folder) and Original GPX files inside it. The app requires one owner matching the signed-in user and no other reader, group, domain or link. It checks managed files visible to drive.file. Moved, ambiguous, missing known folders, shortcuts and shared drives block writes. Review Manage access and retry saving after correcting access. Each upload is checked again. A request already delivered cannot be recalled.

## Troubleshooting sync in 3.0.2

The application still requests only `drive.file`. When reading root metadata fails with 403 or 404, a filtered search using the [Drive root alias](https://developers.google.com/workspace/drive/api/guides/folder) verifies membership. The returned folder ID must match the managed folder and its parent must agree across independent reads. Permissions and account checks still apply.

Local diagnostic codes start with D. ROOT identifies the root lookup, LIST the file inventory, MAIN the application folder, ZIP or GPS an archive folder, FILE a managed file and ACL an access list. The suffix identifies an HTTP status or a failed check. A code is enough for troubleshooting. Never send tokens or private files.

## Outstanding live integration validation

Follow the [Drive validation scenarios](audit/RC4_MANUAL.md) with two isolated test accounts. Replacing a history or disconnecting suspends consent. Automatic upload of a rebuilt history requires a new decision.
