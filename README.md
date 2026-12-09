# lostgearstudios.com

The LostGear Studios website: a static page served by GitHub Pages at <https://lostgearstudios.com>.

- `index.html`: the studio page with the games and tools.
- `beta/`: the signup form for the Ferrite Frontier closed test on Google Play. It posts to a Google Form in the studio account; the answers land in the linked Google Sheet.
- `privacy/`: the privacy policy, linked from the store listings.
- `site.css`: the dark space look from the studio identity (the brand repository has the rules and source files).

No build step: edit the files and push to `main`. When `site.css` changes, bump the `?v=` date on its `<link>` in every page, so browsers that cached the old stylesheet fetch the new one together with the new HTML.
