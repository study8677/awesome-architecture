import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import './custom.css'
import '../flows/diagrams.css'
import { installDiagrams } from '../flows/client.mjs'
import Quiz from './components/Quiz.vue'
import ArchExplorer from './components/ArchExplorer.vue'
import DecisionCard from './components/DecisionCard.vue'
import Comments from './components/Comments.vue'

export default {
  extends: DefaultTheme,
  // 在每篇文档正文下方注入评论区(home / page 布局不含 doc-after 插槽,首页不受影响)
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'doc-after': () => h(Comments),
    })
  },
  enhanceApp({ app, router, siteData }) {
    // The generated Chinese homepage has a separate client-side reader.
    if (import.meta.env.PROD && !import.meta.env.SSR) {
      router.onBeforeRouteChange = (href) => {
        const target = new URL(href, location.href)
        if (target.origin === location.origin && target.pathname === siteData.value.base) {
          location.assign(target.href)
          return false
        }
      }
    }
    const disposeDiagrams = installDiagrams()
    if (import.meta.hot && disposeDiagrams) import.meta.hot.dispose(disposeDiagrams)
    app.component('Quiz', Quiz)
    app.component('ArchExplorer', ArchExplorer)
    app.component('DecisionCard', DecisionCard)
    app.component('Comments', Comments)
  },
}
