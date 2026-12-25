// MOD_02 • What the game adds in the sketch: people, places, missions and behaviour written in code.
import type {Json,Kind} from './core.ts'
const text=(v:Json)=>typeof v==='string'&&v.length>0
const words=(v:Json)=>typeof v==='object'&&v!==null&&!Array.isArray(v)&&Object.values(v).length>0&&Object.values(v).every(text)
export const kinds:readonly Kind[]=[
  {kind:'asset',fields:{type:{need:true,say:'model, picture, sound or clip',test:v=>['model','picture','sound','clip'].includes(v as string)},file:{need:true,say:'a file beside the pack',test:v=>text(v)&&!/^[/.]|:/.test(v as string)},
    licence:{need:true,say:'its licence',test:text},credit:{need:true,say:'who made it',test:text}}},
  {kind:'resident',fields:{at:{need:true,say:'a place such as row/2/door',test:text},family:{need:true,say:'a family of bodies',test:text},outfit:{say:'an outfit',test:text},seed:{say:'a whole number',test:v=>Number.isInteger(v)&&(v as number)>=0}},
    refs:r=>[{path:'/at',id:String(r.at),kinds:['row','street'],within:true}]},
  {kind:'dialogue',fields:{lines:{need:true,say:'lines with a speaker and words in each language',test:v=>Array.isArray(v)&&v.length>0&&v.every(l=>typeof l==='object'&&l!==null&&!Array.isArray(l)&&text((l as {speaker:Json}).speaker)&&words((l as {text:Json}).text))}}},
  {kind:'mission',fields:{title:{need:true,say:'a title in each language',test:words},first:{need:true,say:'a stage',test:text},
    /** The name of code in the game, with its settings. */ behaviour:{say:'a behaviour the game knows',test:text},settings:{say:'settings of the behaviour',test:v=>typeof v==='object'},
    stages:{need:true,say:'a list of stages',test:v=>Array.isArray(v)&&v.length>0},reward:{say:'a list of rewards',test:v=>Array.isArray(v)&&v.every(text)}},
    refs:r=>(r.stages as {target?:string}[]).flatMap((s,i)=>s.target===undefined?[]:[{path:`/stages/${i}/target`,id:s.target,kinds:['row','resident','dialogue'],within:true}])},
]
