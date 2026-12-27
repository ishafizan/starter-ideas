"""Turns your own list of businesses into the CSV the dashboard opens.

usage: prepare_csv.py list.csv ideas.csv [--ids ids.csv] [--dates dates.csv] [--labels labels.csv]

list.csv    idea, domain, description, revenue_usd_mo, revenue_source (Reported / Estimated), model, growth, customers,
            details (free text such as "Founded 2014, 20 people, $4K to start"), solo_score, lists (joined with +), url
ids.csv     url, id                       optional: keeps ids the same between versions, so saved comparisons survive
dates.csv   url, rev_date, rev_basis      optional: YYYY-MM, and asof / story / unsourced / unknown
labels.csv  url, label, themes, shortlisted   optional: label is Software, Non-software or Unclear; themes as "8 Name|11 Name",
            with the numbers in data/theme_scores.csv. Without it, software is guessed from the model and lists.
"""
import argparse, csv, re

OUT = "id idea domain description revenue evidence model growth customers team founded start_cost solo_score type lists themes shortlisted rev_date rev_basis url".split()

def read(path):
    if not path: return []
    with open(path, newline="", encoding="utf-8-sig") as fh: return list(csv.DictReader(fh))
def money(text):
    m = re.match(r"\$([\d.]+)\s*([KMB]?)", text.replace(",", ""))
    return int(float(m[1]) * {"": 1, "K": 1e3, "M": 1e6, "B": 1e9}[m[2]]) if m else ""
def team(details):
    if "Solo founder" in details: return 1
    m = re.search(r"([\d,]+) (people|co-founders)", details)
    return int(m[1].replace(",", "")) if m else ""
def is_software(r):
    model = r["model"].lower()
    return any(k in r["lists"].split("+") for k in ("saas", "ios", "ai")) or any(w in model for w in ("saas", "software", "freemium")) or r["details"] == "SaaS"

def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("source"); p.add_argument("out")
    for name in ("ids", "dates", "labels"): p.add_argument("--" + name)
    a = p.parse_args()
    ids = {x["url"]: x["id"] for x in read(a.ids)}
    dates = {x["url"]: x for x in read(a.dates)}
    labels = {x["url"]: x for x in read(a.labels)}
    rows = []
    for i, r in enumerate(read(a.source), 1):
        d, date, tag = r["details"], dates.get(r["url"], {}), labels.get(r["url"], {})
        kind = "Non-software" if tag.get("label") == "Non-software" or not tag and not is_software(r) else "Software"
        founded, cost = re.search(r"Founded (\d{4})", d), re.search(r"(\$[\d.,]+[KMB]?) to start", d)
        rows.append(dict(zip(OUT, [
            ids.get(r["url"], f"row{i}"), r["idea"], r["domain"], r["description"], r["revenue_usd_mo"], r["revenue_source"] or "None",
            r["model"], r["growth"], r["customers"], team(d), founded[1] if founded else "", money(cost[1]) if cost else "",
            r["solo_score"] if r["solo_score"].isdigit() else "", kind, r["lists"],
            tag.get("themes", ""), tag.get("shortlisted", ""),
            date.get("rev_date", ""), date.get("rev_basis", ""), r["url"]])))
    with open(a.out, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, OUT, lineterminator="\n"); w.writeheader(); w.writerows(rows)
    print(len(rows), "rows written to", a.out)

if __name__ == "__main__": main()
