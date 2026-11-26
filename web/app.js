
'use strict';
function supportsFlexGap(){let box=document.createElement('div');box.style.cssText='position:absolute;visibility:hidden;display:flex;flex-direction:column;row-gap:1px';box.appendChild(document.createElement('div'));box.appendChild(document.createElement('div'));document.body.appendChild(box);let supported=box.scrollHeight===1;box.parentNode.removeChild(box);return supported}
if(!supportsFlexGap())document.documentElement.classList.add('no-flex-gap');
const $=id=>document.getElementById(id), $$=s=>Array.from(document.querySelectorAll(s)), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, TAU=Math.PI*2;
const cv=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c}, ctx=c=>c.getContext('2d',{willReadFrequently:true});
function hash(x,y=0,z=0){let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(z|0,1442695041)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}function rng(seed){let s=seed|0;return()=>{s=(Math.imul(1664525,s)+1013904223)|0;return(s>>>0)/4294967296}}function noise(x,y,seed){let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(hash(a,b,seed),hash(a+1,b,seed),u),mix(hash(a,b+1,seed),hash(a+1,b+1,seed),u),v)}
// Original, deterministic, high-resolution raster screentones. No manga scans or network assets.
const catalogue=[
['基础网点','dot','细圆网','中圆网','粗圆网','密黑网','稀疏网','菱形网','方形网','反白网','渐变网','斜向网','砂目网','不规则网'],
['手绘排线','hatch','细斜排线','粗斜排线','短笔排线','交叉细线','交叉粗线','纵向排线','弧形排线','松散乱线','三重排线','干笔排线','不规则交叉','木刻排线'],
['氛围纹理','atmos','细砂','粗砂','云状灰','雾气','斑驳阴影','暗角','雨丝','颗粒渐变','灰尘','石墨擦痕'],
['少女漫画','shoujo','四角星','微光星群','玫瑰花','小雏菊','蕾丝网','羽毛','光环','花瓣雨','碎星光'],
['动态效果','motion','集中线','密集集中线','横向速度线','斜向速度线','震动线','放射爆发','竖向速度线','弧形运动线'],
['油墨肌理','ink','细飞墨','粗飞墨','干刷痕','旧印刷','墨水晕染','粗墨斑','缺墨颗粒','墨滴','刷毛纹','擦墨','版画墨纹','泼墨'],
['纸张肌理','paper','漫画杂志纸','粗纤维纸','旧书纸','复印纸','宣纸纤维','印刷颗粒'],
['装饰纹样','pattern','细格纹','大格纹','波点','斜条纹','竖条纹','手绘棋盘','菱形纹','波浪纹','小十字','手绘网格']];
// Preserve original IDs, but only expose visually distinct textures.
const keep={dot:[10,0,7,3,5,8],hatch:[0,2,3,5,6,7,8,9,11],atmos:[0,2,4,5,6,7,9],shoujo:[0,1,2,3,4,5,6,7],motion:[0,2,4,5,7],ink:[0,2,3,4,5,8,11],paper:[0,1,2,3],pattern:[0,2,3,5,6,7,8]};
const textures=catalogue.reduce((all,[category,kind,...names],ci)=>all.concat(names.map((name,i)=>({id:kind+i,category,kind,i,name,seed:1000+ci*113+i*17,single:['motion','shoujo'].includes(kind)||(kind==='dot'&&i===8)||(kind==='atmos'&&[5,7].includes(i))})).filter(t=>keep[kind].includes(t.i)).sort((a,b)=>keep[kind].indexOf(a.i)-keep[kind].indexOf(b.i))),[]);const texMap={};textures.forEach(t=>{texMap[t.id]=t});
const texCache=new Map();
function stroke(g,pts,w,alpha=1){g.strokeStyle=`rgba(0,0,0,${alpha})`;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}
function texture(t){if(texCache.has(t.id))return texCache.get(t.id);const N=512,c=cv(N,N),g=ctx(c),r=rng(t.seed),i=t.i,k=t.kind;g.clearRect(0,0,N,N);const dot=(x,y,rad,a=1)=>{g.fillStyle=`rgba(0,0,0,${a})`;g.beginPath();g.arc(x,y,rad,0,TAU);g.fill()};const line=(x,y,angle,len,w,a)=>{let dx=Math.cos(angle),dy=Math.sin(angle),pts=[];for(let j=0;j<=5;j++){let d=len*j/5;let off=(r()-.5)*w*1.4;pts.push([x+dx*d-dy*off,y+dy*d+dx*off])}stroke(g,pts,w,a)};
 // A tile is a continuous field on a torus; all regular motifs use integer cycles.
 const mod=(a,b)=>((a%b)+b)%b, near=a=>a-Math.round(a);
 const pn=(x,y,n,seed)=>{let u=x/N*n,v=y/N*n,a=Math.floor(u),b=Math.floor(v),f=u-a,h=v-b;f=f*f*(3-2*f);h=h*h*(3-2*h);let H=(i,j)=>hash(mod(i,n),mod(j,n),seed);return mix(mix(H(a,b),H(a+1,b),f),mix(H(a,b+1),H(a+1,b+1),f),h)};
 const raster=fn=>{let im=g.createImageData(N,N),d=im.data;for(let y=0;y<N;y++)for(let x=0;x<N;x++)d[(y*N+x)*4+3]=Math.round(clamp(fn(x+.5,y+.5))*255);g.putImageData(im,0,0)};
 const wrap=fn=>{for(let dy=-N;dy<=N;dy+=N)for(let dx=-N;dx<=N;dx+=N){g.save();g.translate(dx,dy);fn();g.restore()}};
 const edge=(distance,width)=>clamp(width*.5+.5-Math.abs(distance));
 if(k==='dot'){
   // Fine-dot tones are intentionally denser and smaller than V1.9, closer to the earlier sample look.
   // All grids still loop on a torus so seams remain invisible when repeated.
   let cells={0:96,3:54,5:40,7:44,8:44,10:88}[i],step=N/cells;
   raster((x,y)=>{let row=Math.floor(y/step),yy=near(y/step-.5)*step,xx=near(x/step-.5-(row%2)*.5)*step;
    let radius=step*({0:.19,3:.39,5:.27,7:.27,8:.34,10:.12}[i]);
    if(i===0)radius*=.96; // rollback the fine round dots to a more delicate look
    if(i===8)radius*=.10+.90*y/N;
    if(i===10){let col=Math.floor(x/step-(row%2)*.5);let seed=hash(mod(col,cells),mod(row,cells),t.seed);radius*=.55+seed*.72;xx+=(seed-.5)*step*.24;yy+=(hash(mod(col,cells),mod(row,cells),t.seed+1)-.5)*step*.20;}
    let dist=i===5?(Math.abs(xx)+Math.abs(yy))/Math.SQRT2:Math.hypot(xx,yy);
    let ink=clamp(radius+.5-dist);return i===7?1-ink:ink;
   });
 }
else if(k==='hatch'){
 // Periodic line fields: integer cycles across the tile guarantee matching seams.
 // Each continuous line has an unbroken center; grain is confined to the ink edge.
 const fields=[[[44,44,1.35,.96]],[[28,28,2.45,.97]],[],[[37,37,1.15,.94],[37,-37,1.15,.94]],[[26,26,2.35,.96],[26,-26,2.35,.96]],[[48,0,1.35,.96]],[[33,22,1.45,.94]],[],[[30,30,1.0,.88],[30,-30,1.0,.88],[0,39,.95,.82]],[],[[31,31,1.25,.91],[27,-35,1.15,.88]],[[49,30,1.65,.94]]];
 if(fields[i].length){let im=g.createImageData(N,N),d=im.data;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let u=(x+.5)/N,v=(y+.5)/N,ink=0;
   for(let f=0;f<fields[i].length;f++){let [a,b,w,opacity]=fields[i][f],phase=a*u+b*v+.25+f*.17,grad=Math.hypot(a,b)/N;
    if(i===6){phase+=.9*Math.sin(TAU*v);grad=Math.hypot(a,b+.9*TAU*Math.cos(TAU*v))/N}
    if(i===10){phase+=.10*Math.sin(TAU*(2*u-v)+f)+.08*Math.sin(TAU*(u+3*v));w*=1+.12*Math.sin(TAU*(3*u+2*v)+f)}
    if(i===11){phase+=.14*Math.sin(TAU*(u+2*v));w*=1+.22*Math.sin(TAU*(4*u-3*v))}
    let dist=Math.abs(phase-Math.round(phase))/grad,edge=clamp(w*.5+.5-dist),grain=hash(x,y,t.seed+f*17);
    let coverage=edge*opacity*(1-.10*(1-edge)*grain);ink=1-(1-ink)*(1-coverage);
   }d[(y*N+x)*4+3]=Math.round(255*ink);
  }g.putImageData(im,0,0);
 }else{
  // Intentionally broken strokes are drawn across wrapped copies, never clipped at a seam.
  const wrapped=(pts,w,a)=>{for(let oy=-N;oy<=N;oy+=N)for(let ox=-N;ox<=N;ox+=N)stroke(g,pts.map(([x,y])=>[x+ox,y+oy]),w,a)};
  let step=i===7?32:i===9?23:20,n=Math.round(N/step);step=N/n;
  for(let yy=0;yy<n;yy++)for(let xx=0;xx<n;xx++){
   if(i===7&&r()<.37)continue;let x=(xx+.5+(r()-.5)*.66)*step,y=(yy+.5+(r()-.5)*.66)*step,a=-Math.PI/4+(r()-.5)*(i===7?.65:.19),len=i===9?12+r()*29:i===7?10+r()*24:9+r()*15,w=i===9?1.35+r()*1.25:.8+r()*.65,dx=Math.cos(a),dy=Math.sin(a);
   let pts=[[x-dx*len/2,y-dy*len/2],[x,y],[x+dx*len/2,y+dy*len/2]];wrapped(pts,w,.78+r()*.2);
   if(i===9&&r()>.35){let off=w*.65;wrapped([[x-dx*len*.27-dy*off,y-dy*len*.27+dx*off],[x+dx*len*.37-dy*off,y+dy*len*.37+dx*off]],.65,.33+r()*.25)}
  }
 }
}
 else if(k==='atmos'||k==='paper'||k==='ink'){
  raster((x,y)=>{let n=hash(Math.floor(x),Math.floor(y),t.seed),a=pn(x,y,8,t.seed),b=pn(x,y,32,t.seed+3),f=pn(x,y,64,t.seed+9),v=0;
   if(k==='paper'){
    if(i===0)v=Math.max(0,n-.60)*.35*(.5+b);
    if(i===1)v=Math.max(0,n-.67)*.3+Math.max(0,f-.60)*.22;
    if(i===2)v=.035+.16*Math.pow(a,2)+.05*b+Math.max(0,n-.83)*.3;
    if(i===3)v=n>.92?.32:Math.max(0,n-.75)*.07;
   }else if(k==='atmos'){
    if(i===0)v=n>.76?.55:0;
    if(i===2)v=Math.max(0,.75*a+.25*b-.18)*.65;
    if(i===4)v=clamp((a-.40)*3)*(.18+.55*b);
    if(i===5)v=clamp((Math.hypot((x-N/2)/(N/2),(y-N/2)/(N/2))-.30)/.75)*.8;
    if(i===6)v=n>.98?.28:0;
    if(i===7)v=n>(.98-y/N*.44)?.58:0;
    if(i===9)v=Math.max(0,b-.25)*n*.85;
   }else{
    if(i===0)v=n>.97?.6:0;
    if(i===2)v=clamp((b-.38)*2)*clamp((Math.sin(TAU*(x/N*45+y/N*3))+.35)*1.6)*(.35+.5*n);
    if(i===3)v=n>.72?.36:Math.max(0,b-.45)*.27;
    if(i===4)v=Math.pow(a,3)*.9;
    if(i===5)v=clamp((a-.57)*7)*.85;
    if(i===8)v=edge(near(x/N*42+Math.sin(TAU*y/N*5)*.65)*N/42,2.5)*clamp((b-.3)*2)*.76;
    if(i===11)v=clamp((a-.68)*8)*.85;
   }return v;
  });
  if(k==='paper'&&i===1){for(let q=0;q<850;q++){let x=r()*N,y=r()*N,a=r()*TAU,len=2+r()*15,w=.4+r()*.55,o=.08+r()*.15;wrap(()=>stroke(g,[[x,y],[x+Math.cos(a)*len,y+Math.sin(a)*len]],w,o));}}
  if(k==='ink'&&[0,5,11].includes(i)){for(let q=0;q<(i===0?230:75);q++){let x=r()*N,y=r()*N,rad=(r()**3)*(i===0?5:i===11?32:14)+.4,pts=[];for(let a=0;a<16;a++){let ang=a/16*TAU,rr=rad*(.7+r()*.55);pts.push([x+Math.cos(ang)*rr,y+Math.sin(ang)*rr])}let alpha=.45+r()*.55;wrap(()=>{g.fillStyle=`rgba(0,0,0,${alpha})`;g.beginPath();pts.forEach((p,j)=>j?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fill()});}}
  if(k==='atmos'&&i===6){for(let q=0;q<220;q++){let x=r()*N,y=r()*N,len=18+r()*76,w=.7+r()*1.0,a=.35+r()*.4;wrap(()=>stroke(g,[[x,y],[x+Math.cos(-1.25)*len,y+Math.sin(-1.25)*len]],w,a));}}
 }
else if(k==='motion'){
 const center=[256,256],rays=i===5?150:110;
 if(i===0||i===5){for(let q=0;q<rays;q++){let a=(q+r()*.35)/rays*TAU,inner=(i===5?45:85)+r()*55,outer=300+r()*180,w=(i===5?.7:.45)+r()*(i===5?2.2:1.25);stroke(g,[[center[0]+Math.cos(a)*inner,center[1]+Math.sin(a)*inner],[center[0]+Math.cos(a)*outer,center[1]+Math.sin(a)*outer]],w,.55+r()*.4)}}
 else if(i===2){for(let q=0;q<95;q++){let y=r()*N,x=-100+r()*380,len=120+r()*440,w=.45+r()*1.65;stroke(g,[[x,y],[x+len*.64,y+(r()-.5)*1.5],[x+len,y+(r()-.5)*2]],w,.55+r()*.35)}}
 else if(i===4){for(let q=0;q<125;q++){let x=r()*N,y=r()*N,len=18+r()*62,slant=(r()-.5)*22;stroke(g,[[x,y],[x+len*.28,y+slant-4],[x+len*.53,y+slant+5],[x+len,y+slant]],.55+r()*1.3,.5+r()*.4)}}
 else if(i===7){for(let q=0;q<48;q++){let x=-120+r()*N,y=r()*N,len=90+r()*250;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+len*.25,y-30-r()*35,x+len*.65,y-45-r()*40,x+len,y-22-r()*55);g.strokeStyle='rgba(0,0,0,.72)';g.lineWidth=.55+r()*1.5;g.stroke()}}
}
else if(k==='shoujo'){
 const star=(s)=>{g.beginPath();for(let j=0;j<8;j++){let a=j/8*TAU,rr=j%2?s*.16:s;j?g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}g.closePath();g.stroke()};
 if(i===4){g.strokeStyle='#222';g.lineWidth=.75;for(let row=0;row<12;row++)for(let col=0;col<12;col++){let x=(col+.5*(row%2))*N/12,y=row*N/12;g.beginPath();g.arc(x,y,10,0,TAU);g.stroke();for(let a=0;a<6;a++){let ang=a*TAU/6;g.beginPath();g.ellipse(x+Math.cos(ang)*10,y+Math.sin(ang)*10,5,8,ang,0,TAU);g.stroke()}dot(x,y,1.2,.65)}}
 else for(let q=0;q<(i===1?145:i===0?65:i===7?70:35);q++){
  let x=r()*N,y=r()*N,s=7+r()*21,turn=r()*TAU;g.save();g.translate(x,y);g.rotate(turn);g.strokeStyle='#222';g.lineWidth=.6+r()*.55;
  if(i===0||i===1){star(i===1?s*.55:s);if(i===1&&r()>.5)dot(s*.7,s*.5,.7)}
  else if(i===2){for(let a=0;a<7;a++){g.save();g.rotate(a*TAU/7);g.beginPath();g.moveTo(0,-s*.18);g.bezierCurveTo(-s*.56,-s*.25,-s*.52,-s*.98,0,-s);g.bezierCurveTo(s*.45,-s*.85,s*.46,-s*.35,0,-s*.18);g.stroke();g.restore()}g.beginPath();g.arc(0,0,s*.16,0,TAU);g.stroke();g.beginPath();g.arc(0,0,s*.07,0,TAU);g.stroke()}
  else if(i===3){for(let a=0;a<8;a++){g.save();g.rotate(a*TAU/8);g.beginPath();g.ellipse(0,-s*.62,s*.22,s*.48,0,0,TAU);g.stroke();g.restore()}dot(0,0,s*.15,.75)}
  else if(i===5){g.beginPath();g.moveTo(0,s);g.quadraticCurveTo(-s*.08,0,0,-s);g.stroke();for(let a=0;a<10;a++){let yy=-s+a*s*.18,ww=Math.sin((a+1)/11*Math.PI)*s*.55;g.beginPath();g.moveTo(0,yy);g.quadraticCurveTo(-ww*.45,yy-s*.08,-ww,yy-s*.3);g.moveTo(0,yy);g.quadraticCurveTo(ww*.45,yy-s*.08,ww,yy-s*.3);g.stroke()}}
  else if(i===6){g.beginPath();g.arc(0,0,s*.68,0,TAU);g.arc(0,0,s*.82,0,TAU);g.stroke();for(let a=0;a<8;a++){let ang=a*TAU/8;g.beginPath();g.moveTo(Math.cos(ang)*s*.9,Math.sin(ang)*s*.9);g.lineTo(Math.cos(ang)*s*1.1,Math.sin(ang)*s*1.1);g.stroke()}}
  else if(i===7){g.beginPath();g.moveTo(0,-s);g.bezierCurveTo(s*.7,-s*.32,s*.52,s*.55,0,s);g.bezierCurveTo(-s*.55,s*.55,-s*.7,-s*.28,0,-s);g.stroke();g.beginPath();g.moveTo(0,-s*.78);g.quadraticCurveTo(s*.2,0,0,s*.75);g.stroke()}
  g.restore();
 }
}
else if(k==='pattern'){
  raster((x,y)=>{let u=x/N,v=y/N;
   if(i===0){let step=N/20;return Math.max(edge(near(u*20)*step,1.3),edge(near(v*20)*step,1.3));}
   if(i===2){let step=N/16;return clamp(step*.24+.5-Math.hypot(near(u*16-.5)*step,near(v*16-.5)*step));}
   if(i===3)return edge(near((u-v)*24)*N/(24*Math.SQRT2),3.0);
   if(i===5){let a=Math.sin(TAU*u*6),b=Math.sin(TAU*v*6);return clamp(.5+a*b*18);}
   if(i===6){let step=N/16;let xx=Math.abs(near(u*16)*step),yy=Math.abs(near(v*16)*step);return edge((xx+yy-step*.5)/Math.SQRT2,1.5);}
   if(i===7){let phase=v*15+.16*Math.sin(TAU*u*16),grad=Math.hypot(15,.16*TAU*16*Math.cos(TAU*u*16))/N;return edge(near(phase)/grad,1.6);}
   if(i===8){let step=N/16,xx=Math.abs(near(u*16)*step),yy=Math.abs(near(v*16)*step);return Math.max(edge(xx,1.5)*clamp(5.5-yy),edge(yy,1.5)*clamp(5.5-xx));}
   return 0;
  });
 }
 // Keep regular shapes intact; very subtle grain on opaque strokes, no punched-out white pixels.
 let im=g.getImageData(0,0,N,N),d=im.data;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let j=(y*N+x)*4;if(d[j+3]){let n=hash(x,y,t.seed+27);d[j]=d[j+1]=d[j+2]=0;d[j+3]*=(k==='dot'||k==='pattern'||k==='hatch')?(.97+.03*n):(.93+.07*n)}}g.putImageData(im,0,0);texCache.set(t.id,c);return c}
const styles=[{name:'古早少女漫画',p:[50,94,36,30,44,8,15,14,14],kind:'shoujo'},{name:'古早少男漫画',p:[58,91,68,55,44,18,27,22,15],kind:'shonen'},{name:'写实漫画',p:[50,96,54,46,28,71,43,28,22],kind:'seinen'},{name:'黑白恐怖漫画',p:[60,96,75,68,36,83,55,34,25],kind:'horror'},{name:'复古漫画杂志',p:[50,90,58,49,75,17,32,48,42],kind:'print'},{name:'手绘原稿',p:[50,98,48,40,16,57,65,32,15],kind:'draft'}];const paramNames=['线条粗细（50%原线）','细节保留','黑白对比','阴影面积','网点密度','排线密度','手绘笔触','油墨质感','纸张质感'];
let image=new Image(),sourceName='演示原稿',isDemo=true,sourceVersion=0,selected=null,tab='style',mode='idle',category=catalogue[0][0],comparing=false,brushSize=8,history=[],future=[],framePending=false,baseCache=null,previewDims=[1,1],sourceEdit=false,sourcePreview=null,sourcePreviewTimer=null,state;
function initial(){return{style:0,params:[...styles[0].p],paper:true,ratio:'original',color:'black',source:{scale:1,x:.5,y:.5},layers:[]}}state=initial();
function copy(o){return JSON.parse(JSON.stringify(o))}function checkpoint(){history.push({state:copy(state),selected});if(history.length>25)history.shift();future=[];buttons()}function undo(){if(!history.length)return;endSourcePreview();future.push({state:copy(state),selected});let a=history.pop();state=a.state;selected=a.selected;mode='idle';refresh()}function redo(){if(!future.length)return;endSourcePreview();history.push({state:copy(state),selected});let a=future.pop();state=a.state;selected=a.selected;mode='idle';refresh()}function buttons(){$('undo').disabled=!history.length;$('redo').disabled=!future.length;$('fullUndo').disabled=!history.length;$('fullRedo').disabled=!future.length;$('compare').classList.toggle('active',comparing);$('paperToggle').classList.toggle('active',state.paper);$('paperToggle').textContent='纸张肌理：'+(state.paper?'开':'关');$('ratioButton').textContent='比例 '+(state.ratio==='original'?'原图':state.ratio);$('colorBlack').setAttribute('aria-pressed',String(state.color!=='blue'));$('colorBlue').setAttribute('aria-pressed',String(state.color==='blue'))}
function toast(s){$('toast').textContent=s;$('toast').classList.remove('hidden');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.add('hidden'),2300)}
function ratio(){return state.ratio==='original'?(image.naturalWidth/image.naturalHeight||1):state.ratio.split(':').reduce((a,b)=>+a/+b)}function dimensions(max){let r=ratio();return r>=1?[max,Math.max(1,Math.round(max/r))]:[Math.max(1,Math.round(max*r)),max]}
// Use the same fitted image geometry for source rendering and texture scale, including manual zoom.
function sourceGeometry(w,h,img=image){let t=state.source,iw=img.naturalWidth||w,ih=img.naturalHeight||h,f=Math.min(w/iw,h/ih)*t.scale,dw=iw*f,dh=ih*f;return{dw,dh,x:t.x*w-dw/2,y:t.y*h-dh/2}}
function sourceCanvas(w,h,img=image){let c=cv(w,h),g=ctx(c);g.fillStyle='#fff';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';let {dw,dh,x,y}=sourceGeometry(w,h,img);if(img.naturalWidth&&dw&&dh)g.drawImage(img,x,y,dw,dh);return c}
// Repeating paper/ink/screentone motifs track the displayed image's short edge,
// not the export resolution, canvas long edge, or letterboxed empty area.
// Single compositions cover the whole canvas, including corners after rotation.
function textureSize(l,w,h,t=texMap[l.tex]){if(t.single)return Math.max(.01,Math.hypot(w,h)*l.scale/145);let {dw,dh}=sourceGeometry(w,h);return Math.max(.01,Math.min(dw,dh)*.46*l.scale/100*(l.repeat?100/(l.density||100):1))}
function blur(a,w,h,r){r=Math.max(1,r|0);let b=new Float32Array(a.length),o=new Float32Array(a.length),len=2*r+1;for(let y=0;y<h;y++){let s=0,off=y*w;for(let k=-r;k<=r;k++)s+=a[off+clamp(k,0,w-1)];for(let x=0;x<w;x++){b[off+x]=s/len;s+=a[off+Math.min(w-1,x+r+1)]-a[off+Math.max(0,x-r)]}}for(let x=0;x<w;x++){let s=0;for(let k=-r;k<=r;k++)s+=b[clamp(k,0,h-1)*w+x];for(let y=0;y<h;y++){o[y*w+x]=s/len;s+=b[Math.min(h-1,y+r+1)*w+x]-b[Math.max(0,y-r)*w+x]}}return o}
// Paper-era separation: light shoujo ink, forceful shonen blacks, detailed seinen hatching,
// horror chiaroscuro, printed halftone, and a sparse manuscript draft.
const styleProfiles=[
 {contrast:.90,black:-.035,tone:.66,hatch:.35,wash:.60,line:.92,dotStep:1.12,flat:.78,paper:.60,ink:.70},
 {contrast:1.14,black:.015,tone:.80,hatch:1.05,wash:.75,line:1.15,dotStep:1.04,flat:1.08,paper:.75,ink:1.10},
 {contrast:1.03,black:.005,tone:.72,hatch:1.40,wash:.72,line:1.00,dotStep:.82,flat:.90,paper:.85,ink:1.00},
 {contrast:1.26,black:.050,tone:.60,hatch:1.45,wash:.53,line:1.25,dotStep:1.15,flat:1.25,paper:.90,ink:1.25},
 {contrast:1.00,black:.025,tone:1.13,hatch:.70,wash:.83,line:1.02,dotStep:1.18,flat:1.00,paper:1.35,ink:1.45},
 {contrast:.88,black:-.015,tone:.30,hatch:.55,wash:.32,line:1.10,dotStep:.90,flat:.65,paper:.55,ink:.35}
];
// Preserve source ink geometry: tonal separation uses the original pixel, not a broad edge map.
function manga(src,w,h,preset,params,paper){
  const g=ctx(src),im=g.getImageData(0,0,w,h),d=im.data,n=w*h,a=new Float32Array(n),p=params.map(x=>x/100),kind=styles[preset].kind,profile=styleProfiles[preset];
  for(let j=0;j<n;j++){let k=j*4;a[j]=(d[k]*.2126+d[k+1]*.7152+d[k+2]*.0722)/255}
  const scale=Math.max(w,h)/1280, r=Math.max(1,Math.round(scale*(1.1+(1-p[1])*.7))),local=blur(a,w,h,r),wide=blur(local,w,h,Math.max(1,Math.round(scale*2.1))),o=g.createImageData(w,h),out=o.data;
  const step=Math.max(1.1,scale*(5.8-2.4*p[4])*profile.dotStep),hs=Math.max(1.2,scale*(6.5-2.1*p[5])),angle=.70710678;
  const smoothstep=(lo,hi,v)=>{let t=clamp((v-lo)/(hi-lo));return t*t*(3-2*t)};
  const contrast=(.92+p[2]*.55)*profile.contrast,shift=(p[3]-.35)*.23,blackLimit=.17+p[3]*.13+profile.black,weight=(p[0]-.5)*.52;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let j=y*w+x,k=j*4,l=a[j],s=local[j],b=wide[j],dark=1-clamp((mix(l,s,.08+(1-p[1])*.28)-.5)*contrast+.5-shift);
    // Dark-side ridge response only. At 50% line weight the source footprint is unchanged;
    // higher values strengthen existing ink without painting a second contour outside it.
    let ridge=Math.max(0,s-l),detail=Math.max(0,b-l),ridgeInk=smoothstep(.008+(1-p[1])*.022,.125,ridge+detail*.30)*smoothstep(.025,.20,1-l);
    let line=clamp(Math.max(ridgeInk*(.70+p[1]*.30+weight), (1-l)*(.95+weight)*smoothstep(.008,.05,ridge+detail*.25))*profile.line);
    let sourceInk=1-smoothstep(blackLimit*.44,blackLimit+.095,l);
    let penVariation=(hash(Math.floor(x/3),Math.floor(y/3),67)-.5)*p[6]*.42;let lineInk=Math.max(sourceInk,clamp(line*(1-p[6]*.10)+penVariation*line*(1-line)));
    // Fine screentones only in tonal areas, with soft coverage for antialiasing.
    let tone=smoothstep(.10,.77,dark),coverage=clamp(tone*(.22+p[4]*.70)*profile.tone,0,.70),dotR=Math.sqrt(coverage/Math.PI);
    let tx=(x+y)*angle/step,ty=(y-x)*angle/step,dx=tx-Math.floor(tx)-.5,dy=ty-Math.floor(ty)-.5,rad=Math.hypot(dx,dy);
    let dots=clamp((dotR-rad)*step+.5)*smoothstep(.10,.29,dark)*p[4]*1.12;
    if(step<2.6)dots=mix(coverage*p[4],dots,clamp((step-1.1)/1.5));
    let wobble=(hash(Math.floor(x/Math.max(2,12*scale)),Math.floor(y/Math.max(2,9*scale)),55)-.5)*p[6]*.10;
    let dir=(x+y*.83)/hs+wobble,dir2=(x-y*.94)/hs+wobble,strokeW=Math.max(.45,scale*(.64+p[6]*.18));
    let hatch=clamp(.5+strokeW*.5-Math.abs(dir-Math.round(dir))*hs)*smoothstep(.26,.77,dark)*p[5]*.85*profile.hatch;
    let cross=clamp(.5+strokeW*.5-Math.abs(dir2-Math.round(dir2))*hs)*smoothstep(.52,.90,dark)*p[5]*.62*profile.hatch;
    let wash=clamp((dark-.12)*(.18+(1-p[4])*.15)*profile.wash);
    // Keep original black regions solid; avoid random white pinholes in the ink.
    let flat=1-smoothstep(blackLimit*.55,blackLimit+.18,l);
    let tonalInk=1-(1-wash)*(1-dots)*(1-hatch)*(1-cross)*(1-flat*.90*profile.flat);
    let ink=Math.max(lineInk,tonalInk);
    let grain=hash(Math.floor(x/2),Math.floor(y/2),41)-.5,inkTexture=grain*p[7]*.28*profile.ink*ink*(1-ink);
    ink=clamp(ink+inkTexture);
    let papergrain=paper?p[8]*profile.paper*(hash(x,y,93)*.65+.35)*5.5:0;
    let val=clamp(255*(1-ink)-papergrain,0,255);out[k]=out[k+1]=out[k+2]=val;out[k+3]=255;
  }
  let c=cv(w,h);ctx(c).putImageData(o,0,0);return c
}
function base(w,h,cache=true){let key=[sourceVersion,w,h,state.style,...state.params,state.paper,state.ratio,...Object.values(state.source)].join('|');if(cache&&baseCache&&baseCache.key===key)return baseCache.c;let c=manga(sourceCanvas(w,h),w,h,state.style,state.params,state.paper);if(cache)baseCache={key,c};return c}
function drawStrokes(g,strokes,w,h){for(let st of strokes){if(!st.points.length)continue;g.globalCompositeOperation=st.erase?'destination-out':'source-over';g.fillStyle=g.strokeStyle='#000';g.lineWidth=st.size*Math.min(w,h);g.lineCap='round';g.lineJoin='round';let [x,y]=st.points[0];g.beginPath();g.arc(x*w,y*h,g.lineWidth/2,0,TAU);g.fill();g.beginPath();g.moveTo(x*w,y*h);for(let p of st.points.slice(1))g.lineTo(p[0]*w,p[1]*h);g.stroke()}g.globalCompositeOperation='source-over'}
const decorNames={frame:'单格边框',double:'双线边框',dash:'虚线边框',bubble:'对白气泡',thought:'内心独白',caption:'旁白框',sfx:'拟声词',page:'漫画页码',cover:'杂志封面'};
function strokeDashedFrame(g,x,y,w,h,unit){g.lineCap='butt';g.strokeStyle='#fff';g.lineWidth=3*unit;g.setLineDash([5*unit,4*unit]);g.strokeRect(x,y,w,h);g.strokeStyle='#222';g.lineWidth=unit;g.strokeRect(x,y,w,h)}
function drawDecor(g,l,w,h){let u=Math.min(w,h),x=l.x*w,y=l.y*h,s=l.scale/100*u,a=l.angle*Math.PI/180;g.save();g.translate(x,y);g.rotate(a);g.lineWidth=Math.max(1,u*.006);g.strokeStyle='#111';g.fillStyle='#fff';g.lineJoin='round';g.lineCap='round';let k=l.decor;function text(txt,sz,yy=0,weight='bold'){g.fillStyle='#111';g.font=`${weight} ${Math.max(8,sz)}px Arial,"Microsoft YaHei",sans-serif`;g.textAlign='center';g.textBaseline='middle';let lines=(txt||'').split('\n');lines.forEach((v,i)=>g.fillText(v,0,yy+(i-(lines.length-1)/2)*sz*1.15,s*.9))}if(['frame','double','dash'].includes(k)){let ww=w*l.scale/100,hh=h*l.scale/100;if(k!=='dash')g.strokeRect(-ww/2,-hh/2,ww,hh);if(k==='double'){let pad=u*.012;g.lineWidth=Math.max(1,u*.002);g.strokeRect(-ww/2+pad,-hh/2+pad,ww-2*pad,hh-2*pad)}if(k==='dash')strokeDashedFrame(g,-ww/2,-hh/2,ww,hh,Math.max(1,u*.0035))}else if(k==='bubble'||k==='thought'){g.beginPath();if(k==='bubble'){g.ellipse(0,0,s*.52,s*.29,0,0,TAU);g.fill();g.stroke();g.beginPath();g.moveTo(-s*.24,s*.24);g.lineTo(-s*.35,s*.43);g.lineTo(-s*.04,s*.27);g.fill();g.stroke();g.strokeStyle='#fff';g.lineWidth=u*.009;g.beginPath();g.moveTo(-s*.24,s*.24);g.lineTo(-s*.04,s*.27);g.stroke()}else{let points=100;for(let i=0;i<=points;i++){let t=i/points*TAU,r=1+.065*Math.cos(9*t),xx=Math.cos(t)*s*.50*r,yy=Math.sin(t)*s*.30*r;i?g.lineTo(xx,yy):g.moveTo(xx,yy)}g.closePath();g.fill();g.stroke();for(let i=0;i<2;i++){g.beginPath();g.arc(-s*(.26+i*.09),s*(.33+i*.10),s*(.045-i*.013),0,TAU);g.fill();g.stroke()}}text(l.text,s*.13)}else if(k==='caption'){g.fillRect(-s*.5,-s*.16,s,s*.32);g.strokeRect(-s*.5,-s*.16,s,s*.32);text(l.text,s*.115)}else if(k==='sfx'){g.font=`900 italic ${s*.42}px Arial,"Microsoft YaHei",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=s*.055;g.strokeStyle='white';g.strokeText(l.text,0,0,s);g.fillStyle='#111';g.fillText(l.text,0,0,s)}else if(k==='page'){g.fillStyle='#fff';g.fillRect(-s*.5,-s*.12,s,s*.24);text(l.text,s*.11)}else if(k==='cover'){g.fillRect(-s*.5,-s*.2,s,s*.4);g.strokeRect(-s*.5,-s*.2,s,s*.4);g.font=`900 ${s*.23}px Georgia,serif`;g.textBaseline='middle';g.textAlign='center';g.fillStyle='#111';g.fillText(l.text,0,-s*.02,s*.94);g.font=`${s*.05}px Arial`;g.fillText('BLACK & WHITE  /  VOL. 01',0,s*.12,s*.92)}g.restore()}
// Full-field tones are not square decals: their coverage and grain scale are independent.
function isFullField(t){return (t.kind==='dot'&&t.i===8)||(t.kind==='atmos'&&[5,7].includes(t.i))}
let fullFieldGrain=null;
function fieldGrain(){if(fullFieldGrain)return fullFieldGrain;let c=cv(512,512),g=ctx(c),im=g.createImageData(512,512);for(let y=0;y<512;y++)for(let x=0;x<512;x++)im.data[(y*512+x)*4+3]=hash(x,y,771)>.54?148:0;g.putImageData(im,0,0);return fullFieldGrain=c}
function drawFullField(g,l,w,h,t){
 const a=l.angle*Math.PI/180,co=Math.cos(a),si=Math.sin(a),halfY=(Math.abs(si)*w+Math.abs(co)*h)/2;
 const corners=[[0,0],[w,0],[0,h],[w,h]].map(([x,y])=>{x-=l.x*w;y-=l.y*h;return [x*co+y*si,-x*si+y*co]});
 const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
 const {dw,dh}=sourceGeometry(w,h),short=Math.min(dw,dh),unit=Math.max(.01,short*.46*.90/1.18*l.scale/145),grad=y=>clamp((y+halfY)/Math.max(1,halfY*2));
 if(t.kind==='dot'){
  const step=Math.max(1.25,unit/44);g.fillStyle='rgba(0,0,0,.985)';
  for(let row=Math.floor(top/step)-1;row<=Math.ceil(bottom/step)+1;row++){
   const y=(row+.5)*step,r=step*.34*(.10+.90*grad(y)),offset=(row%2+2)%2*.5;
   g.beginPath();for(let col=Math.floor(left/step-offset)-1;col<=Math.ceil(right/step-offset)+1;col++){let x=(col+.5+offset)*step;g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)}g.fill();
  }
 }else if(t.i===7){
  const tile=fieldGrain(),size=Math.max(16,unit);g.save();g.scale(size/512,size/512);g.fillStyle=g.createPattern(tile,'repeat');g.fillRect((left-2)*512/size,(top-2)*512/size,(right-left+4)*512/size,(bottom-top+4)*512/size);g.restore();
  g.globalCompositeOperation='destination-in';let ramp=g.createLinearGradient(0,-halfY,0,halfY);ramp.addColorStop(0,'rgba(0,0,0,.0435)');ramp.addColorStop(1,'rgba(0,0,0,1)');g.fillStyle=ramp;g.fillRect(left-2,top-2,right-left+4,bottom-top+4);g.globalCompositeOperation='source-over';
 }else{
  const radius=Math.max(1,Math.max(w,h)/2*l.scale/145),ramp=g.createRadialGradient(0,0,0,0,0,radius*1.05);for(let i=0;i<=20;i++){let f=i/20,alpha=clamp((f*1.05-.30)/.75)*.8;ramp.addColorStop(f,`rgba(0,0,0,${alpha})`)}g.fillStyle=ramp;g.fillRect(left-2,top-2,right-left+4,bottom-top+4);
 }
}
function renderTexture(l,w,h){let c=cv(w,h),g=ctx(c),t=texMap[l.tex],tile=texture(t),size=textureSize(l,w,h,t);g.save();g.translate(l.x*w,l.y*h);g.rotate(l.angle*Math.PI/180);let span=Math.hypot(w,h)*2;g.globalAlpha=1;if(isFullField(t)){drawFullField(g,l,w,h,t)}else if(l.repeat&&!t.single){let pat=g.createPattern(tile,'repeat');g.scale(size/tile.width,size/tile.height);g.fillStyle=pat;let extent=span*tile.width/size;g.fillRect(-extent,-extent,extent*2,extent*2)}else{g.drawImage(tile,-size/2,-size/2,size,size)}g.restore();if(l.apply==='brush'||l.strokes.length){let m=cv(w,h),mg=ctx(m);if(l.apply!=='brush'){mg.fillStyle='#000';mg.fillRect(0,0,w,h)}drawStrokes(mg,l.strokes,w,h);g.globalCompositeOperation='destination-in';g.drawImage(m,0,0)}g.globalCompositeOperation='source-over';if(l.blend==='screen'){g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over'}return c}
function colorize(c){if(state.color!=='blue')return c;let g=ctx(c),im=g.getImageData(0,0,c.width,c.height),d=im.data;for(let i=0;i<d.length;i+=4){let v=d[i]/255;d[i]=255*v;d[i+1]=47+208*v;d[i+2]=167+88*v}g.putImageData(im,0,0);return c}
function composite(w,h,cache=true,showMask=false){let c=cv(w,h),g=ctx(c);g.drawImage(base(w,h,cache),0,0);for(let l of state.layers){if(!l.visible)continue;g.save();g.globalAlpha=l.opacity/100;if(l.type==='texture'){g.globalCompositeOperation=l.blend==='normal'?'source-over':l.blend;g.drawImage(renderTexture(l,w,h),0,0)}else drawDecor(g,l,w,h);g.restore()}return colorize(c)}
function render(){
 framePending=false;if(!image.naturalWidth)return;
 let [w,h]=dimensions(1280);previewDims=[w,h];$('stage').style.setProperty('--canvas-aspect',w/h);
 let c=$('view');if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 let g=ctx(c);g.clearRect(0,0,w,h);
 if(sourcePreview&&!comparing){
  let old=sourcePreview.source,now=state.source,k=now.scale/old.scale;
  g.fillStyle='#fff';g.fillRect(0,0,w,h);g.save();g.translate(now.x*w,now.y*h);g.scale(k,k);g.translate(-old.x*w,-old.y*h);g.drawImage(sourcePreview.base,0,0);g.restore();g.drawImage(sourcePreview.layers,0,0);colorize(c);
 }else g.drawImage(comparing?sourceCanvas(w,h):composite(w,h,true),0,0);
 $('stageflag').textContent=comparing?'ORIGINAL · 原图':fullOpen()?(fullMode==='paint'?'BRUSH · 局部涂抹':fullMode==='erase'?'ERASER · 局部擦除':current()&&current().type==='decor'?'MOVE · 调整装饰':'PREVIEW · 观察画布'):mode==='move'?'MOVE · 拖动当前元素':`PREVIEW · ${isDemo?'演示原稿':styles[state.style].name}`;
 c.classList.toggle('editing',fullOpen()&&fullMode!=='pan');c.classList.toggle('moving',mode==='move');renderQuickControls(c,w,h);
 c.classList.add('ready');
}
function beginSourcePreview(){
 if(sourcePreview)return;
 let [w,h]=dimensions(1280),layers=cv(w,h),g=ctx(layers);
 for(let l of state.layers){if(!l.visible)continue;g.save();g.globalAlpha=l.opacity/100;if(l.type==='texture'){g.globalCompositeOperation=l.blend==='normal'?'source-over':l.blend;g.drawImage(renderTexture(l,w,h),0,0)}else drawDecor(g,l,w,h);g.restore()}
 sourcePreview={base:base(w,h,true),layers,source:{...state.source}};
}
function endSourcePreview(){clearTimeout(sourcePreviewTimer);sourcePreviewTimer=null;if(sourcePreview){sourcePreview=null;schedule()}}
function deferSourceRender(){clearTimeout(sourcePreviewTimer);sourcePreviewTimer=setTimeout(endSourcePreview,180)}
function schedule(){if(!framePending){framePending=true;requestAnimationFrame(render)}}
function range(parent,name,value,min,max,onInput,suffix=''){let d=document.createElement('div');d.className='range';let lab=document.createElement('label');lab.textContent=name;let i=document.createElement('input');i.type='range';i.min=min;i.max=max;i.value=value;i.setAttribute('aria-label',name);let o=document.createElement('output');o.textContent=value+suffix;let started=false;const start=()=>{if(!started){checkpoint();started=true}};i.addEventListener('pointerdown',start);i.addEventListener('input',()=>{start();o.textContent=i.value+suffix;onInput(+i.value);schedule()});i.addEventListener('change',()=>{started=false;buttons()});i.addEventListener('pointerup',()=>{started=false});i.addEventListener('blur',()=>{started=false});d.append(lab,i,o);parent.append(d);return i}
function createButton(text,fn,active=false){let b=document.createElement('button');b.textContent=text;b.classList.toggle('active',active);b.onclick=fn;return b}function label(parent,txt){let d=document.createElement('div');d.className='label';d.textContent=txt;parent.append(d)}function row(parent){let d=document.createElement('div');d.className='row';parent.append(d);return d}
function presetCards(){let box=$('presets');box.textContent='';styles.forEach((s,i)=>{let b=document.createElement('button');b.className='preset'+(i===state.style?' active':'');b.textContent=s.name;b.setAttribute('aria-pressed',String(i===state.style));b.onclick=()=>{checkpoint();state.style=i;state.params=[...s.p];refresh()};box.append(b)})}
function styleControls(){let box=$('styleControls');box.textContent='';paramNames.forEach((n,i)=>range(box,n,state.params[i],0,100,v=>state.params[i]=v,'%'));$$('.preset').forEach((b,i)=>{b.classList.toggle('active',i===state.style);b.setAttribute('aria-pressed',String(i===state.style))})}
function textureCards(){let cats=$('cats');cats.textContent='';for(let [cat] of catalogue)cats.append(createButton(cat,()=>{category=cat;textureCards()},category===cat));let grid=$('texturegrid');grid.textContent='';for(let t of textures.filter(t=>t.category===category)){let b=document.createElement('button');b.className='texture';b.dataset.tex=t.id;let c=cv(192,128),g=ctx(c);g.fillStyle='#fff';g.fillRect(0,0,192,128);let tc=texture(t);if(isFullField(t)){let layer={tex:t.id,scale:145,density:100,repeat:false,x:.5,y:.5,angle:0,apply:'all',strokes:[],blend:'multiply'};g.drawImage(renderTexture(layer,192,128),0,0)}else if(t.single)g.drawImage(tc,0,0,512,512,32,0,128,128);else{let side=800*.46*.90/1.18;g.save();g.scale(side/tc.width,side/tc.height);g.fillStyle=g.createPattern(tc,'repeat');g.fillRect(0,0,192*tc.width/side,128*tc.height/side);g.restore()}let span=document.createElement('span');span.textContent=t.name;b.append(c,span);b.onclick=()=>addTexture(t);grid.append(b)}syncTextureCards()}
function syncTextureCards(){let active=new Set(state.layers.filter(l=>l.type==='texture').map(l=>l.tex));$$('#texturegrid [data-tex]').forEach(b=>{let on=active.has(b.dataset.tex);b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))})}
const textureOpacity={dot:46,hatch:40,atmos:44,shoujo:52,motion:46,ink:34,paper:42,pattern:30};
function defaultTextureOpacity(t){if(t.kind==='dot'&&t.i===7)return 22;if(t.kind==='dot'&&t.i===3)return 30;if(t.kind==='ink'&&t.i===5)return 24;if(t.kind==='pattern'&&t.i===5)return 20;return textureOpacity[t.kind]}
let uid=0;function addTexture(t){
comparing=false;
let existing=state.layers.find(l=>l.type==='texture'&&texMap[l.tex]&&texMap[l.tex].kind===t.kind);
// Clicking an already applied texture removes it; other categories stay intact.
if(existing&&existing.tex===t.id){
  checkpoint();
  state.layers=state.layers.filter(l=>l.id!==existing.id);
  if(selected===existing.id){selected=null;mode='idle';}
  refresh();toast('已取消纹理');return;
}
checkpoint();
 if(existing){
   if(texMap[existing.tex].single!==t.single){existing.repeat=!t.single;if(t.single)existing.scale=Math.max(145,existing.scale);else{existing.scale=Math.min(existing.scale,90);existing.density=Math.max(existing.density||100,118);}}
   if(existing.opacity===defaultTextureOpacity(texMap[existing.tex]))existing.opacity=defaultTextureOpacity(t);
   existing.tex=t.id;existing.name=t.name;existing.visible=true;selected=existing.id;
 }else{
   let id='L'+Date.now()+ ++uid;
   state.layers.push({id,type:'texture',name:t.name,tex:t.id,visible:true,opacity:defaultTextureOpacity(t),scale:t.single?145:90,density:t.single?100:118,angle:0,x:.5,y:.5,repeat:!t.single,apply:'all',blend:'multiply',strokes:[]});selected=id;
 }
 lastTexture=selected;mode='idle';refresh();if(existing)toast('已替换同类纹理');
}
function addDecor(k){setSourceEdit(false);comparing=false;checkpoint();let id='L'+Date.now()+ ++uid,frame=['frame','double','dash'].includes(k);state.layers.push({id,type:'decor',decor:k,name:decorNames[k],visible:true,opacity:100,scale:frame?93:k==='cover'?86:k==='page'?38:38,angle:0,x:k==='bubble'?.23:k==='thought'?.76:k==='sfx'?.78:.5,y:frame?.5:k==='page'?.94:k==='cover'?.14:k==='caption'?.12:k==='bubble'?.20:k==='thought'?.19:.32,text:{bubble:'…',thought:'…',caption:'某一天。',sfx:'ドン！',page:'— 01 —',cover:'MANGA'}[k]||''});selected=id;mode=frame?'idle':'move';refresh()}
function current(){return state.layers.find(l=>l.id===selected)}function setMode(m){mode=m;comparing=false;buttons();layerControlPanels();schedule()}
function layerList(){syncModeUI()}
function layerControls(box,l,compact=false){box.textContent='';if(!l){if(!compact)box.innerHTML='<div class="muted">选中一个图层后编辑参数。</div>';return}label(box,l.name+' / 参数调整');range(box,'不透明度',l.opacity,0,100,v=>l.opacity=v,'%');range(box,'缩放',l.scale,15,250,v=>l.scale=v,'%');if(l.type==='texture'&&l.repeat)range(box,'纹理密度',l.density||100,35,250,v=>l.density=v,'%');range(box,'旋转角度',l.angle,-180,180,v=>l.angle=v,'°');if(!compact){range(box,'水平位置',Math.round(l.x*100),0,100,v=>l.x=v/100,'%');range(box,'垂直位置',Math.round(l.y*100),0,100,v=>l.y=v/100,'%')}
let r=row(box);r.append(createButton('移动'+(l.type==='texture'?'纹理':'装饰'),()=>setMode(mode==='move'?'idle':'move'),mode==='move'));if(l.type==='texture'){let rr=row(box);if(!texMap[l.tex].single)rr.append(createButton(l.repeat?'重复平铺：开':'重复平铺：关',()=>{checkpoint();l.repeat=!l.repeat;refresh()}));else{let note=document.createElement('span');note.textContent='独立构图 · 不平铺';note.className='muted';rr.append(note);}let select=document.createElement('select');for(let [v,n] of [['multiply','正片叠底'],['normal','正常'],['screen','滤色（白墨）']])select.add(new Option(n,v));select.value=l.blend;select.onchange=()=>{checkpoint();l.blend=select.value;refresh()};rr.append(select);let edit=row(box);edit.append(createButton('局部编辑 ↗',()=>{lastTexture=l.id;selected=l.id;switchTab('mode');openLocal('pan')}));}else if(!['frame','double','dash'].includes(l.decor)){let rr=row(box),i=document.createElement('input');i.type='text';i.maxLength=60;i.value=l.text;i.placeholder='输入漫画文字';let started=false;i.onfocus=()=>{checkpoint();started=true};i.oninput=()=>{if(!started){checkpoint();started=true}l.text=i.value;schedule()};rr.append(i)}if(mode!=='idle')row(box).append(createButton('完成当前操作',()=>setMode('idle')))}
function layerControlPanels(){let l=current();layerControls($('toneControls'),activeTexture(),true);layerControls($('decorControls'),l&&l.type==='decor'?l:null,true);syncModeUI()}
function refresh(){endSourcePreview();buttons();styleControls();layerControlPanels();syncTextureCards();schedule()}
function switchTab(t){if(t!=='decor')setSourceEdit(false);tab=t;$$('.tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));$$('.panel').forEach(p=>p.classList.toggle('hidden',p.id!=='panel-'+t));if(t==='tone'&&!$('texturegrid').children.length)textureCards();if(t==='tone'||t==='mode'){let l=activeTexture();if(l)selected=l.id;mode='idle';layerControlPanels();schedule()}}
$$('.tabs button').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));$$('#decorgrid button').forEach(b=>b.onclick=()=>addDecor(b.dataset.decor));
$('undo').onclick=undo;$('redo').onclick=redo;
let comparePointer=null;
function stopCompare(){if(!comparing)return;comparing=false;comparePointer=null;buttons();schedule()}
$('compare').addEventListener('pointerdown',e=>{if(e.button!==0)return;endSourcePreview();comparePointer=e.pointerId;comparing=true;buttons();schedule()});
window.addEventListener('pointerup',e=>{if(e.pointerId===comparePointer)stopCompare()});
window.addEventListener('pointercancel',e=>{if(e.pointerId===comparePointer)stopCompare()});
window.addEventListener('blur',stopCompare);
$('compare').addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();endSourcePreview();comparing=true;buttons();schedule()}});
$('compare').addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();stopCompare()}});
$('reset').onclick=()=>{if(!confirm('恢复默认风格并清空所有装饰图层？'))return;checkpoint();state=initial();selected=null;mode='idle';comparing=false;refresh()};$('resetStyle').onclick=()=>{checkpoint();state.params=[...styles[state.style].p];refresh()};$('paperToggle').onclick=()=>{endSourcePreview();checkpoint();state.paper=!state.paper;buttons();schedule()};
let colorGesture=null,ignoreColorClick=false;
$('colorOptions').addEventListener('pointerdown',e=>{if(e.button!==0)return;colorGesture={id:e.pointerId,x:e.clientX,y:e.clientY}});
window.addEventListener('pointerup',e=>{if(!colorGesture||e.pointerId!==colorGesture.id)return;let dx=e.clientX-colorGesture.x,dy=e.clientY-colorGesture.y;colorGesture=null;if(Math.abs(dx)<10||Math.abs(dx)<=Math.abs(dy))return;ignoreColorClick=true;setColor(dx>0?'blue':'black');if($('colorOptions').contains(document.activeElement))document.activeElement.blur();setTimeout(()=>{ignoreColorClick=false},0)});
window.addEventListener('pointercancel',e=>{if(colorGesture&&e.pointerId===colorGesture.id)colorGesture=null});
$('colorBlack').onclick=()=>{if(!ignoreColorClick)setColor('black')};$('colorBlue').onclick=()=>{if(!ignoreColorClick)setColor('blue')};
function setColor(color){if(state.color===color)return;endSourcePreview();checkpoint();state.color=color;buttons();schedule()}
function closeRatioMenu(){$('ratioMenu').classList.add('hidden');$('ratioButton').setAttribute('aria-expanded','false')}
$('ratioButton').onclick=()=>{let open=$('ratioMenu').classList.toggle('hidden');$('ratioButton').setAttribute('aria-expanded',String(!open))};
$$('#ratioMenu button').forEach(b=>b.onclick=()=>{closeRatioMenu();if(state.ratio===b.dataset.ratio)return;endSourcePreview();checkpoint();state.ratio=b.dataset.ratio;buttons();schedule()});
document.addEventListener('pointerdown',e=>{if(!$('ratioControl').contains(e.target))closeRatioMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeRatioMenu()});
// Source and decorations use independent transforms; overlays are not part of the exported composite.
function decorBounds(l,w,h){let u=Math.min(w,h),s=l.scale/100*u,k=l.decor;if(['frame','double','dash'].includes(k))return [w*l.scale/200,h*l.scale/200];return [s*.54,s*(['bubble','thought'].includes(k)?.47:k==='caption'?.18:k==='page'?.14:k==='cover'?.22:.30)]}
function renderQuickControls(c,w,h){let fullscreen=fullOpen();if(fullscreen)updateObservation();else{let t=state.source;$('zoomValue').textContent=Math.round(t.scale*100)+'%';$('imageMinus').disabled=t.scale<=.25;$('imagePlus').disabled=t.scale>=4}let l=current(),q=$('decorQuick'),show=!sourceEdit&&!comparing&&l&&l.type==='decor'&&l.visible&&(!fullscreen||fullMode==='pan');q.classList.toggle('hidden',!show);if(!show)return;let [hw,hh]=decorBounds(l,w,h),g=ctx(c),a=l.angle*Math.PI/180,r=c.getBoundingClientRect(),sr=$('stage').getBoundingClientRect(),rx=r.width/w,ry=r.height/h;g.save();g.translate(l.x*w,l.y*h);g.rotate(a);strokeDashedFrame(g,-hw,-hh,hw*2,hh*2,1/rx);g.restore();let dx=Math.abs(hw*Math.cos(a))+Math.abs(hh*Math.sin(a)),dy=Math.abs(hw*Math.sin(a))+Math.abs(hh*Math.cos(a));let left=r.left-sr.left+(l.x*w+dx)*rx-q.offsetWidth,top=r.top-sr.top+(l.y*h-dy)*ry-q.offsetHeight-3;let tools=fullscreen?$('fullTools'):null,tr=tools&&tools.getBoundingClientRect(),sideTools=tr&&tr.width<sr.width-10,maxTop=fullscreen&&!sideTools?tr.top-sr.top-q.offsetHeight-5:sr.height-q.offsetHeight-48,maxLeft=sideTools?tr.left-sr.left-q.offsetWidth-5:sr.width-q.offsetWidth-5;q.style.left=clamp(left,5,Math.max(5,maxLeft))+'px';let minTop=fullscreen?Math.max(44,$('fullscreenToggle').getBoundingClientRect().bottom-sr.top+4):5;q.style.top=clamp(top,minTop,Math.max(minTop,maxTop))+'px';$('decorMinus').disabled=l.scale<=15;$('decorPlus').disabled=l.scale>=250}
function sourceTransform(next){state.source=next;schedule()}
function setSourceScale(z){let old=state.source,k=z/old.scale;sourceTransform({scale:z,x:clamp(.5+(old.x-.5)*k,-1,2),y:clamp(.5+(old.y-.5)*k,-1,2)})}
function zoomSource(factor){let z=clamp(state.source.scale*factor,.25,4);if(z===state.source.scale)return;beginSourcePreview();checkpoint();selected=null;mode='idle';setSourceScale(z);deferSourceRender()}
function zoomDecor(factor){let l=current();if(!l||l.type!=='decor')return;let z=clamp(Math.round(l.scale*factor),15,250);if(z===l.scale)return;checkpoint();l.scale=z;refresh()}
function setSourceEdit(active){sourceEdit=active;if(active){selected=null;mode='idle';layerControlPanels()}$('stage').classList.toggle('source-edit',active);$('sourceEdit').classList.toggle('active',active);$('sourceEdit').setAttribute('aria-pressed',String(active));$('sourceEdit').textContent=active?'完成调整':'移动 / 缩放图片';if(!active)endSourcePreview();schedule()}
$('sourceEdit').onclick=()=>setSourceEdit(!sourceEdit);
$('imageMinus').onclick=()=>fullOpen()?zoomObservation(1/1.25):zoomSource(1/1.15);$('imagePlus').onclick=()=>fullOpen()?zoomObservation(1.25):zoomSource(1.15);$('decorMinus').onclick=()=>zoomDecor(1/1.15);$('decorPlus').onclick=()=>zoomDecor(1.15);$('decorDelete').onclick=()=>{if(current()&&current().type==='decor'){checkpoint();state.layers=state.layers.filter(l=>l.id!==selected);selected=null;mode='idle';refresh()}};
function point(e,limit=true){let r=$('view').getBoundingClientRect(),p=[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];return limit?p.map(v=>clamp(v)):p}
function hitDecor(p){let c=$('view'),w=c.width,h=c.height,r=c.getBoundingClientRect(),pad=7,hit=cv(2*pad+1,2*pad+1),g=ctx(hit);for(let l of [...state.layers].reverse()){if(!l.visible||l.opacity<=0||l.type!=='decor')continue;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,hit.width,hit.height);g.setTransform(r.width/w,0,0,r.height/h,pad-p[0]*r.width,pad-p[1]*r.height);drawDecor(g,l,w,h);let d=g.getImageData(0,0,hit.width,hit.height).data;for(let i=3;i<d.length;i+=4)if(d[i]>25)return l}return null}
let gesture=null,pointers=new Map();const view=$('view');function distance(a,b){let r=view.getBoundingClientRect();return Math.hypot((a[0]-b[0])*r.width,(a[1]-b[1])*r.height)}function mid(a,b){return [(a[0]+b[0])/2,(a[1]+b[1])/2]}
function beginTransform(kind,l,p){return{kind,l,p,old:kind==='source'?Object.assign({},state.source):{x:l.x,y:l.y,scale:l.scale},started:false,pinch:null}}
function rebase(g){g.old=g.kind==='source'?Object.assign({},state.source):{x:g.l.x,y:g.l.y,scale:g.l.scale};let a=[...pointers.values()];g.p=a[0];g.pinch=a.length>=2?{mid:mid(a[0],a[1]),dist:Math.max(1,distance(a[0],a[1]))}:null}
function updateTransform(g,next){if(g.kind==='source')sourceTransform(next);else{Object.assign(g.l,next);schedule()}}
view.addEventListener('pointerdown',e=>{
 if(fullOpen()){fullDown(e);return}if(comparing||e.button>0)return;
 let p=point(e,false);
 if(gesture){if(!['source','decor','layer'].includes(gesture.kind)||pointers.size>=2)return;e.preventDefault();view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,p);rebase(gesture);return}
 let l=current(),hit=sourceEdit?null:hitDecor(p),moveTexture=!sourceEdit&&mode==='move'&&l&&l.type==='texture';
 if(!hit&&!moveTexture&&!sourceEdit){if(l&&l.type==='decor'){selected=null;mode='idle';layerControlPanels();schedule()}return}
 e.preventDefault();view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,p);
 if(hit){selected=hit.id;mode='move';gesture=beginTransform('decor',hit,p);layerControlPanels();schedule()}
 else if(moveTexture)gesture=beginTransform('layer',l,p);
 else{beginSourcePreview();selected=null;mode='idle';gesture=beginTransform('source',null,p);layerControlPanels();schedule()}
});
view.addEventListener('pointermove',e=>{if(fullOpen()){fullMove(e);return}if(!gesture||!pointers.has(e.pointerId))return;let p=point(e,false);pointers.set(e.pointerId,p);let g=gesture;if(g.kind==='stroke'){let q=point(e),prev=g.st.points[g.st.points.length-1];if(Math.hypot(q[0]-prev[0],q[1]-prev[1])>.001)g.st.points.push(q);schedule();return}let next,old=g.old;if(g.pinch&&pointers.size>=2){let a=[...pointers.values()],m=mid(a[0],a[1]),d=distance(a[0],a[1]),z=clamp(old.scale*d/g.pinch.dist,g.kind==='source'?.25:15,g.kind==='source'?4:250),k=z/old.scale;next={scale:g.kind==='source'?z:Math.round(z),x:m[0]+(old.x-g.pinch.mid[0])*k,y:m[1]+(old.y-g.pinch.mid[1])*k}}else{if(!g.started&&distance(p,g.p)<3)return;next=Object.assign({},old,{x:old.x+p[0]-g.p[0],y:old.y+p[1]-g.p[1]})}if(!g.started){checkpoint();g.started=true}next.x=clamp(next.x,g.kind==='source'?-1:0,g.kind==='source'?2:1);next.y=clamp(next.y,g.kind==='source'?-1:0,g.kind==='source'?2:1);updateTransform(g,next)});
function endGesture(e){if(fullOpen()){fullEnd(e);return}if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(!gesture)return;if(pointers.size&&gesture.kind!=='stroke'){rebase(gesture);return}let wasSource=gesture.kind==='source';gesture=null;pointers.clear();if(wasSource)endSourcePreview();layerControlPanels();schedule()}
view.addEventListener('pointerup',endGesture);view.addEventListener('pointercancel',endGesture);view.addEventListener('lostpointercapture',endGesture);view.addEventListener('wheel',e=>{if(comparing||!(e.ctrlKey||e.metaKey))return;e.preventDefault();let f=Math.exp(-e.deltaY*.003);if(fullOpen()){zoomObservation(f,e.clientX,e.clientY);return}if(sourceEdit)zoomSource(f);else if(current()&&current().type==='decor')zoomDecor(f)},{passive:false});

// Full-screen observation never changes the exported source transform.
let lastTexture=null,fullMode='pan',observation={z:1,x:0,y:0},fullPointers=new Map(),fullGesture=null;
function fullOpen(){return $('stage').classList.contains('is-fullscreen')}
function activeTexture(){let l=current();if(l&&l.type==='texture')return l;return state.layers.find(x=>x.id===lastTexture&&x.type==='texture')||[...state.layers].reverse().find(x=>x.type==='texture')||null}
function syncModeUI(){let l=activeTexture(),layers=state.layers.filter(x=>x.type==='texture');if(l)lastTexture=l.id;for(let id of ['modeTarget','fullTarget']){let el=$(id);let values=layers.map(x=>x.id+':'+x.name).join('|');if(el.dataset.key!==values){el.replaceChildren(...(layers.length?layers.map(x=>new Option(x.name,x.id)):[new Option('请先添加纹理','')]));el.dataset.key=values}el.value=(l&&l.id)||'';el.disabled=!layers.length}for(let id of ['modeAll','modePaint','modeErase','fullPaint','fullErase'])$(id).disabled=!l;$('modeAll').classList.toggle('active',!!l&&l.apply==='all'&&!l.strokes.length);$('modePaint').classList.toggle('active',!!l&&l.apply==='brush');$('modeErase').classList.toggle('active',!!l&&l.strokes.some(x=>x.erase));$('modeHint').textContent=!l?'请先在纹理模块选择一款纹理。':l.apply==='brush'?'当前为局部纹理；仅在涂抹区域显示。':l.strokes.length?'当前为全画布纹理，已进行局部调整。':'当前纹理覆盖全画布。';for(let [id,m] of [['fullMove','pan'],['fullPaint','paint'],['fullErase','erase']])$(id).classList.toggle('active',fullMode===m);$('fullBrush').disabled=fullMode==='pan';$('fullUndo').disabled=!history.length;$('fullRedo').disabled=!future.length;}
function selectTexture(id){if(!state.layers.some(l=>l.id===id&&l.type==='texture'))return;selected=lastTexture=id;mode='idle';if(fullOpen())fullMode='pan';layerControlPanels();schedule()}
$('modeTarget').onchange=e=>selectTexture(e.target.value);$('fullTarget').onchange=e=>selectTexture(e.target.value);
function setFullMode(m){let l=activeTexture();if(m!=='pan'&&!l){toast('请先选择纹理');return false}if(l&&m!=='pan'){selected=lastTexture=l.id;/* On first painting, a clean full layer becomes a blank local mask. After erasing, painting restores that mask. */if(m==='paint'&&l.apply==='all'&&!l.strokes.length){checkpoint();l.apply='brush';}}fullMode=m;hideBrush();syncModeUI();schedule();return true}
function openLocal(m){if(!activeTexture()){toast('请先选择纹理');return}setCanvasFullscreen(true);setFullMode(m)}
$('modeAll').onclick=()=>{let l=activeTexture();if(!l)return;if(l.apply!=='all'||l.strokes.length){checkpoint();l.apply='all';l.strokes=[];}refresh()};$('modePaint').onclick=()=>openLocal('paint');$('modeErase').onclick=()=>openLocal('erase');$('fullMove').onclick=()=>setFullMode('pan');$('fullPaint').onclick=()=>setFullMode('paint');$('fullErase').onclick=()=>setFullMode('erase');$('fullBrush').oninput=e=>{brushSize=+e.target.value;$('fullBrushValue').textContent=brushSize+'%'};$('fullUndo').onclick=()=>{undo();if(!activeTexture())fullMode='pan';syncModeUI();schedule()};$('fullRedo').onclick=()=>{redo();syncModeUI();schedule()};$('fullDone').onclick=()=>setCanvasFullscreen(false);
function updateObservation(){let c=$('view');c.style.transform=`translate(${observation.x}px,${observation.y}px) scale(${observation.z})`;$('zoomCaption').textContent='观察';$('zoomValue').textContent=Math.round(observation.z*100)+'%';$('imageMinus').disabled=observation.z<=1;$('imagePlus').disabled=observation.z>=6;}
function limitObservation(){let c=$('view');let mx=c.offsetWidth*(observation.z-1)/2,my=c.offsetHeight*(observation.z-1)/2;observation.x=clamp(observation.x,-mx,mx);observation.y=clamp(observation.y,-my,my)}
function zoomObservation(f,x,y){let c=$('view'),r=c.getBoundingClientRect(),z=clamp(observation.z*f,1,6),k=z/observation.z;let cx=r.left+r.width/2,cy=r.top+r.height/2;observation.x+=(1-k)*(((x==null?cx:x))-cx);observation.y+=(1-k)*(((y==null?cy:y))-cy);observation.z=z;limitObservation();hideBrush();updateObservation()}
function hideBrush(){$('brushCursor').classList.add('hidden')}
function showBrush(e){if(fullMode==='pan'||fullPointers.size>1||!activeTexture()){hideBrush();return}let r=view.getBoundingClientRect(),sr=$('stage').getBoundingClientRect(),d=Math.min(r.width,r.height)*brushSize/100,b=$('brushCursor');b.style.width=b.style.height=d+'px';b.style.left=e.clientX-sr.left+'px';b.style.top=e.clientY-sr.top+'px';b.classList.remove('hidden')}
function screenPoint(e){return [e.clientX,e.clientY]}
function screenMid(){let a=[...fullPointers.values()];return [(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2]}
function screenDist(){let a=[...fullPointers.values()];return Math.max(1,Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]))}
function cancelPending(){let f=fullGesture;if(f&&f.kind==='brush'){if(f.layer.strokes[f.layer.strokes.length-1]===f.stroke)f.layer.strokes.pop();schedule()}}
function fullDown(e){
 if(e.button>0||fullPointers.size>=2)return;e.preventDefault();view.setPointerCapture(e.pointerId);fullPointers.set(e.pointerId,screenPoint(e));
 if(fullPointers.size===2){if(fullGesture&&fullGesture.kind==='decor'){let f=fullGesture,m=screenMid();f.old={x:f.layer.x,y:f.layer.y,scale:f.layer.scale};f.pinch={mid:point({clientX:m[0],clientY:m[1]},false),dist:screenDist()};hideBrush();return}cancelPending();fullGesture={kind:'pinch',mid:screenMid(),dist:screenDist()};hideBrush();return}
 if(fullMode==='pan'){let hit=hitDecor(point(e,false));if(hit){selected=hit.id;mode='move';layerControlPanels();fullGesture={kind:'decor',layer:hit,p:point(e,false),old:{x:hit.x,y:hit.y,scale:hit.scale},started:false,pinch:null};schedule();return}if(current()&&current().type==='decor'){selected=null;mode='idle';layerControlPanels();schedule()}fullGesture={kind:'pan',p:screenPoint(e)};return}
 if(!activeTexture()){fullGesture={kind:'pan',p:screenPoint(e)};return}let l=activeTexture(),st={erase:fullMode==='erase',size:brushSize/100,points:[point(e)]};let before=copy(state);l.strokes.push(st);fullGesture={kind:'brush',layer:l,stroke:st,before,selected};showBrush(e);schedule()
}
function fullMove(e){
 if(!fullPointers.has(e.pointerId)){if(e.pointerType==='mouse')showBrush(e);return}let prev=fullPointers.get(e.pointerId),p=screenPoint(e);fullPointers.set(e.pointerId,p);let f=fullGesture;if(!f)return;
 if(f.kind==='pinch'&&fullPointers.size===2){let m=screenMid(),d=screenDist();observation.x+=m[0]-f.mid[0];observation.y+=m[1]-f.mid[1];updateObservation();zoomObservation(d/f.dist,m[0],m[1]);f.mid=m;f.dist=d}
 else if(f.kind==='pan'){observation.x+=p[0]-prev[0];observation.y+=p[1]-prev[1];limitObservation();updateObservation()}
 else if(f.kind==='decor'){let old=f.old,next;if(f.pinch&&fullPointers.size===2){let m=screenMid(),at=point({clientX:m[0],clientY:m[1]},false),z=clamp(old.scale*screenDist()/f.pinch.dist,15,250),k=z/old.scale;next={scale:Math.round(z),x:at[0]+(old.x-f.pinch.mid[0])*k,y:at[1]+(old.y-f.pinch.mid[1])*k}}else{let at=point(e,false);if(!f.started&&distance(at,f.p)<3)return;next={x:old.x+at[0]-f.p[0],y:old.y+at[1]-f.p[1]}}if(!f.started){checkpoint();f.started=true}next.x=clamp(next.x);next.y=clamp(next.y);Object.assign(f.layer,next);schedule()}
 else if(f.kind==='brush'){let q=point(e),last=f.stroke.points[f.stroke.points.length-1];if(Math.hypot(q[0]-last[0],q[1]-last[1])>.0004)f.stroke.points.push(q);showBrush(e);schedule()}
}
function fullEnd(e){if(!fullPointers.has(e.pointerId))return;fullPointers.delete(e.pointerId);let f=fullGesture;if(f&&f.kind==='brush'){if(e.type==='pointercancel')cancelPending();else{history.push({state:f.before,selected:f.selected});if(history.length>25)history.shift();future=[];buttons();}fullGesture=null;syncModeUI();schedule()}else if(fullPointers.size===1){if(f&&f.kind==='decor'){let p=[...fullPointers.values()][0];f.p=point({clientX:p[0],clientY:p[1]},false);f.old={x:f.layer.x,y:f.layer.y,scale:f.layer.scale};f.pinch=null}else fullGesture={kind:'pan',p:[...fullPointers.values()][0]}}else{fullGesture=null;schedule()}hideBrush()}
view.addEventListener('pointerleave',hideBrush);
function setCanvasFullscreen(active){const stage=$('stage'),button=$('fullscreenToggle');if(active)setSourceEdit(false);if(!active){cancelPending();fullPointers.clear();fullGesture=null;}observation={z:1,x:0,y:0};fullMode='pan';mode='idle';comparing=false;stage.classList.toggle('is-fullscreen',active);document.body.classList.toggle('canvas-fullscreen',active);button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',active?'退出全屏':'全屏画布');button.title=active?'退出全屏':'全屏画布';$('fullTools').classList.toggle('hidden',!active);$('view').style.transform='';$('zoomCaption').textContent=active?'观察':'图片';hideBrush();syncModeUI();schedule();}
$('fullscreenToggle').addEventListener('click',()=>setCanvasFullscreen(!fullOpen()));
window.addEventListener('resize',schedule);
const editor=document.querySelector('.editor');
function preventEditorPinch(e){if(e.touches.length>1)e.preventDefault()}
editor.addEventListener('touchstart',preventEditorPinch,{passive:false});
editor.addEventListener('touchmove',preventEditorPinch,{passive:false});
editor.addEventListener('gesturestart',e=>e.preventDefault());
editor.addEventListener('gesturechange',e=>e.preventDefault());
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('stage').classList.contains('is-fullscreen')){e.preventDefault();setCanvasFullscreen(false);return}if(['INPUT','TEXTAREA','SELECT'].includes((document.activeElement&&document.activeElement.tagName)))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}if(e.key==='Escape'){$('exportdialog').classList.add('hidden');setMode('idle')}});
$('upload').onclick=()=>$('file').click();$('file').onchange=e=>{let file=(e.target.files&&e.target.files[0]);if(!file)return;let url=URL.createObjectURL(file),im=new Image();$('progress').classList.remove('hidden');im.onload=()=>{URL.revokeObjectURL(url);image=im;sourceVersion++;sourceName=file.name;isDemo=false;state=initial();selected=null;mode='idle';history=[];future=[];comparing=false;baseCache=null;lastTexture=null;refresh();$('progress').classList.add('hidden');toast('图片已载入');e.target.value=''};im.onerror=()=>{URL.revokeObjectURL(url);$('progress').classList.add('hidden');toast('无法读取图片，请使用 JPG、PNG 或 WebP');e.target.value=''};im.src=url};
function exportDims(){let v=$('resolution').value,max=v==='original'?Math.min(3000,Math.max(image.naturalWidth,image.naturalHeight)):+v;return dimensions(Math.max(1,max))}
function exportSize(){let [w,h]=exportDims();$('exportSize').textContent=`输出尺寸：${w} × ${h} px · 不包含编辑界面`}
$('export').onclick=()=>{$('exportdialog').classList.remove('hidden');$('exportStatus').textContent='';exportSize()};
$('resolution').onchange=exportSize;
$('cancelExport').onclick=()=>$('exportdialog').classList.add('hidden');
$('confirmExport').onclick=async()=>{let b=$('confirmExport');b.disabled=true;$('exportStatus').textContent='正在生成高清漫画…';await new Promise(r=>setTimeout(r,40));try{let [w,h]=exportDims(),c=composite(w,h,false,false),format=$('format').value,blob=await new Promise(resolve=>c.toBlob(resolve,'image/'+format,.95));if(!blob)throw Error('图片生成失败');let url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='manga-atelier.'+(format==='jpeg'?'jpg':'png');document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);$('exportStatus').textContent='下载已开始'}catch(e){$('exportStatus').textContent='下载失败：'+(e&&e.message?e.message:'请尝试较小尺寸')}finally{b.disabled=false}};
// Default demo image: user-selected Madonna portrait, embedded locally for instant preview.
image.onload=()=>{presetCards();refresh()};image.src='./demo.jpg';
