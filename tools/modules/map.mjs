// MOD_01. Maps what every file of the project uses: imports, browser globals,
// Three.js, content and assets. It reads files and changes nothing.
//   node tools/modules/map.mjs [--root DIR] [--out FILE] [--json]
// Prints a summary. --out saves the whole map, --json prints it instead.
import ts from 'typescript'
import {existsSync,mkdirSync,readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs'
import {dirname,join,posix,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export const GLOBALS=['window','document','location','navigator','localStorage','sessionStorage','history','matchMedia',
  'requestAnimationFrame','performance','fetch','Worker','AudioContext','Image','createImageBitmap','OffscreenCanvas',
  'indexedDB','caches','crypto','process']
const CODE=/\.(ts|mts|tsx|mjs|js)$/
const TEXT=/\.(py|html|css)$/
const roles={src:'src',content:'content',tools:'tools',tests:'tests',tasks:'evidence'}
const sorted=list=>[...new Set(list)].sort()
const byKey=object=>Object.fromEntries(Object.entries(object).sort(([a],[b])=>a<b?-1:a>b?1:0))
const role=path=>roles[path.split('/')[0]]??'root'
const words=text=>new Set(text.match(/[\p{L}_$][\p{L}\p{N}_$]*/gu)??[])

function walk(root,dir,out=[]){
  const at=join(root,dir)
  if(!existsSync(at))return out
  for(const e of readdirSync(at,{withFileTypes:true})){
    if(e.name==='node_modules'||e.name==='__pycache__'||e.name==='.DS_Store')continue
    const path=dir+'/'+e.name
    if(e.isDirectory())walk(root,path,out)
    else if(e.isFile())out.push(path)
  }
  return out
}

/** Names a scope declares, so that a parameter called location is not the browser's. */
function scopes(source){
  const made=new Map()
  const add=(node,name)=>{
    if(!made.has(node))made.set(node,new Set())
    made.get(node).add(name)
  }
  const holder=(node,wide)=>{
    let p=node.parent
    while(p&&!ts.isSourceFile(p)&&!ts.isFunctionLike(p)&&(wide||!(ts.isBlock(p)||ts.isForStatement(p)||ts.isForOfStatement(p)||ts.isForInStatement(p)||ts.isCatchClause(p)||ts.isModuleBlock(p)||ts.isCaseBlock(p))))p=p.parent
    return p??source
  }
  const names=(name,to)=>{
    if(ts.isIdentifier(name))add(to,name.text)
    else for(const e of name.elements)if(ts.isBindingElement(e))names(e.name,to)
  }
  const visit=node=>{
    if(ts.isVariableDeclaration(node))names(node.name,holder(node,!(ts.getCombinedNodeFlags(node)&ts.NodeFlags.BlockScoped)&&!ts.isCatchClause(node.parent)))
    else if(ts.isParameter(node))names(node.name,node.parent)
    else if((ts.isFunctionDeclaration(node)||ts.isClassDeclaration(node)||ts.isEnumDeclaration(node))&&node.name){
      if(!node.modifiers?.some(m=>m.kind===ts.SyntaxKind.DeclareKeyword))add(holder(node,false),node.name.text)
    }else if((ts.isFunctionExpression(node)||ts.isClassExpression(node))&&node.name)add(node,node.name.text)
    else if(ts.isImportClause(node)&&node.name)add(source,node.name.text)
    else if(ts.isImportSpecifier(node)||ts.isNamespaceImport(node))add(source,node.name.text)
    ts.forEachChild(node,visit)
  }
  visit(source)
  /** Where a name is declared, or undefined when nothing in the file declares it. */
  return identifier=>{
    for(let p=identifier.parent;p;p=p.parent)if(made.get(p)?.has(identifier.text))return p
  }
}
const isType=node=>{
  for(let p=node;p&&!ts.isStatement(p);p=p.parent){
    if(ts.isExpressionWithTypeArguments(p)&&ts.isHeritageClause(p.parent))
      return p.parent.token===ts.SyntaxKind.ImplementsKeyword||ts.isInterfaceDeclaration(p.parent.parent)
    if(ts.isTypeNode(p))return true
  }
  return !!ts.findAncestor(node,p=>ts.isInterfaceDeclaration(p)||ts.isTypeAliasDeclaration(p))
}
/** True for a name that stands for a value or type, not a label or a property. */
function isReference(node){
  const p=node.parent
  if(ts.isPropertyAccessExpression(p)||ts.isQualifiedName(p))return p.name!==node&&p.right!==node
  if((ts.isPropertyAssignment(p)||ts.isMethodDeclaration(p)||ts.isPropertyDeclaration(p)||ts.isPropertySignature(p)||
    ts.isMethodSignature(p)||ts.isGetAccessor(p)||ts.isSetAccessor(p)||ts.isEnumMember(p))&&p.name===node)return false
  if(ts.isBindingElement(p))return p.initializer===node
  if((ts.isVariableDeclaration(p)||ts.isParameter(p)||ts.isFunctionLike(p)||ts.isClassLike(p)||
    ts.isInterfaceDeclaration(p)||ts.isTypeAliasDeclaration(p)||ts.isEnumDeclaration(p))&&p.name===node)return false
  return !(ts.isImportSpecifier(p)||ts.isImportClause(p)||ts.isNamespaceImport(p)||ts.isJsxAttribute(p)||
    ts.isLabeledStatement(p)||ts.isBreakOrContinueStatement(p)||ts.isMetaProperty(p))
}
const says=(node,text)=>node.getText().replace(/\s/g,'').includes(text)
/** Inside if(import.meta.env.DEV) or after import.meta.env.DEV&&. */
function development(node){
  const dev='import.meta.env.DEV',on=e=>says(e,dev)&&!says(e,'!'+dev)&&!says(e,'||')
  for(let n=node,p=node.parent;p;n=p,p=p.parent){
    if(ts.isIfStatement(p)&&p.thenStatement===n&&on(p.expression))return true
    if(ts.isConditionalExpression(p)&&p.whenTrue===n&&on(p.condition))return true
    if(ts.isBinaryExpression(p)&&p.right===n&&p.operatorToken.kind===ts.SyntaxKind.AmpersandAmpersandToken&&on(p.left))return true
  }
  return false
}

/** Everything one code file says about itself, before paths are resolved. */
export function readCode(path,text){
  const source=ts.createSourceFile(path,text,ts.ScriptTarget.Latest,true)
  const declared=scopes(source)
  const imports=[],exports=[],strings=[],used=new Map(),seen=new Map(),globals={}
  const line=n=>source.getLineAndCharacterOfPosition(n).line+1
  const erasable=/\.(ts|mts|tsx)$/.test(path)
  const literal=node=>node&&ts.isStringLiteralLike(node)?node.text:undefined
  const span=node=>({line:line(node.getStart()),lines:line(node.end)-line(node.getStart())+1,bytes:Buffer.byteLength(node.getText())})
  const bound=(name,out=[])=>{
    if(ts.isIdentifier(name))out.push(name)
    else for(const e of name.elements)if(ts.isBindingElement(e))bound(e.name,out)
    return out
  }
  const visit=node=>{
    if(ts.isImportDeclaration(node)){
      const c=node.importClause,names=[]
      if(c?.name)names.push({name:'default',local:c.name.text})
      if(c?.namedBindings){
        if(ts.isNamespaceImport(c.namedBindings))names.push({name:'*',local:c.namedBindings.name.text})
        else for(const e of c.namedBindings.elements)names.push({name:(e.propertyName??e.name).text,local:e.name.text,...(e.isTypeOnly&&{type:true})})
      }
      imports.push({kind:'static',to:literal(node.moduleSpecifier),names,type:!!c?.isTypeOnly,bare:!c})
      return
    }
    if(ts.isExportDeclaration(node)){
      const names=node.exportClause&&ts.isNamedExports(node.exportClause)
        ?node.exportClause.elements.map(e=>({name:(e.propertyName??e.name).text,as:e.name.text,...((e.isTypeOnly||node.isTypeOnly)&&{type:true})}))
        :[{name:'*',as:node.exportClause?.name?.text??'*'}]
      if(node.moduleSpecifier)imports.push({kind:'static',reexport:true,to:literal(node.moduleSpecifier),names,type:node.isTypeOnly})
      for(const n of names)exports.push({name:n.as,kind:n.type?'type':'value',...span(node),from:node.moduleSpecifier?literal(node.moduleSpecifier):undefined,of:n.name})
      return
    }
    if(ts.isImportTypeNode(node)&&ts.isLiteralTypeNode(node.argument))
      imports.push({kind:'static',to:literal(node.argument.literal),names:[{name:'?'}],type:true})
    if(ts.isCallExpression(node)){
      const first=literal(node.arguments[0]),callee=node.expression
      if(callee.kind===ts.SyntaxKind.ImportKeyword){
        if(first)imports.push({kind:'dynamic',to:first,names:[{name:'?'}],type:false,...(development(node)&&{dev:true})})
      }else if(ts.isPropertyAccessExpression(callee)&&says(callee,'import.meta.glob')){
        const a=node.arguments[0],all=a&&ts.isArrayLiteralExpression(a)?a.elements.map(literal):[first]
        for(const to of all)if(to)imports.push({kind:'glob',to,names:[{name:'?'}],type:false})
      }
    }
    if(ts.isNewExpression(node)&&ts.isIdentifier(node.expression)){
      const what=node.expression.text,a=node.arguments?.[0]
      if(what==='URL'&&literal(a)!==undefined&&node.arguments[1]&&says(node.arguments[1],'import.meta.url')){
        const worker=ts.isNewExpression(node.parent)&&/Worker$/.test(node.parent.expression.getText())
        imports.push({kind:worker?'worker':'url',to:literal(a),names:[],type:false})
      }
    }
    if(ts.isStringLiteralLike(node)||ts.isTemplateHead(node)||ts.isTemplateMiddleOrTemplateTail(node))strings.push(node.text)
    if(ts.isIdentifier(node)){
      seen.set(node.text,(seen.get(node.text)??0)+1)
      if(isReference(node)){
        const home=declared(node)
        if(!home&&GLOBALS.includes(node.text)&&!isType(node))globals[node.text]=(globals[node.text]??0)+1
        if(home===source&&!isType(node))used.set(node.text,(used.get(node.text)??0)+1)
      }else if(ts.isPropertyAccessExpression(node.parent)&&['window','globalThis'].includes(node.parent.expression.getText())&&GLOBALS.includes(node.text))
        globals[node.text]=(globals[node.text]??0)+1
    }
    if(ts.isExportAssignment(node))exports.push({name:'default',kind:'value',...span(node)})
    const marks=ts.canHaveModifiers(node)?ts.getModifiers(node):undefined
    if(marks?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)&&ts.isSourceFile(node.parent)){
      const standard=marks.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword)
      if(ts.isVariableStatement(node))for(const d of node.declarationList.declarations){
        const size=node.declarationList.declarations.length===1?span(node):span(d)
        for(const name of bound(d.name))exports.push({name:name.text,kind:'value',...size})
      }else exports.push({name:standard?'default':node.name.text,kind:ts.isInterfaceDeclaration(node)||ts.isTypeAliasDeclaration(node)?'type':'value',...span(node),...(standard&&node.name&&{of:node.name.text})})
    }
    ts.forEachChild(node,visit)
  }
  visit(source)
  for(const i of imports)if(i.kind==='static'&&!i.type&&!i.bare){
    // Vite drops an import that a TypeScript file uses only as a type.
    if(i.reexport)i.type=i.names.length>0&&i.names.every(n=>n.type)
    else if(i.names.length)i.type=i.names.every(n=>n.type||(erasable&&!used.has(n.local)&&!exports.some(e=>!e.from&&e.of===n.local)))
  }
  for(const e of exports)e.inside=e.from?false:(seen.get(e.of??e.name)??0)>1
  // Names the code itself uses. A word in a comment or a title is not a use, a page script in a string is.
  const spoken=strings.flatMap(s=>/^[\w$]+$/.test(s)?[s]:/import|=>/.test(s)?[...words(s)]:[])
  return {imports,exports,strings,globals:byKey(globals),
    names:new Set([...seen.keys(),...spoken]),words:words(text),meta:sorted([...(text.includes('import.meta.env')?['env']:[]),...(text.includes('import.meta.url')?['url']:[])])}
}

function globTest(pattern){
  let out=''
  for(let i=0;i<pattern.length;i++){
    const c=pattern[i]
    if(c==='*'&&pattern[i+1]==='*'){out+='.*';i++;if(pattern[i+1]==='/')i++}
    else if(c==='*')out+='[^/]*'
    else if(c==='{')out+='(?:'
    else if(c==='}')out+=')'
    else if(c===',')out+='|'
    else out+=c.replace(/[.+?^$()|[\]\\]/,'\\$&')
  }
  return new RegExp('^'+out+'$')
}

/** Groups of files that reach each other, each with one short ring as proof. */
export function cycles(graph){
  const index=new Map(),low=new Map(),stack=[],on=new Set(),groups=[]
  const connect=v=>{
    index.set(v,index.size);low.set(v,index.get(v));stack.push(v);on.add(v)
    for(const w of graph.get(v)??[]){
      if(!index.has(w)){connect(w);low.set(v,Math.min(low.get(v),low.get(w)))}
      else if(on.has(w))low.set(v,Math.min(low.get(v),index.get(w)))
    }
    if(low.get(v)!==index.get(v))return
    const group=[]
    let w
    do{w=stack.pop();on.delete(w);group.push(w)}while(w!==v)
    if(group.length>1||(graph.get(v)??[]).includes(v))groups.push(group.sort())
  }
  for(const v of [...graph.keys()].sort())if(!index.has(v))connect(v)
  return groups.sort((a,b)=>a[0]<b[0]?-1:1).map(files=>{
    const inside=new Set(files)
    let ring
    for(const start of files){
      const from=new Map([[start,null]]),queue=[start]
      search:for(const v of queue)for(const w of [...(graph.get(v)??[])].sort()){
        if(!inside.has(w))continue
        if(w===start){
          const path=[]
          for(let p=v;p!==null;p=from.get(p))path.unshift(p)
          if(!ring||path.length<ring.length)ring=path
          break search
        }
        if(!from.has(w)){from.set(w,v);queue.push(w)}
      }
    }
    return {files,ring:[...ring,ring[0]]}
  })
}

export function mapProject(root){
  root=resolve(root)
  const code=['src','content','tools','tests'].flatMap(d=>walk(root,d))
  // Evidence scripts and pictures of old tasks. Tests import some of them.
  const evidence=walk(root,'tasks/evidence').filter(f=>CODE.test(f)||TEXT.test(f))
  const assets=[...walk(root,'public'),...walk(root,'assets')]
  const top=['index.html','package.json','vite.config.js','vite.config.ts','tsconfig.json'].filter(f=>existsSync(join(root,f)))
  const everything=new Set([...code,...evidence,...assets,...top])
  const folders=new Set()
  for(const f of everything)for(let d=posix.dirname(f);d!=='.';d=posix.dirname(d))folders.add(d)
  const real=path=>everything.has(path)||(!path.startsWith('..')&&!path.startsWith('node_modules')&&existsSync(join(root,path))&&statSync(join(root,path)).isFile())
  function find(path){
    path=posix.normalize(path)
    if(path.startsWith('..'))return
    for(const end of ['','.ts','.mts','.tsx','.mjs','.js','.d.ts','.json','/index.ts','/index.js'])if(real(path+end))return path+end
  }
  const relative=(from,to)=>to.startsWith('/')?to.slice(1):posix.join(posix.dirname(from),to)
  const parsed=new Map(),files={},edges=[]
  for(const path of [...code,...evidence,...top]){
    const text=readFileSync(join(root,path)),lines=text.toString().split('\n').length-(text.at(-1)===10?1:0)
    const binary=!CODE.test(path)&&!TEXT.test(path)&&!/\.(json|md|txt|in|bvh|vtt)$/.test(path)
    files[path]={role:role(path),bytes:text.length,lines:binary?0:lines}
    if(CODE.test(path))parsed.set(path,readCode(path,text.toString()))
    else if(TEXT.test(path)||path==='package.json'||(path.endsWith('.json')&&text.length<2e5)){
      const body=text.toString()
      parsed.set(path,{imports:[],exports:[],globals:{},meta:[],names:words(body),words:words(body),
        // A Python script names the file next to it without quotes.
        strings:[...(path.endsWith('.py')?[...body.matchAll(/^\s*(?:from|import)\s+([\w.]+)/gm)].map(m=>'./'+m[1].replaceAll('.','/')+'.py'):[]),
          ...body.matchAll(/["'`]([^"'`\n]{2,400})["'`]|url\(([^)"']+)\)/g)].map(m=>typeof m==='string'?m:m[1]??m[2])})
    }
  }
  const add=(from,to,kind,type=false,dev=false)=>edges.push({from,to,kind,...(type&&{type}),...(dev&&{dev})})
  const missing=[]
  for(const [path,p] of parsed){
    const packages={}
    for(const i of p.imports){
      const [bare,query]=i.to.split('?')
      if(i.kind==='glob'){
        const match=globTest(posix.normalize(relative(path,i.to)))
        i.files=[...everything].filter(f=>match.test(f))
        for(const f of i.files)add(path,f,'glob')
      }else if(/^[./]/.test(bare)||i.kind==='url'||i.kind==='worker'){
        i.file=find(relative(path,bare))
        if(i.file)add(path,i.file,i.reexport?'reexport':query?'asset':i.kind,i.type,i.dev)
        else if(i.kind!=='url'||/\.\w+$/.test(bare))missing.push({from:path,to:i.to})
      }else{
        const at=packages[bare]??={kinds:[],names:[],types:[]}
        at.kinds.push(i.kind)
        for(const n of i.names)(i.type||n.type?at.types:at.names).push(n.name)
      }
    }
    const row=files[path]
    if(Object.keys(packages).length)row.packages=byKey(Object.fromEntries(Object.entries(packages).map(([k,v])=>[k,{kinds:sorted(v.kinds),names:sorted(v.names),types:sorted(v.types)}])))
    const three=Object.entries(packages).filter(([k])=>/^three($|\/)/.test(k))
    if(three.length)row.three=three.some(([,v])=>v.names.length)?'values':'types'
    if(Object.keys(p.globals).length)row.globals=p.globals
    if(p.meta.length)row.importMeta=p.meta

    // Paths in text. '/src/'+name+'.ts' counts as every file the pieces can spell.
    // A test may import one name from a file and load the rest by path, so a named import does not hide a mention.
    const known=new Set(edges.filter(e=>e.from===path&&!(e.kind==='static'&&CODE.test(e.to))&&e.kind!=='reexport').map(e=>e.to)),bases=new Set(['',posix.dirname(path)+'/'])
    if(role(path)==='src')bases.add('public/')
    const built=new Set()
    for(const s of p.strings){
      const start=s.replace(/^\/|^\.\//,'')
      if(/\/$/.test(start)&&folders.has(posix.normalize(start).replace(/\/$/,'')))built.add(posix.normalize(start))
      if(role(path)==='src'&&/\/$/.test(start)&&folders.has('public/'+start.replace(/\/$/,'')))for(const f of assets)if(f.startsWith('public/'+start)&&!known.has(f)){known.add(f);add(path,f,'folder')}
    }
    // A folder that a pattern already covers names the files of that pattern, no others.
    const covered=p.imports.filter(i=>i.kind==='glob').map(i=>posix.normalize(relative(path,i.to)).split(/[*{]/)[0])
    const mention=(to,kind)=>{if(to!==path&&!(kind==='folder'&&covered.some(c=>to.startsWith(c)))&&!known.has(to)){known.add(to);add(path,to,kind)}}
    for(const s of p.strings){
      if(/[*{]/.test(s)&&!/\s/.test(s))continue // A file pattern, followed above.
      for(const piece of s.match(/[\w@./-]*[\w@-](?:\.\w+)?/g)??[]){
        const clean=piece.replace(/^\/+/,'')
        for(const base of bases){
          const to=posix.normalize(base+clean)
          if(everything.has(to))mention(to,'text')
          else if(clean.includes('/')&&/^(assets|public)\//.test(to)&&folders.has(to.replace(/\/$/,'')))for(const f of assets)if(f.startsWith(to.replace(/\/$/,'')+'/'))mention(f,'folder')
        }
        if(CODE.test(path)&&role(path)!=='src')for(const base of built){
          const to=find(base+clean)
          if(to&&to!==path&&everything.has(to))mention(to,'built')
        }
      }
    }
  }
  // A declaration file lives as long as the file it describes.
  for(const f of code){
    const m=/^(.*)\.d\.(m?)ts$/.exec(f)
    if(m)for(const real of [m[1]+'.'+m[2]+'js',m[1]+'.mjs',m[1]+'.js'])if(everything.has(real))add(real,f,'declares',true)
  }
  const out=new Map()
  for(const e of edges){if(!out.has(e.from))out.set(e.from,[]);out.get(e.from).push(e)}
  for(const [path,list] of out)files[path].uses=list.map(({from,...e})=>e).sort((a,b)=>a.to+a.kind<b.to+b.kind?-1:1)
    .filter((e,i,all)=>!i||JSON.stringify(e)!==JSON.stringify(all[i-1]))

  const graph=keep=>{
    const g=new Map(code.filter(f=>CODE.test(f)).map(f=>[f,[]]))
    for(const e of edges)if(g.has(e.from)&&g.has(e.to)&&keep(e)&&!g.get(e.from).includes(e.to))g.get(e.from).push(e.to)
    return g
  }
  const loads=new Set(['static','reexport'])
  const value=cycles(graph(e=>loads.has(e.kind)&&!e.type))
  const later=cycles(graph(e=>(loads.has(e.kind)||e.kind==='dynamic')&&!e.type))
  const typed=cycles(graph(e=>loads.has(e.kind)))
  const known=new Set(value.map(c=>c.files.join()))
  const others=list=>list.filter(c=>!known.has(c.files.join()))

  const start=[everything.has('index.html')?'index.html':'src/main.ts']
  if(!(out.get('index.html')??[]).some(e=>e.to==='src/main.ts')&&everything.has('src/main.ts'))start.push('src/main.ts')
  function reach(keep){
    const seen=new Set(start),queue=[...start]
    for(const f of queue)for(const e of out.get(f)??[])if(keep(e)&&!seen.has(e.to)){seen.add(e.to);queue.push(e.to)}
    return seen
  }
  const all=reach(e=>e.kind!=='text'||e.from==='index.html'||!CODE.test(e.to)),runs=reach(e=>!e.type&&!e.dev&&(e.kind!=='text'||e.from==='index.html'||!CODE.test(e.to))),dev=reach(e=>!e.type&&(e.kind!=='text'||e.from==='index.html'||!CODE.test(e.to)))
  const incoming=new Map()
  for(const e of edges){if(!incoming.has(e.to))incoming.set(e.to,[]);incoming.get(e.to).push(e)}
  const users=path=>{
    const by={}
    for(const e of incoming.get(path)??[])(by[role(e.from)]??=[]).push(e.from)
    return byKey(Object.fromEntries(Object.entries(by).map(([k,v])=>[k,sorted(v)])))
  }
  const row=f=>({path:f,lines:files[f].lines,bytes:files[f].bytes,users:users(f)})
  const src=code.filter(f=>f.startsWith('src/')&&!f.endsWith('.md'))

  // Which files see an export. A named import is exact. A module loaded by path hands
  // over everything, so there every name written in that file, or in a file that
  // imports that helper, counts as a use. This errs towards calling an export used.
  const uses=new Map(),mark=(file,name,by)=>{
    const key=file+'#'+name
    if(!uses.has(key))uses.set(key,new Set())
    if(uses.get(key).has(by))return
    uses.get(key).add(by)
    const e=parsed.get(file)?.exports.find(e=>e.name===name)
    if(e?.from){const to=find(relative(file,e.from));if(to)mark(to,e.of,by)}
    else if(!e)for(const star of parsed.get(file)?.exports.filter(e=>e.name==='*')??[]){const to=find(relative(file,star.from));if(to)mark(to,name,by)}
  }
  const names=file=>{
    const seen=new Set(),list=[]
    const visit=f=>{
      if(!f||seen.has(f))return
      seen.add(f)
      for(const e of parsed.get(f)?.exports??[])if(e.name==='*')visit(find(relative(f,e.from)));else list.push(e.name)
    }
    visit(file)
    return list
  }
  const helpers=new Map()
  for(const e of edges)if(CODE.test(e.to)&&role(e.to)!=='src'&&loads.has(e.kind)){
    if(!helpers.has(e.to))helpers.set(e.to,[])
    helpers.get(e.to).push(e.from)
  }
  const whole=(file,by)=>{
    const seen=new Set([by]),queue=[by],list=names(file)
    for(const f of queue){
      for(const n of list)if(parsed.get(f)?.names.has(n))mark(file,n,f)
      for(const g of role(f)==='src'?[]:helpers.get(f)??[])if(!seen.has(g)){seen.add(g);queue.push(g)}
    }
  }
  for(const [path,p] of parsed){
    for(const i of p.imports){
      if(!i.file||!CODE.test(i.file)||i.reexport)continue
      if(i.names.some(n=>n.name==='*'||n.name==='?'))whole(i.file,path)
      else for(const n of i.names)mark(i.file,n.name,path)
    }
    for(const e of out.get(path)??[])if(CODE.test(e.to)&&(e.kind==='text'||e.kind==='built'))whole(e.to,path)
  }
  const spread=new Map()
  for(const [path,p] of parsed)for(const w of p.words)spread.set(w,(spread.get(w)??0)+1)
  const helped=new Set()
  for(const e of edges)if(role(e.from)==='tests'&&role(e.to)==='evidence')helped.add(e.to)
  for(const f of helped)for(const e of out.get(f)??[])if(role(e.to)==='evidence')helped.add(e.to)
  const unused=[],testOnly=[],evidenceOnly=[]
  for(const [path,p] of parsed){
    if(role(path)!=='src'&&role(path)!=='tools')continue
    for(const e of p.exports){
      if(e.name==='*')continue
      const by=[...(uses.get(path+'#'+e.name)??[])].filter(f=>f!==path).sort()
      const kind=f=>role(f)==='tests'||helped.has(f)?'tests':role(f)
      const kinds=new Set(by.map(kind))
      const item={path,name:e.name,kind:e.kind,line:e.line,lines:e.lines,bytes:e.bytes,usedInside:e.inside,reexport:!!e.from,
        // Other files that contain the word. Not zero means: look before removing.
        wordElsewhere:(spread.get(e.name)??1)-1}
      if(!by.length)unused.push(item)
      else if(!kinds.has('src')&&!kinds.has('content')&&!kinds.has('tools')&&!kinds.has('root')){
        if(kinds.has('tests'))testOnly.push({...item,by:by.filter(f=>kind(f)==='tests')})
        else evidenceOnly.push({...item,by})
      }
    }
  }
  const order=(a,b)=>a.path===b.path?a.line-b.line||(a.name<b.name?-1:1):a.path<b.path?-1:1

  const docs=[...top,...['README.md','AGENTS.md','TASK.md','GAME_DESIGN_PLAN.md'].filter(f=>existsSync(join(root,f))),...walk(root,'tasks'),...assets,...code].filter(f=>f.endsWith('.md'))
  const prose=docs.map(f=>[f,readFileSync(join(root,f),'utf8')])
  const written=path=>prose.filter(([,t])=>t.includes(path)).map(([f])=>f).sort()
  const quiet=/(^|\/)(README\.md|SHA256SUMS)$/
  const live=f=>all.has(f)
  const assetRows=assets.filter(f=>!quiet.test(f)).map(f=>({path:f,bytes:statSync(join(root,f)).size,inGame:live(f),users:users(f)}))
  const orphans=assetRows.filter(a=>!Object.keys(a.users).length).map(({path,bytes})=>({path,bytes,docs:written(path)}))
  // public/ is copied to the build whole, asked for or not.
  const offline=assetRows.filter(a=>Object.keys(a.users).length&&!a.inGame)
  const idleTools=code.filter(f=>f.startsWith('tools/')&&/\.(mjs|ts|py|html)$/.test(f)&&!Object.keys(users(f)).length)
    .map(f=>({path:f,lines:files[f].lines,bytes:files[f].bytes,docs:written(f)}))
  const manifest=everything.has('package.json')?JSON.parse(readFileSync(join(root,'package.json'),'utf8')):{}
  const asked=new Set([...parsed.values()].flatMap(p=>p.imports.filter(i=>!/^[./]/.test(i.to)).map(i=>i.to.split('/').slice(0,i.to[0]==='@'?2:1).join('/'))))
  const scripts=JSON.stringify(manifest.scripts??{})
  const packages=Object.keys({...manifest.dependencies,...manifest.devDependencies}).sort()
    .map(name=>({name,imported:asked.has(name),types:name.startsWith('@types/'),inScripts:scripts.includes({typescript:'tsc'}[name]??name)}))

  const total=(name)=>{
    const list=code.filter(f=>f.startsWith(name+'/'))
    return {files:list.length,code:list.filter(f=>CODE.test(f)||f.endsWith('.py')).length,
      lines:list.filter(f=>CODE.test(f)||f.endsWith('.py')).reduce((s,f)=>s+files[f].lines,0),bytes:list.reduce((s,f)=>s+files[f].bytes,0)}
  }
  return {
    version:1,entry:start,
    totals:Object.fromEntries(['src','content','tools','tests'].map(n=>[n,total(n)])),
    cycles:{value,withDynamicImports:others(later),withTypes:others(typed)},
    unreachable:src.filter(f=>!all.has(f)).sort().map(row),
    developmentOnly:src.filter(f=>dev.has(f)&&!runs.has(f)).sort().map(row),
    typesOnly:src.filter(f=>all.has(f)&&!dev.has(f)).sort().map(row),
    exports:{unused:unused.sort(order),testOnly:testOnly.sort(order),evidenceOnly:evidenceOnly.sort(order)},
    assets:{unreferenced:orphans.sort((a,b)=>a.path<b.path?-1:1),notInGame:offline.sort((a,b)=>a.path<b.path?-1:1)},
    toolsNobodyCalls:idleTools.sort((a,b)=>a.path<b.path?-1:1),
    packages,missing:missing.sort((a,b)=>a.from+a.to<b.from+b.to?-1:1),
    files:byKey(files),
  }
}

export function summary(map){
  const t=map.totals,size=list=>list.reduce((s,x)=>s+x.bytes,0).toLocaleString('en-US')+' bytes'
  const e=map.exports,row=n=>`${n}: ${t[n].files} files, ${t[n].code} with code, ${t[n].lines} lines`
  return [
    ...Object.keys(t).map(row),
    `Import cycles: ${map.cycles.value.length} between values, ${map.cycles.withDynamicImports.length} more or wider with dynamic imports, ${map.cycles.withTypes.length} with types`,
    ...map.cycles.value.map(c=>`  ${c.files.length} files, for example ${c.ring.join(' > ')}`),
    `Not reachable from the page: ${map.unreachable.length} files, ${size(map.unreachable)}`,
    ...map.unreachable.map(f=>'  '+f.path),
    `Only in development: ${map.developmentOnly.length} files. Only as types: ${map.typesOnly.length} files`,
    `Exports nobody imports: ${e.unused.length}, of these ${e.unused.filter(x=>!x.usedInside&&!x.reexport).length} are not used in their own file either`,
    `Exports only tests import: ${e.testOnly.length}. Only old evidence scripts: ${e.evidenceOnly.length}`,
    `Files in public/ and assets/ that no code names: ${map.assets.unreferenced.length}, ${size(map.assets.unreferenced)}`,
    `Files in public/ and assets/ that only tools or tests name: ${map.assets.notInGame.length}, ${size(map.assets.notInGame)}`,
    `Tools that no code or script calls: ${map.toolsNobodyCalls.length}. Most are run by hand`,
    `Imports that lead to no file: ${map.missing.length}`,
  ].join('\n')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const arg=name=>{const i=process.argv.indexOf(name);return i<0?undefined:process.argv[i+1]}
  const map=mapProject(arg('--root')??'.'),json=JSON.stringify(map,null,1)+'\n',out=arg('--out')
  if(out){mkdirSync(dirname(resolve(out)),{recursive:true});writeFileSync(out,json)}
  process.stdout.write(process.argv.includes('--json')?json:summary(map)+'\n')
}
