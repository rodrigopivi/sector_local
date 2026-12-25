import { defineConfig } from 'vite'

export default defineConfig({
    // Nested QA worktrees contain their own index.html and Three.js singletons.
    optimizeDeps: { entries: ['index.html'] },
    resolve: { dedupe: ['three'] },
    base: './', server: {
        host: true,
        allowedHosts: true // or ['.trycloudflare.com', '.pinggy.link', '.lhr.life']
    }
})
