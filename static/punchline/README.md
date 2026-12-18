# Punchline

A three-act interactive data story about The New Yorker Cartoon Caption Contest.

Open `index.html` directly, or run `python3 -m http.server 8784 --bind 127.0.0.1` from this folder and visit <http://127.0.0.1:8784/>. The committed site works offline.

## Layout

```
index.html          Cover, pinned plots and text. Scripts fill the other sections.
css/
  base.css          Fonts, colors, reset, masthead, cartoon texture, methods and footer
  act1.css          Cover, Act I and the pinned caption plot
  act2.css          Ballpark and theme comparison
  shapes.css        Rating profiles, curve families, cartoons and fitted peaks
  act3.css          Act III: rating-order plot, pick the winner, the reader's line and ending
  motion.css        Moving cartoons and the props that fly into the charts
js/
  content.js        Generated: chart data (window.STORY) and the rendered methods
  story.js          Shared helpers, tips and the reader's draft (window.Story)
  motion.js         Plays the cartoons. The nut falls into the caption plot and the baseball onto the leaderboard
  nav.js            Contents menu, reading progress, active chapter, links into method notes
  act1.js           Cover caption, suggestions and the worked example
  caption-dots.js   Pinned plots for themes, contest comparisons and originality
  act2.js           Act I continued: Wrong Park and its leaderboard
  shapes.js         Act II: ratings, five shapes, cases, peaks and the MiniLM comparison
  act3.js           Act III: "now" and "still" in rating order, pick the winner, the reader's line and ending
data/
  story.json        Numbers the charts draw
  dot-data.json     Caption identities for the dot plot
  topic-model.json  Normalized NMF assignments and topic counts for Act I
  notebook/         Copies of the notebook tables for download
  methods.md        Methods and downloads
assets/fonts/       Web fonts and their licenses
assets/images/      Cartoons, logo and print-grain texture
sources/            Worked-example CSVs for the methods appendix
export_svd.py       Exports text scores, examples and chart series using the notebook code
export_topics.py    Exports the notebook themes and recovers the three displayed axes for #776
check_story.py      Cross-checks the exported story against the saved tables
build.cjs           Renders data/ into js/content.js
stamp.cjs           Updates the file versions in index.html
```

Scripts load in the order above. `story.js` must come right after `content.js`, because every act reads `window.Story`. Each act script is self-contained and only touches its own section.

The reader's caption is kept in local storage under a `punchline-*` key. It is never sent anywhere. The site does not estimate originality or funniness for new text.

## Editing

- **Narrative and layout:** edit `index.html` for the cover and Act I, and `js/act2.js`, `js/shapes.js` or `js/act3.js` for the later scenes.
- **Tips** and their questions live in `js/story.js`. Place one with `Story.tip(n)` in a script or `<div data-tip="n"></div>` in `index.html`.
- **Cartoon motion:** the loops are `assets/images/cartoon-*.mp4`, made from the still drawings. `js/motion.js` plays them and moves the nut and ball.
- **Methods** — Edit `data/methods.md` and run `npm run build`. The appendix links to notebook tables and worked examples.

## Rebuilding from the notebook

The source of truth is [results.ipynb](../results.ipynb), its [analysis functions](../src/) and the [saved tables](../outputs/tables/). The exporters need the analysis environment and the saved files. They do not need the raw archive or Git history.

1. From the project root, activate the Python environment with the dependencies in `requirements.txt` and run `python -m pytest tests`.
2. In `web/` run `npm ci` and `npm run build:data` to regenerate the downloads, chart data and JavaScript. For narrative-only changes, run `npm run build`. This also stamps the asset versions in `index.html`.
3. Run `python scripts/verify_release.py` from the repository root. Preview with `python -m http.server 8000` from the root and visit <http://localhost:8000/>.

Pushes to the course repository’s default branch publish the committed `web/` files to its GitHub Pages site. The personal site checks for a new course revision every five minutes and deploys it at <https://noehsueh.github.io/punchline/>.

**Act I.** The three axes show three of the eight NMF themes. The exporter checks the refitted labels against the notebook. Of 7,580 cleaned entries in #776, 4,459 meet the coverage threshold. All eight themes stay separate. The bars keep the same order as they switch from counts of reader favorites to rates within each theme. The last plot compares the largest eligible theme with all other eligible themes pooled in each contest.

**Act II.** The primary profiles use TF–IDF and SVD for 376 contests. In #776, 7,540 entries have a usable SVD score. The comparison with MiniLM uses a slightly different sample. The current SVD fit for #570 falls, so the U-shaped example uses #837. Its three captions are saved in `sources/case_837.csv`. They were scored with the same cleaning, SVD and decile functions as the notebook. Their group means are checked against `deciles.csv`.

**Act III.** The two word searches can overlap. The rank comparison uses the cleaned entries and gives ties the same best place. The rating percentiles use average ranks.

**Motion.** `SLIP`, `PITCH`, `HIT` and `CONTACT` in `js/motion.js` are tied to the videos. Test on a short window (about 1024 × 700) as well as a tall one.

## Assets

Fonts are Bodoni Moda, Libre Caslon Text, DM Sans and Caveat, with their licenses in `assets/fonts/`. Headlines and body text use locally installed Irvin Heading and Adobe Caslon Pro when available. The animated cartoons are New Yorker contests #776 and #625. The gallery also includes #803, #558, #837 and #606 from the contest archive. The magazine and the cartoonists retain their rights.

## Design references

The opening question returns after the reader has seen the data, following [The Pudding’s storytelling guide](https://pudding.cool/process/how-to-make-dope-shit-part-3/). The chart sequences use [sticky positioning](https://pudding.cool/process/scrollytelling-sticky/) and [responsive scrollytelling](https://pudding.cool/process/responsive-scrollytelling/). The Pudding is a design reference and has no affiliation with this project.
