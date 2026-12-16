// Reuse the frozen-clock ART_07 trajectory without overwriting its captures.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
const dir='qa-output/ANIM_02'
await mkdir(dir,{recursive:true})
let route=(await readFile('tasks/evidence/ART_07/route.mjs','utf8')).replaceAll('qa-output/ART_07',dir)
// One additional 100 ms of forward travel restores the aisle line after
// acceleration and the turn. Keep the original final position tolerance.
route=route.replace("await travel('w',39)","await travel('w',40)")
  .replace("await step(11)", "await step(2)\nawait save('start')\nawait step(9)")
  .replace("await page.keyboard.up('Shift')\nawait step(12)", "await page.keyboard.up('Shift')\nawait step(2)\nawait save('brake')\nawait step(10)")
route=route.replace("await step(8)\nawait save('run')","await step(2)\nawait save('jog')\nawait step(6)\nawait save('run')")
for(const [stop,expected] of [['fountain','Pileta'],['idle-organ','Catedral']]){
  const marker=`await save('${stop}')`
  if(!route.includes(marker))throw Error('Missing route stop '+stop)
  route=route.replace(marker,`await page.keyboard.press('e')
assert.match(await page.locator('.walk-hud output').textContent(),/^${expected}/)
${marker}`)
}
await writeFile(dir+'/route.mjs',route)
await import('../../..'+'/'+dir+'/route.mjs')
