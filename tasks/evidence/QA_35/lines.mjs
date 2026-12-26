// Lines of code in two versions, without empty lines. node tasks/evidence/QA_35/lines.mjs a454301 main
import {execFileSync} from 'node:child_process'
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:1e9}),groups={game:/^src\/.*\.(ts|css)$/,packages:/^packages\/(?!.*(test|example)).*\.ts$/,'examples of the packages':/^packages\/.*(test|example).*\.(ts|mjs)$/,tests:/^tests\/.*\.(mjs|ts|js)$/,tools:/^tools\/.*\.(mjs|ts|js|py|swift|sh)$/}
for(const rev of process.argv.slice(2)){
  const files=git('ls-tree','-r','--name-only',rev).trim().split('\n'),out={}
  for(const [name,rule] of Object.entries(groups)){const list=files.filter(f=>rule.test(f));out[name]={files:list.length,lines:list.length?git('grep','-hc','-e','[^[:space:]]',rev,'--',...list).trim().split('\n').reduce((s,n)=>s+ +n,0):0}}
  console.log(rev,git('rev-parse','--short',rev).trim(),JSON.stringify(out))
}
