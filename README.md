# Akhbarwala (अख़बारवाला)

**Canonical private development repository for the original Indian newspaper-delivery arcade game.**

Akhbarwala means newspaper seller/delivery person in Hindi. Earlier design materials used the working names **PaperBoy**, **Pedal & Parcel**, and **Gali Dash**. They are preserved here as historical design snapshots; all new development and product naming should use **Akhbarwala**.

## Project status

Design baseline v1.2 (31 December 2026). An original, quick-play Indian old-town arcade courier game intended for mobile and desktop web: one-click Play, automatic forward movement, Left / Right / Deliver, optional two-button assist. The UI screen book is a mockup, not an implemented game. The engine-independent architecture is a design baseline; no gameplay engine or production code has been selected or implemented yet.

## Read first

| Reference | Editable text | Illustrated PDF |
|---|---|---|
| Game design | [GDD](docs/Game_Design.md) | [37-page original GDD](docs/pdf/Pedal_and_Parcel_Game_Design_Document.pdf) |
| Technical architecture | [Technical specification](docs/Technical_Architecture.md) | [30-page original architecture](docs/pdf/Pedal_and_Parcel_Engine_Independent_Technical_Architecture.pdf) |
| Mobile and PC UI | [Text extraction](docs/source-text/Gali_Dash_Mobile_PC_UI_Screen_Book.txt) | [11-page UI Screen Book](docs/pdf/Gali_Dash_Mobile_PC_UI_Screen_Book.pdf) |

The separately supplied UI document is retained in [docs/reference](docs/reference/). All PDFs are original, byte-preserved files from the project workspace. Editable Markdown is an export of the source design data; plain-text PDF extractions preserve searchable screen copy and document text.

## Repository layout

- `docs/` — current editable specifications, historical PDF snapshots and extracted text.
- `generated_images/` — five original artwork/UI illustration sheets referenced by the generators.
- `art_sheet_paths.json` — artwork sheet mapping.
- `tools/documentation/` — original and latest source data, transformations, illustration routines and document builders.
- `fonts/` — document fonts with their SIL Open Font License notices.
- `AGENTS.md` — project-specific development guidance.
- `media/gameplay-concept/` — original 48-second mobile concept clip, soundtrack, timeline and reproduction instructions.
- `tools/gameplay_concept/` — reproducible scripted concept renderer (not the gameplay engine).
- `docs/DEVELOPMENT_ROADMAP.md` — starter development plan and decisions still needed.

## Regenerate the documentation

Run from the repository root with Python 3.12 (tested environment) and the supplied fonts. The original PDFs remain untouched.

```sh
python -m venv .venv
# Activate the virtual environment, then:
pip install -r requirements.txt
python tools/documentation/export_editable.py
python tools/documentation/build_documents.py
```

Regenerated PDFs appear in `build/docs/`. The font root may be overridden with `AKHBARWALA_FONTS`. Font licensing information is in each font directory.

## Development workflow

Use this repository as the single source of truth going forward. Start from the latest `main`, implement changes on focused branches, test them, update affected design/technical documentation, and review the changes before merging. Preserve the archival PDFs and original illustrations; update the editable source and regenerate new dated releases when needed.

Project materials remain private. No open-source license for project code or original assets is granted by this repository. Third-party fonts retain their included licenses.
