// Marwin Oversize BETA — independent size table and source-derived drop-shoulder geometry.
const OVERSIZE_ID='oversize-crew-short';
const OVERSIZE_SIZES=Object.freeze({L:[44,28,22,55.88],XL:[46,29,23,58.42],'2XL':[48,30,24,60.96]});
const OVERSIZE_ASSETS={front:'./oversize-l/front.svg?v=20261204b',back:'./oversize-l/back.svg?v=20261204b'};
const oversizeImages={};
const isOversize=(m=model())=>m?.id===OVERSIZE_ID;
const oversizeReady=()=>['front','back'].every(v=>oversizeImages[v]?.complete&&oversizeImages[v]?.naturalWidth>0);
const OVERSIZE_REFERENCE={
 front:{cx:348,bodyW:416,top:12,bottom:760,collar:110,
 outline:[[274,12],[323,24],[370,26],[440,12],[534,70],[564,101],[602,174],[627,232],[677,370],[628,404],[581,427],[549,437],[548,510],[557,640],[568,740],[562,745],[522,752],[408,759],[290,760],[171,754],[136,747],[128,739],[137,630],[150,437],[116,428],[79,412],[11,369],[102,172],[136,110],[158,81]],
 left:[[102,172],[11,369],[79,412],[116,428],[150,437],[157,325],[162,221]],
 right:[[602,174],[677,370],[628,404],[581,427],[549,437],[544,325],[543,221]],
 body:[[102,172],[136,110],[158,81],[248,26],[258,55],[282,82],[315,103],[356,110],[398,102],[432,80],[453,51],[463,27],[534,70],[564,101],[602,174],[543,221],[544,325],[549,437],[568,740],[522,752],[408,759],[290,760],[171,754],[128,739],[150,437],[157,325],[162,221]],
 seam:{left:[[102,172],[130,187],[151,207],[162,221]],right:[[602,174],[573,189],[553,207],[543,221]]}},
 back:{cx:326,bodyW:416,top:12,bottom:758,collar:50,
 outline:[[244,16],[287,24],[327,26],[410,12],[438,34],[513,76],[531,95],[575,173],[620,271],[667,365],[606,408],[527,438],[533,528],[543,595],[548,740],[537,745],[486,753],[344,758],[194,755],[148,751],[102,734],[109,600],[125,431],[86,417],[6,370],[80,175],[113,112],[135,81],[166,60],[228,29]],
 left:[[80,175],[6,370],[86,417],[125,431],[133,325],[140,225]],
 right:[[575,173],[667,365],[606,408],[527,438],[519,325],[516,221]],
 body:[[80,175],[113,112],[135,81],[220,29],[251,42],[285,48],[327,50],[367,45],[416,31],[438,34],[513,76],[531,95],[575,173],[516,221],[519,325],[527,438],[548,740],[486,753],[344,758],[194,755],[102,734],[125,431],[133,325],[140,225]],
 seam:{left:[[80,175],[105,185],[131,210],[140,225]],right:[[575,173],[550,187],[527,208],[516,221]]}}
};
function oversizeMeta(view){
 const r=OVERSIZE_REFERENCE[view];
 return {...r,w:683,h:773,bodyPoly:r.body,sleeves:{'-1':{top:r.left[0],end:r.left[1],outer:r.left.slice(0,2),poly:r.left},'1':{top:r.right[0],end:r.right[1],outer:r.right.slice(0,2),poly:r.right}}};
}
function oversizeGeom(view,center,scale=1,hem=815){
 const m=oversizeMeta(view),s=OVERSIZE_SIZES[state.size]||OVERSIZE_SIZES.L;
 const sy=s[1]*2.54*PY/(m.bottom-m.top)*scale;
 // Preserve the supplied L image aspect, grade width/length independently.
 const sx=sy*(s[2]/22)/(s[1]/28);
 return {view,center,scale,m,sx,sy,x:center-m.cx*sx,y:hem-m.bottom*sy,hem,topY:hem-(m.bottom-m.top)*sy,collarY:hem-(m.bottom-m.collar)*sy,bodyW:m.bodyW*sx};
}
function oversizeSleeveSpec(){
 const s=OVERSIZE_SIZES[state.size]||OVERSIZE_SIZES.L;
 // Sleeve dimensions were not supplied; estimate only, pending real cut pattern.
 return {w:+(38*s[2]/22).toFixed(1),h:+(22*s[1]/28).toFixed(1)};
}
function oversizeBodyTransform(g,part){
 const s=OVERSIZE_SIZES[state.size]||OVERSIZE_SIZES.L,px=g.bodyW/s[3],posPy=(g.hem-g.topY)/(s[1]*2.54);
 // Keep placement calibrated to the photo but draw the artwork with a single
 // base scale. Only the photographed torso gets lateral foreshortening.
 return {part,ox:g.center,oy:g.topY,ang:0,px,py:px,posPx:px,posPy,torsoProjection:oversizeArtworkProjection,poly:g.m.bodyPoly.map(a=>pt(g,...a)),maxW:s[3],maxH:s[1]*2.54};
}
function oversizeArtworkProjection(flatWidth,x,w,h,rotation){
 // Approximate the visible torso as a shallow cylindrical surface. Average
 // the horizontal contraction over the artwork's rotated footprint, keeping
 // the placement anchor and the physical pattern unchanged. Not a 3D mesh.
 const half=flatWidth/2,edgeAngle=.70;
 const horizontal=(Math.abs(w*Math.cos(rotation))+Math.abs(h*Math.sin(rotation)))/2;
 const center=x-h*Math.sin(rotation)/2;
 const lo=Math.max(-half,Math.min(half,center-horizontal));
 const hi=Math.max(-half,Math.min(half,center+horizontal));
 const k=edgeAngle/half;
 return hi-lo>1e-6?(Math.sin(k*hi)-Math.sin(k*lo))/(k*(hi-lo)):Math.cos(k*lo);
}
function oversizeSleeveTrace(ctx,g,w,h,sign){
 const r=OVERSIZE_REFERENCE[g.view],left=sign<0,rail=r.seam[left?'left':'right'],end=r[left?'left':'right'][g.view==='front'?4:3];
 ctx.save();ctx.scale(w/683,h/773);ctx.beginPath();ctx.moveTo(left?-2:685,-2);ctx.lineTo(rail[0][0],-2);ctx.lineTo(...rail[0]);ctx.bezierCurveTo(...rail[1],...rail[2],...rail[3]);ctx.quadraticCurveTo(rail[3][0]+(left?-8:8),330,end[0],end[1]);ctx.lineTo(left?-2:685,end[1]+5);ctx.closePath();ctx.restore();
}
function oversizeNeckTrace(ctx,g,w,h){
 ctx.save();ctx.scale(w/683,h/773);ctx.beginPath();
 if(g.view==='front'){
  ctx.moveTo(274,12);ctx.bezierCurveTo(280,57,311,85,356,86);ctx.bezierCurveTo(403,85,434,55,440,12);
  ctx.lineTo(463,27);ctx.bezierCurveTo(453,71,418,110,356,110);ctx.bezierCurveTo(296,110,258,74,248,26);ctx.closePath();
  // Rear-facing inner rib visible through the front neckline; same neck color.
  ctx.moveTo(274,12);ctx.quadraticCurveTo(355,39,440,12);ctx.bezierCurveTo(437,19,435,25,432,31);ctx.quadraticCurveTo(355,58,282,31);ctx.bezierCurveTo(279,25,276,18,274,12);ctx.closePath();
 }else{
  ctx.moveTo(244,16);ctx.quadraticCurveTo(327,38,410,12);ctx.lineTo(433,30);ctx.quadraticCurveTo(328,68,220,30);ctx.closePath();
 }
 ctx.restore();
}
function oversizeBodyPattern(part){
 const s=OVERSIZE_SIZES[state.size],m=oversizeMeta(part),w=s[3],full=s[1]*2.54,sc=Math.min(18,620/w,630/full),ox=800,oy=155;
 const px=w/m.bodyW,py=full/(m.bottom-m.top),convert=([x,y])=>[ox+(x-m.cx)*px*sc,oy+(y-m.top)*py*sc];
 const body=m.bodyPoly.map(([x,y])=>[m.cx+Math.max(-m.bodyW/2,Math.min(m.bodyW/2,x-m.cx)),y]);
 return {part,ox,oy,ang:0,px:sc,py:sc,poly:body.map(convert),maxW:w,maxH:full,fullH:full,neck:0,isPattern:true,isSleeve:false,neckLine:body.slice(part==='front'?3:3,part==='front'?12:9).map(convert)};
}
async function startOversizeReferences(){
 try{
  const entries=await Promise.all(Object.entries(OVERSIZE_ASSETS).map(async ([v,url])=>[v,await imgLoad(url)]));
  Object.assign(oversizeImages,Object.fromEntries(entries));
  if(isOversize())ui();
  if($('modelDialog').open)listModels();
 }catch(e){console.error('Oversize reference load failed',e);if(isOversize())status('โหลดภาพต้นแบบ Oversize ไม่สำเร็จ');}
}
