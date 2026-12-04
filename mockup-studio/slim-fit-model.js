// Women's SUPER SOFT crew, short sleeve. Source-derived front/back with seam traces;
// dimensions are inches from the supplied S–L chart, independent of Unisex.
const SLIM_FIT_ID='women-slim-fit-crew-short';
const SLIM_FIT_MEASURES=Object.freeze({
 S:{chest:34,length:20,shoulder:14,upperArm:16,armLength:4.5,sleeveOpening:11.5},
 M:{chest:36,length:21,shoulder:15,upperArm:17,armLength:5,sleeveOpening:12.5},
 L:{chest:38,length:22,shoulder:16,upperArm:18,armLength:5.5,sleeveOpening:13.5}
});
const SLIM_FIT_SIZES=Object.freeze(Object.fromEntries(Object.entries(SLIM_FIT_MEASURES).map(([k,v])=>[k,[v.chest,v.length,v.chest/2,+((v.chest/2)*2.54).toFixed(2)]])));
const SLIM_FIT_ASSETS={front:'./slim-fit-l/front.webp?v=1',back:'./slim-fit-l/back.webp?v=1'};
const slimFitImages={};
const isSlimFit=(m=model())=>m?.id===SLIM_FIT_ID;
const slimFitReady=()=>Object.keys(SLIM_FIT_ASSETS).every(v=>slimFitImages[v]?.complete&&slimFitImages[v]?.naturalWidth>0);
const slimFitSize=()=>SLIM_FIT_MEASURES[state.size]||SLIM_FIT_MEASURES.L;
const SLIM_FIT_TRACES={
 front:{cx:246,bodyW:279,top:10,bottom:516,collar:91,
  seam:{left:[[75,60],[85,99],[109,178],[107,219]],right:[[420,61],[405,99],[380,182],[386,219]]},
  outer:{left:[[75,60],[54,80],[40,116],[13,181]],right:[[420,61],[445,92],[457,131],[478,181]]},
  body:[[75,60],[119,44],[161,24],[167,44],[177,61],[195,78],[217,87],[246,91],[274,88],[301,74],[320,54],[336,26],[371,42],[420,61]],
  sides:[[387,221],[377,273],[367,330],[371,359],[390,409],[414,496],[382,506],[326,514],[246,516],[153,513],[103,505],[79,496],[101,410],[121,359],[126,330],[116,270],[107,219]]},
 back:{cx:235,bodyW:276,top:10,bottom:516,collar:40,
  seam:{left:[[63,59],[73,108],[91,171],[98,220]],right:[[404,58],[391,103],[380,173],[375,220]]},
  outer:{left:[[63,59],[40,81],[26,114],[1,181]],right:[[404,58],[433,88],[443,126],[471,181]]},
  body:[[63,59],[103,41],[137,27],[162,30],[197,37],[235,40],[269,37],[303,31],[326,25],[363,42],[404,58]],
  sides:[[373,222],[364,268],[355,328],[360,361],[380,415],[403,496],[365,507],[319,513],[234,516],[140,512],[96,505],[68,496],[89,419],[108,363],[116,325],[108,267],[98,220]]}
};
function slimFitCubic(points,n=20){
 const [a,b,c,d]=points;
 return Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return a.map((v,k)=>u*u*u*v+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k]);});
}
function slimFitMeta(view){
 const r=SLIM_FIT_TRACES[view],sleeves={};
 for(const sign of [-1,1]){
  const k=sign<0?'left':'right',o=r.outer[k],rail=slimFitCubic(r.seam[k]),cuff=sign<0?[rail.at(-1)[0]-40,209]:[rail.at(-1)[0]+40,209];
  // The photo alpha trims this deliberately overscanned outer edge.
  const ext=sign<0?-8:493;
  sleeves[sign]={top:o[0],end:o.at(-1),outer:o,poly:[o[0],[ext,52],[ext,176],cuff,...rail.slice().reverse()]};
 }
 const bodyPoly=[...r.body,...slimFitCubic(r.seam.right).slice(1),...r.sides,...slimFitCubic(r.seam.left).slice(1,-1).reverse()];
 // Outer points overscan at sleeve ends to retain artwork to the photographic seam.
 const outline=[[r.seam.left[0][0],55],[130,24],[164,5],[318,4],[350,24],[r.seam.right[0][0],51],[445,75],[484,182],[443,213],[r.seam.right.at(-1)[0]+2,224],...r.sides.slice(1,16),[r.seam.left.at(-1)[0]-1,221],[43,213],[-5,183],[38,78]];
 return {...r,w:485,h:526,sleeves,bodyPoly,outline};
}
function slimFitGeom(view,center,scale=1,hem=815){
 const m=slimFitMeta(view),s=slimFitSize(),base=SLIM_FIT_MEASURES.L;
 // Retain the L photograph aspect and grade chest and length independently.
 // The artwork transform below calibrates each axis in real centimetres.
 const sx=base.length*2.54*PY*scale/(m.bottom-m.top)*(s.chest/base.chest);
 const sy=s.length*2.54*PY*scale/(m.bottom-m.top),bodyW=m.bodyW*sx;
 return {view,center,scale,m,sx,sy,x:center-m.cx*sx,y:hem-m.bottom*sy,hem,
  topY:hem-(m.bottom-m.top)*sy,collarY:hem-(m.bottom-m.collar)*sy,bodyW};
}
function slimFitSleeveSpec(){const s=slimFitSize();return {w:+(s.upperArm*2.54).toFixed(2),h:+(s.armLength*2.54).toFixed(2),opening:+(s.sleeveOpening*2.54).toFixed(2)};}
function slimFitBodyTransform(g,part){
 const s=slimFitSize(),maxW=s.chest/2*2.54,maxH=s.length*2.54;
 // The photo is graded on two axes; only placement follows those axes.
 // Use one geometric scale for the printed layer and its selection box.
 const px=g.bodyW/maxW,posPy=(g.hem-g.topY)/maxH;
 return {part,ox:g.center,oy:g.topY,ang:0,px,py:px,posPx:px,posPy,poly:g.m.bodyPoly.map(p=>pt(g,...p)),maxW,maxH};
}
function slimFitSleeveTrace(ctx,g,w,h,sign){
 const r=g.m.seam[sign<0?'left':'right'],edge=sign<0?-2:487;
 ctx.save();ctx.scale(w/g.m.w,h/g.m.h);ctx.beginPath();ctx.moveTo(edge,-2);ctx.lineTo(r[0][0],-2);ctx.lineTo(...r[0]);
 ctx.bezierCurveTo(...r[1],...r[2],...r[3]);ctx.lineTo(edge,r[3][1]+8);ctx.closePath();ctx.restore();
}
function slimFitNeckTrace(ctx,g,w,h){
 ctx.save();ctx.scale(w/g.m.w,h/g.m.h);ctx.beginPath();
 if(g.view==='front'){
  // Outer rib follows the lower neckline seam. The small visible rear-facing
  // inner rib is a separate path, sharing this same palette color.
  ctx.moveTo(176,11);ctx.bezierCurveTo(177,40,208,71,247,72);ctx.bezierCurveTo(284,72,314,44,321,12);
  ctx.lineTo(337,25);ctx.bezierCurveTo(333,58,302,91,247,92);ctx.bezierCurveTo(202,92,173,66,160,24);ctx.closePath();
  ctx.moveTo(176,5);ctx.lineTo(321,5);ctx.bezierCurveTo(322,18,319,25,316,29);
  ctx.bezierCurveTo(275,43,215,44,179,27);ctx.bezierCurveTo(175,21,175,16,176,11);ctx.closePath();
 }else{
  ctx.moveTo(161,10);ctx.bezierCurveTo(192,17,269,23,310,10);ctx.lineTo(326,24);
  ctx.bezierCurveTo(291,48,174,45,145,24);ctx.closePath();
 }
 ctx.restore();
}
function slimFitPattern(part){
 const s=slimFitSize(),isSleeve=part==='left'||part==='right',sp=slimFitSleeveSpec();
 const maxW=isSleeve?sp.w:s.chest/2*2.54,maxH=isSleeve?sp.h:s.length*2.54;
 const sc=Math.min(18,620/maxW,630/maxH),ox=800,oy=155,at=(x,y)=>[ox+x*sc,oy+y*sc];
 if(isSleeve){
  const open=sp.opening/2,half=maxW/2,cap=maxH*.62;
  const left=slimFitCubic([[0,0],[-half*.50,0],[-half,cap*.77],[-half,cap]]);
  const profile=[...left,[-open,maxH],[open,maxH],...left.slice().reverse().map(([x,y])=>[-x,y])];
  return {part,ox,oy,ang:0,px:sc,py:sc,poly:profile.map(p=>at(...p)),maxW,maxH,fullH:maxH,neck:0,isPattern:true,isSleeve:true,neckLine:[]};
 }
 const m=slimFitMeta(part),map=([x,y])=>at((x-m.cx)/m.bodyW*maxW,(y-m.top)/(m.bottom-m.top)*maxH);
 return {part,ox,oy,ang:0,px:sc,py:sc,poly:m.bodyPoly.map(map),maxW,maxH,fullH:maxH,neck:0,isPattern:true,isSleeve:false,neckLine:m.body.slice(part==='front'?2:2,part==='front'?12:9).map(map)};
}
async function startSlimFitReferences(){
 try{
  Object.assign(slimFitImages,Object.fromEntries(await Promise.all(Object.entries(SLIM_FIT_ASSETS).map(async ([v,url])=>[v,await imgLoad(url)]))));
  if(isSlimFit())ui();
  if($('modelDialog').open)listModels();
 }catch(e){console.error('Slim Fit reference load failed',e);if(isSlimFit())status('โหลดภาพต้นแบบ Slim Fit ไม่สำเร็จ');}
}
