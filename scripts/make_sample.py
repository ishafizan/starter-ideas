"""Writes data/sample_ideas.csv: made-up businesses that show how the dashboard works.
Every name, description and number is invented. Names use the reserved .example ending, so none is a real address."""
import csv, random
from pathlib import Path

R = random.Random(20261227)
ROOT = Path(__file__).resolve().parent.parent
COLS = "id idea domain description revenue evidence model growth customers team founded start_cost solo_score type lists themes shortlisted rev_date rev_basis url".split()
FIRST = "Copper Tidy Harbour Maple Signal Paper Lantern Quiet Orbit Pebble Willow Anchor Velvet Granite Clover Ember Kestrel Marble Saffron Tundra Juniper Cobalt Drift Fable Hazel Indigo".split()
SECOND = "desk loop ledger pilot nest board trail stack mint lane forge hub dock sheet kite".split()
TASKS = [("Turns PDF statements into spreadsheets", [1, 23]), ("Tracks chat enquiries through to a sale", [2, 13]), ("Shows true profit per order", [3, 14]), ("Bookings, rotas and invoices", [4]),
         ("Collects customer reviews automatically", [5]), ("Safety checklists and audit records", [6, 4]), ("Answers missed calls and books jobs", [7, 4]), ("One-call image and PDF rendering API", [8]),
         ("Shared inbox", [20, 21]), ("Proposal templates with e-signing", [13]), ("Habit tracker", [29]), ("Stock alerts", [14]), ("Simple website analytics", [25]), ("Form builder", [18]),
         ("Meeting notes and follow-ups", [21]), ("Price-change monitor", [25, 14]), ("Course player", [27]), ("Time tracking", [22, 21]), ("Newsletter tool", [12, 11]), ("Photo clean-up", [16])]
WHO = "accountants,dentists,wedding planners,landlords,tutors,online shops,plumbers,gyms,freelancers,estate agents,cafes,recruiters,podcasters,garages,charities,architects,vets,travel agents,law firms,teachers".split(",")
OTHER = ["Handmade candles", "Weekend food stall", "Refurbished bikes", "Garden design studio", "Specialist tea subscription box", "Dog-walking service", "Printed wall maps", "Mobile car wash"]
GROWTH = ["SEO", "Word of mouth", "SEO, Content", "Reddit, Product Hunt", "Paid ads", "SEO, Paid ads", "Referral, Email", "YouTube", "Sponsored newsletters", ""]
with open(ROOT / "data/theme_scores.csv", newline="") as fh: THEMES = {int(r["theme"]): f'{r["theme"]} {r["name"]}' for r in csv.DictReader(fh)}
names = [(a, b) for a in FIRST for b in SECOND]; R.shuffle(names)
pairs = [(t, w) for t in TASKS for w in WHO]; R.shuffle(pairs)
rows = []
for i in range(240):
    software = i % 8 != 7
    a, b = names[i]
    if software:
        (task, themes), who = pairs[i]; text = f"{task} for {who}"; model = R.choice(["SaaS", "SaaS", "Subscription", "Freemium", "Usage-based", "One-time purchase"])
    else:
        text, themes, who, model = R.choice(OTHER), [], "Consumers", R.choice(["Ecommerce", "Services"])
    v = 10 ** R.gauss(4.65, 0.65); step = 10 ** (len(str(int(v))) - 1); revenue = int(round(v / step) * step)
    evidence = "Reported" if R.random() < 0.42 else "Estimated"
    if R.random() < 0.04: revenue, evidence = "", "None"
    team = R.choice([1, 1, 1, 2, 2, 3, 4, 6, 9, 14, 30, ""])
    founded = R.randint(2011, 2025)
    basis = R.choices(["asof", "story", "unsourced", "unknown"], [52, 28, 6, 14])[0]
    date = ""
    if basis in ("asof", "story"):
        year = min(2026, max(founded + 1, round(R.triangular(2015, 2026.4, 2025.6)))); date = f"{year}-{R.randint(1, 12):02d}"
    if revenue == "": date, basis = "", ""
    rows.append(dict(zip(COLS, [f"s{i+1:03d}", text, f"{a.lower()}{b}.example", text, revenue, evidence, model, R.choice(GROWTH), who.capitalize(), team, founded,
        R.choice([0, 100, 300, 500, 1000, 2000, 5000, 10000, 40000, ""]), R.randint(35, 96), "Software" if software else "Non-software",
        "+".join(["all"] + ([R.choice(["saas", "saas", "ios", "ai"])] if software else [])), "|".join(THEMES[t] for t in themes), "yes" if software and R.random() < 0.08 else "", date, basis, ""])))
with open(ROOT / "data/sample_ideas.csv", "w", newline="") as fh:
    w = csv.DictWriter(fh, COLS, lineterminator="\n"); w.writeheader(); w.writerows(rows)
print(len(rows), "made-up businesses written")
