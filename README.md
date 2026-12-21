# Forest Explorer — Floor and collision fix

This is a complete replacement for the contents of `forest-explorer-game`.

## Apply from a phone
1. Extract this ZIP.
2. In GitHub, open `YoungPresido76/forest-explorer-game`.
3. Replace the existing root files with the files from this ZIP. Keep the same filenames.
4. Commit the changes to `main`.
5. Wait for GitHub Pages to redeploy, then refresh the game.

The asset repository does not need changes.

## Fixes
- Removed scattered coplanar terrain patches.
- Replaced raised tube trail and stream with flat ribbon meshes.
- Disabled real-time shadows for more stable rendering on mobile GPUs.
- Added simple circular collision for trees, rocks and cabin.
- Kept the asset manifest URL connected to YoungPresido76/forest-explorer-assets.

## Controls
Desktop: WASD / arrows, mouse look, E to explore.
Mobile: joystick to move, drag screen to look, Explore button.
