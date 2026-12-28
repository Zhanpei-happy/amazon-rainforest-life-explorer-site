// A fixed spatial field gives reversible, growing clearings without flicker.
export function communityField(w=320,h=180){
  let seed=9137;const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
  const noise=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy,u=tx*tx*(3-2*tx),v=ty*ty*(3-2*ty);return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v};
  const seeds=Array.from({length:42},()=>{const x=random(),y=random(),edge=Math.min(x,1-x,y,1-y);return{x,y,sx:.065+random()*.15,sy:.07+random()*.18,start:.025+edge*.48+random()*.12}});
  const values=new Float32Array(w*h);let low=Infinity,high=-Infinity;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/(w-1),v=y/(h-1),wx=u+(noise(u*9,v*9)-.5)*.075,wy=v+(noise(u*8+31,v*8)-.5)*.08;
    let t=Infinity;for(const c of seeds)t=Math.min(t,c.start+Math.hypot((wx-c.x)/c.sx,(wy-c.y)/c.sy)*.24);
    t+=(noise(u*27,v*27)-.5)*.07+(noise(u*61,v*61)-.5)*.025;
    values[y*w+x]=t;low=Math.min(low,t);high=Math.max(high,t);
  }
  for(let i=0;i<values.length;i++)values[i]=.045+(values[i]-low)/(high-low)*.91;
  return values;
}

// Retain connected, slender warm-water channels; exclude broad floodplain lakes.
export function riverMask(rgba,w,h){
  const count=w*h,water=new Uint8Array(count),seen=new Uint8Array(count),alpha=new Uint8ClampedArray(count),queue=new Int32Array(count);
  for(let i=0;i<count;i++){const j=i*4,r=rgba[j],g=rgba[j+1],b=rgba[j+2];water[i]=r>135&&g>130&&r>g*.91&&r<g*1.3&&b<g*.89&&g-b>22?1:0}
  let channels=0,pixels=0;
  for(let start=0;start<count;start++){
    if(!water[start]||seen[start])continue;
    let head=0,tail=1,minX=w,maxX=0,minY=h,maxY=0;queue[0]=start;seen[start]=1;
    while(head<tail){const p=queue[head++],x=p%w,y=(p/w)|0;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      const add=q=>{if(!seen[q]&&water[q]){seen[q]=1;queue[tail++]=q}};
      if(x>0)add(p-1);if(x<w-1)add(p+1);if(y>0)add(p-w);if(y<h-1)add(p+w);
      if(x>0&&y>0)add(p-w-1);if(x<w-1&&y>0)add(p-w+1);if(x>0&&y<h-1)add(p+w-1);if(x<w-1&&y<h-1)add(p+w+1);
    }
    const bw=maxX-minX+1,bh=maxY-minY+1;
    const cx=(minX+maxX)/(2*w),cy=(minY+maxY)/(2*h);
    // The supplied image has one diagonal main channel and its northern tributary.
    const inRiverValley=Math.abs(cy-(.81-.53*cx))<.24||(cx>.58&&cx<.84&&cy<.50);
    if(!inRiverValley||tail<20||Math.max(bw/w,bh/h)<.075||tail/(bw*bh)>.34)continue;
    channels++;pixels+=tail;
    for(let i=0;i<tail;i++){const p=queue[i],x=p%w,y=(p/w)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h)alpha[p+dy*w+dx]=255}}
  }
  return{alpha,channels,pixels};
}
