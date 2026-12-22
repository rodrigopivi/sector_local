// Two builds:  node tasks/evidence/QA_31/build.mjs OUT
//   OUT/off     the game as it ships
//   OUT/review  the same sources with development hooks on, plus review.js
import {build} from 'vite'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
const [out,which]=process.argv.slice(2);if(!out)throw Error('usage: build.mjs OUT [off|review]')
if(which==='off'||!which)await build({build:{outDir:resolve(out,'off'),emptyOutDir:true},logLevel:'error'})
if(which==='review'||!which){
  process.env.NODE_ENV='development'
  const dir=resolve(out,'review')
  await build({mode:'development',build:{outDir:dir,emptyOutDir:true,minify:'esbuild',rollupOptions:{input:{index:resolve('index.html'),qa31:resolve('tasks/evidence/QA_31/review.js')}}},logLevel:'error'})
  const entry=readdirSync(join(dir,'assets')).find(f=>/^qa31-.*\.js$/.test(f)),page=join(dir,'index.html'),html=readFileSync(page,'utf8')
  // Loaded only when asked, so that the same page without ?qa31 is the control for transfer.
  writeFileSync(page,html.replace('</body>',`<script>window.__qa31Entry='./assets/${entry}';if(new URLSearchParams(location.search).has('qa31'))import(window.__qa31Entry)</script></body>`))
  if(!readFileSync(page,'utf8').includes('__qa31Entry'))throw Error('The page was not extended')
}
