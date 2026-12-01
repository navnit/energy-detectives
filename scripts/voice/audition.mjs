// Builds voice-candidates/index.html: one page to listen to every recorded voice side by side.
// Usage: node scripts/voice/audition.mjs   (after generate.py --out voice-candidates/<name>)
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'

const dir = 'voice-candidates'
const voices = JSON.parse(readFileSync('scripts/voice/voices.json', 'utf8')).voices
const inApp = existsSync('src/voice/manifest.json') ? JSON.parse(readFileSync('src/voice/manifest.json', 'utf8')).voice : null
const names = readdirSync(dir).filter((n) => existsSync(`${dir}/${n}/report.json`))
const reports = Object.fromEntries(names.map((n) => [n, JSON.parse(readFileSync(`${dir}/${n}/report.json`, 'utf8'))]))
const lines = reports[names[0]].map((r) => r.text)
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length

const head = names
  .map((n) => {
    const r = reports[n]
    const pace = mean(r.map((x) => x.words_per_second)).toFixed(1)
    const move = mean(r.map((x) => x.pitch_movement)).toFixed(1)
    const wrong = r.filter((x) => x.wrong).length
    return `<th><b>${esc(n)}</b>${n === inApp ? ' <i>(in the app now)</i>' : ''}<br><span>${esc(voices[n]?.about ?? '')}</span><br>
      <span>${pace} words a second · pitch moves ${move} semitones · ${wrong ? wrong + ' clip(s) with a wrong word' : 'every word right'}</span></th>`
  })
  .join('')
const rows = lines
  .map(
    (text, i) =>
      `<tr><td>${esc(text)}</td>${names
        .map((n) => `<td><audio controls preload="none" src="${n}/${reports[n][i].file}"></audio></td>`)
        .join('')}</tr>`,
  )
  .join('\n')

writeFileSync(
  `${dir}/index.html`,
  `<!doctype html><meta charset="utf-8"><title>Guide voices</title>
<style>
body{font:16px/1.4 system-ui,sans-serif;margin:24px;color:#14202e}
table{border-collapse:collapse;width:100%}
th,td{padding:10px 12px;border-bottom:1px solid #d3dae3;text-align:left;vertical-align:middle}
th{position:sticky;top:0;background:#fff;vertical-align:top}
th span{font-weight:400;font-size:14px;color:#55637a}
td:first-child{max-width:420px}
audio{width:240px;height:36px}
</style>
<h1>Guide voices</h1>
<p>Each column is one voice saying every line the guide says. To put a voice in the app: <code>node scripts/voice/use.mjs &lt;name&gt;</code></p>
<table><tr><th>Line</th>${head}</tr>
${rows}
</table>
`,
)
console.log(`Wrote ${dir}/index.html for ${names.join(', ')}`)
