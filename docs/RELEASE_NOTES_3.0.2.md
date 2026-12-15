# XPENG Analytics 3.0.2

This patch addresses a possible cause of paused sync for existing private folders. If Google denies direct access to My Drive root metadata or returns a missing-file response, XPENG Analytics can verify the folder location by querying top-level folders. The app still checks ownership, sharing and folder identity before writing. No new Google permissions or folder changes are required.

**If sync pauses**, export your current history before reloading. Check the connected account and leave XPENG Analytics at the top of My Drive. If it is already private, keep it in place. Check the subfolders and previous backups too. Retry a manual save. If it still fails, report just the code in parentheses, such as `D-ROOT-403`. The code identifies the failed check without revealing your account or file IDs.

The fallback and refusal paths were tested with simulated Google Drive responses. The cause of any particular live account failure still needs confirmation.

[Open the app](https://josepinto1989.github.io/xpeng-analytics/) · [Guia em português](https://github.com/josepinto1989/xpeng-analytics/blob/v3.0.2/docs/USER_GUIDE.pt-PT.md)
