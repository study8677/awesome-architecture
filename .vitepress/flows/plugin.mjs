import fingerprints from './sources.json' with {type: 'json'}
import { fingerprint, specsFor } from './bindings.mjs'
import { renderDiagram } from './render.mjs'

export function diagramPlugin(md) {
  const fence = md.renderer.rules.fence
  md.renderer.rules.fence = (...args) => {
    const [tokens, index, , env] = args
    const { content, info } = tokens[index]
    const path = env.relativePath
    const signatures = fingerprints[path]
    if (!signatures || !['', 'text'].includes(info.trim())) return fence(...args)
    const slot = signatures.indexOf(fingerprint(content))
    const spec = specsFor(path)?.[slot]
    if (!spec) return fence(...args)
    return renderDiagram(spec, content, slot, path.startsWith('en/'))
  }
}
