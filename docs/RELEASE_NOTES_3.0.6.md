# XPENG Analytics 3.0.6

- Restore the 2.8 date policy for automatic ZIP cleanup. With original ZIP archiving enabled, the next XPENG ZIP import reviews the entire matching archive, even when the file is a duplicate.
- Prefer one day of overlap, preserve continuous coverage and keep files with unknown dates. The actual overlap depends on the available exports.
- Move fully covered ZIPs to Drive trash without comparing CSV rows. Repeated or out-of-order timestamps no longer block automatic cleanup. ZIPs with covered dates may contain unique readings. Keep separate originals if you need every measurement.
- Preserve the manual comparison option, the two-history backup policy, GPX files, OAuth settings and recovery checks.

Export unsaved changes before reloading [XPENG Analytics](https://josepinto1989.github.io/xpeng-analytics/). Connect Drive, enable **Archive original XPENG ZIPs** and review the warning before importing a ZIP. The app never empties Drive trash. Drive writes and account switching were tested using simulated services.
