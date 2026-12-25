/** Plain control: each thing flies, bounces off floor and walls, slides and lies still. A crate can be pushed. Things do not touch each other. */
export function plain({ground,blocks}){
  const list=[],G=9.81,clamp=(v,a)=>Math.max(-a,Math.min(a,v))
  function push(p,r,bounce){ // out of the walls, sideways
    let hit=false
    for(const b of blocks){if(p.y-p.low>=b.top)continue;const x=p.x-b.x,z=p.z-b.z,u=b.c*x-b.s*z,v=b.s*x+b.c*z;if(Math.abs(u)>=b.w+r||Math.abs(v)>=b.d+r)continue
      let a=u-clamp(u,b.w),h=v-clamp(v,b.d),d=Math.hypot(a,h),k;if(d>=r)continue
      if(d){k=(r-d)/d;a/=d;h/=d;k*=d}else if(b.w-Math.abs(u)<b.d-Math.abs(v)){a=Math.sign(u)||1;h=0;k=b.w+r-Math.abs(u)}else{a=0;h=Math.sign(v)||1;k=b.d+r-Math.abs(v)}
      const nx=b.c*a+b.s*h,nz=b.c*h-b.s*a,into=p.vx*nx+p.vz*nz;p.x+=nx*k;p.z+=nz*k;if(into<0){p.vx-=(1+bounce)*into*nx;p.vz-=(1+bounce)*into*nz}hit=true}
    return hit
  }
  return {list,walker:null,
    add(shape,{x,y,z},{x:vx=0,y:vy=0,z:vz=0}={}){const ball=shape.r!==undefined;return list.push({x,y,z,vx,vy,vz,r:ball?shape.r:Math.max(shape.w,shape.d),low:ball?shape.r:shape.h,ball,bounce:ball?.4:.1,still:false})-1},
    step(h){
      const w=this.walker
      for(const p of list){
        if(w&&!p.ball&&Math.abs(w.y-p.y+p.low)<.5){const x=p.x-w.x,z=p.z-w.z,d=Math.hypot(x,z),k=p.r+.32-d;if(k>0&&d){p.x+=x/d*k;p.z+=z/d*k;p.still=false;push(p,p.r,0)}}
        if(p.still)continue
        const n=Math.min(64,Math.max(1,Math.ceil(Math.hypot(p.vx,p.vy,p.vz)*h/(p.r*.8)))),t=h/n
        for(let i=0;i<n;i++){
          const ox=p.x,oz=p.z;p.y+=p.vy*t-G*t*t/2;p.vy-=G*t;p.x+=p.vx*t;p.z+=p.vz*t
          push(p,p.r,p.bounce)
          let g=ground(p);if(g-(p.y-p.low)>Math.max(.03,Math.abs(p.vy)*t+.01)){ // the side of a step
            if(ground({x:p.x,z:oz})<=p.y-p.low){p.z=oz;p.vz*=-p.bounce}else if(ground({x:ox,z:p.z})<=p.y-p.low){p.x=ox;p.vx*=-p.bounce}else{p.x=ox;p.z=oz;p.vx*=-p.bounce;p.vz*=-p.bounce}g=ground(p)}
          if(p.y-p.low<=g){p.y=g+p.low;const v=Math.hypot(p.vx,p.vz),knock=-p.vy;p.vy=knock>.5?knock*p.bounce:0;const slow=p.vy?.35*(1+p.bounce)*knock:5*t,k=v>slow?1-slow/v:0;p.vx*=k;p.vz*=k;if(!p.vy&&!k){p.still=true;break}}
        }
      }
    }}
}
