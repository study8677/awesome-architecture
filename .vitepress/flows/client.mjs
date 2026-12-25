// One delegated listener covers static rendering, VitePress navigation and
// the standalone preview. Do not import diagram content into the browser.
export function installDiagrams() {
  if (typeof document === 'undefined') return
  const timers = new WeakMap()
  const copyAttempts = new WeakMap()
  const onClick = async event => {
    const trigger = event.target.closest('button[data-flow]')
    const figure = trigger?.closest('figure.reportFlow')
    if (!figure) return
    const en = figure.lang === 'en'
    const raw = figure.querySelector('.flowOriginal')
    const action = trigger.dataset.flow
    const setMode = mode => {
      for (const button of figure.querySelectorAll('.flowModes button')) {
        button.setAttribute('aria-pressed',String(button.dataset.flow === mode))
      }
      raw.hidden = mode !== 'text'
      figure.querySelector('.flowGraphic').hidden = !raw.hidden
    }
    if (action === 'graph' || action === 'text') return setMode(action)
    if (action === 'close') return figure.closest('dialog').close()
    if (action === 'zoom') {
      const viewer = document.createElement('dialog')
      viewer.className = 'flowViewer'
      viewer.setAttribute('aria-label',figure.querySelector('strong').textContent)
      const clone = figure.cloneNode(true)
      clone.removeAttribute('id')
      clone.querySelector('.flowStatus').textContent = ''
      const close = clone.querySelector('[data-flow="zoom"]')
      close.dataset.flow = 'close'
      close.title = en?'Close':'关闭'
      close.setAttribute('aria-label',close.title)
      close.textContent = '×'
      viewer.append(clone)
      document.body.append(viewer)
      viewer.addEventListener('click',e=>{if(e.target === viewer)viewer.close()})
      viewer.addEventListener('close',()=>viewer.remove(),{once:true})
      viewer.showModal()
      close.focus()
    }
    if (action === 'copy') {
      const status = figure.querySelector('.flowStatus')
      // Only the latest copy attempt for this diagram owns its feedback.
      const attempt = Symbol()
      copyAttempts.set(figure,attempt)
      const isCurrent = () => copyAttempts.get(figure) === attempt
      clearTimeout(timers.get(status))
      try {
        await navigator.clipboard.writeText(raw.textContent)
        if (!isCurrent()) return
        status.textContent = en?'Copied':'已复制原文'
      } catch {
        if (!isCurrent()) return
        setMode('text')
        raw.focus()
        status.textContent = en?'Select and copy the source':'请手动复制原文'
      }
      timers.set(status,setTimeout(()=>{if(isCurrent())status.textContent=''},1800))
    }
  }
  document.addEventListener('click',onClick)
  return () => document.removeEventListener('click',onClick)
}
