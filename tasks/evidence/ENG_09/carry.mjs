// Soft seams between two motions. When the motion changes, the difference
// between the pose on screen and the new pose is kept and fades to nothing.
// Only the new motion runs, and a change in the middle of a fade works too.
// Plain numbers: seven per joint, three for the place and four for the turn.
export const STEP=7
export const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*t*(t*(6*t-15)+10)}
/** out = a·b, or a·b⁻¹ when back is -1. */
export function times(out,o,a,i,b,j,back=1){
  const ax=a[i],ay=a[i+1],az=a[i+2],aw=a[i+3],bx=b[j]*back,by=b[j+1]*back,bz=b[j+2]*back,bw=b[j+3]
  out[o]=ax*bw+aw*bx+ay*bz-az*by
  out[o+1]=ay*bw+aw*by+az*bx-ax*bz
  out[o+2]=az*bw+aw*bz+ax*by-ay*bx
  out[o+3]=aw*bw-ax*bx-ay*by-az*bz
}
/** Share w of the turn at i, the short way round. */
export function part(out,o,q,i,w){
  const s=q[i+3]<0?-1:1,half=Math.acos(Math.min(1,q[i+3]*s)),n=Math.sin(half),k=n>1e-6?Math.sin(half*w)/n*s:w*s
  out[o]=q[i]*k;out[o+1]=q[i+1]*k;out[o+2]=q[i+2]*k;out[o+3]=n>1e-6?Math.cos(half*w):1
}
export function createCarry(joints){
  const shown=new Float64Array(joints*STEP),left=new Float64Array(joints*STEP),q=new Float64Array(4)
  let time=0,length=0,fresh=true
  return {
    shown,
    /** Lay what is left of the old pose over this new one. seconds is given on the frame of a change. */
    over(pose,dt,seconds){
      if(seconds!==undefined&&!fresh){
        time=0;length=seconds
        for(let i=0;i<pose.length;i+=STEP){
          for(let k=0;k<3;k++)left[i+k]=shown[i+k]-pose[i+k]
          times(left,i+3,shown,i+3,pose,i+3,-1)
        }
      }
      fresh=false
      if(time<length){
        // The change itself shows the old pose once more, moved on by one frame.
        time+=dt
        const w=1-ease(time/length)
        if(w>0)for(let i=0;i<pose.length;i+=STEP){
          for(let k=0;k<3;k++)pose[i+k]+=left[i+k]*w
          part(q,0,left,i+3,w)
          times(pose,i+3,q,0,pose,i+3)
        }
      }
      shown.set(pose)
      return pose
    },
    get busy(){return time<length},
    reset(){fresh=true;time=length=0},
  }
}
