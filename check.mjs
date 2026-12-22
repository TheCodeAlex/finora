import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs'
mkdirSync('.tmp', { recursive: true })
process.env.TMP = process.env.TEMP = process.cwd() + '/.tmp'
for (const [file, ...args] of [
  ['vitest/vitest.mjs', 'run'],
  ['typescript/bin/tsc', '-b'],
  ['vite/bin/vite.js', 'build'],
]) {
  execFileSync(process.execPath, ['node_modules/' + file, ...args], { stdio: 'inherit' })
}
const [stage, message] = process.argv.slice(2)
if (message) {
  const source = readFileSync('ROADMAP.md', 'utf8')
  const result = source.replace('- [ ] ' + stage + '.', '- [x] ' + stage + '.')
  if (result !== source) {
    writeFileSync('ROADMAP.md', result)
    appendFileSync('CHANGELOG.md', '\n- ' + stage + '. ' + message + ' Проверены тесты и сборка.\n')
  }
}
