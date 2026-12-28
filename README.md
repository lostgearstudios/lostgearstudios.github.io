# lostgearstudios.com

The LostGear Studios website: a static page served by GitHub Pages at <https://lostgearstudios.com>.

- `index.html`, `home.js`: the home page. The lighthouse, the small Ferrite Frontier factory, the production line and the rocket.
- `ferrite/`: the page about Ferrite Frontier, with its own `ferrite.css` and `ferrite.js`. `shots/` holds screens of the game (600 x 1333), made with the screenshot scenes in the ferrite-frontier repo; the beta page uses the first one too. `img/share.jpg` is the picture that shows when somebody shares the link.
- `beta/`: how to join the Ferrite Frontier closed test on Google Play, in three steps through the tester group.
- `privacy/`: the privacy policy, linked from the store listings.
- `studio.css`, `machine.js`: the look and the small script that these pages share.
- `img/`: the pictures. The lighthouse, gear, rocket, planet and production line are 3D renders; `game.webp` holds Ferrite Frontier's own sprites.
- `import.html`, `site.css`: the page that moves saves from the old address, and its look.

No build step: edit the files and push to `main`. When a stylesheet or script changes, bump the `?v=` date on its `<link>` or `<script>` in every page, so browsers that cached the old stylesheet fetch the new one together with the new HTML.
