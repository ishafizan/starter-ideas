# How the II Venture Score works

Version 1, 27 December 2026

## What it measures

The II Venture Score (Ishafizan's Index for ventures) rates how well a **theme**, such as "Compliance software", suits one experienced Python developer working alone from Malaysia. The developer wants $10,000 to $20,000 a month and will spend up to $200 a month on servers and services.

It does not rate the businesses in a theme, predict revenue or advise anyone to invest. Someone with other skills, or in another country, should expect different scores.

## Who scored

The author set the rubric, the weights and the budget. **Claude, an AI model, gave every score.** Eight themes were scored in November 2026, each through one specific product, and the author signed off that ranking. The other 21 were scored as whole themes in December 2026. They are marked "draft" because the author hasn't reviewed them.

Scores given to one product run higher (middle score 73.9) than scores given to a whole theme (62.3), so the two groups shouldn't be compared closely.

## Scoring guide

Scores between the levels shown are allowed.

| Area | Criterion | Points | Full marks | Middle | Zero |
|---|---|---|---|---|---|
| Business and regional fit (30) | Pricing power | 10 | Businesses or professionals pay $30 to $300 a month | 5: local consumers at low prices, needing over 3,000 payers | Ads, or no recurring income |
| | Distribution | 10 | A clear unpaid route to customers | 5: some paid ads or steady manual content | No clear route, or a market held by giants |
| | Local moat | 10 | Protected by language, local rules, payments or data | 5: a general tool that anyone could copy | The next AI model could replace it |
| Technical (25) | Build speed | 10 | First version in 14 to 21 days | 5: three to six weeks | Over two months, or special hardware |
| | Data | 8 | Stable public sources and fixed rules | 4: fragile scraping or unverified data | Data is blocked or unavailable |
| | AI efficiency | 7 | Mostly ordinary code, with a few small AI calls | 3: a large AI call for every task | Only a prompt, with no logic of its own |
| Financial (25) | Path to target | 10 | Under 100 customers at $150, or under 400 at $35 | 5: 1,000 to 2,000 customers at $10 | Over 10,000 conversions, price untested |
| | Cost to serve | 10 | Under 10% of revenue | 5: 15% to 30% | Over half of the margin |
| | Capital | 5 | Almost nothing up front; the first 2 to 5 customers cover costs | 2: $500 to $2,000 up front | Heavy spending before launch |
| Malaysian grants (20) | Policy fit | 8 | Directly serves a national priority | 4: general business software | No technology element |
| | Grant track | 7 | Fits a named scheme and its stage | 3: general adoption or export funds | Not eligible |
| | Own technology | 5 | Software owned by a Malaysian company, with room to export | 2: local use only | Nothing to own |
| Near-zero running cost (10) | Near-zero cost | 10 | $0 a month | Falls in a straight line | $200 a month or more |

Points are added (maximum 110) and scaled to 100. The minimums are 21 for business, 18 for technical and 20 for financial, with a separate mark of 12 for grants.

## Why these weights

They are a choice, not a finding. Business fit counts most because a product that nobody finds or pays for fails however well it is built. Grants count less because they may never arrive. Near-zero cost was added at the author's request. What can be tested is whether the choice matters, and it matters little: see the second test below.

## Tests

Run on 27 December 2026. Fixed random seeds were used.

| Test | Result | What it means |
|---|---|---|
| Every score moves by -1, 0 or +1 at random and every monthly cost is halved to doubled, 20,000 times | Document data extraction, Compliance software and Developer utility APIs stay in the top five in at least 98% of runs. They come first in 37%, 40% and 18% | The top group is steady. First place isn't |
| The same runs, pair by pair | Two themes 4 to 5 points apart keep their order in 87% of runs, 5 to 6 points in 92% | Treat a gap under 5 points as level |
| Each area's weight moves from half to double, 20,000 times | Middle rank correlation with the original order 0.99; 95% of the runs checked are above 0.95. Document data extraction is first in 73% | The order depends little on the weights |
| One criterion left out at a time | The order stays close (lowest rank correlation 0.97). The biggest single move is 7 places, when build speed is left out | No single criterion decides the result |
| Overlap between criteria | Pricing power and path to target move together (0.92), as do cost to serve and near-zero cost (0.91) | Two ideas are partly counted twice. Leaving out path to target and near-zero cost gives the same top five |
| Spread | Grant track runs only from 2 to 4 out of 7 | It hardly separates the themes |

### Compared with real revenue

The scores were compared with the author's private list of 2,151 software businesses that have a revenue figure. Only themes with at least 10 businesses are included. The range is a 95% bootstrap interval.

| Revenue measure for each theme | Themes | Rank correlation | Range |
|---|---|---|---|
| Middle revenue, all figures | 26 | 0.51 | 0.12 to 0.78 |
| Middle revenue, founder-reported only | 23 | 0.31 | -0.13 to 0.68 |
| Middle revenue, figures dated 2025 or later | 20 | 0.22 | -0.26 to 0.64 |
| Middle revenue, teams of one or two | 18 | 0.29 | -0.26 to 0.79 |
| Share of one- and two-person teams at $10K a month or more | 18 | 0.42 | -0.07 to 0.75 |

Only the first result is clearly above zero, and most of the figures behind it are estimates. The measures that match the score's purpose best, the last two, are unclear. **The score hasn't been shown to predict revenue.** A theme also explains only about 10% of the differences in revenue between businesses, so the choice of theme matters far less than everything else about a business.

## Limits

- One AI model gave all the scores. Agreement with a person has not been measured.
- The same model sorted the businesses into themes and drafted the scores, so the comparison with revenue isn't fully independent.
- The businesses are ones that were interesting enough to write about. Failed ones are missing.
- Grant rules change. The grant scores reflect a judgement in late 2026, not a check of eligibility.

## What would change it

- **A person scores a sample of themes without seeing these scores.** Where the two differ by more than two points on a criterion, the reason is written down and the guide is made clearer.
- **Version 2** may merge the overlapping criteria. Any change gets a new version number, so scores from different versions aren't mixed.
