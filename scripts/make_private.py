"""Builds a private copy of the page that opens on your own list. Never writes inside this repository.

usage: make_private.py ideas.csv out_folder --from "Starter Story" --updated "23 December 2026" [--compare id,id,...]
ideas.csv has the columns listed in the README; scripts/prepare_csv.py can make it."""
import argparse, shutil
from pathlib import Path
from build_data import ROOT, ideas_js

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument("csv"); p.add_argument("out")
p.add_argument("--from", dest="source", required=True, help="where the list was collected")
p.add_argument("--updated", required=True, help="date of the last update, as it should read on the page")
p.add_argument("--compare", default="", help="ids to start with in the Compare tab, joined with commas")
a = p.parse_args()
out = Path(a.out).resolve()
if out == ROOT or ROOT in out.parents: p.error("choose a folder outside this repository, so the list can't be committed")
for item in ("index.html", "style.css", "js", "fonts"):
    src, dst = ROOT / item, out / item
    shutil.copytree(src, dst, dirs_exist_ok=True) if src.is_dir() else (dst.parent.mkdir(parents=True, exist_ok=True), shutil.copyfile(src, dst))
(out / "data").mkdir(exist_ok=True)
for name in ("decision_scores.js", "theme_scores.js", "theme_questions.js"): shutil.copyfile(ROOT / "data" / name, out / "data" / name)
(out / "data/ideas.js").write_text(ideas_js(a.csv, sample=False, key="collected", **{"from": a.source}, updated=a.updated, compare=[x for x in a.compare.split(",") if x]), encoding="utf-8")
print("Private page written to", out / "index.html")
