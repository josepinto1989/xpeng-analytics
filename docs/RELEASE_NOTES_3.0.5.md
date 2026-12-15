# XPENG Analytics 3.0.5

- Preserve distinct GPS segments from older histories when several segments share one GPX source. Repeated refreshes retain their stored identifiers and trimming choices.
- Keep existing route selections when an alternative GPS recording would displace them. Continue verifying source checksums, measurements, GPS coordinates, timestamps and trim settings before accepting a rebuilt history.

If GPS verification previously stopped a refresh, export the current .xpeng history, reload [XPENG Analytics](https://josepinto1989.github.io/xpeng-analytics/) and choose **Reprocess from originals**. Review the result before saving. Keep the previous copy for recovery.

Drive permissions, OAuth configuration and backup retention are unchanged. Account switching and sharing checks have been tested with simulated Google services only.
