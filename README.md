# Zhenyang Sun’s desk

A first-person personal website for [Zhenyang Sun](https://sites.google.com/view/zhenyangsun/home). The repository is served directly by [GitHub Pages](https://sunzhenyang2018.github.io/shared-site/). It uses relative URLs and needs no build step or third-party CDN.

## Local preview

Run `python3 -m http.server 8074 --bind 127.0.0.1` in this folder, then open <http://127.0.0.1:8074/>. The site uses ES modules and needs an HTTP server. On devices without WebGL 2 the computer desktop remains available as a standalone view.

## Controls

- Open a file on the CRT to read it. Press Escape to close the file, then again to return to the room.
- Drag the view or use the arrow keys. Home recenters the camera. **Explore the desk** jumps directly to an object, including on small screens.
- Click the synth or bass, then play using the mouse or the A through L keys. The two stompboxes control overdrive and echo. Clicking the synth panel toggles chorus.
- Click the poster on the right-hand wall to move closer. A button then opens the full PDF.
- The speaker toggles an original Web Audio loop. Nothing plays before interaction. The album links open Apple Music.
- Try the smiley note, the lamp, and the mug.

The wall calendar uses the local date on your device. The computer clock shows Toronto time.

## Maintenance

- `profile.js` contains English academic text, email and publication links. Zhenyang’s CV is the source for the profile.
- `desktop.js` draws the desktop and handles the file windows. `main.js` handles input and room interactions.
- `scene.js` places the objects, controls the camera and projects the HTML desktop onto the monitor. `light-pass.js` adds contact shadows. `models.js`, `room.js`, `bass.js`, `instruments.js`, `input.js` and `collection.js` construct the scene in metres.
- `audio.js` synthesizes all sounds locally. Music and artwork for the two CDs are interpretations created for this site. No commercial recordings are included.
- `assets/poster-cns2026.pdf` is the CNS*2026 poster. `assets/poster-cns2026.jpg` is the same page rendered at 200 dpi for the wall; regenerate it with `pdftoppm -r 200 -jpeg -singlefile` if the PDF changes.
- The other two JPEG textures in `assets/` are original generated illustrations of the Toronto skyline and book jackets. The book lettering, CD covers and screen wallpaper are drawn at runtime.
- Three.js r169 and its RoundedBoxGeometry helper are in `vendor/`. Jersey 10 and IBM Plex Mono are self-hosted in `assets/`. Their licenses are included alongside the files.

Pushing to main updates the public site through the repository’s existing GitHub Pages setup.
