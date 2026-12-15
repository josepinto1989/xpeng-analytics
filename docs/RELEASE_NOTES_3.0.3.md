# XPENG Analytics 3.0.3

This patch restores the 2.8 folder lookup for Google Drive uploads. A new backup no longer depends on reading root metadata, detailed owner permissions or every previous archive. This addresses the D-MAIN-OWNER block.

The app checks the connected account and the destination’s ownership and sharing flags. Check sharing on older files yourself. History saves still create separate versions. Removal of existing originals keeps the additional checks and confirmation step.

Export your current history before reloading [XPENG Analytics](https://josepinto1989.github.io/xpeng-analytics/). Reconnect the same account, choose **Save to Drive** or **Update backup** and confirm the new backup time. No folder or OAuth changes are required.

Simulated Drive tests covered saving, automatic updates and restoring in a fresh browser profile. Real account validation remains pending.
