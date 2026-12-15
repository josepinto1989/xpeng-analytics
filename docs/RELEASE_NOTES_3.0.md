# XPENG Analytics 3.0.0

XPENG Analytics is a free, independent, open-source community project. It is unofficial and unaffiliated with XPENG.

## What changed

- Switch between Simple and Advanced views while keeping the same history and date range. Explore journeys, charging, battery and vehicle information in either mode.
- Review your charging curve, tariffs and XOS changes in Advanced mode.
- Daily distance and energy distinguish recorded values, confirmed inactivity and unavailable data. The line can span missing days visually. Those gaps contribute no invented measurements to totals.
- Local saves retain a previous copy when available. Conflicting tabs warn before overwriting changes.
- Drive saves create separate versions. The app checks account identity, ownership and visible sharing permissions. Sync pauses when it cannot verify a private destination. Check access before retrying. Each version uses Drive storage.

**Google Drive validation.** Account switching and sharing checks passed with simulated services. Testing with two real Google accounts is still pending. Before saving, verify the connected account and check that the XPENG Analytics folder, its subfolders and files are private. Keep a separate local export. If the destination cannot be verified, leave sync off.

## Updating from 2.8

1. Export a portable `.xpeng` backup and close the old tabs after saving.
2. Open [XPENG Analytics](https://josepinto1989.github.io/xpeng-analytics/) in your usual browser profile. Import the backup or choose **Open from Drive** with the same account if needed.
3. Check the vehicle and dates. Local indexes update as needed. You can continue with an older history or approve a refresh using available ZIP and GPX originals. Keep the recovery copy and review the result before saving.
4. Confirm the destination before saving to Drive. Enable automatic history updates, ZIP and GPX archiving individually if desired.

Keep portable backups private. They are unencrypted. If you have conflicting edits, export each tab separately before reloading. The [recovery page](https://josepinto1989.github.io/xpeng-analytics/recovery.html) can download saved local copies from the same browser profile. Saving a 3.0 history in 2.8 can discard newer fields.

[English guide](https://github.com/josepinto1989/xpeng-analytics/blob/v3.0.0/docs/USER_GUIDE.md) · [Guia em português](https://github.com/josepinto1989/xpeng-analytics/blob/v3.0.0/docs/USER_GUIDE.pt-PT.md) · [Optional support on Ko-fi](https://ko-fi.com/mpinto)
