# XPENG Analytics 3.0.4

- After verifying a save, the app keeps the latest two matching history backups and moves older matching copies, including existing ones, to Drive trash. It checks the new file checksum, vehicle model and source hashes. Unverified copies stay in place.
- When you enable ZIP archiving, the app automatically downloads overlapping ZIPs for local comparison after archiving. It prefers one day of overlap and moves redundant ZIPs to Drive trash only after verifying all recognised data rows against retained files. Each distinct GPX is kept.
- Distinguish date coverage, missing samples, changed values, GPS and activity mismatches during reprocessing. Failed checks leave the current history intact.

Confirm the account and retention policy before saving or enabling automatic uploads. Keep a separate .xpeng export for personal edits and settings. The app never empties Drive trash. Drive permissions and account changes have been tested with simulations only. The OAuth client and scope are unchanged.
