"""Writes the finished-look Predict screen: the same lab with the lights on. Usage: python3 final_predict.py <out_dir>"""
import sys
from pathlib import Path

OUT = Path(sys.argv[1])
INK = "#14202E"

BOOKS = [  # x, width, fill; bottom book first, each 30 tall (same stack as the lens screen)
    (40, 108, "#4A5E80"), (48, 96, "#2F405C"), (38, 106, "#6C80A2"), (50, 92, "#3B4D6C"), (42, 104, "#586D90"),
    (52, 90, "#2F405C"), (44, 100, "#6C80A2"), (36, 98, "#4A5E80"), (30, 66, "#8496B4"),
]
books = "\n      ".join(
    f'<rect x="{x}" y="{370 - 30 * i}" width="{w}" height="30" rx="3" fill="{fill}" stroke="{INK}" stroke-width="2"/>'
    f'<path d="M{x + 12} {377 - 30 * i}v16" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="2.5" stroke-linecap="round"/>'
    for i, (x, w, fill) in enumerate(BOOKS))


def choice(label, chosen=False):
    if chosen:
        return (f'<button type="button" aria-pressed="true" style="height: 68px; padding: 3px 18px 0; border-radius: 16px; border: 4px solid {INK}; box-shadow: 0 4px 0 #04090F; '
                f'background: #FFFFFF; color: {INK}; display: flex; align-items: center; gap: 6px; font-family: inherit; font-size: 23px; font-weight: 700; cursor: pointer">'
                f'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="{INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" style="flex: none; margin-top: -3px"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>{label}</button>')
    return (f'<button type="button" aria-pressed="false" style="height: 68px; min-width: 92px; padding: 3px 18px 0; border-radius: 16px; border: 2px solid #8E9BA8; box-shadow: 0 4px 0 #B9C3CF; '
            f'background: #FFFFFF; color: {INK}; font-family: inherit; font-size: 23px; font-weight: 700; cursor: pointer">{label}</button>')


HTML = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Ramp Challenge: predict, finished look</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Baloo+2:wght@600;700;800&display=swap">
<style>
body{margin:0}
a{color:#14202E;text-decoration:none}a:hover{color:#14202E}
</style>
</helmet>
<div style="width: 1024px; height: 768px; box-sizing: border-box; background: #F2F4F7; color: #14202E; font-family: 'Atkinson Hyperlegible', system-ui, sans-serif; display: flex; flex-direction: column; overflow: hidden">

  <div style="height: 64px; flex: none; box-sizing: border-box; background: #FFFFFF; border-bottom: 2px solid #D3DAE3; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; gap: 16px">
    <div style="display: flex; align-items: center; gap: 12px">
      <a href="Main.dc.html" aria-label="Back to the activity library" style="width: 46px; height: 44px; box-sizing: border-box; border-radius: 14px; border: 2px solid #8E9BA8; box-shadow: 0 3px 0 #B9C3CF; display: flex; align-items: center; justify-content: center"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="#14202E" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></a>
      <span style="font-family: 'Baloo 2', system-ui, sans-serif; font-size: 27px; font-weight: 800; white-space: nowrap; line-height: 1">Ramp Challenge</span>
    </div>
    <ol aria-label="Steps" style="list-style: none; margin: 0; padding: 0; display: flex; align-items: center; gap: 6px; font-family: 'Baloo 2', system-ui, sans-serif; font-size: 18px; font-weight: 700">
      <li><a href="Predict.dc.html" aria-current="step" style="height: 44px; box-sizing: border-box; padding: 2px 16px 0; border-radius: 999px; background: #14202E; color: #FFFFFF; display: flex; align-items: center; white-space: nowrap">1 Predict</a></li>
      <li><a href="Watch.dc.html" style="height: 44px; box-sizing: border-box; padding: 2px 15px 0; border-radius: 999px; border: 2px solid #C3CCD7; color: #55637A; display: flex; align-items: center; white-space: nowrap">2 Test</a></li>
      <li><a href="LensTrackFinal.dc.html" style="height: 44px; box-sizing: border-box; padding: 2px 15px 0; border-radius: 999px; border: 2px solid #C3CCD7; color: #55637A; display: flex; align-items: center; gap: 7px; white-space: nowrap"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="#55637A" stroke-width="2.8" stroke-linecap="round" style="flex: none; margin-top: -2px"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/></svg>3 Look closer</a></li>
      <li><a href="Explain.dc.html" style="height: 44px; box-sizing: border-box; padding: 2px 15px 0; border-radius: 999px; border: 2px solid #C3CCD7; color: #55637A; display: flex; align-items: center; white-space: nowrap">4 Explain</a></li>
    </ol>
    <button type="button" style="height: 44px; padding: 2px 14px 0; border-radius: 14px; border: 2px solid #8E9BA8; box-shadow: 0 3px 0 #B9C3CF; background: #FFFFFF; color: #14202E; display: flex; align-items: center; gap: 8px; font-family: 'Baloo 2', system-ui, sans-serif; font-size: 18px; font-weight: 700; cursor: pointer"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="#14202E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex: none; margin-top: -2px"><rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 3.5v17M12 8h4M12 12h4"/></svg>Notebook</button>
  </div>

  <div style="flex: 1; min-height: 0">
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label="The science lab with the lights on. A plank leans on a stack of books to make a ramp, with three starting spots marked High, Medium and Low. The ball is on Medium. A strip of sandpaper, the rough track, leads along the bench to a flag." style="display: block" font-family="Atkinson Hyperlegible, system-ui, sans-serif">
      <defs>
        <linearGradient id="wallshade" x1="0" y1="0" x2="0" y2="400" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#EDF1F6"/><stop offset="1" stop-color="#DCE3EC"/></linearGradient>
        <linearGradient id="cone" x1="0" y1="94" x2="0" y2="400" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.75"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0.08"/></linearGradient>
        <radialGradient id="ball" cx="265" cy="218" r="30" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.6" stop-color="#D5DDE9"/><stop offset="1" stop-color="#9AA8BF"/></radialGradient>
        <pattern id="wall" width="72" height="72" patternUnits="userSpaceOnUse"><path d="M72 0H0V72" fill="none" stroke="#CBD4E0" stroke-width="2"/></pattern>
        <pattern id="grit" width="14" height="8" patternUnits="userSpaceOnUse"><circle cx="3" cy="2.5" r="1.1" fill="#D5DDE9"/><circle cx="10" cy="5.5" r="1.1" fill="#D5DDE9"/></pattern>
      </defs>

      <rect x="0" y="0" width="1024" height="400" fill="url(#wallshade)"/>
      <rect x="0" y="0" width="1024" height="400" fill="url(#wall)"/>

      <path d="M474 94L372 400H628L526 94Z" fill="url(#cone)"/>
      <path d="M500 0V58" stroke="#14202E" stroke-width="2.5"/>
      <path d="M470 94L484 58H516L530 94Z" fill="#14202E" stroke="#14202E" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="500" cy="95" rx="15" ry="5" fill="#FFFFFF" stroke="#14202E" stroke-width="2"/>

      <g stroke="#14202E" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
        <rect x="610" y="170" width="350" height="12" rx="3" fill="#8C9BB3"/>
        <path d="M640 182v16M930 182v16" fill="none"/>
        <path d="M648 118h28v40q0 12-14 12t-14-12z" fill="#FFFFFF"/>
        <path d="M649 142h26v16q0 11-13 11t-13-11z" fill="#B7C3D4" stroke="none"/>
        <path d="M720 106h16v22l20 36q3 6-4 6h-48q-7 0-4-6l20-36z" fill="#FFFFFF"/>
        <path d="M710 150h36l10 14q3 6-4 6h-48q-7 0-4-6z" fill="#B7C3D4" stroke="none"/>
        <path d="M716 106h24" fill="none"/>
        <circle cx="822" cy="132" r="26" fill="#C9D3E2"/>
        <path d="M800 120q22 10 44 0M798 142q24-10 48 0" fill="none" stroke-width="2"/>
        <path d="M822 158v12M806 170h32" fill="none"/>
        <rect x="878" y="150" width="64" height="20" rx="3" fill="#586D90"/>
        <rect x="884" y="132" width="52" height="18" rx="3" fill="#3B4D6C"/>
      </g>

      <rect x="0" y="400" width="1024" height="22" fill="#B4C0D1"/>
      <path d="M0 400H1024" stroke="#14202E" stroke-width="2.5"/>
      <rect x="0" y="422" width="1024" height="86" fill="#93A3BA"/>
      <rect x="40" y="438" width="300" height="52" rx="8" fill="none" stroke="#6F8099" stroke-width="2.5"/>
      <path d="M168 464h44" stroke="#5B6C86" stroke-width="5" stroke-linecap="round"/>
      <rect x="770" y="438" width="214" height="52" rx="8" fill="none" stroke="#6F8099" stroke-width="2.5"/>
      <path d="M855 464h44" stroke="#5B6C86" stroke-width="5" stroke-linecap="round"/>

      __BOOKS__

      <path d="M90 110L470 400H450L82.7 119.5Z" fill="#F7F9FC" stroke="#14202E" stroke-width="2.5" stroke-linejoin="round"/>

      <rect x="470" y="392" width="540" height="9" rx="2" fill="#55688A" stroke="#14202E" stroke-width="2"/>
      <rect x="471" y="393" width="538" height="7" rx="2" fill="url(#grit)"/>
      <text x="620" y="462" font-size="19" font-weight="700" fill="#14202E" text-anchor="middle">Rough track</text>
      <path d="M620 404V444" stroke="#14202E" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 6"/>

      <ellipse cx="880" cy="392" rx="16" ry="7" fill="#586D90" stroke="#14202E" stroke-width="2"/>
      <path d="M880 388V310" stroke="#14202E" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M880 310L926 325L880 340Z" fill="#FFFFFF" stroke="#14202E" stroke-width="2.5" stroke-linejoin="round"/>
      <text x="880" y="294" font-size="21" font-weight="700" fill="#14202E" text-anchor="middle">Flag</text>

      <circle cx="131" cy="119" r="26" fill="#FFFFFF" fill-opacity="0.5" stroke="#14202E" stroke-width="2.5" stroke-dasharray="6 6"/>
      <circle cx="397" cy="322" r="26" fill="#FFFFFF" fill-opacity="0.5" stroke="#14202E" stroke-width="2.5" stroke-dasharray="6 6"/>
      <circle cx="272" cy="226" r="30" fill="#FFFFFF" fill-opacity="0.6" stroke="#14202E" stroke-width="4"/>
      <circle cx="272" cy="226" r="18" fill="url(#ball)" stroke="#14202E" stroke-width="2.5"/>
      <path d="M258 232q13-13 29-3" fill="none" stroke="#7888A3" stroke-width="1.8" stroke-linecap="round"/>
      <g font-family="'Baloo 2', system-ui, sans-serif" font-size="25" font-weight="700" fill="#14202E">
        <text x="170" y="118">High</text>
        <text x="316" y="222">Medium</text>
        <text x="438" y="318">Low</text>
      </g>
    </svg>
  </div>

  <div style="height: 196px; flex: none; box-sizing: border-box; background: #FFFFFF; border-top: 2px solid #D3DAE3; padding: 18px 20px; display: flex; align-items: center; gap: 20px">
    <div style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 16px">
      <svg viewBox="0 0 104 112" width="104" height="112" role="img" aria-label="The guide, a badger detective holding a magnifying glass" style="flex: none">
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
        <p style="margin: 0; flex: 1; font-size: 21px; line-height: 1.3">Where should the ball start so it rolls all the way to the flag?</p>
        <button type="button" aria-label="Hear this again" style="width: 46px; height: 44px; flex: none; border-radius: 14px; border: 2px solid #8E9BA8; box-shadow: 0 3px 0 #B9C3CF; background: #FFFFFF; display: flex; align-items: center; justify-content: center; cursor: pointer"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="#14202E" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg></button>
      </div>
    </div>
    <div style="display: flex; align-items: center; gap: 10px; flex: none; font-family: 'Baloo 2', system-ui, sans-serif">
      <div role="group" aria-label="Choose a start" style="display: flex; gap: 10px">__CHOICES__</div>
      <a href="Watch.dc.html" style="height: 68px; box-sizing: border-box; padding: 3px 24px 0; border-radius: 16px; background: #14202E; box-shadow: 0 4px 0 #04090F; color: #FFFFFF; display: flex; align-items: center; gap: 8px; white-space: nowrap; font-size: 24px; font-weight: 700"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round" style="flex: none; margin-top: -3px"><path d="M8 5l11 7-11 7V5z"/></svg>Let it go</a>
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

html = HTML.replace("__BOOKS__", books).replace("__CHOICES__", choice("Low") + choice("Medium", True) + choice("High"))
(OUT / "PredictFinal.dc.html").write_text(html)
print("wrote PredictFinal.dc.html")
