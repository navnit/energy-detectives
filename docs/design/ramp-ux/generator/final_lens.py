"""Writes the finished-look version of the rough-track lens screen. Usage: python3 final_lens.py <out_dir>"""
import sys
from pathlib import Path

OUT = Path(sys.argv[1])

THERMAL, KINETIC, GRAV = "#FF6A5B", "#4BD97F", "#36C9C6"
DOTS = [(-26, -26), (12, -30), (-32, 8), (4, 4), (34, 0), (-8, 34)]


def bubble(cx, cy, rim, fast):
    out = [f'<circle cx="{cx}" cy="{cy}" r="58" fill="#0A1120" stroke="{rim}" stroke-width="4"/>',
           f'<path d="M{cx - 44} {cy - 22}A50 50 0 0 1 {cx - 14} {cy - 47}" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="4" stroke-linecap="round"/>']
    for i, (dx, dy) in enumerate(DOTS):
        x, y = cx + dx, cy + dy
        if fast:
            marks = f'<path d="M{x + 11} {y - 8}q5 8 0 16M{x - 11} {y - 8}q-5 8 0 16" fill="none" stroke="{THERMAL}" stroke-width="2" stroke-linecap="round" stroke-opacity="0.75"/>'
            cls, delay = "jig-fast", -0.05 * i
        else:
            marks = f'<path d="M{x + 11} {y - 4}q3 4 0 8" fill="none" stroke="{THERMAL}" stroke-width="2" stroke-linecap="round" stroke-opacity="0.75"/>'
            cls, delay = "jig-slow", -0.3 * i
        out.append(f'{marks}<circle class="{cls}" style="animation-delay: {delay:.2f}s" cx="{x}" cy="{y}" r="7" fill="{THERMAL}"/>')
    return "\n      ".join(out)


BOOKS = [  # x, width, fill; bottom book first, each 30 tall
    (40, 108, "#22355A"), (48, 96, "#1B2C4B"), (38, 106, "#2A4068"), (50, 92, "#1F3154"), (42, 104, "#263A60"),
    (52, 90, "#1B2C4B"), (44, 100, "#2A4068"), (36, 98, "#22355A"), (30, 66, "#2F4772"),
]
books = "\n      ".join(
    f'<rect x="{x}" y="{370 - 30 * i}" width="{w}" height="30" rx="3" fill="{fill}" stroke="#3A5380" stroke-width="1.5"/>'
    f'<path d="M{x + 12} {376 - 30 * i}v18" stroke="#4A6596" stroke-width="2" stroke-linecap="round"/>'
    for i, (x, w, fill) in enumerate(BOOKS))


def stop(label, bx, by, current=False, href=None):
    colour = "#FFFFFF" if current else "#14202E"
    pic = (f'<svg viewBox="0 0 44 22" width="44" height="22" aria-hidden="true" fill="none" stroke="{colour}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
           f'<path d="M4 20V4l18 16z"/><path d="M22 20h20"/><circle cx="{bx}" cy="{by}" r="3.5" fill="{colour}" stroke="none"/></svg>')
    if current:
        style = "background: #14202E; color: #FFFFFF; border: 2px solid #14202E; box-shadow: 0 4px 0 #04090F"
        return f'<button type="button" aria-pressed="true" class="stop" style="{style}">{pic}<span>{label}</span></button>'
    style = "background: #FFFFFF; color: #14202E; border: 2px solid #8E9BA8; box-shadow: 0 4px 0 #B9C3CF"
    if href:
        return f'<a href="{href}" class="stop" style="{style}">{pic}<span>{label}</span></a>'
    return f'<button type="button" aria-pressed="false" class="stop" style="{style}">{pic}<span>{label}</span></button>'


link = '<span aria-hidden="true" style="width: 8px; height: 3px; flex: none; background: #8E9BA8"></span>'
stops = link.join([
    stop("At the top", 9, 4, href="Lens.dc.html"),
    stop("Rolling down", 15.5, 10),
    stop("On the rough track", 30, 16.5, current=True),
    stop("Stopped", 38, 16.5),
])

HTML = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Ramp Challenge: lens on the rough track, finished look</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Baloo+2:wght@600;700;800&display=swap">
<style>
body{margin:0}
a{color:#14202E;text-decoration:none}a:hover{color:#14202E}
.stop{height:76px;box-sizing:border-box;padding:0 12px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;white-space:nowrap;font-family:inherit;font-size:16px;font-weight:700;cursor:pointer}
a.stop{color:#14202E}
@keyframes jig{0%{transform:translate(0,0)}20%{transform:translate(3px,-2px)}40%{transform:translate(-2px,3px)}60%{transform:translate(2px,2px)}80%{transform:translate(-3px,-1px)}100%{transform:translate(0,0)}}
@keyframes jig-small{0%{transform:translate(0,0)}25%{transform:translate(1.5px,-1px)}50%{transform:translate(-1px,1.5px)}75%{transform:translate(1px,1px)}100%{transform:translate(0,0)}}
@keyframes warm{0%{opacity:.7}50%{opacity:1}100%{opacity:.7}}
.jig-fast{animation:jig .24s linear infinite}
.jig-slow{animation:jig-small 1.6s ease-in-out infinite}
.warm-pulse{animation:warm 2.6s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.jig-fast,.jig-slow,.warm-pulse{animation:none}}
</style>
</helmet>
<div style="width: 1024px; height: 768px; box-sizing: border-box; background: #F2F4F7; color: #14202E; font-family: 'Atkinson Hyperlegible', system-ui, sans-serif; display: flex; flex-direction: column; overflow: hidden">

  <div style="height: 64px; flex: none; box-sizing: border-box; background: #FFFFFF; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; gap: 16px">
    <div style="display: flex; align-items: center; gap: 12px">
      <a href="Main.dc.html" aria-label="Back to the activity library" style="width: 46px; height: 44px; box-sizing: border-box; border-radius: 14px; border: 2px solid #8E9BA8; box-shadow: 0 3px 0 #B9C3CF; display: flex; align-items: center; justify-content: center"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="#14202E" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></a>
      <span style="font-family: 'Baloo 2', system-ui, sans-serif; font-size: 27px; font-weight: 800; white-space: nowrap; line-height: 1">Ramp Challenge</span>
    </div>
    <ol aria-label="Steps" style="list-style: none; margin: 0; padding: 0; display: flex; align-items: center; gap: 6px; font-family: 'Baloo 2', system-ui, sans-serif; font-size: 18px; font-weight: 700">
      <li><a href="Predict.dc.html" style="height: 44px; box-sizing: border-box; padding: 2px 15px 0; border-radius: 999px; border: 2px solid #14202E; display: flex; align-items: center; white-space: nowrap">1 Predict</a></li>
      <li><a href="Watch.dc.html" style="height: 44px; box-sizing: border-box; padding: 2px 15px 0; border-radius: 999px; border: 2px solid #14202E; display: flex; align-items: center; white-space: nowrap">2 Test</a></li>
      <li><a href="Lens.dc.html" aria-current="step" style="height: 44px; box-sizing: border-box; padding: 2px 16px 0; border-radius: 999px; background: #14202E; color: #FFFFFF; display: flex; align-items: center; gap: 7px; white-space: nowrap"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" style="flex: none; margin-top: -2px"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/></svg>3 Look closer</a></li>
      <li><a href="Explain.dc.html" style="height: 44px; box-sizing: border-box; padding: 2px 15px 0; border-radius: 999px; border: 2px solid #C3CCD7; color: #55637A; display: flex; align-items: center; white-space: nowrap">4 Explain</a></li>
    </ol>
    <button type="button" style="height: 44px; padding: 2px 14px 0; border-radius: 14px; border: 2px solid #8E9BA8; box-shadow: 0 3px 0 #B9C3CF; background: #FFFFFF; color: #14202E; display: flex; align-items: center; gap: 8px; font-family: 'Baloo 2', system-ui, sans-serif; font-size: 18px; font-weight: 700; cursor: pointer"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="#14202E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex: none; margin-top: -2px"><rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 3.5v17M12 8h4M12 12h4"/></svg>Notebook</button>
  </div>

  <div style="flex: 1; min-height: 0">
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label="The science lab with the lights dimmed and the Energy Lens on. A plank leans on a stack of books to make a ramp. A dashed outline at the top of the ramp shows where stored energy was waiting. The ball is rolling along a strip of sandpaper and has green movement streaks behind it. The sandpaper behind the ball glows red where it has warmed. Two zoomed-in models show tiny particles: on the warm track they jiggle faster, on the cool track they still jiggle but more slowly." style="display: block" font-family="Atkinson Hyperlegible, system-ui, sans-serif">
      <defs>
        <radialGradient id="night" cx="560" cy="300" r="720" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1B2C4A"/><stop offset="1" stop-color="#0B1322"/></radialGradient>
        <linearGradient id="warm" x1="476" y1="0" x2="634" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FF6A5B" stop-opacity="0.05"/><stop offset="1" stop-color="#FF6A5B" stop-opacity="1"/></linearGradient>
        <radialGradient id="ball" cx="633" cy="368" r="30" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.55" stop-color="#C9D3E2"/><stop offset="1" stop-color="#8493AD"/></radialGradient>
        <filter id="glow" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="6"/></filter>
        <pattern id="wall" width="72" height="72" patternUnits="userSpaceOnUse"><path d="M72 0H0V72" fill="none" stroke="#FFFFFF" stroke-opacity="0.035" stroke-width="2"/></pattern>
        <pattern id="grit" width="14" height="8" patternUnits="userSpaceOnUse"><circle cx="3" cy="2.5" r="1.1" fill="#7C92B8"/><circle cx="10" cy="5.5" r="1.1" fill="#7C92B8"/></pattern>
      </defs>

      <rect x="0" y="0" width="1024" height="508" fill="url(#night)"/>
      <rect x="0" y="0" width="1024" height="400" fill="url(#wall)"/>

      <path d="M500 0V58" stroke="#2B4066" stroke-width="2.5"/>
      <path d="M470 94L484 58H516L530 94Z" fill="#1D2D4A" stroke="#2F4670" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="500" cy="95" rx="15" ry="5" fill="#27395B"/>

      <rect x="0" y="400" width="1024" height="22" fill="#24385A"/>
      <path d="M0 400H1024" stroke="#48659A" stroke-width="2"/>
      <rect x="0" y="422" width="1024" height="86" fill="#14223C"/>
      <rect x="40" y="438" width="300" height="52" rx="8" fill="none" stroke="#243A5E" stroke-width="2"/>
      <path d="M168 464h44" stroke="#2F4873" stroke-width="5" stroke-linecap="round"/>
      <rect x="770" y="438" width="214" height="52" rx="8" fill="none" stroke="#243A5E" stroke-width="2"/>
      <path d="M855 464h44" stroke="#2F4873" stroke-width="5" stroke-linecap="round"/>

      __BOOKS__

      <path d="M90 110L470 400H450L82.7 119.5Z" fill="#3A5078" stroke="#8FA6C8" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M90 110L470 400" stroke="#C3D3EA" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="120" cy="133" r="3.5" fill="#C3D3EA"/><circle cx="261" cy="240.5" r="3.5" fill="#C3D3EA"/><circle cx="386" cy="336" r="3.5" fill="#C3D3EA"/>

      <rect x="470" y="393" width="540" height="8" rx="2" fill="#2E4369"/>
      <rect x="470" y="393" width="540" height="8" rx="2" fill="url(#grit)"/>

      <ellipse cx="880" cy="393" rx="15" ry="6" fill="#3A5078"/>
      <path d="M880 391V310" stroke="#C3D3EA" stroke-width="3" stroke-linecap="round"/>
      <path d="M880 310L924 324L880 338Z" fill="#E8EDF4" stroke="#E8EDF4" stroke-width="2" stroke-linejoin="round"/>

      <rect x="20" y="18" width="336" height="44" rx="22" fill="#FFFFFF"/>
      <g fill="none" stroke="#14202E" stroke-width="2.8" stroke-linecap="round"><circle cx="45" cy="38.5" r="7"/><path d="M50.5 44l6 6"/></g>
      <text x="68" y="46" font-size="17" font-weight="700" fill="#14202E">Lens on: this view is a model</text>

      <circle cx="131" cy="119" r="28" fill="none" stroke="__GRAV__" stroke-width="3" stroke-dasharray="5 7"/>
      <circle cx="131" cy="119" r="18" fill="__GRAV__" fill-opacity="0.14" stroke="__GRAV__" stroke-width="2" stroke-dasharray="4 5"/>
      <rect x="178" y="84" width="268" height="68" rx="8" fill="#103A42" stroke="__GRAV__" stroke-width="3" stroke-dasharray="9 6"/>
      <text x="194" y="112" font-size="19" font-weight="700" fill="#FFFFFF">Stored energy</text>
      <text x="194" y="136" font-size="16.5" fill="#E3EAF4">was waiting here at the start</text>

      <text x="760" y="36" font-size="17" font-weight="700" fill="#FFFFFF" text-anchor="middle">Zoomed in: a model of the tiny particles</text>
      <text x="640" y="66" font-size="17" font-weight="700" fill="#FFFFFF" text-anchor="middle">Warm track</text>
      <text x="640" y="87" font-size="16.5" fill="#E3EAF4" text-anchor="middle">jiggling faster</text>
      <text x="880" y="66" font-size="17" font-weight="700" fill="#FFFFFF" text-anchor="middle">Cool track</text>
      <text x="880" y="87" font-size="16.5" fill="#E3EAF4" text-anchor="middle">still jiggling, more slowly</text>
      <path d="M500 390L611 206" fill="none" stroke="__THERMAL__" stroke-width="2.5" stroke-dasharray="4 7" stroke-linecap="round"/>
      <path d="M980 390L902 209" fill="none" stroke="#8FA6C8" stroke-width="2.5" stroke-dasharray="4 7" stroke-linecap="round"/>
      <circle cx="980" cy="397" r="7" fill="none" stroke="#8FA6C8" stroke-width="2.5"/>
      __WARM_BUBBLE__
      __COOL_BUBBLE__

      <rect class="warm-pulse" x="476" y="386" width="162" height="20" rx="10" fill="url(#warm)" filter="url(#glow)"/>
      <rect x="476" y="393" width="158" height="8" rx="2" fill="url(#warm)"/>
      <circle cx="500" cy="397" r="7" fill="none" stroke="#FFFFFF" stroke-opacity="0.8" stroke-width="2.5"/>
      <path d="M556 406V428" stroke="__THERMAL__" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="476" y="428" width="262" height="66" rx="33" fill="#4A1E22" stroke="__THERMAL__" stroke-width="3"/>
      <text x="607" y="456" font-size="19" font-weight="700" fill="#FFFFFF" text-anchor="middle">Warming</text>
      <text x="607" y="479" font-size="16.5" fill="#E3EAF4" text-anchor="middle">track and ball, just a little</text>

      <path d="M562 365h42M550 375h52M562 385h42" fill="none" stroke="__KINETIC__" stroke-width="9" stroke-linecap="round" stroke-opacity="0.5" filter="url(#glow)"/>
      <path d="M562 365h42M550 375h52M562 385h42" fill="none" stroke="__KINETIC__" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="640" cy="393" rx="17" ry="6" fill="__THERMAL__" fill-opacity="0.9" filter="url(#glow)"/>
      <circle cx="640" cy="375" r="18" fill="url(#ball)"/>
      <path d="M625 381q13-13 30-3" fill="none" stroke="#7888A3" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M654 360L676 340" fill="none" stroke="__KINETIC__" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="664" y="276" width="176" height="64" rx="32" fill="#123B28" stroke="__KINETIC__" stroke-width="3"/>
      <text x="752" y="303" font-size="19" font-weight="700" fill="#FFFFFF" text-anchor="middle">Moving</text>
      <text x="752" y="326" font-size="16.5" fill="#E3EAF4" text-anchor="middle">the ball rolls along</text>
    </svg>
  </div>

  <div style="height: 196px; flex: none; box-sizing: border-box; position: relative; background: #FFFFFF; padding: 18px 20px; display: flex; align-items: center; gap: 20px">
    <div style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 16px">
      <svg viewBox="0 0 104 112" width="104" height="112" role="img" aria-label="The guide, a badger detective holding a magnifying glass" style="flex: none; margin-top: -52px">
        <circle cx="26" cy="30" r="13" fill="#14202E"/><circle cx="26" cy="30" r="6" fill="#6B7B93"/>
        <circle cx="74" cy="30" r="13" fill="#14202E"/><circle cx="74" cy="30" r="6" fill="#6B7B93"/>
        <clipPath id="face"><ellipse cx="50" cy="62" rx="40" ry="36"/></clipPath>
        <ellipse cx="50" cy="62" rx="40" ry="36" fill="#FFFFFF"/>
        <g clip-path="url(#face)" fill="#14202E">
          <path d="M30 20C20 40 17 66 27 100L39 93C32 70 33 44 41 22Z"/>
          <path d="M70 20C80 40 83 66 73 100L61 93C68 70 67 44 59 22Z"/>
        </g>
        <ellipse cx="50" cy="62" rx="40" ry="36" fill="none" stroke="#14202E" stroke-width="3.5"/>
        <circle cx="33" cy="58" r="6.5" fill="#FFFFFF"/><circle cx="34" cy="59" r="3.2" fill="#14202E"/>
        <circle cx="67" cy="58" r="6.5" fill="#FFFFFF"/><circle cx="66" cy="59" r="3.2" fill="#14202E"/>
        <path d="M43 74Q50 70 57 74Q55 82 50 83Q45 82 43 74Z" fill="#14202E"/>
        <path d="M50 83V88M43 90Q50 95 57 90" fill="none" stroke="#14202E" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M84 92L98 108" stroke="#14202E" stroke-width="6" stroke-linecap="round"/>
        <circle cx="76" cy="82" r="13" fill="#DCE6F2" stroke="#14202E" stroke-width="4"/>
        <path d="M69 78A9 9 0 0 1 77 73" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      </svg>
      <div style="flex: 1; min-width: 0; position: relative; background: #EDF1F6; border-radius: 20px; padding: 14px 14px 14px 18px; display: flex; align-items: flex-start; gap: 10px">
        <span aria-hidden="true" style="position: absolute; left: -7px; top: 34px; width: 16px; height: 16px; background: #EDF1F6; transform: rotate(45deg); border-radius: 3px"></span>
        <p style="margin: 0; flex: 1; font-size: 21px; line-height: 1.3">The ball is moving and the track is warming. Both are energy in action.</p>
        <button type="button" aria-label="Hear this again" style="width: 46px; height: 44px; flex: none; border-radius: 14px; border: 2px solid #8E9BA8; box-shadow: 0 3px 0 #B9C3CF; background: #FFFFFF; display: flex; align-items: center; justify-content: center; cursor: pointer"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="#14202E" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg></button>
      </div>
    </div>
    <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 14px; flex: none">
      <div role="group" aria-label="Moments in the roll" style="display: flex; align-items: center">__STOPS__</div>
      <a href="Explain.dc.html" style="height: 56px; box-sizing: border-box; padding: 3px 28px 0; border-radius: 16px; background: #14202E; box-shadow: 0 4px 0 #04090F; color: #FFFFFF; display: flex; align-items: center; white-space: nowrap; font-family: 'Baloo 2', system-ui, sans-serif; font-size: 23px; font-weight: 700">Tell the energy story</a>
    </div>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1024,"height":768}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
"""

html = (HTML.replace("__BOOKS__", books)
        .replace("__WARM_BUBBLE__", bubble(640, 155, THERMAL, True))
        .replace("__COOL_BUBBLE__", bubble(880, 155, "#8FA6C8", False))
        .replace("__STOPS__", stops)
        .replace("__THERMAL__", THERMAL).replace("__KINETIC__", KINETIC).replace("__GRAV__", GRAV))
(OUT / "LensTrackFinal.dc.html").write_text(html)
print("wrote LensTrackFinal.dc.html")
