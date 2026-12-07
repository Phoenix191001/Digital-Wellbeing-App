# Short UX/UI report: 4 screens, Before/After screenshots and a few lines on what changed.
# Usage: PYTHONPATH=<dir with python-docx> python3 tests/make_short_report.py  (also writes the PDF if LibreOffice is installed)
import os, shutil, subprocess
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT

ROOT = os.path.join(os.path.dirname(__file__), "..")
BEFORE, AFTER = os.path.join(ROOT, "docs/report/before"), os.path.join(ROOT, "docs/report/after")
OUT = os.path.join(ROOT, "docs/UX_UI_Redesign_Report.docx")
TEAL, GREY = RGBColor(0x0F, 0x76, 0x6E), RGBColor(0x64, 0x74, 0x8B)

SCREENS = [
  ("02-home", "Home screen", [
    "The old home screen asked students what they came to do and gave them a long list of buttons to pick from. It was a lot to read every time you opened the app, especially when you're already stressed.",
    "We cut it down to three main options: check your mood, calm down, or talk to someone. Below that there's one small suggestion for the day, and the rest of the features are now under \"More for today\" instead of all being on screen at once.",
    "We also moved away from the red and black colours because they felt a bit aggressive for a wellbeing app. Red is now only used for the Need help now button, which stays at the bottom where your thumb can reach it.",
  ]),
  ("04-mood-checkin", "Mood check-in", [
    "This screen didn't exist before. We wanted a quick way for students to say how they feel without it feeling like a medical form.",
    "So we used weather instead: stormy, rainy, cloudy or sunny. There's a slider underneath for how strong the feeling is. It takes about ten seconds.",
    "If someone picks stormy or rainy, the app suggests the breathing exercise or talking to someone, but it doesn't push.",
  ]),
  ("15-app-usage", "App usage", [
    "Before, the week chart started on whatever day it was, which was confusing. Now it always runs Monday to Sunday.",
    "The daily bars used to be the only way to switch days and they were too thin to tap properly on a phone, so we added proper arrow buttons.",
    "We also took red out of the app colours. Seeing your Instagram time in red made it look like you'd done something wrong, and that's not the point of the app.",
  ]),
  ("20-settings", "Settings", [
    "We added a few useful options: a language option (English, Urdu or Roman Urdu), a choice between a light and a dark theme, and an app lock with a PIN or fingerprint so friends or family can't read your diary.",
    "Visually it matches the rest of the new design now. We also made the switches and buttons bigger since some of them were hard to hit.",
  ]),
]
NEW = {"04-mood-checkin"}

doc = Document()
st = doc.styles["Normal"]; st.font.name = "Calibri"; st.font.size = Pt(11)
for s in doc.sections: s.left_margin = s.right_margin = Inches(0.8); s.top_margin = s.bottom_margin = Inches(0.6)
h = doc.add_heading("Sukoon: UI/UX changes", 0)
for r in h.runs: r.font.color.rgb = RGBColor(0x1F, 0x29, 0x37)
doc.add_paragraph("Below are four screens from our app, before and after the redesign, with a short note on what we changed and why.")

for i, (f, title, notes) in enumerate(SCREENS):
    if i: doc.add_page_break()
    hh = doc.add_heading(title, 1)
    for r in hh.runs: r.font.color.rgb = RGBColor(0x1F, 0x29, 0x37)
    t = doc.add_table(rows=2, cols=2); t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for j, (lab, d) in enumerate([("BEFORE", BEFORE), ("AFTER", AFTER)]):
        c = t.rows[0].cells[j]; c.text = ""; p = c.paragraphs[0]; p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(lab.capitalize()); r.bold = True
        p = t.rows[1].cells[j].paragraphs[0]; p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        if lab == "BEFORE" and f in NEW:
            r = p.add_run("\n\n\n\n\n(New screen, nothing to compare)"); r.italic = True; r.font.color.rgb = GREY
        else:
            p.add_run().add_picture(os.path.join(d, f + ".jpg"), height=Inches(5.0))
    doc.add_paragraph()
    for n in notes: doc.add_paragraph(n)

doc.save(OUT); print("wrote", OUT)
office = shutil.which("soffice") or shutil.which("libreoffice")
if office:
    subprocess.run([office, "--headless", "--convert-to", "pdf", "--outdir", os.path.dirname(OUT), OUT], check=True, capture_output=True)
    print("wrote", OUT[:-5] + ".pdf")
