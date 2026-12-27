# starter-ideas

**Which small software businesses really make money, and which would suit you?**

I wanted to build something people pay for. The internet had plenty of ideas, each one making $50K a month. So I asked the rude question: says who? Then I started counting, and couldn't stop.

- every revenue figure says whether the founder reported it or someone guessed
- 29 themes, ten venture options, and a score that admits what it doesn't know
- free and open, with no ads, no tracking and no sign-up
- made by a team of one, who also makes the tea

**[Try it in your browser](https://ishafizan.github.io/starter-ideas/)** with made-up sample data.

![The Ideas tab, showing made-up sample data](docs/screenshot.png)

It is a plain web page: no build step, no server and no outside services.

## What the real numbers look like

The sample is invented, but I also ran the dashboard on a private list of real businesses. These are totals from 2,151 software businesses with a revenue figure, December 2026. The list itself isn't here, because it isn't mine to share.

- **Most figures are guesses.** Founders reported 671 of them (31%). The rest are estimates.
- **The middle business makes $10K a month.** Half fall between $1K and $80K.
- **Small teams can get there.** Of 346 businesses run by one or two people, 196 make $10K or more.
- **Many figures are old.** Of 809 with a checked date, 297 are from 2025 or later.

![Middle revenue and the middle half of businesses in each of 29 themes](docs/real-themes.png)

Higher up isn't automatically better. This chart sets what a theme earns against how well it suits one developer in Malaysia:

![Themes by II Venture Score and middle revenue](docs/real-best-themes.png)

Green is what founders reported. Grey is what someone estimated:

![Flow from theme group to evidence to revenue band](docs/real-flow.png)

Read these with care. The list covers businesses that were interesting enough to write about, so the failures are missing and real odds are lower. Nobody has audited the figures.

## Quick start

1. Download or clone this repository.
2. Open `index.html` in a browser.
3. Press **Open your own CSV** to use your own list. The file stays in your browser.

## What each tab does

| Tab | Use it to |
|---|---|
| Ideas | Filter the list, see it in seven charts and sort the table. You choose how much each part of the screen score counts |
| Compare | Put up to 20 ideas side by side |
| Decision | Rank ten venture options, or any of 21 other themes, on 13 criteria, and see how easily the order changes. You can also rate ideas within one theme |
| Method | Read how every number is worked out |
| Donate | Buy me lunch |

Each chart has a note on how to read it. **Key takeaways** sums up what is on screen: what the data says, what it means for you and what to consider. The takeaways come from fixed rules in `js/takeaways.js`, not from an AI model.

## The data here is made up

**This repository contains no Starter Story data.** The 240 businesses in `data/sample_ideas.csv` and their numbers are invented, so they say nothing about the real market.

The dashboard was designed around the kind of listing found on [Starter Story](https://www.starterstory.com). It is an independent project with no connection to Starter Story or HubSpot.

To screen real businesses, collect your own data, and check first that you may:

- **Read the site's terms.** In December 2026, Starter Story's pointed to the [HubSpot Website Terms of Use](https://legal.hubspot.com/website-terms-of-use). Those allow personal, non-commercial use only, and restrict automated access, copying and sharing.
- **Ask for written permission** if your use goes further. How you collect data is your responsibility.
- **Keep what you collect private.** Don't commit it to a public fork. `.gitignore` blocks every CSV except the five that belong here.

No scraper is included. This is a plain summary, not legal advice.

## Use your own list

Only `domain` (or `idea`), `revenue` and `evidence` are needed.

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

To build a private page that always opens on your list:

```bash
python3 scripts/make_private.py ideas.csv ../my-private-page --from "My list" --updated "23 December 2026"
```

It refuses to write inside this repository, so your data can't end up in a commit by accident. The private page leaves out the Donate tab.

## The II Venture Score

The II Venture Score (Ishafizan's Index for ventures) rates a **theme**, such as "Online store tools", from 0 to 100. It asks how well the theme suits one Python developer working alone from Malaysia.

| Area | Points |
|---|---|
| Business and regional fit | 30 |
| Technical | 25 |
| Financial | 25 |
| Malaysian grants | 20 |
| Near-zero running cost | 10 |

The points add up to 110 and are scaled to 100.

**Treat it as one opinion.** Claude, an AI model, gave every score using the author's rubric. The author signed off the November 2026 ranking of ten options. The author's own scores for 10 of the 21 draft themes put them in a different order, and the score hasn't been shown to predict revenue. The scoring guide, tests and limits are in [docs/SCORE_METHOD.md](docs/SCORE_METHOD.md).

To rank your own options, edit the files below and run `python3 scripts/build_data.py`. Keep the same columns. Run it after changing `style.css` or `js/` too, so that visitors get the new version straight away.

| File | Holds |
|---|---|
| `data/decision_scores.csv` | The ten options. Monthly costs are estimates |
| `data/theme_scores.csv` | The 29 themes |
| `data/theme_panel.csv` | The two readings behind each draft theme. If you change a draft score, change these too, or the tests will fail |
| `data/theme_questions.csv` | The questions for rating ideas within one theme |

## What's in the repository

```
index.html, style.css   the page
js/                     calculations (model.js), charts, takeaways and tabs
data/                   the sample and the scores
scripts/                make the sample, rebuild the data files, prepare your own list
docs/                   the scoring method and the pictures in this file
support/                payment codes for the Donate tab
tests/                  run with: node --test
```

## If it helped you

You don't owe me anything. Really. But if it saved you from building the wrong thing for six months, here is what keeps it going:

- 🔍 **Tell me where I'm wrong.** [Open an issue](https://github.com/ishafizan/starter-ideas/issues). It stings for about ten minutes. Then the page is right.
- 🧮 **Score some themes yourself.** So far one AI model and I have done it, and we don't agree. The guide is in [docs/SCORE_METHOD.md](docs/SCORE_METHOD.md).
- 🍚 **Buy me lunch.** Any amount. I count things for a living, so believe me, I will notice every ringgit.

## Donate

Donations are voluntary and don't buy features, access or any say in the scores.

**From Malaysia:** the DuitNow QR code is on the [Donate tab](https://ishafizan.github.io/starter-ideas/#support). It pays Ishafizan Bin Ishak.

**PayPal:** [open the PayPal page](https://www.paypal.com/qrcodes/p2pqrc/2HJV9V8899ZCJ). It pays Ishafizan bin Ishak.

**Bitcoin:** send BTC on the Bitcoin network only. Anything else will be lost.

```text
3QuPvZkw342TD9JbQkei3m3H3z5HZPbi5K
```

**Publishing your own copy?** Remove the Donate tab and the `support/` folder, or put in your own codes. Otherwise your visitors will be buying my lunch.

## Licence

Code, sample data and scores: MIT (see `LICENSE`). The Archivo typeface is under the SIL Open Font License (see `fonts/OFL.txt`).
