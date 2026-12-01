"""Generates the Ramp Challenge sketch boards. Usage: python3 build.py <out_dir>"""
import json
import sys
from pathlib import Path

OUT = Path(sys.argv[1])

INK, MUTED, LINE, SOFT = "#17212B", "#566473", "#D5DCE4", "#C6CFD9"
BODY = "'Atkinson Hyperlegible', system-ui, sans-serif"
DISPLAY = "'Bricolage Grotesque', system-ui, sans-serif"
SVGFONT = 'font-family="Atkinson Hyperlegible, system-ui, sans-serif"'

# name, everyday name, border, fill, stored?
TILES = {
    "grav": ("Gravitational potential", "stored because of height", "#0E8686", "#D8EEEE", True),
    "chem": ("Chemical", "stored in food and fuel", "#D9700F", "#FAE6D2", True),
    "elas": ("Elastic potential", "stored in a stretch", "#CF4687", "#F8E0EC", True),
    "therm": ("Thermal", "warming", "#CC3B33", "#F8E0DE", False),
    "sound": ("Sound", "what you hear", "#7447C2", "#E8E0F6", False),
    "light": ("Light", "what you see", "#C79200", "#FBF0CC", False),
    "kin": ("Kinetic", "movement energy", "#23914B", "#DDF1E4", False),
}

ICON = {
    "back": '<path d="M15 5l-7 7 7 7"/>',
    "lens": '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
    "book": '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 3.5v17M12 8h4M12 12h4"/>',
    "speak": '<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M16 9a4 4 0 0 1 0 6"/>',
    "lock": '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    "again": '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4h4"/>',
    "clue": '<path d="M9 18h6M10 21h4"/><path d="M8 14a6 6 0 1 1 8 0c-.7.7-1 1.5-1 2.5H9c0-1-.3-1.8-1-2.5z"/>',
    "tick": '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
}


def icon(name, size=22, stroke=INK, width=2.2):
    return (f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" aria-hidden="true" fill="none" '
            f'stroke="{stroke}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round" '
            f'style="flex: none">{ICON[name]}</svg>')


def page(title, body):
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Bricolage+Grotesque:opsz,wght@12..96,700&display=swap">
<style>
body{{margin:0}}
a{{color:{INK};text-decoration:none}}a:hover{{color:{INK}}}
</style>
</helmet>
<div style="width: 1024px; height: 768px; box-sizing: border-box; background: #EEF2F5; color: {INK}; font-family: {BODY}; display: flex; flex-direction: column; overflow: hidden">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1024,"height":768}}}}'>
class Component extends DCLogic {{
renderVals() {{
return {{}};
}}
}}
</script>
</body>
</html>
"""


STEPS = [("1 Predict", "Predict.dc.html"), ("2 Test", "Watch.dc.html"),
         ("3 Look closer", "Lens.dc.html"), ("4 Explain", "Explain.dc.html")]


def steps(current, size=15):
    """Step pills are links: the lens is step 3, so there is one way into it."""
    out = []
    for i, (label, href) in enumerate(STEPS, start=1):
        base = (f"height: 44px; box-sizing: border-box; padding: 0 14px; border-radius: 999px; "
                f"display: flex; align-items: center; gap: 6px; white-space: nowrap; font-size: {size}px; font-weight: 700")
        if i == current:
            style, colour, cur = f"{base}; background: {INK}; color: #FFFFFF", "#FFFFFF", ' aria-current="step"'
        elif i < current:
            style, colour, cur = f"{base}; border: 2px solid {INK}; color: {INK}", INK, ""
        else:
            style, colour, cur = f"{base}; border: 2px solid {SOFT}; color: {MUTED}", MUTED, ""
        mark = icon("lens", 17, colour, 2.6) if i == 3 else ""
        out.append(f'<li><a href="{href}"{cur} style="{style}">{mark}{label}</a></li>')
    return ('<ol aria-label="Steps" style="list-style: none; margin: 0; padding: 0; display: flex; '
            f'align-items: center; gap: 6px">{"".join(out)}</ol>')


def notebook():
    return (f'<button type="button" style="height: 48px; padding: 0 14px; border-radius: 12px; border: 2px solid {SOFT}; '
            f'background: #FFFFFF; color: {INK}; display: flex; align-items: center; gap: 8px; font-family: inherit; '
            f'font-size: 16px; font-weight: 700; cursor: pointer">{icon("book")}Notebook</button>')


def header(current):
    return f"""  <div style="height: 64px; flex: none; box-sizing: border-box; background: #FFFFFF; border-bottom: 2px solid {LINE}; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; gap: 16px">
    <div style="display: flex; align-items: center; gap: 12px">
      <a href="Main.dc.html" aria-label="Back to the activity library" style="width: 48px; height: 48px; box-sizing: border-box; border-radius: 12px; border: 2px solid {SOFT}; display: flex; align-items: center; justify-content: center">{icon("back", 24, INK, 2.5)}</a>
      <span style="font-family: {DISPLAY}; font-size: 22px; font-weight: 700; white-space: nowrap">Ramp Challenge</span>
    </div>
    {steps(current)}
    {notebook()}
  </div>"""


def guide(text):
    return f"""<div style="flex: 1; min-width: 0; display: flex; align-items: flex-start; gap: 12px">
      <div aria-hidden="true" style="width: 56px; height: 56px; flex: none; border-radius: 50%; background: {INK}; display: flex; align-items: center; justify-content: center">{icon("lens", 28, "#FFFFFF")}</div>
      <div style="flex: 1; min-width: 0; background: #F2F5F8; border-radius: 16px; padding: 12px 14px; display: flex; align-items: flex-start; gap: 10px">
        <p style="margin: 0; flex: 1; font-size: 21px; line-height: 1.3">{text}</p>
        <button type="button" aria-label="Hear this again" style="width: 44px; height: 44px; flex: none; border-radius: 12px; border: 2px solid {SOFT}; background: #FFFFFF; display: flex; align-items: center; justify-content: center; cursor: pointer">{icon("speak")}</button>
      </div>
    </div>"""


def bottom(inner):
    return (f'  <div style="height: 196px; flex: none; box-sizing: border-box; background: #FFFFFF; border-top: 2px solid {LINE}; '
            f'padding: 18px 20px; display: flex; align-items: center; gap: 20px">\n    {inner}\n  </div>')


def primary(label, href, extra="", height=64, lead=""):
    return (f'<a href="{href}" style="height: {height}px; box-sizing: border-box; padding: 0 22px; border-radius: 14px; '
            f'background: {INK}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; gap: 8px; '
            f'white-space: nowrap; font-size: 20px; font-weight: 700; {extra}">{lead}{label}</a>')


def secondary(label, href=None, lead="", extra=""):
    style = (f"flex: 1; height: 54px; box-sizing: border-box; padding: 0 10px; border-radius: 14px; border: 2px solid {INK}; "
             f"background: #FFFFFF; color: {INK}; display: flex; align-items: center; justify-content: center; gap: 6px; "
             f"white-space: nowrap; font-family: inherit; font-size: 16.5px; font-weight: 700; cursor: pointer; {extra}")
    if href:
        return f'<a href="{href}" style="{style}">{lead}{label}</a>'
    return f'<button type="button" style="{style}">{lead}{label}</button>'


# ---------- the ramp scene (SVG, 1024 wide) ----------

HATCH = "".join(f"M{x} 406l-8 12" for x in range(490, 1000, 24))
START = {"High": (131, 119), "Medium": (272, 226), "Low": (397, 322)}
LABEL = {"High": (170, 113), "Medium": (316, 217), "Low": (438, 313)}


def scene_base(ground="#E1E7ED", sky=None, hatch_from=490, big=False):
    w = 3.5 if big else 3
    hatch = "".join(f"M{x} 406l-8 12" for x in range(hatch_from, 1000, 24))
    parts = []
    if sky:
        parts.append(f'<rect x="0" y="0" width="1024" height="508" fill="{sky}"/>')
    parts += [
        f'<rect x="0" y="400" width="1024" height="108" fill="{ground}"/>',
        f'<path d="M90 400V110L470 400Z" fill="#FFFFFF" stroke="{INK}" stroke-width="{w}" stroke-linejoin="round"/>',
        f'<path d="M470 400H1000" fill="none" stroke="{INK}" stroke-width="{w}" stroke-linecap="round"/>',
        f'<path d="{hatch}" fill="none" stroke="{MUTED}" stroke-width="2" stroke-linecap="round"/>',
        f'<path d="M880 400V318" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>',
        f'<path d="M880 318L926 334L880 350Z" fill="{INK}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>',
    ]
    return "\n      ".join(parts)


def ball(x, y, r=18):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK}"/><circle cx="{x - r / 3:.0f}" cy="{y - r / 3:.0f}" r="{r / 4.5:.0f}" fill="#FFFFFF"/>'


def svg(label, inner, view="0 0 1024 508", height=508):
    return (f'  <div style="flex: 1; min-height: 0">\n    <svg viewBox="{view}" width="1024" height="{height}" role="img" '
            f'aria-label="{label}" style="display: block" {SVGFONT}>\n      {inner}\n    </svg>\n  </div>')


def tries_panel(rows):
    """rows: list of (text, tried)"""
    h = 44 + 30 * len(rows)
    out = [f'<rect x="712" y="18" width="294" height="{h}" rx="14" fill="#FFFFFF" stroke="{LINE}" stroke-width="2"/>',
           f'<text x="730" y="46" font-size="16" font-weight="700" fill="{MUTED}">Your tries</text>']
    for i, (text, tried) in enumerate(rows):
        y = 76 + 30 * i
        if tried:
            out.append(f'<circle cx="738" cy="{y - 6}" r="7" fill="{INK}"/>')
            out.append(f'<text x="756" y="{y}" font-size="18" font-weight="700" fill="{INK}">{text}</text>')
        else:
            out.append(f'<circle cx="738" cy="{y - 6}" r="6" fill="none" stroke="{MUTED}" stroke-width="2" stroke-dasharray="3 3"/>')
            out.append(f'<text x="756" y="{y}" font-size="18" fill="{MUTED}">{text}</text>')
    return "\n      ".join(out)


# ---------- 1 Activity library ----------

def main_page():
    levels = ["Find the Evidence", "Scan the Town", "Unlock Hidden Energy", "Follow the Energy",
              "Energy Shapeshifter", "Connect the Energy Chain", "The Missing Energy Mystery", "Power the Town"]
    nav = []
    for i, name in enumerate(levels, start=1):
        if i == 3:
            nav.append(f'<button type="button" aria-current="true" style="min-height: 52px; border-radius: 12px; border: 2px solid {INK}; background: {INK}; color: #FFFFFF; display: flex; align-items: center; gap: 10px; padding: 6px 12px; font-family: inherit; font-size: 16px; font-weight: 700; text-align: left; cursor: pointer"><span style="width: 28px; height: 28px; flex: none; border-radius: 50%; background: #FFFFFF; color: {INK}; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 15px">{i}</span><span>{name}</span></button>')
        else:
            nav.append(f'<button type="button" style="min-height: 52px; border-radius: 12px; border: 2px solid {LINE}; background: #FFFFFF; color: {INK}; display: flex; align-items: center; gap: 10px; padding: 6px 12px; font-family: inherit; font-size: 16px; text-align: left; cursor: pointer"><span style="width: 28px; height: 28px; flex: none; border-radius: 50%; border: 2px solid {INK}; box-sizing: border-box; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 15px">{i}</span><span>{name}</span></button>')

    status = {
        "half": f'<svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true" style="flex: none"><circle cx="8" cy="8" r="6.5" fill="none" stroke="{INK}" stroke-width="2"/><path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="{INK}"/></svg>Practising with clues',
        "none": f'<svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true" style="flex: none"><circle cx="8" cy="8" r="6.5" fill="none" stroke="{INK}" stroke-width="2"/></svg>Not tried yet',
        "done": f'<svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true" style="flex: none"><circle cx="8" cy="8" r="7.5" fill="{INK}"/><path d="M4.5 8.3l2.4 2.4 4.6-5" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Can do alone',
    }
    art = {
        "ramp": f'<path d="M20 70V18l70 52z" fill="#FFFFFF"/><path d="M90 70h74"/><circle cx="31" cy="18" r="7" fill="{INK}"/><path d="M150 70V48l14 6-14 6"/>',
        "spring": '<path d="M14 70h152"/><path d="M18 54h8l5-10 8 20 8-20 8 20 5-10h8"/><rect x="84" y="42" width="40" height="16" rx="4" fill="#FFFFFF"/><circle cx="94" cy="63" r="5" fill="#FFFFFF"/><circle cx="114" cy="63" r="5" fill="#FFFFFF"/><path d="M152 70V48l12 6-12 6"/>',
        "toy": f'<path d="M14 70h152"/><circle cx="82" cy="44" r="20" fill="#FFFFFF"/><circle cx="75" cy="40" r="2.5" fill="{INK}"/><circle cx="89" cy="40" r="2.5" fill="{INK}"/><path d="M72 64v6M92 64v6"/><path d="M102 44h16"/><circle cx="126" cy="44" r="8"/>',
        "torch": '<rect x="22" y="31" width="44" height="22" rx="3" fill="#FFFFFF"/><path d="M66 37h5v10h-5"/><path d="M92 32h36l12-7v34l-12-7H92z" fill="#FFFFFF"/><path d="M148 42h14M147 30l12-6M147 54l12 6"/>',
        "food": '<circle cx="72" cy="48" r="20" fill="#FFFFFF"/><path d="M72 28c0-6 3-10 8-12"/><path d="M104 62c18 4 34-8 40-30"/><path d="M104 62c12-2 26-12 40-30"/>',
        "sort": '<rect x="22" y="20" width="60" height="46" rx="6" fill="#FFFFFF"/><rect x="98" y="20" width="60" height="46" rx="23" fill="#FFFFFF"/><rect x="36" y="34" width="14" height="18" rx="2"/><rect x="56" y="34" width="14" height="18" rx="2"/><rect x="121" y="34" width="14" height="18" rx="2"/>',
    }
    cards = [
        ("Ramp Challenge", "Pick where the ball starts. Will it reach the flag?", "half", "ramp", True),
        ("Elastic Launcher", "Squash a spring to launch a toy car.", "none", "spring", False),
        ("Wind-up Toy", "Wind it, guess, then let it go.", "none", "toy", False),
        ("Battery and Torch", "Put the battery in and switch on.", "done", "torch", False),
        ("Fuel for the Detective", "Choose food for a detective's run.", "none", "food", False),
        ("Waiting or Happening?", "Sort cards: stored or in action.", "none", "sort", False),
    ]
    html = []
    for name, desc, st, pic, nxt in cards:
        href = "Predict.dc.html" if nxt else "#activities"
        border = f"3px solid {INK}" if nxt else f"2px solid {LINE}"
        badge = (f'<span style="position: absolute; left: 10px; top: 10px; background: {INK}; color: #FFFFFF; font-size: 14px; '
                 f'font-weight: 700; padding: 3px 10px; border-radius: 999px">Try this next</span>') if nxt else ""
        html.append(f"""        <a href="{href}" style="display: flex; flex-direction: column; background: #FFFFFF; border: {border}; border-radius: 16px; overflow: hidden">
          <div style="height: 92px; flex: none; background: #F5F7F9; display: flex; align-items: center; justify-content: center; position: relative">
            <svg viewBox="0 0 180 84" width="170" height="80" aria-hidden="true" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">{art[pic]}</svg>
            {badge}
          </div>
          <div style="flex: 1; padding: 10px 14px 12px; display: flex; flex-direction: column; gap: 5px">
            <span style="font-size: 18.5px; font-weight: 700">{name}</span>
            <span style="flex: 1; font-size: 16px; line-height: 1.3; color: {MUTED}">{desc}</span>
            <span style="display: flex; align-items: center; gap: 6px; font-size: 15.5px; font-weight: 700">{status[st]}</span>
          </div>
        </a>""")

    body = f"""  <div style="height: 64px; flex: none; box-sizing: border-box; background: #FFFFFF; border-bottom: 2px solid {LINE}; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; gap: 16px">
    <div style="display: flex; align-items: center; gap: 22px">
      <span style="font-family: {DISPLAY}; font-size: 23px; font-weight: 700; white-space: nowrap">Energy Detectives</span>
      <div style="display: flex; gap: 6px">
        <button type="button" style="height: 44px; padding: 0 16px; border-radius: 12px; border: 2px solid transparent; background: transparent; color: {MUTED}; font-family: inherit; font-size: 17px; font-weight: 700; cursor: pointer">Town</button>
        <button type="button" aria-current="page" style="height: 44px; padding: 0 16px; border-radius: 12px; border: 2px solid {INK}; background: #FFFFFF; color: {INK}; font-family: inherit; font-size: 17px; font-weight: 700; white-space: nowrap; cursor: pointer">Activity library</button>
      </div>
    </div>
    <a href="Teacher.dc.html" aria-label="Grown-ups: press and hold to open teacher and support settings" style="height: 48px; box-sizing: border-box; padding: 0 14px; border: 2px solid {SOFT}; border-radius: 12px; display: flex; align-items: center; gap: 8px; white-space: nowrap; font-size: 16px; color: {MUTED}">{icon("lock", 20, MUTED)}<span><b style="color: {INK}">Grown-ups</b> · press and hold</span></a>
  </div>

  <div style="flex: 1; min-height: 0; display: flex; gap: 24px; padding: 20px">
    <nav aria-label="Levels" style="width: 262px; flex: none; display: flex; flex-direction: column; gap: 8px">
      {chr(10).join("      " + n for n in nav).strip()}
      <p style="margin: 8px 4px 0; font-size: 16px; line-height: 1.35; color: {MUTED}">Every level is open. The numbers show a good order to try them in.</p>
    </nav>

    <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 14px">
      <div style="display: flex; flex-direction: column; gap: 4px">
        <span style="font-size: 14px; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: {MUTED}">Level 3 · Science laboratory</span>
        <h1 style="margin: 0; font-family: {DISPLAY}; font-size: 31px; line-height: 1.1; font-weight: 700">Unlock Hidden Energy</h1>
        <p style="margin: 0; font-size: 17px; color: {MUTED}">Discover energy that is stored even when nothing is moving.</p>
      </div>
      <div id="activities" style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px">
{chr(10).join(html)}
      </div>
    </div>
  </div>"""
    return page("Activity library", body)


# ---------- 2 Predict ----------

def start_spots(chosen=None, size=21):
    out = []
    for name, (x, y) in START.items():
        if name == chosen:
            out.append(f'<circle cx="{x}" cy="{y}" r="29" fill="none" stroke="{INK}" stroke-width="3.5"/>')
            out.append(ball(x, y))
        else:
            out.append(f'<circle cx="{x}" cy="{y}" r="26" fill="none" stroke="{MUTED}" stroke-width="2.5" stroke-dasharray="6 6"/>')
        lx, ly = LABEL[name]
        out.append(f'<text x="{lx}" y="{ly}" font-size="{size}" font-weight="700" fill="{INK}">{name}</text>')
    return "\n      ".join(out)


def choice_buttons(chosen=None, h=68, size=20):
    out = []
    for name in ("Low", "Medium", "High"):
        if name == chosen:
            out.append(f'<button type="button" aria-pressed="true" style="height: {h}px; padding: 0 16px; border-radius: 14px; border: 4px solid {INK}; background: #FFFFFF; color: {INK}; display: flex; align-items: center; justify-content: center; gap: 6px; font-family: inherit; font-size: {size}px; font-weight: 700; cursor: pointer">{icon("tick", 20, INK, 3)}{name}</button>')
        else:
            out.append(f'<button type="button" aria-pressed="false" style="height: {h}px; min-width: 96px; padding: 0 18px; border-radius: 14px; border: 2px solid #8E9BA8; background: #FFFFFF; color: {INK}; font-family: inherit; font-size: {size}px; font-weight: 700; cursor: pointer">{name}</button>')
    return f'<div role="group" aria-label="Choose a start" style="display: flex; gap: 10px">{"".join(out)}</div>'


def predict_page():
    scene = "\n      ".join([
        scene_base(),
        start_spots("Medium"),
        f'<text x="880" y="302" font-size="20" font-weight="700" fill="{INK}" text-anchor="middle">Flag</text>',
        f'<text x="700" y="454" font-size="18" fill="{MUTED}" text-anchor="middle">Rough track</text>',
    ])
    play = f'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round" style="flex: none"><path d="M8 5l11 7-11 7V5z"/></svg>'
    controls = (f'<div style="display: flex; align-items: center; gap: 10px; flex: none">{choice_buttons("Medium")}'
                f'{primary("Let it go", "Watch.dc.html", height=68, lead=play)}</div>')
    body = "\n".join([
        header(1),
        svg("A ramp with three starting spots marked High, Medium and Low. The ball is on Medium. A rough track leads to a flag.", scene),
        bottom(guide("Where should the ball start so it rolls all the way to the flag?") + "\n    " + controls),
    ])
    return page("Ramp Challenge: predict", body)


# ---------- 3 Test, first try ----------

def watch_page():
    scene = "\n      ".join([
        scene_base(),
        f'<circle cx="272" cy="226" r="20" fill="none" stroke="{MUTED}" stroke-width="2.5" stroke-dasharray="5 6"/>',
        f'<text x="304" y="214" font-size="18" fill="{MUTED}">Medium start</text>',
        f'<path d="M288 239L481 385L698 382" fill="none" stroke="{MUTED}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 11"/>',
        ball(720, 382),
        f'<text x="720" y="344" font-size="21" font-weight="700" fill="{INK}" text-anchor="middle">Stopped here</text>',
        f'<path d="M720 436H880M720 428v16M880 428v16" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>',
        f'<text x="800" y="470" font-size="18" fill="{INK}" text-anchor="middle">still this far to go</text>',
        f'<text x="880" y="302" font-size="20" font-weight="700" fill="{INK}" text-anchor="middle">Flag</text>',
        tries_panel([("Low: not tried", False), ("Medium: stopped short", True), ("High: not tried", False)]),
    ])
    controls = f"""<div style="display: flex; flex-direction: column; gap: 10px; width: 336px; flex: none">
      {primary("Try another start", "Watch2.dc.html")}
      <div style="display: flex; gap: 10px">
        {secondary("Watch again", lead=icon("again", 20, INK, 2.4))}
        {secondary("Look closer", "Lens.dc.html", lead=icon("lens", 20, INK, 2.4))}
      </div>
    </div>"""
    body = "\n".join([
        header(2),
        svg("The ball started on Medium, rolled down the ramp and along the rough track, and stopped before the flag.", scene),
        bottom(guide("The ball stopped before the flag. Try another start and see what changes.") + "\n    " + controls),
    ])
    return page("Ramp Challenge: first test", body)


# ---------- 4 Test again, two starts to compare ----------

def watch2_page():
    scene = "\n      ".join([
        scene_base(),
        f'<circle cx="272" cy="226" r="20" fill="none" stroke="#A9B4C0" stroke-width="2.5" stroke-dasharray="5 6"/>',
        f'<circle cx="131" cy="119" r="20" fill="none" stroke="{MUTED}" stroke-width="2.5" stroke-dasharray="5 6"/>',
        f'<text x="164" y="108" font-size="18" fill="{MUTED}">High start</text>',
        f'<path d="M147 131L481 385L834 382" fill="none" stroke="{MUTED}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 11"/>',
        f'<circle cx="720" cy="382" r="18" fill="#EEF2F5" stroke="{MUTED}" stroke-width="2.5" stroke-dasharray="5 5"/>',
        f'<path d="M720 404v26" fill="none" stroke="{MUTED}" stroke-width="2" stroke-linecap="round"/>',
        f'<text x="720" y="452" font-size="18" fill="{MUTED}" text-anchor="middle">Medium stopped here</text>',
        ball(856, 382),
        f'<text x="846" y="336" font-size="21" font-weight="700" fill="{INK}" text-anchor="end">High reached the flag</text>',
        f'<text x="900" y="302" font-size="20" font-weight="700" fill="{INK}" text-anchor="middle">Flag</text>',
        tries_panel([("Low: not tried", False), ("Medium: stopped short", True), ("High: reached the flag", True)]),
    ])
    controls = f"""<div style="display: flex; flex-direction: column; gap: 10px; width: 336px; flex: none">
      {primary("Look closer", "Lens.dc.html", lead=icon("lens", 22, "#FFFFFF", 2.4))}
      <div style="display: flex; gap: 10px">
        {secondary("Watch again", lead=icon("again", 20, INK, 2.4))}
        {secondary("Try another start", "Predict.dc.html")}
      </div>
    </div>"""
    body = "\n".join([
        header(2),
        svg("Second test. The ball started on High and reached the flag. A marker shows where the Medium try stopped, short of the flag.", scene),
        bottom(guide("Same ball, same track. High rolled further than Medium. Look closer to find out why.") + "\n    " + controls),
    ])
    return page("Ramp Challenge: second test", body)


# ---------- 5 and 6 Lens ----------

def lens_chip():
    return (f'<rect x="20" y="18" width="318" height="44" rx="22" fill="{INK}"/>'
            f'<text x="179" y="46" font-size="17" font-weight="700" fill="#FFFFFF" text-anchor="middle">Lens on: this view is a model</text>')


def moments(current):
    names = [("At the top", "Lens.dc.html"), ("Rolling down", None), ("On the rough track", "LensTrack.dc.html"), ("Stopped", None)]
    out = []
    for name, href in names:
        base = ("height: 56px; box-sizing: border-box; padding: 0 12px; border-radius: 14px; background: #FFFFFF; "
                f"color: {INK}; display: flex; align-items: center; white-space: nowrap; font-family: inherit; font-size: 16px; font-weight: 700; cursor: pointer")
        if name == current:
            out.append(f'<button type="button" aria-pressed="true" style="{base}; border: 4px solid {INK}">{name}</button>')
        elif href:
            out.append(f'<a href="{href}" style="{base}; border: 2px solid #8E9BA8">{name}</a>')
        else:
            out.append(f'<button type="button" aria-pressed="false" style="{base}; border: 2px solid #8E9BA8">{name}</button>')
    return f'<div role="group" aria-label="Moments in the roll" style="display: flex; gap: 6px">{"".join(out)}</div>'


def lens_controls(current):
    return (f'<div style="display: flex; flex-direction: column; align-items: flex-end; gap: 12px; flex: none">{moments(current)}'
            f'{primary("Tell the energy story", "Explain.dc.html", height=60)}</div>')


def blocks(x, y, n):
    return "".join(f'<rect x="{x + i * 34}" y="{y}" width="28" height="20" rx="4" fill="#0E8686"/>' for i in range(n))


def lens_top_page():
    teal = "#0E8686"
    hx, hy = START["High"]
    mx, my = START["Medium"]
    lx, ly = START["Low"]
    scene = "\n      ".join([
        scene_base(ground="#CFD8E0", sky="#DFE6EC"),
        lens_chip(),
        # High: bigger glow, three blocks
        f'<circle cx="{hx}" cy="{hy}" r="46" fill="{teal}" fill-opacity="0.2" stroke="{teal}" stroke-width="3"/>',
        ball(hx, hy),
        f'<text x="192" y="96" font-size="21" font-weight="700" fill="{INK}">High</text>',
        blocks(192, 108, 3),
        # Medium: smaller glow, two blocks
        f'<circle cx="{mx}" cy="{my}" r="34" fill="{teal}" fill-opacity="0.2" stroke="{teal}" stroke-width="3"/>',
        ball(mx, my),
        f'<text x="322" y="204" font-size="21" font-weight="700" fill="{INK}">Medium</text>',
        blocks(322, 216, 2),
        # Low: not tried, nothing shown
        f'<circle cx="{lx}" cy="{ly}" r="24" fill="none" stroke="{MUTED}" stroke-width="2.5" stroke-dasharray="6 6"/>',
        f'<text x="436" y="312" font-size="18" fill="{MUTED}">Low: test it to see</text>',
        # the stored tile (rectangle), described but not named
        f'<rect x="590" y="96" width="330" height="74" rx="8" fill="#D8EEEE" stroke="{teal}" stroke-width="3"/>',
        f'<text x="608" y="127" font-size="20" font-weight="700" fill="{INK}">Stored energy, waiting</text>',
        f'<text x="608" y="152" font-size="16.5" fill="{INK}">More blocks mean more is waiting.</text>',
        f'<text x="880" y="302" font-size="20" font-weight="700" fill="{INK}" text-anchor="middle">Flag</text>',
    ])
    body = "\n".join([
        header(3),
        svg("Lens view before the ball is let go. A glow around the ball shows stored energy. The High start has a bigger glow and three blocks. The Medium start has a smaller glow and two blocks. Low has not been tested, so nothing is shown.", scene),
        bottom(guide("The glow is energy waiting in the ball. Compare your two starts, then follow the roll.") + "\n    " + lens_controls("At the top")),
    ])
    return page("Ramp Challenge: lens, at the top", body)


def particles(cx, cy, colour, fast):
    dots = [(-26, -26), (12, -30), (-32, 8), (4, 4), (34, 0), (-8, 34)]
    out = [f'<circle cx="{cx}" cy="{cy}" r="58" fill="#FFFFFF" stroke="{colour}" stroke-width="3.5"/>']
    for dx, dy in dots:
        x, y = cx + dx, cy + dy
        out.append(f'<circle cx="{x}" cy="{y}" r="7" fill="#CC3B33"/>')
        if fast:
            out.append(f'<path d="M{x + 11} {y - 8}q5 8 0 16M{x - 11} {y - 8}q-5 8 0 16" fill="none" stroke="#CC3B33" stroke-width="2" stroke-linecap="round"/>')
        else:
            out.append(f'<path d="M{x + 11} {y - 4}q3 4 0 8" fill="none" stroke="#CC3B33" stroke-width="2" stroke-linecap="round"/>')
    return "".join(out)


def lens_track_page():
    red, green, teal = "#CC3B33", "#23914B", "#0E8686"
    scene = "\n      ".join([
        scene_base(ground="#CFD8E0", sky="#DFE6EC", hatch_from=658),
        lens_chip(),
        # where the energy was stored: dashed means it is in the past
        f'<circle cx="131" cy="119" r="28" fill="none" stroke="{teal}" stroke-width="3" stroke-dasharray="5 7"/>',
        f'<rect x="178" y="84" width="268" height="68" rx="8" fill="#D8EEEE" stroke="{teal}" stroke-width="3" stroke-dasharray="9 6"/>',
        f'<text x="194" y="112" font-size="19" font-weight="700" fill="{INK}">Stored energy</text>',
        f'<text x="194" y="136" font-size="16.5" fill="{INK}">was waiting here at the start</text>',
        # particle views: warm and cool, side by side
        f'<text x="760" y="36" font-size="17" font-weight="700" fill="{INK}" text-anchor="middle">Zoomed in: a model of the tiny particles</text>',
        f'<text x="640" y="66" font-size="17" font-weight="700" fill="{INK}" text-anchor="middle">Warm track</text>',
        f'<text x="640" y="87" font-size="16.5" fill="{INK}" text-anchor="middle">jiggling faster</text>',
        f'<text x="880" y="66" font-size="17" font-weight="700" fill="{INK}" text-anchor="middle">Cool track</text>',
        f'<text x="880" y="87" font-size="16.5" fill="{INK}" text-anchor="middle">still jiggling, more slowly</text>',
        f'<path d="M500 402L611 206" fill="none" stroke="{red}" stroke-width="2.5" stroke-dasharray="4 7" stroke-linecap="round"/>',
        f'<path d="M980 402L902 209" fill="none" stroke="{MUTED}" stroke-width="2.5" stroke-dasharray="4 7" stroke-linecap="round"/>',
        particles(640, 155, red, True),
        particles(880, 155, MUTED, False),
        # warming behind the ball
        f'<rect x="476" y="402" width="150" height="12" rx="6" fill="#EFA9A3"/>',
        f'<rect x="476" y="428" width="262" height="66" rx="33" fill="#F8E0DE" stroke="{red}" stroke-width="3"/>',
        f'<text x="607" y="456" font-size="19" font-weight="700" fill="{INK}" text-anchor="middle">Warming</text>',
        f'<text x="607" y="479" font-size="16.5" fill="{INK}" text-anchor="middle">track and ball, just a little</text>',
        # movement
        f'<path d="M566 372h40M556 382h48M566 392h40" fill="none" stroke="{green}" stroke-width="4.5" stroke-linecap="round"/>',
        ball(640, 382),
        f'<path d="M654 366L676 348" fill="none" stroke="{green}" stroke-width="2.5" stroke-linecap="round"/>',
        f'<rect x="664" y="284" width="176" height="64" rx="32" fill="#DDF1E4" stroke="{green}" stroke-width="3"/>',
        f'<text x="752" y="311" font-size="19" font-weight="700" fill="{INK}" text-anchor="middle">Moving</text>',
        f'<text x="752" y="334" font-size="16.5" fill="{INK}" text-anchor="middle">the ball rolls along</text>',
    ])
    body = "\n".join([
        header(3),
        svg("Lens view of the ball rolling on the rough track. A dashed outline shows where stored energy was waiting at the start. The ball is moving. The track behind it and the ball are warming a little. Two zoomed-in models show tiny particles: on the warm track they jiggle faster, on the cool track they still jiggle but more slowly.", scene),
        bottom(guide("The ball is moving and the track is warming. Both are energy in action.") + "\n    " + lens_controls("On the rough track")),
    ])
    return page("Ramp Challenge: lens, on the rough track", body)


# ---------- 7 and 8 Explain ----------

def tile_button(key, h=72):
    name, plain, border, fill, stored = TILES[key]
    radius, pad = ("8px", "0 16px") if stored else (f"{h // 2}px", "0 24px")
    return (f'<button type="button" style="height: {h}px; border-radius: {radius}; border: 3px solid {border}; background: {fill}; '
            f'color: {INK}; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 1px; '
            f'padding: {pad}; font-family: inherit; text-align: left; cursor: pointer"><span style="font-size: 18px; font-weight: 700">{name}</span>'
            f'<span style="font-size: 16px">{plain}</span></button>')


def mini(kind):
    """Small ramp pictures for the story panels (viewBox 300x180)."""
    base = (f'<rect x="0" y="145" width="300" height="35" fill="#E1E7ED"/>'
            f'<path d="M30 145V40l130 105z" fill="#F5F7F9" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>'
            f'<path d="M160 145h125" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>'
            f'<path d="M170 150l-5 8M186 150l-5 8M202 150l-5 8M218 150l-5 8M234 150l-5 8M250 150l-5 8M266 150l-5 8M282 150l-5 8" fill="none" stroke="{MUTED}" stroke-width="2" stroke-linecap="round"/>'
            f'<path d="M262 145v-34l20 8-20 8" fill="{INK}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>')
    if kind == "top":
        return base + f'<circle cx="46" cy="39" r="10" fill="{INK}"/>'
    if kind == "rolling":
        return base + f'<path d="M78 62l12 10M70 71l12 10M86 53l12 10" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/><circle cx="112" cy="92" r="10" fill="{INK}"/>'
    return base + f'<circle cx="246" cy="135" r="10" fill="{INK}"/>'


def explain_header_row(text):
    return f"""<div style="display: flex; align-items: flex-start; gap: 12px">
      <div aria-hidden="true" style="width: 56px; height: 56px; flex: none; border-radius: 50%; background: {INK}; display: flex; align-items: center; justify-content: center">{icon("lens", 28, "#FFFFFF")}</div>
      <div style="flex: 1; min-width: 0; background: #FFFFFF; border: 2px solid {LINE}; border-radius: 16px; padding: 12px 14px; display: flex; align-items: center; gap: 10px">
        <p style="margin: 0; flex: 1; font-family: {DISPLAY}; font-size: 24px; line-height: 1.2; font-weight: 700">{text}</p>
        <button type="button" aria-label="Hear this again" style="width: 44px; height: 44px; flex: none; border-radius: 12px; border: 2px solid {SOFT}; background: #FFFFFF; display: flex; align-items: center; justify-content: center; cursor: pointer">{icon("speak")}</button>
      </div>
    </div>"""


def check_column(href, label="Check"):
    return f"""<div style="width: 150px; flex: none; display: flex; flex-direction: column; gap: 10px">
      <button type="button" style="height: 56px; border-radius: 14px; border: 2px solid {INK}; background: #FFFFFF; color: {INK}; display: flex; align-items: center; justify-content: center; gap: 6px; font-family: inherit; font-size: 17px; font-weight: 700; cursor: pointer">{icon("clue", 20)}A clue</button>
      {primary(label, href)}
    </div>"""


def explain_page():
    arrow = ('<div aria-hidden="true" style="width: 38px; flex: none; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 24px">'
             f'<svg viewBox="0 0 38 32" width="38" height="32" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16h28M22 6l10 10-10 10"/></svg></div>')

    def column(kind, alt, label, slot):
        return f"""<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px">
        <div style="background: #FFFFFF; border: 2px solid {LINE}; border-radius: 14px; overflow: hidden"><svg viewBox="0 0 300 180" width="100%" role="img" aria-label="{alt}" style="display: block">{mini(kind)}</svg></div>
        <span style="font-size: 18px; font-weight: 700">{label}</span>
        {slot}
      </div>"""

    empty = ("height: 80px; box-sizing: border-box; border-radius: 14px; background: #FFFFFF; display: flex; align-items: center; "
             "justify-content: center; padding: 0 14px; text-align: center; font-size: 17px; line-height: 1.25")
    slot1 = f'<div style="{empty}; border: 3px dashed {INK}; color: {INK}; font-weight: 700">Tap a tile, then tap here</div>'
    kin = TILES["kin"]
    slot2 = (f'<div style="height: 80px; box-sizing: border-box; border-radius: 40px; border: 3px solid {kin[2]}; background: {kin[3]}; display: flex; '
             f'flex-direction: column; justify-content: center; gap: 2px; padding: 0 28px"><span style="font-size: 19px; font-weight: 700">{kin[0]}</span>'
             f'<span style="font-size: 16px">{kin[1]}</span></div>')
    slot3 = f'<div style="{empty}; border: 3px dashed #8E9BA8; color: {MUTED}">More than one tile fits here</div>'

    middle = f"""  <div style="flex: 1; min-height: 0; box-sizing: border-box; padding: 16px 20px; display: flex; flex-direction: column; gap: 14px">
    {explain_header_row("Tell the ball's energy story. Fill the two empty spaces.")}
    <div style="display: flex; align-items: stretch; gap: 8px">
      {column("top", "The ball waiting at the top of the ramp", "At the top", slot1)}
      {arrow}
      {column("rolling", "The ball rolling down the ramp", "Rolling down", slot2)}
      {arrow}
      {column("stopped", "The ball stopped on the rough track at the flag", "Stopped at the flag", slot3)}
    </div>
  </div>"""
    tray = ('<div role="group" aria-label="Energy tiles" style="flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px">'
            + "".join(tile_button(k) for k in ("grav", "chem", "elas", "therm", "sound", "light")) + "</div>")
    body = "\n".join([header(4), middle, bottom(tray + "\n    " + check_column("Explain2.dc.html"))])
    return page("Ramp Challenge: explain, name the energy", body)


def compare_panel(title, result, alt, start, stop):
    sx, sy = start
    return f"""<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px">
        <div style="background: #FFFFFF; border: 2px solid {LINE}; border-radius: 14px; overflow: hidden"><svg viewBox="0 0 470 210" width="100%" role="img" aria-label="{alt}" style="display: block">
          <rect x="0" y="170" width="470" height="40" fill="#E1E7ED"/>
          <path d="M30 170V40l170 130z" fill="#F5F7F9" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M200 170h250" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/>
          <path d="M212 175l-5 8M232 175l-5 8M252 175l-5 8M272 175l-5 8M292 175l-5 8M312 175l-5 8M332 175l-5 8M352 175l-5 8M372 175l-5 8M392 175l-5 8M412 175l-5 8M432 175l-5 8" fill="none" stroke="{MUTED}" stroke-width="2" stroke-linecap="round"/>
          <path d="M410 170v-40l24 9-24 9" fill="{INK}" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>
          <circle cx="{sx}" cy="{sy}" r="12" fill="none" stroke="{MUTED}" stroke-width="2.5" stroke-dasharray="4 4"/>
          <path d="M{sx + 9} {sy + 9}L205 160L{stop - 14} 159" fill="none" stroke="{MUTED}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 8"/>
          <circle cx="{stop}" cy="159" r="11" fill="{INK}"/>
        </svg></div>
        <div style="display: flex; align-items: baseline; gap: 10px"><span style="font-size: 19px; font-weight: 700">{title}</span><span style="font-size: 17px; color: {MUTED}">{result}</span></div>
      </div>"""


def explain2_page():
    middle = f"""  <div style="flex: 1; min-height: 0; box-sizing: border-box; padding: 16px 20px; display: flex; flex-direction: column; gap: 14px">
    {explain_header_row("Why did the ball from High roll further?")}
    <div style="display: flex; gap: 20px">
      {compare_panel("Medium start", "stopped short", "The ball from the Medium start stopped before the flag", (100, 85), 330)}
      {compare_panel("High start", "reached the flag", "The ball from the High start reached the flag", (45, 43), 396)}
    </div>
    <p style="margin: 0; font-size: 17px; color: {MUTED}">Not sure? Tap <b style="color: {INK}">3 Look closer</b> to see the lens again.</p>
  </div>"""

    def answer(text):
        return (f'<button type="button" aria-pressed="false" style="height: 104px; padding: 0 18px; border-radius: 14px; border: 2px solid #8E9BA8; '
                f'background: #FFFFFF; color: {INK}; font-family: inherit; font-size: 19px; line-height: 1.25; font-weight: 700; text-align: left; cursor: pointer">{text}</button>')

    answers = ('<div role="group" aria-label="Choose an answer" style="flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px">'
               + answer("It had more stored energy at the start.") + answer("The ball was heavier.") + answer("The track was smoother.") + "</div>")
    body = "\n".join([header(4), middle, bottom(answers + "\n    " + check_column("Main.dc.html"))])
    return page("Ramp Challenge: explain, why", body)


# ---------- 9 Teacher demo ----------

def teacher_page():
    dark_btn = ("height: 44px; box-sizing: border-box; padding: 0 14px; border-radius: 12px; border: 2px solid #8FA0B2; background: transparent; "
                "color: #FFFFFF; display: flex; align-items: center; white-space: nowrap; font-family: inherit; font-size: 16px; font-weight: 700; cursor: pointer")
    scene = "\n      ".join([
        scene_base(big=True),
        start_spots(None, size=25),
        f'<text x="880" y="300" font-size="23" font-weight="700" fill="{INK}" text-anchor="middle">Flag</text>',
        f'<text x="700" y="456" font-size="20" fill="{MUTED}" text-anchor="middle">Rough track</text>',
    ])
    locked = (f'<button type="button" disabled style="height: 76px; padding: 0 20px; border-radius: 14px; border: 2.5px dashed {MUTED}; background: #F2F5F8; '
              f'color: {MUTED}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-family: inherit; white-space: nowrap">'
              f'<span style="display: flex; align-items: center; gap: 6px; font-size: 20px; font-weight: 700">{icon("lock", 19, MUTED, 2.4)}Let it go</span>'
              f'<span style="font-size: 16px">on hold</span></button>')
    body = f"""  <div style="height: 60px; flex: none; box-sizing: border-box; background: {INK}; color: #FFFFFF; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; gap: 14px">
    <div style="display: flex; align-items: baseline; gap: 10px; white-space: nowrap">
      <span style="font-size: 17px; font-weight: 700">Demo mode</span>
      <span style="font-size: 16px; color: #C9D3DE">nothing is saved</span>
    </div>
    <div style="display: flex; align-items: center; gap: 8px">
      <div role="group" aria-label="Support" style="display: flex; align-items: center; gap: 8px; margin-right: 6px">
        <span style="font-size: 16px; color: #C9D3DE">Support</span>
        <div style="display: flex; border: 2px solid #8FA0B2; border-radius: 12px; overflow: hidden">
          <button type="button" aria-pressed="true" style="height: 40px; padding: 0 12px; border: 0; background: #FFFFFF; color: {INK}; font-family: inherit; font-size: 16px; font-weight: 700; cursor: pointer">Full</button>
          <button type="button" aria-pressed="false" style="height: 40px; padding: 0 12px; border: 0; background: transparent; color: #FFFFFF; font-family: inherit; font-size: 16px; font-weight: 700; cursor: pointer">Reduced</button>
        </div>
      </div>
      <button type="button" style="height: 44px; padding: 0 14px; border-radius: 12px; border: 2px solid #FFFFFF; background: #FFFFFF; color: {INK}; display: flex; align-items: center; gap: 8px; white-space: nowrap; font-family: inherit; font-size: 16px; font-weight: 700; cursor: pointer">{icon("lock", 20, INK, 2.3)}Release hold</button>
      <button type="button" style="{dark_btn}">Reset</button>
      <button type="button" style="{dark_btn}">Skip talking</button>
      <a href="Main.dc.html" style="{dark_btn}">Exit</a>
    </div>
  </div>

  <div style="height: 64px; flex: none; box-sizing: border-box; background: #FFFFFF; border-bottom: 2px solid {LINE}; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; gap: 16px">
    <span style="font-family: {DISPLAY}; font-size: 24px; font-weight: 700; white-space: nowrap">Ramp Challenge</span>
    {steps(1, size=16)}
    {notebook()}
  </div>

{svg("A ramp with three starting spots marked High, Medium and Low. No start is chosen yet. A rough track leads to a flag.", scene, view="0 60 1024 448", height=448)}

  <div style="height: 196px; flex: none; box-sizing: border-box; background: #FFFFFF; border-top: 2px solid {LINE}; padding: 18px 20px; display: flex; align-items: center; gap: 20px">
    <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px">
      <p style="margin: 0; font-family: {DISPLAY}; font-size: 30px; line-height: 1.15; font-weight: 700">Which start will get the ball to the flag?</p>
      <p style="margin: 0; font-size: 20px; color: {MUTED}">Talk to your partner, then hands up.</p>
    </div>
    <div style="display: flex; align-items: center; gap: 10px; flex: none">
      {choice_buttons(None, h=76, size=23)}
      {locked}
    </div>
  </div>"""
    return page("Ramp Challenge: teacher demo mode", body)


PAGES = [
    ("Main.dc.html", "1 Activity library", main_page),
    ("Predict.dc.html", "2 Predict", predict_page),
    ("Watch.dc.html", "3 Test: first try", watch_page),
    ("Watch2.dc.html", "4 Test again: two starts to compare", watch2_page),
    ("Lens.dc.html", "5 Lens: at the top", lens_top_page),
    ("LensTrack.dc.html", "6 Lens: on the rough track", lens_track_page),
    ("Explain.dc.html", "7 Explain: name the energy", explain_page),
    ("Explain2.dc.html", "8 Explain: say why", explain2_page),
    ("Teacher.dc.html", "9 Teacher demo mode", teacher_page),
]

boards = {}
for i, (name, title, fn) in enumerate(PAGES):
    (OUT / name).write_text(fn())
    boards[name] = {"x": (i % 3) * 1104, "y": (i // 3) * 888, "w": 1024, "h": 768, "title": title, "is_interactive": True}

# The finished-look board is written by final_lens.py; it sits on its own row under a second heading.
boards["PredictFinal.dc.html"] = {"x": 0, "y": 3000, "w": 1024, "h": 768,
                                  "title": "Finished look: Predict, lights on", "is_interactive": True}
boards["LensTrackFinal.dc.html"] = {"x": 1104, "y": 3000, "w": 1024, "h": 768,
                                    "title": "Finished look: lens on, lights dimmed", "is_interactive": True}

canvas = {
    "v": 3,
    "createdOnFiles": {"v": 1, "at": "2026-12-01T14:50:00Z"},
    "title": "Energy Detectives Ramp Challenge screens",
    "launch": {"view": "canvas"},
    "pages": [],
    "boards": boards,
    "order": [p[0] for p in PAGES] + ["PredictFinal.dc.html", "LensTrackFinal.dc.html"],
    "notes": {
        "t1": {"x": 0, "y": -300, "text": "Ramp Challenge: one activity, start to finish", "kind": "title1", "maxW": 3232},
        "t2": {"x": 0, "y": 2700, "text": "Finished look: the same lab with the lens off and on", "kind": "title1", "maxW": 3232},
    },
    "designSystems": [],
}
(OUT / "canvas.json").write_text(json.dumps(canvas, indent=2) + "\n")
print("wrote", len(PAGES), "boards")
