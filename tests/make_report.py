# Builds docs/UX_UI_Redesign_Report.docx (and, with LibreOffice, the .pdf) from the screenshots and QA results.
# Usage: PYTHONPATH=<dir with python-docx> python3 tests/make_report.py
import json, os, datetime
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = os.path.join(os.path.dirname(__file__), "..")
BEFORE, AFTER, URDU = os.path.join(ROOT, "docs/report/before"), os.path.join(ROOT, "docs/report/after"), os.path.join(ROOT, "docs/report/urdu")
OUT = os.path.join(ROOT, "docs/UX_UI_Redesign_Report.docx")
TEAL, SLATE, CORAL = RGBColor(0x0F, 0x76, 0x6E), RGBColor(0x0F, 0x17, 0x2A), RGBColor(0xE1, 0x1D, 0x48)

def shade(cell, hex_):
    tcPr = cell._tc.get_or_add_tcPr(); s = OxmlElement("w:shd"); s.set(qn("w:val"), "clear"); s.set(qn("w:color"), "auto"); s.set(qn("w:fill"), hex_); tcPr.append(s)

def heading(doc, text, level):
    h = doc.add_heading(text, level=level)
    for r in h.runs: r.font.color.rgb = TEAL if level <= 2 else SLATE
    return h

def bullet(doc, text, bold=None):
    p = doc.add_paragraph(style="List Bullet")
    if bold: r = p.add_run(bold); r.bold = True
    p.add_run(text); return p

def table(doc, rows, header, widths=None, head_fill="0F766E"):
    t = doc.add_table(rows=1, cols=len(header)); t.style = "Table Grid"; t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(header):
        c = t.rows[0].cells[i]; c.text = ""; r = c.paragraphs[0].add_run(h); r.bold = True; r.font.color.rgb = RGBColor(255, 255, 255); shade(c, head_fill)
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = ""
            if isinstance(v, tuple): run = cells[i].paragraphs[0].add_run(v[0]); run.bold = True; (shade(cells[i], v[1]) if len(v) > 1 and v[1] else None)
            else: cells[i].paragraphs[0].add_run(str(v))
    for row in t.rows:
        for i, c in enumerate(row.cells):
            for p in c.paragraphs:
                for r in p.runs: r.font.size = Pt(9.5)
            if widths: c.width = Inches(widths[i])
    doc.add_paragraph()
    return t

# Screen-by-screen notes: (file, title, what changed, principles)
SCREENS = [
  ("01-welcome", "Welcome / onboarding", "Language choice (English · اردو · Roman Urdu) on the first screen; teal calm palette; new steps explain the always-visible “Need help now?” button and offer a PIN lock before the optional account step.", "Discoverability, Localization, Constraints (privacy by default)"),
  ("02-home", "Home", "Rebuilt around exactly three labelled primary actions — Check in my mood, Calm down now, Talk to someone — plus one curated daily pick. Everything else moved into a single “More for today” section. Greeting is “Assalam-o-Alaikum, [Name]!”. A 1-tap lock sits in the header and the coral “Need help now?” pill is in the thumb zone.", "Discoverability, Hick’s law, Fitts’s law, Signifiers"),
  ("03-home-more", "Home · More for today", "Dashboard, study tiles, garden and tips are still one tap away but no longer compete with the primary actions. Cards have 1 px borders and chevrons; red decorative colours were removed.", "Hick’s law, Affordances, Signifiers"),
  ("04-mood-checkin", "Check in my mood (new)", "“Mood Weather”: Stormy → Rainy → Cloudy → Sunny, left to right, plus a chunky “How strong is this feeling?” slider (A little → A lot). Saving updates the screen instantly with “Saved. N days in a row — well done!” while the backup syncs in the background. Heavy weather gently offers Calm down now or Talk to someone.", "Conceptual model, Mapping, Affordances, Feedback, Optimistic UI"),
  ("05-calm-breathing", "Calm down now (new)", "Expanding/contracting breathing ring synced to “In 4 · Hold 4 · Out 4” text and haptic pulses, in 1, 2 or 3-minute sessions. Finishing grows the Calm Plant.", "Feedback, snackable exercises (1–3 min)"),
  ("06-need-help", "Need help now? (new)", "Crisis pathway Detect → Respond → Connect: a grounding breathing ring starts immediately, then one-tap call/SMS to a trusted person, the campus counselor and emergency numbers. Reachable in one tap from every screen, even the lock screen.", "Safety-by-design, Signifiers (coral only here), Constraints"),
  ("07-private-diary", "My Private Diary", "Renamed and locked: padlock icon and “Only you can see this.” Sharing requires a two-step dialog where “Keep private” is the default; deleting asks first. Crisis words open the help flow.", "Conceptual model, Signifiers, Constraints, Safety-by-design"),
  ("08-talk", "Talk to someone", "Links straight to the crisis flow and to the private diary; counselor gets one-tap call when a number is configured.", "Discoverability, Safety-by-design"),
  ("09-study", "Study", "Same features, calmer palette; Pomodoro tile no longer uses red.", "Signifiers"),
  ("10-pomodoro", "Pomodoro", "Ring and controls in teal; reminders nudge kept.", "Signifiers, Feedback"),
  ("11-flashcards", "Flashcards", "Unchanged flow; new tokens and 48 px targets.", "Affordances"),
  ("12-goals", "Goals", "48 px delete / remove buttons; amber→teal progress.", "Affordances"),
  ("13-garden", "Focus garden", "Unchanged metaphor (never wilts) — matches the gentle-gamification principle.", "Ethical gamification"),
  ("14-sleep", "Sleep", "Calm palette; sound controls at 48 px.", "Affordances"),
  ("15-app-usage", "App usage", "Week now runs Monday → Sunday; day bars became a chart with large ‹ › day buttons instead of thin tappable bars; app colours no longer use red.", "Mapping, Affordances, Signifiers"),
  ("16-insights", "Insights", "Last week and this week shown Monday → Sunday; over-limit uses amber instead of red.", "Mapping, Feedback (non-judgmental)"),
  ("17-achievements", "Achievements", "Streak badges kept by request; unlocked badges never disappear.", "Gentle gamification"),
  ("18-limits", "Limits", "Amber for “over”, teal otherwise.", "Signifiers"),
  ("19-me", "Me", "Diary, Calm down now and Talk to someone grouped under Healthy habits.", "Discoverability"),
  ("20-settings", "Settings", "New: Language, Calm/Midnight theme, App lock (PIN + fingerprint/Face ID), trusted person for emergencies. Delete button no longer red.", "Constraints, Localization, Signifiers"),
  ("21-stay-safe", "Stay safe", "New tokens; unchanged content.", "—"),
  ("22-community", "Find your people", "Skeleton cards while loading and a live step ticker for slow requests (“Checking your post is safe…”). The self-harm catch routes to the crisis flow.", "Perceived performance, Safety-by-design"),
  ("23-sign-in", "Sign in", "Step narration for sign-in and backup restore.", "Perceived performance, Feedback"),
  ("24-install", "Install", "Teal moon icon replaces the red one.", "Signifiers"),
  ("25-lock", "App lock (new)", "PIN keypad (72 px keys) with optional fingerprint / Face ID; re-locks the moment the app goes to the background; “Need help now?” stays available while locked.", "Constraints, Privacy & discretion"),
]
NEW = {"04-mood-checkin", "05-calm-breathing", "06-need-help", "25-lock"}

doc = Document()
st = doc.styles["Normal"]; st.font.name = "Calibri"; st.font.size = Pt(10.5)
for s in doc.sections: s.left_margin = s.right_margin = Inches(0.8); s.top_margin = s.bottom_margin = Inches(0.7)

# ---------- cover ----------
p = doc.add_paragraph(); r = p.add_run("DESIGN THINKING & HCI · UX/UI REDESIGN REPORT"); r.bold = True; r.font.size = Pt(10); r.font.color.rgb = TEAL
t = doc.add_paragraph(); r = t.add_run("سكون (Sukoon) — Digital Wellbeing App"); r.bold = True; r.font.size = Pt(26); r.font.color.rgb = SLATE
s = doc.add_paragraph(); r = s.add_run("Redesign grounded in Don Norman’s seven principles, perceived-performance engineering and adolescent safety-by-design"); r.font.size = Pt(13); r.font.color.rgb = RGBColor(0x47, 0x55, 0x69)
doc.add_paragraph()
for k, v in [("Team", "Syed Mohsin Raza · Saad Azfar"), ("Guided by", "Dr. Rauf Malick"), ("Institution", "Department of Computer Science, GUTECH"), ("Live app", "https://pause-gamma.vercel.app"), ("Date", datetime.date.today().strftime("%d %B %Y"))]:
    q = doc.add_paragraph(); a = q.add_run(f"{k}: "); a.bold = True; q.add_run(v)
doc.add_paragraph()
qa = json.load(open(os.path.join(ROOT, "docs/report/qa-results.json")))["results"] if os.path.exists(os.path.join(ROOT, "docs/report/qa-results.json")) else []
passed = sum(1 for x in qa if x["pass"])
heading(doc, "At a glance", 2)
for b in [
    f"{len(SCREENS)} screens documented with Before/After screenshots (390 × 844).",
    "Home reduced to 3 primary actions + 1 daily pick (Hick’s law); crisis help in one tap from every screen.",
    "Four new screens: Mood Weather check-in, Calm down now, Need help now? crisis pathway, App lock.",
    "Coral red (#E11D48) is now used only for crisis help; everything else uses the calm teal system.",
    "The whole app is available in Urdu (right-to-left), with English and Roman Urdu also available.",
    f"QA audit (section 6 of the blueprint): {passed} of {len(qa)} automated checks passed at 360×800 and 390×844.",
]: bullet(doc, b)
doc.add_page_break()

# ---------- principles ----------
heading(doc, "1. Don Norman’s seven principles — what we built", 1)
table(doc, [
  (("Discoverability",), "Home shows three labelled cards (icon + text): Check in my mood, Calm down now, Talk to someone, plus “Today: …” pick. Bottom bar has text labels; crisis help is never in a menu.", "Home, bottom bar"),
  (("Feedback",), "Every tap presses in and (on Android) vibrates; saves confirm warmly (“Saved. 5 days in a row — well done!”); breathing ring moves with phase text and haptic pulses; slow network calls narrate their steps.", "All screens, Mood, Calm"),
  (("Conceptual model",), "Mood Weather (Stormy · Rainy · Cloudy · Sunny), My Private Diary with a padlock, Your Calm Plant that grows. No clinical scores.", "Mood, Diary, Home"),
  (("Affordances",), "Chunky “A little → A lot” slider, bordered cards with chevrons, every target ≥ 48 × 48 px with ≥ 8 px spacing (audited).", "All screens"),
  (("Signifiers",), "Coral red only on “Need help now?” and emergency call buttons. Padlock + “Only you can see this.” on private areas.", "All screens, Diary"),
  (("Mapping",), "Left → right everywhere: Stormy → Sunny, A little → A lot, Monday → Sunday in every week chart. In Urdu the order mirrors to right → left, the natural reading direction.", "Mood, Insights, Home, Usage"),
  (("Constraints",), "Optional PIN / fingerprint / Face ID lock with immediate re-lock and a 1-tap header lock; confirm dialogs before sharing or deleting diary entries; no public feeds, profiles or leaderboards.", "Lock, Diary, Settings"),
], ["Principle", "What we built", "Where"], [1.3, 4.1, 1.4])

heading(doc, "2. Additional UX laws", 1)
for b, txt in [
  ("Hick’s law: ", "the Home screen offers 3 primary choices and a single curated recommendation; secondary tools sit behind “More for today”."),
  ("Fitts’s law: ", "the “Need help now?” pill is full-width, 52 px tall, docked in the bottom third of the screen; primary cards are ≥ 76 px tall."),
  ("Ethical gamification: ", "the Calm Plant grows with each day you check in or breathe, and missed days only pause it. (The team chose to keep streak badges in Achievements; unlocked badges are never taken away.)"),
  ("Safety-by-design: ", "Detect → Respond → Connect. High-risk words in the diary (English, Roman Urdu and Urdu phrases) or tapping the button open a calm grounding exercise, then one-tap call/SMS to a trusted person, the counselor or emergency services."),
  ("Perceived performance: ", "optimistic UI for check-ins and diary entries (< 100 ms, even offline), skeleton placeholders, and a live one-line ticker for any network call slower than 400 ms (Doherty threshold). Offline changes sync automatically on reconnect."),
]: bullet(doc, txt, b)

heading(doc, "3. Visual design tokens", 1)
tt = table(doc, [
  (("Deep Teal", "0F766E"), "#0F766E", "Primary actions, selected states"),
  (("Soft Mint", "CCFBF1"), "#CCFBF1", "Surface accents, icon bubbles, breathing ring"),
  (("Indigo Slate", "4F46E5"), "#4F46E5", "Secondary focus (Midnight theme)"),
  (("Warm Alabaster", "F8FAFC"), "#F8FAFC", "Light background (no harsh white at night)"),
  (("Charcoal", "0F172A"), "#0F172A", "Text and dark background"),
  (("Coral Red", "E11D48"), "#E11D48", "Crisis help ONLY"),
], ["Token", "Value", "Used for"], [1.6, 1.2, 4.0])
for row, light in zip(tt.rows[1:], [False, True, False, True, False, False]):
    for r in row.cells[0].paragraphs[0].runs: r.font.color.rgb = SLATE if light else RGBColor(255, 255, 255)
bullet(doc, "system UI stack (Inter / Plus Jakarta Sans when installed). Title 22 px bold, section 17 px semibold, body 16 px with 1.5 line height, micro-copy 12–13 px.", "Typography: ")
bullet(doc, "the whole app in Urdu (right-to-left), plus English, and Roman Urdu on the core screens. Peer-like greeting: “Assalam-o-Alaikum, [Name]!”. See section 5.", "Localization: ")
bullet(doc, "neutral notification text (“⏸️ A quick pause?”, “🌙 Time to wind down”) — never mood or anxiety words.", "Discretion: ")
doc.add_page_break()

# ---------- before / after ----------
heading(doc, "4. Screen-by-screen: Before and After", 1)
doc.add_paragraph("Screenshots captured automatically at 390 × 844 with the same demo data before any change and after the redesign.")
for f, title, what, principles in SCREENS:
    heading(doc, title, 2)
    t = doc.add_table(rows=2, cols=2); t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, (lab, d) in enumerate([("BEFORE", BEFORE), ("AFTER", AFTER)]):
        c = t.rows[0].cells[i]; c.text = ""; r = c.paragraphs[0].add_run(lab); r.bold = True; r.font.color.rgb = TEAL if lab == "AFTER" else RGBColor(0x64, 0x74, 0x8B); c.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        img = os.path.join(d, f + ".jpg"); cell = t.rows[1].cells[i]; cell.text = ""; para = cell.paragraphs[0]; para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        if lab == "BEFORE" and f in NEW:
            rr = para.add_run("\n\n\nNew screen —\ndid not exist before.\n(The old app fell back to Home.)\n\n\n"); rr.italic = True; rr.font.color.rgb = RGBColor(0x64, 0x74, 0x8B)
        elif os.path.exists(img): para.add_run().add_picture(img, width=Inches(2.45))
    q = doc.add_paragraph(); a = q.add_run("What changed: "); a.bold = True; q.add_run(what)
    q = doc.add_paragraph(); a = q.add_run("Principles: "); a.bold = True; a.font.color.rgb = TEAL; q.add_run(principles)
    doc.add_page_break()

# ---------- Urdu ----------
URDU_SHOTS = [("01-home", "Home"), ("02-mood", "Mood Weather check-in"), ("03-help", "Need help now?"), ("04-study", "Study"), ("05-pomodoro", "Pomodoro"), ("06-insights", "Insights"),
              ("07-me", "Me"), ("08-settings", "Settings (language switch)"), ("09-stay-safe", "Stay safe"), ("10-challenges", "Challenges")]
heading(doc, "5. The whole app in Urdu", 1)
doc.add_paragraph("Students can pick English, اردو (Urdu) or Roman Urdu on the first screen or in Settings. Urdu now covers every screen, not only the core ones.")
for b, txt in [
  ("Coverage: ", "every screen and state: Home, mood, calm and crisis help, diary, lock, study tools (Pomodoro, goals, flashcards, garden), sleep, app usage, insights, achievements, all 25 challenges, reading cards, Stay safe guides, sign-in and account, community, onboarding and install guide, plus dialogs, status messages and errors."),
  ("Right-to-left: ", "the layout mirrors: text aligns right, chevrons and back arrows flip, switches move the other way, and on PC the sidebar moves to the right. PIN keypads, timers and charts stay left-to-right so numbers read naturally."),
  ("Dates and numbers: ", "day names, months and durations (hours and minutes) are written in Urdu words; digits stay as 0–9, as Pakistani apps commonly show them."),
  ("How it works: ", "a dictionary of about 1,000 Urdu phrases (ur.js). Just before a screen is drawn, the app swaps each English phrase for its Urdu version, filling numbers back in. Screens did not need to be rewritten, and the English app is unchanged."),
  ("Verified: ", "an automated crawl opens every screen in Urdu and lists any English left. What remains is intentional: app and phone-setting names students see on their phones (Instagram, Screen Time, Do Not Disturb, “Add to Home Screen”) and text students type themselves."),
]: bullet(doc, txt, b)
doc.add_page_break()
for i in range(0, len(URDU_SHOTS), 4):
    t = doc.add_table(rows=4, cols=2); t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for j, (f, title) in enumerate(URDU_SHOTS[i:i + 4]):
        row, col = (j // 2) * 2, j % 2
        c = t.rows[row].cells[col]; c.text = ""; rr = c.paragraphs[0].add_run(title); rr.bold = True; rr.font.color.rgb = TEAL; c.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        para = t.rows[row + 1].cells[col].paragraphs[0]; para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        img = os.path.join(URDU, f + ".jpg")
        if os.path.exists(img): para.add_run().add_picture(img, height=Inches(4.0))
    doc.add_page_break()
heading(doc, "PC layout in Urdu", 2)
pc = os.path.join(URDU, "11-pc-home.jpg")
if os.path.exists(pc): doc.add_picture(pc, width=Inches(6.5))
doc.add_paragraph("On a computer the navigation sidebar sits on the right, the natural starting side for Urdu readers.")
doc.add_page_break()

# ---------- QA ----------
heading(doc, "6. QA engineering & heuristic verification", 1)
doc.add_paragraph("Automated with Playwright (Chromium) and axe-core at 360 × 800 and 390 × 844, Slow-3G and offline network emulation. Source: tests/qa.test.js. Result: " + f"{passed}/{len(qa)} checks passed.")
table(doc, [((x["check"],), x["viewport"], ("PASS", "D1FAE5") if x["pass"] else ("FAIL", "FFE4E6"), x["detail"][:140]) for x in qa], ["Check", "Viewport", "Result", "Measured"], [2.6, 0.8, 0.6, 2.8])

heading(doc, "7. Honest limits", 1)
for b in [
  "A website cannot read real screen time or block other apps; usage is self-logged and limits are gentle reminders.",
  "The PIN lock is a privacy screen for shared phones. Data is stored in the browser and is not encrypted; anyone with technical access to the device could still read it.",
  "Fingerprint / Face ID uses the browser’s built-in passkey prompt (WebAuthn) as a local unlock check, without a server.",
  "Urdu covers the whole app, but was written by the team with AI help and should be proofread by a native speaker before launch. Roman Urdu still covers only the core screens.",
  "Emergency numbers (Oman 9999, Pakistan Rescue 1122) and the counselor’s contact must be checked by the team before real-world use.",
  "The redesign keeps streak badges because the team chose them earlier; the Calm Plant on Home never resets.",
]: bullet(doc, b)

doc.save(OUT)
print("wrote", OUT)
# PDF copy (needs LibreOffice)
import shutil, subprocess
office = shutil.which("soffice") or shutil.which("libreoffice")
if office:
    subprocess.run([office, "--headless", "--convert-to", "pdf", "--outdir", os.path.dirname(OUT), OUT], check=True, capture_output=True)
    print("wrote", OUT[:-5] + ".pdf")
