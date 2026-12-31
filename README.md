# खबरवाला (Khabarwala)

![खबरवाला — official bilingual title mark](media/branding/Khabarwala_Wordmark.png)

**Canonical private development repository for the original Indian newspaper-delivery arcade game.**

## Project status

Design baseline v1.2 · brand and reward presentation revision · 31 December 2026. Khabarwala is an original, quick-play game set in fictional Indian old-town streets, designed for mobile and desktop web: one-click Play, automatic forward movement, Left / Right / Deliver, optional two-button assist. The screen book and showcase are concepts, not a playable build. No engine or production code has been selected or implemented yet.

## Read first

| Reference | Editable text | Illustrated PDF |
|---|---|---|
| Game design | [GDD](docs/Game_Design.md) | [37-page GDD](docs/pdf/Khabarwala_Game_Design_Document.pdf) |
| Technical architecture | [Technical specification](docs/Technical_Architecture.md) | [30-page architecture](docs/pdf/Khabarwala_Engine_Independent_Technical_Architecture.pdf) |
| Mobile and PC UI | [Text extraction](docs/source-text/Khabarwala_Mobile_PC_UI_Screen_Book.txt) | [11-page screen book](docs/pdf/Khabarwala_Mobile_PC_UI_Screen_Book.pdf) |
| Brand and reward presentation | [Brand guide](docs/BRAND_GUIDE.md) | [Bilingual wordmark](media/branding/Khabarwala_Wordmark.png) |
| Gameplay preview | [Showcase timeline and source](media/gameplay-concept/README.md) | [48-second portrait footage](media/gameplay-concept/Khabarwala_Mobile_Gameplay_Concept_Web.mp4) |

The separately supplied pre-brand UI document and its text extraction are preserved byte-for-byte in [docs/reference](docs/reference/). Previous versions are available in Git history. Active specifications, illustrations, searchable extracts and the updated showcase use the new title.

## Repository layout

- `docs/` — current editable specifications, illustrated PDFs, brand guide and extracted text.
- `generated_images/` — five original artwork/UI illustration sheets referenced by the generators.
- `art_sheet_paths.json` — artwork sheet mapping.
- `tools/documentation/` — original and latest source data, transformations, illustration routines and document builders.
- `fonts/` — bundled open-license fonts (including Eczar for Devanagari), with license notices.
- `AGENTS.md` — project-specific development guidance.
- `media/branding/` — approved title treatment for new designs.
- `media/gameplay-concept/` — original mobile concept clip, ride soundtrack, victory fanfare, mixed audio and reproduction instructions.
- `tools/gameplay_concept/` — reproducible scripted concept and logo renderer (not a gameplay engine).
- `docs/DEVELOPMENT_ROADMAP.md` — starter development plan and decisions.

## Regenerate the assets and documentation

Run from the repository root using Python 3.12 (tested environment) and FFmpeg for the video. Pillow with RAQM is needed to generate the Devanagari logo.

```sh
python -m venv .venv
# Activate the virtual environment, then:
pip install -r requirements.txt
python tools/gameplay_concept/build_wordmark.py
python tools/documentation/export_editable.py
python tools/documentation/build_documents.py
sh tools/gameplay_concept/mix_soundtrack.sh
python tools/gameplay_concept/render_gameplay.py --audio media/gameplay-concept/Khabarwala_Showcase_Soundtrack.m4a
```

Regenerated PDFs appear in `build/docs/`. The font root for documents can be overridden with `KHABARWALA_FONTS`. Keep original artwork and archived sources unchanged.

## Development workflow

Use this repository as the single source of truth going forward. Start from the latest `main`, implement changes on focused branches, test them, update affected design/technical documentation, and review the changes before merging. Use **खबरवाला** for the display title and **Khabarwala** for Latin text and file names. The existing repository slug remains stable for development links.

Project materials remain private. No open-source license for project code or original assets is granted by this repository. Third-party fonts retain their included licenses.
