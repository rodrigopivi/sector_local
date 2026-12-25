// The one thing the packages use that the language itself does not define. Browsers, workers and Node all have it.
declare class TextEncoder { encode(text:string):Uint8Array }
