"""Regenerate the latest illustrated PDFs into build/docs without changing the archived originals."""
from pathlib import Path
from build_quickplay import make, screen_book, GDD, TDD

if __name__ == "__main__":
    out = Path("build/docs")
    out.mkdir(parents=True, exist_ok=True)
    make(GDD, str(out / "Pedal_and_Parcel_Game_Design_Document.pdf"))
    make(TDD, str(out / "Pedal_and_Parcel_Engine_Independent_Technical_Architecture.pdf"), True)
    screen_book(str(out / "Gali_Dash_Mobile_PC_UI_Screen_Book.pdf"))
