// Prints every line the guide can say, as JSON, for the voice generator.
// Usage: node scripts/voice/lines.mjs
import { runnerImport } from 'vite'

const { module } = await runnerImport('/src/ramp/copy.ts')
process.stdout.write(JSON.stringify(module.allSpokenLines(), null, 2) + '\n')
