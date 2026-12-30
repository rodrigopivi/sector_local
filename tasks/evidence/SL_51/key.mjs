// The key on the development server: both menus come and go, and the buttons work.
import {chromium} from '../../../tools/chrome.mjs';import {createServer} from 'vite'
const s=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}});await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu','--mute-audio']}),p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000)
await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/`);await p.waitForSelector('.clean-plaza .accept:enabled');await p.waitForTimeout(3000)
const seen=()=>p.evaluate(()=>['.lighting','.weather','.aqp-debug'].map(q=>{const r=document.querySelector(q);return q+' '+(r?getComputedStyle(r).display:'-')}).join(', '))
console.log('start',await seen());await p.keyboard.press('Backquote');await p.waitForTimeout(300);console.log('key',await seen())
await p.getByRole('button',{name:'Tarde'}).click();await p.locator('.weather').click();await p.waitForSelector('.weather[aria-pressed=true]');await p.waitForTimeout(3500);await p.screenshot({path:'qa-output/play/dev-menu.jpg',type:'jpeg'})
await p.keyboard.press('Escape');console.log('escape',await seen());await p.keyboard.press('Backquote');await p.keyboard.press('Backquote');console.log('twice',await seen())
console.log('errors',errors);await b.close();await s.close();process.exit()
