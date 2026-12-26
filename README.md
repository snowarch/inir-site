# iNiR site

The website and documentation for [iNiR](https://github.com/snowarch/iNiR), a desktop shell for Niri and Umbriel.

Built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build). Published at
https://inir.space.

## Where things live

- **The pages** are `src/pages/`: the landing page, `/changelog` and `/hub`, all in `src/layouts/Site.astro` and
  `src/styles/site.css` on the tokens in `src/styles/tokens.css`. There are two surfaces: a ground, one flat colour with
  black type, and paper, light or dark as the system says. On the landing each family's ground is the strongest hue of its
  own screenshot, read at build time by `src/lib/ground.ts`; everywhere else it is the brand's amber. Archivo is the
  site's typeface, Geist Mono is for commands, and each family speaks in its own type and corners
  (`src/styles/faces.css`), also on its docs pages (`src/lib/families.ts`). The landing is a run of screens, one
  gesture each: CSS scroll snapping for touch, a short script in `index.astro` for the wheel and the keys. Pictures
  are real screenshots of the shell and come with the docs; a picture the build doesn't have is left out. The mark is
  `src/assets/inir-mark.svg`. A pasted link shows a card made from the same pictures (`src/lib/card.ts`): all the
  families, the latest release on `/changelog`, or the family a docs page is about.
- **Versions and release notes** come from iNiR itself: `npm run sync` reads `VERSION` and every section of
  `CHANGELOG.md` beside `docs/` (a section's bold line names the iRiS version) and writes
  `src/release.generated.json`. The landing page, What's new and `/changelog` follow it, so a release shows up on
  the next build. `src/lib/notes.ts` only decides how a note is shown: a short headline with the rest under it, on a
  tile per area or per family.
- **The hub page** reads the catalogue `inir hub build` writes. Point `INIR_HUB` at its output folder and
  `npm run sync` serves it under `/hub` (`index.json`, packages, previews), the same URLs `inir hub` reads.
  A card has a picture, a name and a line; its sheet (`/hub/#radio`) has the rest.
- **The docs are not in this repository.** They live in [`docs/`](https://github.com/snowarch/iNiR/tree/main/docs)
  in iNiR and in each family's folder of inir-hub (`docs/<id>`), and change with the code. `npm run sync` copies
  them in, turns wiki links into site links and builds the sidebar from each folder's `docs.json`. To fix a doc, edit it in iNiR; every page has an Edit link that goes there.
- **The theme for the docs** is `src/styles/theme.css` on the same tokens, with four Starlight overrides in
  `src/components/docs/`: the site's links in the header, the family pick under a page's title, and light or dark from
  the system with no theme picker.

## Run it

You need Node 22 or newer and an iNiR checkout.

```bash
git clone https://github.com/snowarch/iNiR.git ../inir
npm install
npm run dev
```

`npm run dev` reads `../inir/docs` by default. For the families' pages and pictures too, add an inir-hub checkout:
`INIR_DOCS='../inir/docs:../inir-hub/docs/*' npm run dev`.
`npm run build` writes the site to `dist/`.

## Deploying

GitHub Pages serves the `gh-pages` branch. Pushing to `main` builds the site and publishes it there. Every 20
minutes it also looks at its sources (iNiR's docs and version, the hub) and builds when one moved, and once a day
anyway, so doc and hub changes show up without touching this repository. Pull requests build as a check.

`npm run deploy` requests the same GitHub Actions workflow from a clean checkout of the published `main` revision
(with `gh` authenticated). A stable candidate waiting for prerelease admission stays unpublished while the last
verified stable catalogue and its docs remain available; a valid prerelease and updated base docs can still deploy.

## License

GPL-3.0, like iNiR.
