// QA_33 • A Chrome that locks up before its first page is ended and another one started.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {chromium,launch} from '../tools/chrome.mjs'

const never=new Promise(()=>{}),good=closed=>({newPage:async()=>({close:async()=>{closed.push('page')}})}),locked={newPage:()=>never}
const quietly=async run=>{const log=console.error,said=[];console.error=x=>said.push(x);try{return [await run(),said]}finally{console.error=log}}

test('a locked Chrome is ended by its own mark and the next one is used',async()=>{
  const started=[],stopped=[],closed=[],fine=good(closed)
  const [browser,said]=await quietly(()=>launch({args:['--a']},{limit:20,start:async o=>{started.push(o.args);return started.length<3?locked:fine},stop:async m=>{stopped.push(m)}}))
  assert.equal(browser,fine);assert.deepEqual(closed,['page'],'the trial page is closed');assert.equal(said.length,2)
  assert.ok(started.every(a=>a[0]==='--a'&&a.length===2));assert.equal(new Set(started.map(a=>a[1])).size,3);assert.deepEqual(stopped,started.slice(0,2).map(a=>a[1]))
})
test('it gives up after three, and at once when Chrome is missing',async()=>{
  let n=0;const stop=async()=>{}
  await assert.rejects(quietly(()=>launch({},{limit:10,start:()=>{n++;return never},stop})),/no page in 3 starts/);assert.equal(n,3)
  n=0;await assert.rejects(launch({},{start:async()=>{n++;throw Error('not found')},stop}),/not found/);assert.equal(n,1)
})
test('a real Chrome that stands still is really ended',{timeout:120000},async()=>{
  const {chromium:playwright}=await import('playwright-core');let first=true,pid
  const [browser]=await quietly(()=>launch({channel:'chrome'},{limit:8000,start:async o=>{
    const b=await playwright.launch(o);if(!first)return b
    // Stop it like the lock in macOS does: the process lives, and answers nothing.
    first=false;const mark=o.args.at(-1);pid=execFileSync('pgrep',['-f','--',mark],{encoding:'utf8'}).trim().split('\n');process.kill(+pid[0],'SIGSTOP');return b
  }}))
  try{const page=await browser.newPage();assert.equal(await page.evaluate(()=>1+1),2)}finally{await browser.close()}
  const alive=execFileSync('ps',['-axo','pid='],{encoding:'utf8'}).split('\n').map(x=>x.trim());assert.ok(!alive.includes(pid[0]),'nothing is left')
})
test('the tests and tools share it',()=>{assert.equal(chromium.launch,launch)})
