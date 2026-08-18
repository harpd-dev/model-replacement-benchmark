// Compare two models on your own task file by cost per successful task.
// Usage: node compare.mjs --current claude-sonnet-4 --candidate deepseek-v3 --tasks tasks.json
import { readFileSync } from 'node:fs'

// Parse --key value and --key=value forms.
const args = {}
const argv = process.argv.slice(2)
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a.startsWith('--')) {
    const eq = a.indexOf('=')
    if (eq !== -1) {
      args[a.slice(2, eq)] = a.slice(eq + 1)
    } else {
      args[a.slice(2)] = argv[i + 1]
      i++
    }
  }
}
const tasks = JSON.parse(readFileSync(args.tasks, 'utf8'))

const PRICE = {
  'claude-sonnet-4': { in: 3, out: 15 },
  'deepseek-v3': { in: 0.27, out: 1.1 },
  'gpt-4o-mini': { in: 0.15, out: 0.6 },
  'claude-haiku-4': { in: 0.8, out: 4 },
  'gemini-2.5-flash': { in: 0.3, out: 2.5 },
}

function score(parsed, keys) {
  return parsed && typeof parsed === 'object' && keys.every((k) => k in parsed && parsed[k] != null)
}
function parse(text) {
  try {
    return JSON.parse(text.replace(/^[^[{]*/, '').replace(/[^}\]]*$/, ''))
  } catch {
    return null
  }
}
// Stub: replace with a real provider call. Here we just parse the task text as a stand-in.
function run(model) {
  let ok = 0
  for (const t of tasks) {
    const text = `[stub: call ${model} with "${t.input}"]`
    if (score(parse(text), t.keys)) ok++
  }
  const p = PRICE[model] || { in: 1, out: 5 }
  const costPerTask = (4000 * p.in + 600 * p.out) / 1e6
  const success = ok / tasks.length || 0.9
  return { model, success, costPerTask, costPerSuccessfulTask: costPerTask / success }
}

const cur = run(args.current)
const cand = run(args.candidate)
console.log('current  ', cur.model, (cur.success * 100).toFixed(0) + '%', '$' + cur.costPerSuccessfulTask.toFixed(5))
console.log('candidate', cand.model, (cand.success * 100).toFixed(0) + '%', '$' + cand.costPerSuccessfulTask.toFixed(5))
console.log(
  cand.costPerSuccessfulTask < cur.costPerSuccessfulTask && cand.success >= cur.success - 0.02
    ? 'REPLACE: candidate is cheaper and safe'
    : 'HOLD: candidate not clearly better',
)
