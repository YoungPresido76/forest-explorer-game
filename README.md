# Forest Explorer — Game Repository

A lightweight, static Three.js forest exploration prototype. Designed to be uploaded and configured from a phone.

## 1. Upload
Upload the CONTENTS of this ZIP to the root of your GitHub repository named `forest-explorer-game`.

## 2. Connect the asset repository
1. Upload the separate `forest-explorer-assets.zip` contents to a PUBLIC GitHub repository named `forest-explorer-assets`.
2. Open `config.js` in this game repository.
3. Replace `YOUR_GITHUB_USERNAME` with your GitHub username.
4. Commit the change.

Example:
`https://cdn.jsdelivr.net/gh/myusername/forest-explorer-assets@main/`

Do not add a trailing slash twice or remove the final slash.

## 3. Enable GitHub Pages
1. Open the game repository Settings.
2. Open Pages.
3. Under Build and deployment, choose Deploy from a branch.
4. Select `main` and `/ (root)`.
5. Save and wait for the Pages URL.

Open the Pages URL in Chrome. The first load needs internet access.

## 4. Download for offline use
1. Open the game while online.
2. Wait for the forest assets to appear.
3. Open Download map and choose DOWNLOAD MAP.
4. Wait for 100%.
5. Reload the game once while still online so the service worker can take control and cache the app shell and Three.js modules.
6. Test by enabling airplane mode and reopening the Pages URL.

Browser offline storage can be cleared by the browser or operating system. This is a prototype, not a guaranteed permanent offline installer.

## Controls
- Desktop: WASD / arrow keys to move, mouse to look, E to explore.
- Phone: left joystick to move, drag the screen to look, Explore button to inspect nearby points of interest.

## Notes
- This prototype uses Three.js from jsDelivr and KayKit GLTF assets from the separate asset repository.
- The first version uses simple procedural terrain, a trail, stream and cabin plus the included 3D models.
- For best phone performance, close other tabs.
- The map downloader caches the manifest and all files listed by it. It does not yet implement map updates or cache eviction.
