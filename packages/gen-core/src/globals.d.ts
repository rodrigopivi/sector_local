// What the packages use that the language itself does not define. Browsers, workers and Node all have these.
declare class TextEncoder { encode(text:string):Uint8Array }
interface AbortSignal { readonly aborted:boolean; throwIfAborted():void }
declare class AbortController { readonly signal:AbortSignal; abort(reason?:unknown):void }
declare const console:{error(...data:unknown[]):void}
