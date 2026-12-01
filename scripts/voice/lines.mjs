// Prints every line that is spoken in the app, as JSON, for the voice generator.
// Usage: node scripts/voice/lines.mjs
import { runnerImport } from 'vite'

const { module } = await runnerImport('/src/voice/lines.ts')
process.stdout.write(JSON.stringify(module.allVoiceLines(), null, 2) + '\n')
