import { defineConfig } from 'vite'

export default defineConfig({
    base: './', server: {
        host: true,
        allowedHosts: true // or ['.trycloudflare.com', '.pinggy.link', '.lhr.life']
    }
})
