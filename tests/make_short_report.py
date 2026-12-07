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
  ("02-home", "1. Home", [
    "Cut down to 3 clear actions: Check in my mood, Calm down now, Talk to someone.",
    "One daily suggestion; everything else moved under “More for today”.",
    "Red “Need help now?” button always in thumb reach; calm teal colours replace red and black.",
  ]),
  ("04-mood-checkin", "2. Mood check-in (new screen)", [
    "“Mood Weather”: Stormy → Rainy → Cloudy → Sunny instead of clinical questions.",
    "Big slider for how strong the feeling is (A little → A lot).",
    "Saves instantly with a warm message; a heavy mood gently offers calm breathing or help.",
  ]),
  ("15-app-usage", "3. App usage", [
    "Week shown Monday → Sunday as a clear bar chart.",
    "Large ‹ › buttons to change day instead of thin bars that were hard to tap.",
    "App colours no longer use red, so nothing feels like a warning.",
  ]),
  ("20-settings", "4. Settings", [
    "New options: language (English · اردو · Roman Urdu), Calm/Midnight theme, app lock with PIN or fingerprint.",
    "Dark red-and-black look replaced by a light, calm teal design; every control at least 48 px for easy tapping.",
    "Delete button is no longer red, so it is not confused with crisis help.",
  ]),
]
NEW = {"04-mood-checkin"}

doc = Document()
st = doc.styles["Normal"]; st.font.name = "Calibri"; st.font.size = Pt(11)
for s in doc.sections: s.left_margin = s.right_margin = Inches(0.8); s.top_margin = s.bottom_margin = Inches(0.6)
h = doc.add_heading("سكون (Sukoon) · UI/UX Redesign", 0)
for r in h.runs: r.font.color.rgb = TEAL

for i, (f, title, notes) in enumerate(SCREENS):
    if i: doc.add_page_break()
    hh = doc.add_heading(title, 1)
    for r in hh.runs: r.font.color.rgb = TEAL
    t = doc.add_table(rows=2, cols=2); t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for j, (lab, d) in enumerate([("BEFORE", BEFORE), ("AFTER", AFTER)]):
        c = t.rows[0].cells[j]; c.text = ""; p = c.paragraphs[0]; p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(lab); r.bold = True; r.font.color.rgb = TEAL if lab == "AFTER" else GREY
        p = t.rows[1].cells[j].paragraphs[0]; p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        if lab == "BEFORE" and f in NEW:
            r = p.add_run("\n\n\n\n\nNew screen.\nThis did not exist before."); r.italic = True; r.font.color.rgb = GREY
        else:
            p.add_run().add_picture(os.path.join(d, f + ".jpg"), height=Inches(5.6))
    q = doc.add_paragraph(); r = q.add_run("What we changed"); r.bold = True; r.font.color.rgb = TEAL
    for n in notes: doc.add_paragraph(n, style="List Bullet")

doc.save(OUT); print("wrote", OUT)
office = shutil.which("soffice") or shutil.which("libreoffice")
if office:
    subprocess.run([office, "--headless", "--convert-to", "pdf", "--outdir", os.path.dirname(OUT), OUT], check=True, capture_output=True)
    print("wrote", OUT[:-5] + ".pdf")
