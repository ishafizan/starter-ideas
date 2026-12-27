# How the II Venture Score works

Version 1.1, 27 December 2026

## What it measures

The II Venture Score (Ishafizan's Index for ventures) rates how well a **theme**, such as "Compliance software", suits one experienced Python developer working alone from Malaysia. The developer wants $10,000 to $20,000 a month and will spend up to $200 a month on servers and services.

It does not rate the businesses in a theme, predict revenue or advise anyone to invest. Someone with other skills, or in another country, should expect different scores.

## Who scored

The author set the rubric, the weights and the budget. **Claude, an AI model, gave every score.** Eight themes were scored in November 2026, each through one specific product, and the author signed off that ranking. The other 21 were scored as whole themes in December 2026 by the role panel described below. They are marked "draft" because no person has confirmed them.

Scores given to one product run higher (middle score 73.9) than scores given to a whole theme (56.8), so the two groups shouldn't be compared closely.

## The role panel

Claude read each of the 21 draft themes twice, and the final score is the average of the two readings. Both are in `data/theme_panel.csv`.

| Reading | Who | Rows |
|---|---|---|
| Specialist | Business development lead | Pricing power, Distribution, Local moat |
| | Developer | Build speed |
| | Chief digital scientist | Data, AI efficiency, Own technology |
| | Finance lead | Path to target, Cost to serve, Capital |
| Sceptic | A reviewer looking for reasons to mark down | The ten rows above |

The two readings are close (rank correlation 0.94, never more than 2 points apart). **That is not evidence of accuracy.** One model played every role, and it had already seen the first draft and the author's scores.

Policy fit and Grant track follow a fixed rule instead of an opinion, based on official pages read on 27 December 2026:

- Policy fit = 3, plus 2 for a named MDEC promoted sector, 1 if a business could be the end-user partner, 1 for a promoted technology such as AI or big data.
- Grant track = 2, plus 1 for each of the same three.
- No theme gets full marks. MDEC's [catalyst grant](https://mdec.my/grants/mdcg) needs an unrelated end-user partner and shows no current opening date. Its [AI grant](https://mdec.my/grants/mdag-ai) says applications ran until 18 July 2025. The 2026 priorities in [MOSTI's briefing](https://sdb.mosti.gov.my/sdbcms/wp-content/uploads/2026/02/TAKLIMAT-DANA-RMK13.pdf) are nuclear, space, biotechnology, hydrogen and advanced materials.

Compared with the first draft, the order is similar (rank correlation 0.87). The largest falls are SEO and AI search visibility (10.0 points), Learning and exam prep (9.1) and AI agents and automation (8.6).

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
| Every score moves by -1, 0 or +1 at random and every monthly cost is halved to doubled, 20,000 times | Document data extraction, Compliance software and Developer utility APIs stay in the top five in at least 97% of runs. They come first in 37%, 40% and 18% | The top group is steady. First place isn't |
| The same runs, pair by pair | Two themes 4 to 5 points apart keep their order in 88% of runs, 5 to 6 points in 92% | Treat a gap under 5 points as level |
| Each area's weight moves from half to double, 20,000 times | Middle rank correlation with the original order 0.99; 95% of the runs checked are at 0.95 or more. Document data extraction is first in 73% | The order depends little on the weights |
| One criterion left out at a time | The order stays close (lowest rank correlation 0.96). The biggest single move is 6 places, when AI efficiency is left out | No single criterion decides the result |
| Overlap between criteria | Pricing power and path to target move together (0.87), as do cost to serve and near-zero cost (0.90) | Two ideas are partly counted twice. Leaving out path to target and near-zero cost gives the same top four |
| Spread | Grant track runs only from 2 to 4 out of 7 | It hardly separates the themes |

### Compared with real revenue

The scores were compared with the author's private list of 2,151 software businesses that have a revenue figure. Only themes with at least 10 businesses are included. The range is a 95% bootstrap interval.

| Revenue measure for each theme | Themes | Rank correlation | Range |
|---|---|---|---|
| Middle revenue, all figures | 26 | 0.63 | 0.29 to 0.84 |
| Middle revenue, founder-reported only | 23 | 0.38 | -0.06 to 0.72 |
| Middle revenue, figures dated 2025 or later | 20 | 0.36 | -0.14 to 0.74 |
| Middle revenue, teams of one or two | 18 | 0.26 | -0.30 to 0.80 |
| Share of one- and two-person teams at $10K a month or more | 18 | 0.38 | -0.14 to 0.72 |

Only the first result is clearly above zero, and most of the figures behind it are estimates. It was 0.51 in version 1. The rise proves nothing, because Claude had seen that result before scoring version 1.1. The measures that match the score's purpose best, the last two, are unclear. **The score hasn't been shown to predict revenue.** A theme also explains only about 10% of the differences in revenue between businesses, so the choice of theme matters far less than everything else about a business.

## Limits

- One AI model gave all the scores.
- **The author's own scores don't agree with them.** The author scored 10 draft themes on 27 December 2026, after having seen the dashboard. Leaving out near-zero cost, which is calculated, the order of the themes had a rank correlation of -0.04 with version 1 and 0.02 with version 1.1. In the author's scores, 41 of 120 were 1 and three criteria had full marks for every theme.
- The same model sorted the businesses into themes and drafted the scores, so the comparison with revenue isn't fully independent.
- The businesses are ones that were interesting enough to write about. Failed ones are missing.
- Grant rules change. The grant rows are a rough rule, not a check of eligibility.

## What would change it

- **More people score a sample of themes without seeing these scores.** Where they differ by more than two points on a criterion, the reason is written down and the guide is made clearer.
- **Version 2** may merge the overlapping criteria. Any change gets a new version number, so scores from different versions aren't mixed.
