"""Wraps the CSV files in data/ as small scripts, so index.html also works when opened straight from disk.
Run it after changing any of them."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def quoted(csv_path):
    lines = Path(csv_path).read_text(encoding="utf-8-sig").splitlines()
    return "[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in lines) + "\n].join('\\n')"

def ideas_js(csv_path, **about):
    return "window.IDEAS = " + json.dumps(about, ensure_ascii=False) + ";\nwindow.IDEAS.csv = " + quoted(csv_path) + ";\n"

if __name__ == "__main__":
    data = ROOT / "data"
    (data / "ideas.js").write_text("// Made-up sample, from sample_ideas.csv by scripts/build_data.py\n" + ideas_js(data / "sample_ideas.csv", sample=True), encoding="utf-8")
    (data / "decision_scores.js").write_text("// From decision_scores.csv by scripts/build_data.py\nwindow.DECISION_CSV = " + quoted(data / "decision_scores.csv") + ";\n", encoding="utf-8")
    (data / "theme_scores.js").write_text("// From theme_scores.csv by scripts/build_data.py\nwindow.THEMES_CSV = " + quoted(data / "theme_scores.csv") + ";\n", encoding="utf-8")
    (data / "theme_questions.js").write_text("// From theme_questions.csv by scripts/build_data.py\nwindow.QUESTIONS_CSV = " + quoted(data / "theme_questions.csv") + ";\n", encoding="utf-8")
    print("data/theme_questions.js, data/theme_scores.js, data/ideas.js and data/decision_scores.js written")
