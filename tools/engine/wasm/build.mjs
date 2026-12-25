// Builds nearest.wasm and nearest-simd.wasm from nearest.c. With --check it only says whether the stored files are what the source gives.
//   node tools/engine/wasm/build.mjs [--check]
// Needs clang with the wasm32 target and wasm-ld (Homebrew: llvm and lld). The stored files came from clang 22.1.7. Another version may give other bytes.
import {execFileSync} from 'node:child_process';import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto'
const here=fileURLToPath(new URL('.',import.meta.url)),brew='/opt/homebrew/opt/llvm/bin/clang',clang=process.env.CLANG??(existsSync(brew)?brew:'clang'),check=process.argv.includes('--check'),temp=mkdtempSync(join(tmpdir(),'wasm-'))
try{
  console.log(execFileSync(clang,['--version'],{encoding:'utf8'}).split('\n')[0])
  for(const [name,flags] of [['nearest.wasm',['-mno-simd128']],['nearest-simd.wasm',['-msimd128']]]){
    const out=join(temp,name)
    execFileSync(clang,['--target=wasm32','-O3','-ffp-contract=off','-nostdlib','-Wall','-Wextra','-Werror',...flags,'-Wl,--no-entry','-Wl,--strip-all','-Wl,-z,stack-size=4096','-Wl,--max-memory=67108864','-o',out,'nearest.c'],{cwd:here,stdio:'inherit'})
    const bytes=readFileSync(out),same=existsSync(join(here,name))&&bytes.equals(readFileSync(join(here,name)))
    if(!check)writeFileSync(join(here,name),bytes)
    else if(!same)process.exitCode=1
    console.log(name,bytes.length,'bytes, sha256',createHash('sha256').update(bytes).digest('hex').slice(0,16),same?'same as stored':check?'DIFFERENT from stored':'written')
  }
}finally{rmSync(temp,{recursive:true})}
