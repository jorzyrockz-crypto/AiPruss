# Install and use offline

AiPruss installs on supported browsers after it has been opened online over **HTTPS** (or `localhost` for development).

## Install

- **Desktop.** Choose **File → Install AiPruss**, or open the profile menu and choose **Install AiPruss**.
- **Phones and narrow tablets.** Use the profile menu.
- **No prompt shown.** Use the browser's install or Add to Home Screen command.
- **iPhone or iPad.** Open the app in Safari, then choose **Share → Add to Home Screen**.
- **Safari on Mac.** Choose **File → Add to Dock**.

Browser and operating-system support varies.

## What offline means

The first online visit must finish downloading and installing the app shell before an offline launch is possible. After that, the explicit app entry can open, and locally saved Notes can be edited without a network connection.

The worker caches only a fixed list of public application files. It does not cache Notes, API responses, authentication, uploaded files or cross-origin resources.

These still need a connection and may be unavailable offline:

- Google Fonts
- some PDF and Firebase dependencies
- AI providers
- cloud features
- external images

There is no background sync and no push integration.

## Storage and backups

Notes and settings stay in browser-managed IndexedDB and local storage, not in the app-shell cache. Browser storage can be evicted or cleared. An installed app may have separate data from the browser tab, especially on iOS.

- Export a `.pruss` backup before you change devices or switch to an installed app.
- Installation does not sync or copy data automatically.
- Subdirectories on the same origin do not isolate browser databases or local storage.
- **Reset Everything** clears local and session storage for the entire origin. Use a separate origin if other apps' storage must be protected.
- Reset leaves the app-shell cache and service-worker registrations intact, including those of other apps.

## Updates

When an update has downloaded, AiPruss shows **Update available** in the profile menu, puts a critical notice in the notification center, and offers **Reload now** on the update toast.

- Save your work first. Choosing **Update available** or **Reload now** releases the waiting update and reloads that window onto the new shell about a second later.
- The app never reloads on its own.
- Other open tabs and installed windows keep the old version until they are reopened.
- If no update is waiting in this tab, close **all** AiPruss tabs and installed windows, then reopen the app.
