"""Export the latest version-1.2 design data as readable, editable Markdown."""
from pathlib import Path
from quickplay_theme import GDD, TDD


def export(data, name, filename):
    out = Path("docs") / filename
    lines = [
        f"# Akhbarwala — {name}", "",
        "> Baseline v1.2, 31 December 2026. The existing design document used the working title Pedal & Parcel: Gali Dash. The repository and ongoing project are named Akhbarwala. Original design text is preserved.", "",
        "This is an editable export of the latest source data in `tools/documentation/quickplay_theme.py`.", ""
    ]
    for i, (title, intent, kind, caption, blocks) in enumerate(data, 1):
        lines += [f"## {i:02d}. {title}", "", f"*{intent}*", "", f"**Illustration:** {caption}", ""]
        for heading, body in blocks:
            lines += [f"### {heading}", "", body, ""]
    out.write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    export(GDD, "Game Design Document", "Game_Design.md")
    export(TDD, "Technical Architecture", "Technical_Architecture.md")
