// What the page and a worker say to each other. A job has a number that is never used twice.
export type ToWorker={readonly job:number,readonly name:string,readonly input:unknown}|{readonly cancel:number}
export type FromWorker={readonly ready:true}|{readonly job:number,readonly value:unknown}|{readonly job:number,readonly error:{readonly name:string,readonly message:string,readonly stack?:string}}
/** The part of a worker both sides need, so that tests can use a thread of Node. */
export interface Port {
  post(message:unknown,transfer:readonly Transferable[]):void
  /** One listener for messages. */
  listen(message:(data:unknown)=>void):void
}
