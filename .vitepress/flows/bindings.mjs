import { createHash } from 'node:crypto'
import reportsAndBasics from './tutorial-a.mjs'
import advanced from './tutorial-b.mjs'
import templates from './templates.mjs'
import cases from './cases.mjs'

// A block moved within an article keeps the correct diagram. Edited or new
// examples fall back to their original fence until their visual is reviewed.
const sections = {
  tutorial: {
    '01': { 1: 'sync-report', 2: 'async-report' },
    ...reportsAndBasics, ...advanced,
  },
  templates, cases,
}

export function specsFor(relativePath) {
  const parts = relativePath.split('/')
  const lang = parts[0] === 'en' ? 'en/' : ''
  const [section, file] = lang ? parts.slice(1) : parts
  if (!Object.hasOwn(sections, section) || !file) return
  const key = section === 'tutorial' ? file.split('-')[0] : file
  return sections[section][lang + key]
}

export function fingerprint(source) {
  return createHash('sha256').update(source.trim().replace(/\r\n/g, '\n')).digest('hex').slice(0, 16)
}
