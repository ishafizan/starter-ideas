# starter-ideas

A dashboard for screening small software business ideas: what each one claims to earn, whether the founder said so or someone estimated it, and how old the figure is. It also shows how ten venture options were ranked with a weighted decision matrix.

![The Ideas tab, showing made-up sample data](docs/screenshot.png)

It is a plain web page with no build step, no server and no outside services.

## The data here is made up

**This repository contains no Starter Story data.** The 240 businesses in `data/sample_ideas.csv` are invented, and so are their numbers. Don't draw conclusions about the market from them.

The dashboard was designed around the kind of listing found on [Starter Story](https://www.starterstory.com), but it is an independent project with no connection to Starter Story or HubSpot.

To screen real businesses, you need to collect your own data. Before you do:

- **Read Starter Story's terms first.** At the time of writing (December 2026) they point to the [HubSpot Website Terms of Use](https://legal.hubspot.com/website-terms-of-use). Those limit content to personal, non-commercial use, and restrict high-volume automated access, copying, distribution and publishing.
- **Whether and how you collect it is your responsibility.** If your use goes beyond the terms, ask for written permission. The same goes for any other site.
- **Keep what you collect private.** Don't commit it to a public fork. `.gitignore` blocks every CSV except the five that belong here.

No scraper is included. This is a plain summary, not legal advice.

## Use it

Download the repository and open `index.html` in a browser. To use your own list, press **Open your own CSV**. The file is read in your browser and isn't uploaded anywhere.

| Tab | What it does |
|---|---|
| Ideas | Seven charts, each with a note on how to read it, and a table. Both follow the search, theme and other filters. The screen score's weights can be changed |
| Compare | Up to 20 ideas side by side, as a scatter chart, signal by signal, and as a flow chart |
| Decision | Ten venture options ranked on 13 criteria, with checks on how firm the order is. Tick options in or out, or add any of 21 other themes. A second table lets you rate ideas within one theme |
| Method | How everything is worked out |

**Key takeaways** sums up whatever is on screen in up to five points: what the data says, what it means for you and what to consider. They come from fixed rules in `js/takeaways.js`, not from an AI model.

### Your own CSV

Only `domain` (or `idea`), `revenue` and `evidence` are needed. All columns:

| Column | Value |
|---|---|
| `id`, `url` | A fixed id and a web address |
| `idea`, `domain`, `description` | Text |
| `revenue` | US dollars a month, as a plain number |
| `evidence` | `Reported`, `Estimated` or `None` |
| `rev_date`, `rev_basis` | `YYYY-MM`, and `asof`, `story`, `unsourced` or `unknown` |
| `model`, `growth`, `customers` | Text |
| `team`, `founded`, `start_cost`, `solo_score` | Plain numbers |
| `type` | `Software` or `Non-software` |
| `lists` | Any of `saas`, `ios`, `ai`, joined with `+` |
| `themes` | Number and name, main theme first, joined with `\|`. The number links to a row in `data/theme_scores.csv` |
| `shortlisted` | `yes`, or empty |

If your list has free text such as "Founded 2014, 20 people, $4K to start", `scripts/prepare_csv.py` can pull the numbers out. Run it with `--help` for the details.

### A private page built around your list

`scripts/make_private.py` copies the page into a folder of its own with your list built in, so it opens on your data every time:

```bash
python3 scripts/make_private.py ideas.csv ../starter-ideas-private --from "My list" --updated "23 December 2026"
```

It refuses to write inside this repository, so collected data can't end up in a commit by accident.

## The II Venture Score and the decision scores

The II Venture Score (Ishafizan's Index for ventures) rates a theme, not a business, from 0 to 100. It uses 13 criteria in five areas: business and regional fit (30 points), technical (25), financial (25), Malaysian grants (20) and near-zero running cost (10). The full scoring guide, the tests it was put through and its limits are in [docs/SCORE_METHOD.md](docs/SCORE_METHOD.md).

`data/decision_scores.csv` holds real scores, not samples. Claude, an AI model, gave them in November 2026 using the author's rubric, and the author signed off the ranking. They are judgements for one Python developer working alone from Malaysia, and they include fit with Malaysian grant schemes. Monthly costs are estimates. `data/theme_scores.csv` scores 29 themes on the same criteria; rows marked `draft` were scored by Claude, an AI model, and no person has confirmed them. `data/theme_panel.csv` has the two readings behind each draft. Edit either file and run `python3 scripts/build_data.py` to rank your own options; the page expects the same columns.

## Files

```
index.html, style.css      the page
js/model.js                scores, filters and decision matrix, with no page code
js/charts.js               the charts
js/takeaways.js            the rules behind Key takeaways
js/app.js, js/decision.js  the tabs
data/                      made-up sample, the decision scores, the II Venture Scores and the questions for each theme
scripts/make_sample.py     makes the sample
scripts/build_data.py      wraps the CSVs so the page opens straight from disk
scripts/make_private.py    builds a private copy around your own list
scripts/prepare_csv.py     turns your own list into the dashboard's CSV
docs/SCORE_METHOD.md       how the II Venture Score works, its tests and its limits
tests/                     run with: node --test
```

## Licence

Code, sample data and decision scores: MIT (see `LICENSE`). The Archivo typeface is under the SIL Open Font License (see `fonts/OFL.txt`).
