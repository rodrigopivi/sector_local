// Chrome for the tests and tools. Now and then macOS locks a new Chrome before it can open its first page (QA_33), and Playwright
// then waits for ever. Such a one is ended here and another started, so that a test run always comes to an end.
import {chromium as playwright} from 'playwright-core'
import {execFile} from 'node:child_process'
import {randomUUID} from 'node:crypto'

const within=(work,ms)=>{let timer;return Promise.race([work,new Promise((_,no)=>{timer=setTimeout(()=>no(Error('no page within '+ms/1000+' s')),ms)})]).finally(()=>clearTimeout(timer))}
// A locked Chrome does not hear close(). Its own mark finds it, and only it.
const end=mark=>new Promise(done=>execFile('pkill',['-KILL','-f','--',mark],()=>done()))

/** As in Playwright. `limit` is the time for a first page in ms, far above the usual half second. `start` and `stop` are for the test. */
export async function launch(options={},{limit=30000,tries=3,start=o=>playwright.launch(o),stop=end}={}){
  for(let i=1;;i++){
    const mark='--started-as='+randomUUID()
    let browser
    try{
      browser=await within(start({...options,args:[...options.args??[],mark]}),limit)
      await within(browser.newPage().then(page=>page.close()),limit)
      return browser
    }catch(error){
      await stop(mark)
      // A Chrome that is missing or refuses its options will not do better the next time.
      if(!/^no page within/.test(error.message))throw error
      if(i===tries)throw Error(`Chrome opened no page in ${tries} starts`,{cause:error})
      console.error(`Chrome was locked at its start. Starting another (${i} of ${tries-1}).`)
    }
  }
}
export const chromium={launch}
