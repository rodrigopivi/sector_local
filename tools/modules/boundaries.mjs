// MOD_03. Checks that the packages stay apart from the game. Reads only.
//   node tools/modules/boundaries.mjs [ROOT]
import ts from 'typescript'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {dirname,join,relative,resolve,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
import {packages} from './packages.mjs'

const files=(dir,test)=>existsSync(dir)?readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.name==='node_modules'?[]:e.isDirectory()?files(join(dir,e.name),test):test.test(e.name)?[join(dir,e.name)]:[]):[]
const CODE=/\.(ts|mts|js|mjs)$/
/** Names of the game. A package that needs one is not general. */
const GAME=/arequipa|aqp|mercaderes|villalba|yanahuara|misti|cayma|catalina|sillar/i
const inside=(dir,file)=>file===dir||file.startsWith(dir+sep)

/** Every static, dynamic and type import with its line. */
function imports(file){
  const text=readFileSync(file,'utf8'),source=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true),found=[]
  const at=n=>source.getLineAndCharacterOfPosition(n.getStart()).line+1
  const visit=n=>{
    if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier)found.push([n.moduleSpecifier.text,at(n)])
    else if(ts.isImportTypeNode(n)&&ts.isLiteralTypeNode(n.argument)&&ts.isStringLiteral(n.argument.literal))found.push([n.argument.literal.text,at(n)])
    else if(ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword)found.push([n.arguments[0]&&ts.isStringLiteralLike(n.arguments[0])?n.arguments[0].text:undefined,at(n)])
    ts.forEachChild(n,visit)
  }
  visit(source)
  return {text,source,found,at}
}

export function boundaries(root){
  const problems=[],all=packages(root),names=new Map(all.map(p=>[p.name,p])),say=(file,line,message)=>problems.push(`${relative(root,file)}${line?':'+line:''} ${message}`)
  const owner=name=>all.find(p=>name===p.name||name.startsWith(p.name+'/'))
  for(const p of all){
    const own=join(p.dir,'package.json'),readme=join(p.dir,'README.md'),uses={...p.manifest.dependencies,...p.manifest.peerDependencies,...p.manifest.optionalDependencies}
    if(p.manifest.private!==true)say(own,0,'must be private')
    if(!Object.keys(p.entries).length)say(own,0,'has no exports')
    for(const [name,file] of Object.entries(p.entries))if(!existsSync(file))say(own,0,`exports ${name}, whose file is missing`)
    for(const name of Object.keys(uses))if(!names.has(name))say(own,0,`depends on ${name}, which is not a package here`)
    const origins=existsSync(readme)?readFileSync(readme,'utf8'):''
    for(const file of files(join(p.dir,'src'),/./)){
      if(!origins.includes('`'+relative(p.dir,file)+'`'))say(file,0,'has no line about its origin in the README')
      if(!CODE.test(file))continue
      const {text,source,found,at}=imports(file)
      for(const [name,line] of found){
        if(name===undefined)say(file,line,'imports something chosen at run time')
        else if(name.startsWith('.')){if(!inside(join(p.dir,'src'),resolve(dirname(file),name)))say(file,line,`imports ${name}, outside the package`)}
        else if(!owner(name))say(file,line,`imports ${name}, which is not a package here`)
        else if(owner(name)!==p&&!(owner(name).name in uses))say(file,line,`imports ${name}, which its package.json does not name`)
        else if(!(name in owner(name).entries))say(file,line,`imports ${name}, which is private`)
      }
      text.split('\n').forEach((line,i)=>{const word=GAME.exec(line);if(word)say(file,i+1,`names the game: ${word[0]}`)})
      const visit=n=>{
        if(ts.isPropertyAccessExpression(n)&&n.expression.getText()==='Math'&&n.name.text==='random')say(file,at(n),'uses Math.random')
        // The types of the language include Date and globalThis, so the compiler cannot refuse them.
        if(ts.isIdentifier(n)&&(n.text==='Date'||n.text==='globalThis')&&!(ts.isPropertyAccessExpression(n.parent)&&n.parent.name===n))say(file,at(n),'uses '+n.text)
        ts.forEachChild(n,visit)
      }
      visit(source)
    }
  }
  // No package may lead back to itself through others.
  const visit=(p,path)=>{
    if(path.includes(p.name))return say(join(p.dir,'package.json'),0,'depends on itself: '+[...path,p.name].join(' → '))
    for(const name of Object.keys(p.manifest.dependencies??{}))if(names.has(name))visit(names.get(name),[...path,p.name])
  }
  for(const p of all)visit(p,[])
  // The game uses names, not files inside a package.
  for(const file of files(join(root,'src'),CODE))for(const [name,line] of imports(file).found){
    if(name===undefined)continue
    if(name.startsWith('.')){if(inside(join(root,'packages'),resolve(dirname(file),name)))say(file,line,`imports ${name}. Use the name of the package`)}
    else if(owner(name)&&!(name in owner(name).entries))say(file,line,`imports ${name}, which is private`)
  }
  // Both type checks know every public name, at the same file.
  for(const config of ['tsconfig.json','packages/tsconfig.json']){
    const path=join(root,config),known=existsSync(path)?ts.readConfigFile(path,ts.sys.readFile).config?.compilerOptions?.paths??{}:{}
    const want=Object.fromEntries(all.flatMap(p=>Object.entries(p.entries)))
    for(const name of new Set([...Object.keys(want),...Object.keys(known)]))
      if(!want[name]||!known[name]||resolve(dirname(path),known[name][0])!==want[name])say(path,0,`and the exports disagree about ${name}`)
  }
  return problems
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const problems=boundaries(resolve(process.argv[2]??'.'))
  for(const p of problems)console.log(p)
  console.log(problems.length?problems.length+' problems':'The packages stay apart from the game.')
  process.exitCode=problems.length?1:0
}
