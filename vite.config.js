import { defineConfig } from 'vite'
import { aliases } from './tools/modules/packages.mjs'

export default defineConfig({
    // Nested QA worktrees contain their own index.html and Three.js singletons.
    optimizeDeps: { entries: ['index.html'] },
    // The packages of this checkout. Worktrees share one node_modules, whose link would lead to another copy.
    resolve: { dedupe: ['three'], alias: aliases(import.meta.dirname) },
    base: './', server: {
        host: true,
        allowedHosts: true // or ['.trycloudflare.com', '.pinggy.link', '.lhr.life']
    }
})
