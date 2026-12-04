/* Adult raglan photographs, December 2026.
 * Source photographs are kept unchanged. All cutlines and separately colored
 * pieces are canvas/SVG geometry. Left/right always means the wearer's hand;
 * artwork pixels and text are never reflected when a pattern is mirrored.
 */
'use strict';
const raglanImages = Object.create(null);
const raglanMetas = new Map();
const raglanThumbs = new Map();
const raglanComposites = new Map();
const isRaglanPhoto = (m = model()) => !!m.raglanPhoto;
const raglanReady = (m = model()) => !!raglanImages[m.raglanPhoto]?.back;
const raglanDefinition = (m = model()) => window.RAGLAN_REFERENCE_GEOMETRY?.styles?.[m.raglanPhoto];

function raglanTranslatePath(path, dx, dy) {
  const p = new Path2D();
  if (path) p.addPath(new Path2D(path), new DOMMatrix([1, 0, 0, 1, dx, dy]));
  return p;
}
function raglanWorldPath(path, g) {
  const p = new Path2D();
  p.addPath(path, new DOMMatrix([g.sx, 0, 0, g.sy, g.x, g.y]));
  return p;
}
function raglanBounds(points) {
  return {
    x: Math.min(...points.map(p => p[0])), y: Math.min(...points.map(p => p[1])),
    right: Math.max(...points.map(p => p[0])), bottom: Math.max(...points.map(p => p[1]))
  };
}
function raglanPathPoints(path, count = 100) {
  if (!path) return [];
  const element = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  element.setAttribute('d', path);
  const length = element.getTotalLength();
  return Array.from({length: count + 1}, (_, i) => {
    const p = element.getPointAtLength(length * i / count); return [p.x, p.y];
  });
}
function raglanPhotoMeta(view, m = model()) {
  const key = m.raglanPhoto + '|' + view;
  if (raglanMetas.has(key)) return raglanMetas.get(key);
  const ref = raglanDefinition(m)?.[view];
  if (!ref) throw new Error('Missing raglan geometry: ' + key);
  const source = ref.sourceRect || {x:0,y:0,width:1254,height:1254};
  // Integer boundaries avoid a second resampling of the supplied photograph.
  const rect = {x:Math.floor(source.x),y:Math.floor(source.y),
    width:Math.ceil(source.x + source.width) - Math.floor(source.x),
    height:Math.ceil(source.y + source.height) - Math.floor(source.y)};
  const shift = ([x,y]) => [x-rect.x,y-rect.y];
  const points = (p, path) => (p?.length ? p : raglanPathPoints(path)).map(shift);
  const path = p => raglanTranslatePath(p, -rect.x, -rect.y);
  const paths = {
    outline:path(ref.outlinePath), body:path(ref.bodyPath),
    collar:ref.collarPath ? path(ref.collarPath) : null,
    neck:ref.neckPath ? path(ref.neckPath) : null,
    placket:ref.placketPath ? path(ref.placketPath) : null,
    sleeves:{}, cuffs:{}
  };
  const sleeves = {};
  for (const sign of [-1,1]) {
    const k = String(sign), rail = (ref.outerRails?.[k] || []).map(shift);
    const poly = points(ref.sleevePoints?.[k],ref.sleevePaths?.[k]);
    paths.sleeves[k] = path(ref.sleevePaths?.[k]);
    paths.cuffs[k] = ref.cuffPaths?.[k] ? path(ref.cuffPaths[k]) : null;
    sleeves[k] = {top:rail[0] || poly[0],end:rail.at(-1) || poly.at(-1),poly,outer:rail};
  }
  const meta = {
    w:rect.width,h:rect.height,cx:ref.cx-rect.x,top:ref.neckTop-rect.y,
    bottom:ref.bottom-rect.y,collar:ref.neckDip-rect.y,bodyW:ref.bodyW,
    outline:points(ref.outlinePoints,ref.outlinePath),
    bodyPoly:points(ref.bodyPoints,ref.bodyPath),sleeves,
    raglan:true,raglanKey:m.raglanPhoto,raglanView:view,raglanPaths:paths,
    sourceRect:rect,reference:ref,
    buttons:(ref.buttons || []).map(b => ({cx:b.cx-rect.x,cy:b.cy-rect.y,r:b.r}))
  };
  raglanMetas.set(key,meta); return meta;
}
function raglanPhotoView(view, m = model()) { return raglanImages[m.raglanPhoto]?.[view]; }

async function startRaglanReferences() {
  const definitions = window.RAGLAN_REFERENCE_GEOMETRY?.styles || {};
  const outcomes = await Promise.allSettled(Object.entries(definitions).map(async ([key,def]) => {
    const raw = await imgLoad(def.src);
    if (raw.naturalWidth !== (def.sourceWidth || 1254) || raw.naturalHeight !== (def.sourceHeight || 1254)) throw new Error('Unexpected raglan photograph dimensions: ' + key);
    const views = {};
    for (const view of ['front','back']) {
      const m = raglanPhotoMeta(view,{raglanPhoto:key}),r = m.sourceRect;
      const c = document.createElement('canvas');c.width = m.w;c.height = m.h;
      c.naturalWidth = c.width;c.naturalHeight = c.height;c.src = 'raglan-photo:' + key + ':' + view;
      const ctx = c.getContext('2d');ctx.save();ctx.clip(m.raglanPaths.outline);
      // The photographic alpha is mostly 252–254. The white underpaint keeps
      // separately recolored pieces opaque without retaining background debris.
      ctx.fillStyle = '#ffffff';ctx.fillRect(0,0,c.width,c.height);
      ctx.drawImage(raw,r.x,r.y,r.width,r.height,0,0,c.width,c.height);ctx.restore();views[view] = c;
    }
    raglanImages[key] = views;
    if (typeof loaded !== 'undefined' && loaded) {
      if (isRaglanPhoto() && model().raglanPhoto === key) ui();
      if ($('modelDialog')?.open) listModels();
    }
    return key;
  }));
  outcomes.forEach((r,i) => { if (r.status === 'rejected') console.warn('Raglan photo unavailable:',Object.keys(definitions)[i],r.reason); });
  if (isRaglanPhoto() && !raglanReady()) status('โหลดต้นแบบไหล่สโลปไม่สำเร็จ กรุณาลองใหม่');
  return outcomes;
}
function raglanGeom(view,center,scale=1,hem=815,referencePreview=false,garment=model(),size=state.size) {
  const m = raglanPhotoMeta(view,garment),s = sizesForStudioModel(garment)[size],L = sizes.L;
  // L is a uniform photograph scale: no arbitrary slimming or widening.
  const base = L[1]*2.54*PY/(m.bottom-m.top)*scale;
  const sy = base*s[1]/L[1];
  // Anchor the new L previews to the source photograph. Grade their X/Y
  // independently using flat chest and body length relative to that same L.
  const longCollar=isLongCollarRaglan(garment), gradedPreview=referencePreview&&longCollar;
  const gradedL=RAGLAN_LONG_COLLAR_DIMS.L;
  const sx = gradedPreview?sy*(s[2]/gradedL[2])*(gradedL[1]/s[1]):longCollar?s[2]*2.54*PX/m.bodyW*scale:base*s[2]/L[2];
  return {view,center,scale,m,sx,sy,x:center-m.cx*sx,y:hem-m.bottom*sy,
    hem,topY:hem-(m.bottom-m.top)*sy,collarY:hem-(m.bottom-m.collar)*sy,bodyW:m.bodyW*sx};
}
function raglanPreviewThumb(m) {
  if (!raglanReady(m)) return garmentSvg(m,false,'loose','#ffffff');
  let uri = raglanThumbs.get(m.raglanPhoto);
  if (!uri) {
    const im = raglanPhotoView('front',m),meta = raglanPhotoMeta('front',m),bounds = raglanBounds(meta.outline);
    const w=bounds.right-bounds.x,h=bounds.bottom-bounds.y,scale=Math.min(186/w,204/h);
    const c=document.createElement('canvas');c.width=192;c.height=210;
    const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(im,bounds.x,bounds.y,w,h,(192-w*scale)/2,(210-h*scale)/2,w*scale,h*scale);
    uri=c.toDataURL('image/png');raglanThumbs.set(m.raglanPhoto,uri);
  }
  return '<img src="'+uri+'" alt="'+safe(m.name)+'" style="display:block;width:88%;height:88%;object-fit:contain">';
}
function raglanFabric(im,g) {
  const colors=[state.color,pieceColor('left'),pieceColor('right'),pieceColor('neck')];
  const key=[g.m.raglanKey,g.view,...colors,...['body','left','right','neck'].map(pieceTexture)].join('|');
  if(raglanComposites.has(key))return raglanComposites.get(key);
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
  const ctx=c.getContext('2d');ctx.save();ctx.clip(g.m.raglanPaths.outline);
  ctx.drawImage(fabricCanvas(im,state.color,pieceTexture()),0,0);
  const structural=['collar','neck','placket'].map(k=>g.m.raglanPaths[k]).filter(Boolean);
  const paint=(path,color,part,exclusions=[],force=false)=>{
    if(!path||(!force&&color===state.color&&pieceTexture(part)===pieceTexture()))return;
    ctx.save();
    if(isLongCollarRaglan())ctx.clip(path);else ctx.clip(path,'evenodd');
    for(const cut of (isLongCollarRaglan()?[]:exclusions)){const outside=new Path2D();outside.rect(-g.m.w,-g.m.h,g.m.w*3,g.m.h*3);outside.addPath(cut);ctx.clip(outside,'evenodd');}
    ctx.drawImage(fabricCanvas(im,color,pieceTexture(part)),0,0);ctx.restore();
  };
  for(const sign of [-1,1]){
    const part=(g.view==='front'?sign===1:sign===-1)?'left':'right';
    paint(g.m.raglanPaths.sleeves[String(sign)],pieceColor(part),part,structural);
  }
  // A raglan seam runs under the collar at the neck. Preserve those overlaid
  // pieces even while their optional color controls are disabled.
  paint(g.m.raglanPaths.neck,pieceColor('neck'),'neck',[],true);
  paint(g.m.raglanPaths.collar,state.color,'body',[],true);
  paint(g.m.raglanPaths.placket,state.color,'body',[],true);
  ctx.restore();if(raglanComposites.size>=8)raglanComposites.delete(raglanComposites.keys().next().value);
  raglanComposites.set(key,c);return c;
}
function raglanClipGarment(ctx,g) {
  if(!g?.m?.raglan)return false;
  ctx.clip(raglanWorldPath(g.m.raglanPaths.outline,g));return true;
}
function raglanSleeveSpec() {
  const s=activeSizes()[state.size],m=raglanPhotoMeta('front'),L=sizes.L;
  const rail=m.sleeves['1'].outer;
  let length=0;for(let i=1;i<rail.length;i++)length+=Math.hypot(rail[i][0]-rail[i-1][0],rail[i][1]-rail[i-1][1]);
  const baseH=length/(m.bottom-m.top)*L[1]*2.54;
  const pattern=window.RAGLAN_REFERENCE_GEOMETRY?.sleevePattern;
  if(isLongCollarRaglan()){const h=baseH*s[1]/L[1];return {w:+(s[2]*2.54*.68).toFixed(1),h:+h.toFixed(1),approximate:true};}
  const ratio=pattern?.aspectRatio || 649/693;
  return {w:+(baseH*ratio*s[2]/L[2]).toFixed(1),h:+(baseH*s[1]/L[1]).toFixed(1),approximate:true};
}
function raglanSleeve(g,part) {
  const visualRight=g.view==='front'?part==='left':part==='right',sign=visualRight?'1':'-1';
  const a=g.m.sleeves[sign],sp=raglanSleeveSpec();
  const t=kidSleeveFrame(g,part,visualRight,a,sp);
  t.raglan=true;t.clipPath=raglanWorldPath(g.m.raglanPaths.sleeves[sign],g);
  t.garmentPath=raglanWorldPath(g.m.raglanPaths.outline,g);
  t.clipExclusions=['collar','neck','placket'].map(k=>g.m.raglanPaths[k]).filter(Boolean).map(path=>raglanWorldPath(path,g));
  return t;
}
function raglanBodyTransform(g,part) {
  const t={ox:g.center,oy:g.topY,ang:0,px:PX*g.scale*PRINT_PROJECTION,py:PX*g.scale*PRINT_PROJECTION,
    posPx:PX*g.scale*SLIM_X,posPy:PY*g.scale,poly:g.m.bodyPoly.map(p=>pt(g,...p)),
    maxW:activeSizes()[state.size][2]*2.54,maxH:activeSizes()[state.size][1]*2.54,
    raglan:true,clipPath:raglanWorldPath(g.m.raglanPaths.body,g),
    garmentPath:raglanWorldPath(g.m.raglanPaths.outline,g),clipExclusions:[]};
  for(const k of ['neck','collar','placket'])if(g.m.raglanPaths[k])t.clipExclusions.push(raglanWorldPath(g.m.raglanPaths[k],g));
  return t;
}
function raglanApplyClip(ctx,t,frame=null) {
  if(!t?.raglan)return false;
  if(t.garmentPath)ctx.clip(t.garmentPath);
  if(t.clipPath)ctx.clip(t.clipPath,'evenodd');else polygon(ctx,t.poly),ctx.clip();
  for(const path of t.clipExclusions||[]){const outside=new Path2D();outside.rect(-10000,-10000,20000,20000);outside.addPath(path);ctx.clip(outside,'evenodd');}
  // Only the half that wraps onto this photograph is visible. The same X=0
  // follows the very outer silhouette in both front and back photographs.
  if(t.sleeve){const f=frame||t;ctx.translate(f.ox,f.oy);ctx.rotate(f.ang);ctx.beginPath();
    ctx.rect(t.minX*t.px,-t.maxH*t.py,(t.maxX-t.minX)*t.px,3*t.maxH*t.py);ctx.clip();
    ctx.rotate(-f.ang);ctx.translate(-f.ox,-f.oy);}
  return true;
}

function raglanSourcePaint(ctx,im,path,color) {
  if(!path||!color)return;ctx.save();ctx.clip(path,'evenodd');ctx.drawImage(fabricCanvas(im,color),0,0);ctx.restore();
}
function raglanSourceStroke(ctx,path,color,width) {
  if(!path||!color)return;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke(path);
}
function raglanTrim(ctx,im,g,kind,o) {
  const rows=poloTrimRows(o,kind);if(!rows.length)return;
  const ref=g.m.reference,r=g.m.sourceRect,shift=p=>[p[0]-r.x,p[1]-r.y];
  let pairs=kind==='collar'?ref.collarTrimRails:Object.values(ref.cuffTrimRails||{});
  if(!pairs?.length)return;
  const paint=(poly,color)=>{ctx.save();polygon(ctx,poly.map(shift));ctx.clip();ctx.drawImage(fabricCanvas(im,color),0,0);ctx.restore();};
  for(const [outer,inner] of pairs)if(outer?.length&&inner?.length)poloRibbons(outer,inner,rows,paint,kind==='collar'?.6:0);
}
function raglanCustomPlacket(ctx,g,im,p,o) {
  const meta=g.m,ref=meta.reference,r=meta.sourceRect,path=meta.raglanPaths.placket;if(!path)return;
  const points=(ref.placketPoints?.length?ref.placketPoints:raglanPathPoints(ref.placketPath)).map(([x,y])=>[x-r.x,y-r.y]);
  const B=raglanBounds([...points,...meta.buttons.flatMap(b=>[[b.cx-b.r-2,b.cy-b.r-2],[b.cx+b.r+2,b.cy+b.r+2]])]);
  const bwidth=ref.placketRect?.width || B.right-B.x,bheight=B.bottom-B.y;
  const cx=meta.buttons.length>1?meta.buttons[1].cx:(B.x+B.right)/2;
  const top=B.y,bottom=B.bottom,k=p.style,layout=poloPlacketLayout(p),thread=poloThreadTone;
  const main=k==='match'?state.color:k==='original'?(o.placket||state.color):p.main;
  const hw=bwidth*(k==='mini'?.24:k==='float'||k==='heavy'?.53:.43);
  const end=top+bheight*(k==='short'?.60:k==='mini'?.79:1);
  // Fill the original placket from a nearby continuous area of the same photo.
  // This is canvas composition, constrained to the reference's original seam.
  const erase=new Path2D(path);for(const b of meta.buttons){const circle=new Path2D();circle.arc(b.cx,b.cy,b.r+1.5,0,Math.PI*2);erase.addPath(circle);}
  // Include the original seam's stitch and drop shadow, otherwise shorter
  // replacement styles leave a faint full-length rectangle below the panel.
  const halo=12,eraseX=Math.floor(B.x-halo),eraseY=Math.floor(B.y-halo);
  const eraseW=Math.ceil(B.right+halo)-eraseX,eraseH=Math.ceil(B.bottom+halo)-eraseY;
  const cleanup=document.createElement('canvas');cleanup.width=eraseW;cleanup.height=eraseH;
  const clean=cleanup.getContext('2d');clean.translate(-eraseX,-eraseY);clean.fillStyle='#ffffff';
  clean.shadowColor='#ffffff';clean.shadowBlur=8;clean.fill(erase);
  clean.strokeStyle='#ffffff';clean.lineWidth=7;clean.lineJoin='round';clean.stroke(erase);clean.shadowBlur=0;
  clean.setTransform(1,0,0,1,0,0);clean.globalCompositeOperation='source-in';
  const patch=fabricCanvas(im,state.color,pieceTexture()),sampleX=Math.min(im.width-eraseW-2,B.right+Math.max(10,bwidth*.3));
  clean.drawImage(patch,sampleX,eraseY,eraseW,eraseH,0,0,eraseW,eraseH);
  ctx.save();
  for(const cut of [meta.raglanPaths.collar,meta.raglanPaths.neck].filter(Boolean)){const outside=new Path2D();outside.rect(-meta.w,-meta.h,meta.w*3,meta.h*3);outside.addPath(cut);ctx.clip(outside,'evenodd');}
  ctx.drawImage(cleanup,eraseX,eraseY);ctx.restore();
  const openingTop=meta.buttons[0]?.cy||top+8;
  const panel=new Path2D();panel.moveTo(cx-hw,top+5);panel.lineTo(cx-hw*.15,top+15);panel.lineTo(cx+hw,top+4);panel.lineTo(cx+hw,end-3);panel.quadraticCurveTo(cx+hw,end,cx+hw-3,end);panel.lineTo(cx-hw+3,end);panel.quadraticCurveTo(cx-hw,end,cx-hw,end-3);panel.closePath();
  const gradient=ctx.createLinearGradient(cx-hw,top,cx+hw,top);gradient.addColorStop(0,thread(main,-.18));gradient.addColorStop(.25,main);gradient.addColorStop(.58,thread(main,.09));gradient.addColorStop(1,thread(main,-.16));
  ctx.save();ctx.fillStyle=gradient;ctx.shadowColor='#15203533';ctx.shadowBlur=2;ctx.shadowOffsetY=2;ctx.fill(panel);ctx.restore();
  ctx.save();ctx.clip(panel);
  if(layout.layers){ctx.fillStyle=p.inner;if(k==='two'||k==='peek'){ctx.fillRect(cx-hw,top,hw*(k==='peek'?.45:.9),end-top);}else{ctx.beginPath();ctx.moveTo(cx-hw,top);ctx.lineTo(cx+hw*.6,top);ctx.lineTo(cx,top+bheight*.22);ctx.lineTo(cx-hw,top+bheight*.14);ctx.closePath();ctx.fill();}}
  if(layout.print){ctx.fillStyle=p.edge;ctx.strokeStyle=p.edge;ctx.lineWidth=Math.max(1,bwidth*.07);
    if(p.pattern==='dots'){for(let y=top+7;y<end;y+=10)for(let x=cx-hw+4;x<cx+hw;x+=10){ctx.beginPath();ctx.arc(x,y,1.6,0,Math.PI*2);ctx.fill();}}
    else if(p.pattern==='geo'){for(let y=top+8;y<end;y+=17)for(let x=cx-hw+3;x<cx+hw;x+=14){ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x+4,y);ctx.lineTo(x,y+4);ctx.lineTo(x-4,y);ctx.closePath();ctx.stroke();}}
    else for(let y=top-30;y<end+30;y+=15){ctx.beginPath();ctx.moveTo(cx-hw,y+hw*2);ctx.lineTo(cx+hw,y);ctx.stroke();}
  }
  const line=(x1,y1,x2,y2,color,width=1)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();};
  if(k==='herring')for(let y=top+15;y<end-4;y+=7){line(cx-hw+3,y-3,cx,y+3,p.edge,1.5);line(cx,y+3,cx+hw-3,y-3,p.edge,1.5);}
  if(k==='twin'||k==='quad'||k==='track'||k==='heavy'){
    const offsets=k==='quad'?[3,6]:[3];for(const d of offsets){line(cx-hw+d,top+8,cx-hw+d,end-3,p.edge,k==='heavy'?2.8:1.3);line(cx+hw-d,top+8,cx+hw-d,end-3,p.edge,k==='heavy'?2.8:1.3);}
    if(k==='track')line(cx,top+10,cx,end-5,p.edge,1.4);
  }
  if(layout.hidden||k==='peek')line(cx+hw*.40,top+bheight*.16,cx+hw*.40,end-5,thread(main,-.26),1.3);
  if(k==='zip'){
    line(cx,top+7,cx,end-5,thread(p.edge,-.5),7);line(cx,top+7,cx,end-5,p.edge,4);
    for(let y=top+10;y<end-5;y+=4)line(cx-2,y,cx+2,y,'#1e293baa',1);
    ctx.fillStyle='#b2bcc9';ctx.fillRect(cx-3,top+10,6,13);ctx.strokeStyle='#596375';ctx.strokeRect(cx-3,top+10,6,13);
  }
  poloPhotoFinish(ctx,im,[Math.min(im.width-2*hw-1,B.right+hw),top+8,2*hw,Math.max(4,end-top-8)],[cx-hw,top,2*hw,end-top]);
  ctx.restore();
  ctx.strokeStyle=thread(main,-.12);ctx.lineWidth=k==='heavy'?1.5:.65;ctx.stroke(panel);
  const total=layout.count,count=layout.hidden?Math.min(1,total):total;
  for(let i=0;i<count;i++){
    const y=count===1?openingTop:top+Math.max(10,bheight*.12)+i*(end-top-Math.max(19,bheight*.22))/(count-1);
    const x=cx+(i===0&&count>1?-bwidth*.10:0),radius=Math.min(7,bwidth*.17);
    const color=p.finish==='original'?(o.button||'#e9ebed'):p.button;
    const grad=ctx.createLinearGradient(x-radius,y-radius,x+radius,y+radius);grad.addColorStop(0,thread(color,.45));grad.addColorStop(.6,color);grad.addColorStop(1,thread(color,-.30));
    ctx.beginPath();ctx.ellipse(x+.8,y+1.2,radius+.4,radius+.4,0,0,Math.PI*2);ctx.fillStyle='#17212d45';ctx.fill();
    ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle=thread(color,-.32);ctx.lineWidth=.8;ctx.stroke();
    if(p.finish==='rim'||p.finish==='snap'){ctx.beginPath();ctx.arc(x,y,radius*.70,0,Math.PI*2);ctx.strokeStyle=thread(color,-.25);ctx.stroke();}
    if(p.finish!=='snap')for(const [dx,dy] of p.finish==='matte'?[[-1.7,0],[1.7,0]]:[[-1.6,-1.6],[1.6,-1.6],[-1.6,1.6],[1.6,1.6]]){ctx.beginPath();ctx.arc(x+dx,y+dy,.7,0,Math.PI*2);ctx.fillStyle=thread(color,-.62);ctx.fill();}
  }
}
function raglanPocket(ctx,g,im,o){
  if(g.view!=='front'||o.pocket==='none')return;
  const side=o.pocket==='left'?1:-1,m=g.m,w=m.bodyW*.28,h=w*1.13,x=m.cx+side*m.bodyW*.29-w/2,y=m.top+(m.bottom-m.top)*.255;
  const p=new Path2D();p.moveTo(x,y);p.lineTo(x+w,y);p.lineTo(x+w*.94,y+h*.8);p.lineTo(x+w*.50,y+h);p.lineTo(x+w*.06,y+h*.8);p.closePath();
  ctx.save();ctx.shadowColor='#15223855';ctx.shadowBlur=3;ctx.shadowOffsetY=2;ctx.fillStyle=state.color;ctx.fill(p);ctx.restore();
  raglanSourcePaint(ctx,im,p,state.color);ctx.strokeStyle='#2a354948';ctx.lineWidth=1.4;ctx.stroke(p);
  ctx.save();ctx.clip(p);ctx.beginPath();ctx.moveTo(x+2,y+9);ctx.lineTo(x+w-2,y+9);ctx.strokeStyle='#ffffff80';ctx.lineWidth=2;ctx.stroke();ctx.restore();
}
function drawRaglanOptions(ctx,g,im) {
  const o=poloOptions(),paths=g.m.raglanPaths,hasCollar=!!paths.collar;
  ctx.save();ctx.translate(g.x,g.y);ctx.scale(g.sx,g.sy);ctx.clip(paths.outline);
  if(hasCollar){raglanSourcePaint(ctx,im,paths.collar,o.collar);ctx.save();ctx.clip(paths.collar);raglanTrim(ctx,im,g,'collar',o);ctx.restore();}
  for(const sign of ['-1','1'])raglanSourcePaint(ctx,im,paths.cuffs[sign],o.cuff);
  ctx.save();const cuffUnion=new Path2D();for(const p of Object.values(paths.cuffs))if(p)cuffUnion.addPath(p);ctx.clip(cuffUnion);raglanTrim(ctx,im,g,'cuff',o);ctx.restore();
  if(g.view==='front'&&g.m.raglanKey==='polo'){
    const p=poloPlacketOptions();if(poloPlacketActive(p))raglanCustomPlacket(ctx,g,im,p,o);
    else{raglanSourcePaint(ctx,im,paths.placket,o.placket);for(const b of g.m.buttons){const circle=new Path2D();circle.arc(b.cx,b.cy,b.r,0,Math.PI*2);raglanSourcePaint(ctx,im,circle,o.button);}}
    raglanPocket(ctx,g,im,o);
  }
  ctx.restore();
}

function raglanSleevePatternPoints(part,w,h) {
  // Source reference: one asymmetric raglan half, second piece reflected.
  // Curves are scaled independently of the artwork. X=0 remains the outside
  // seam; the front/back halves swap places for the other wearer's hand.
  const shape=window.RAGLAN_REFERENCE_GEOMETRY?.sleevePattern;
  let points=shape?.normalizedPoints || shape?.normalizedLeftPoints;
  if(isLongCollarRaglan()){
    const cuff=model().cuff==='jump'?.22:.27;
    // Estimated long-sleeve flat geometry, not a manufacturing cutting file.
    points=[[.57,0],[.475,.045],[.39,.085],[.25,.17],[.095,.255],[0,.35],[.055,.51],[.12,.69],[.5-cuff,.97],[.5-cuff*.94,1],[.5+cuff*.94,1],[.5+cuff,.97],[.86,.68],[.945,.49],[1,.34],[.908,.23],[.782,.14],[.653,.067]];
  }
  if(!points?.length){
    points=[];const add=(x,y)=>points.push([x,y]);
    const bez=(a,b,c,d,n=30)=>{for(let i=1;i<=n;i++){const t=i/n,u=1-t;add(u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]);}};
    // Relative to left reference bounds x52..701, y49..742.
    add(.58,0);bez([.58,0],[.54,.07],[.54,.08],[.495,.10]);add(.40,.116);
    bez([.40,.116],[.34,.33],[.28,.54],[0,.625]);add(.10,1);add(.918,1);add(1,.625);
    bez([1,.625],[.75,.54],[.70,.32],[.58,0]);
  }
  const mirror=part==='right';return points.map(([x,y])=>[(mirror?1-x:x)*w-w/2,y*h]);
}
function raglanPatternFrame(part,w,h,ox,oy,sc) {
  const outline=raglanSleevePatternPoints(part,w,h);
  const crown=outline.reduce((a,p)=>p[1]<a[1]?p:a,outline[0]);
  const dx=-crown[0],dy=h-crown[1],ang=Math.atan2(-dx,dy);
  const frameAt=y=>({ox:ox+(crown[0]+dx*y/h)*sc,oy:oy+y*sc,ang});
  return {outline,frameAt,points:[[ox+crown[0]*sc,oy],[ox,oy+h*sc]]};
}
function raglanPatternTransform(part) {
  const isSleeve=part==='left'||part==='right',s=activeSizes()[state.size],sp=raglanSleeveSpec();
  if(isSleeve){const w=sp.w,h=sp.h,sc=Math.min(18,620/w,630/h),ox=800,oy=155;
    const frame=raglanPatternFrame(part,w,h,ox,oy,sc),poly=frame.outline.map(([x,y])=>[ox+x*sc,oy+y*sc]);
    const path=new Path2D();poly.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
    return {ox,oy,ang:0,px:sc,py:sc,poly,maxW:w,maxH:h,fullH:h,neck:0,isPattern:true,isSleeve:true,raglan:true,clipPath:path,neckLine:[],frameAt:frame.frameAt,points:frame.points};
  }
  const m=raglanPhotoMeta(part),w=s[2]*2.54,full=s[1]*2.54;
  const sc=Math.min(18,620/w,630/full),ox=800,oy=155;
  const sx=w*sc/m.bodyW,sy=full*sc/(m.bottom-m.top),g={sx,sy,x:ox-m.cx*sx,y:155-m.top*sy};
  const t={ox,oy,ang:0,px:sc,py:sc,poly:m.bodyPoly.map(([x,y])=>[g.x+x*sx,g.y+y*sy]),maxW:w,maxH:full,fullH:full,neck:0,isPattern:true,isSleeve:false,raglan:true,clipPath:raglanWorldPath(m.raglanPaths.body,g),garmentPath:raglanWorldPath(m.raglanPaths.outline,g),neckLine:[],meta:m,patternGeom:g,clipExclusions:[]};
  for(const k of ['neck','collar','placket'])if(m.raglanPaths[k])t.clipExclusions.push(raglanWorldPath(m.raglanPaths[k],g));
  return t;
}
function drawRaglanPattern(ctx,editing) {
  const part=state.part,t=raglanPatternTransform(part),w=t.maxW,h=t.maxH;
  drawText(ctx,'PATTERN / '+parts[part]+' · SIZE '+state.size,800,48,29,'#24334a','700');
  drawText(ctx,t.isSleeve?'แขนไหล่สโลปตามภาพ · ซ้าย–ขวากลับด้านกัน · ขนาดแขนโดยประมาณ':'ชิ้นตัวเสื้อไหล่สโลป · แนวตะเข็บตามต้นแบบ · หน่วย cm',800,88,18,'#65778e');
  ctx.save();raglanApplyClip(ctx,t);ctx.fillStyle=pieceColor(t.isSleeve?part:'body');ctx.fillRect(0,0,W,H);
  const light=ctx.createLinearGradient(t.ox-w*t.px/2,0,t.ox+w*t.px/2,0);light.addColorStop(0,'rgba(0,0,0,.055)');light.addColorStop(.5,'rgba(255,255,255,.04)');light.addColorStop(1,'rgba(0,0,0,.055)');ctx.fillStyle=light;ctx.fillRect(0,0,W,H);
  if(state.guide){ctx.strokeStyle='#8ea7c455';ctx.lineWidth=1;for(let x=Math.ceil(-w/2);x<=w/2;x++){ctx.beginPath();ctx.moveTo(t.ox+x*t.px,0);ctx.lineTo(t.ox+x*t.px,H);ctx.stroke();}for(let y=Math.ceil(-t.neck);y<=h;y++){ctx.beginPath();ctx.moveTo(0,t.oy+y*t.py);ctx.lineTo(W,t.oy+y*t.py);ctx.stroke();}}
  ctx.restore();ctx.save();if(t.garmentPath)ctx.clip(t.garmentPath);ctx.strokeStyle='#62748c';ctx.lineWidth=2;ctx.stroke(t.clipPath);ctx.restore();
  ctx.save();raglanApplyClip(ctx,t);ctx.setLineDash([7,6]);ctx.strokeStyle='#52799e';ctx.beginPath();if(t.points)t.points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));else{ctx.moveTo(t.ox,t.oy-t.neck*t.py);ctx.lineTo(t.ox,t.oy+h*t.py);}ctx.stroke();ctx.restore();
  for(const layer of state.layers.filter(l=>l.part===part))drawPlaced(ctx,t,layer,editing);
  if(t.isSleeve){const left=part==='left';drawText(ctx,left?'FRONT HALF':'BACK HALF',t.ox-w*t.px*.25,t.oy+h*t.py+30,16,'#3d6088','600');drawText(ctx,left?'BACK HALF':'FRONT HALF',t.ox+w*t.px*.25,t.oy+h*t.py+30,16,'#3d6088','600');}
  const dimY=t.oy+h*t.py+66;ctx.strokeStyle='#51637c';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(t.ox-w*t.px/2,dimY);ctx.lineTo(t.ox+w*t.px/2,dimY);ctx.stroke();drawText(ctx,w.toFixed(1)+' cm',t.ox,dimY+21,18,'#314963','600');
  const rx=t.ox+w*t.px/2+54,ty=t.oy-t.neck*t.py,by=t.oy+h*t.py;ctx.beginPath();ctx.moveTo(rx,ty);ctx.lineTo(rx,by);ctx.moveTo(rx-8,ty);ctx.lineTo(rx+8,ty);ctx.moveTo(rx-8,by);ctx.lineTo(rx+8,by);ctx.stroke();drawText(ctx,t.fullH.toFixed(1)+' cm',rx+58,(ty+by)/2,18,'#314963','600');
  drawText(ctx,t.isSleeve?'X = 0 คือแนวขอบแขนด้านนอก · สลับชิ้นซ้าย/ขวาโดยไม่กลับตัวอักษร':'X จากกึ่งกลางตัวเสื้อ · Y จากขอบคอรวมซกคอ',800,955,18,'#65778e');
}
function drawRaglanSideSleeve(ctx,layout,part,editing) {
  const sp=raglanSleeveSpec(),sc=layout.sideScale,ox=layout.width/2,oy=layout.sideTop,w=sp.w*.66,h=sp.h;
  const frame=raglanPatternFrame(part,w,h,ox,oy,sc),q=frame.outline.map(([x,y])=>[ox+x*sc,oy+y*sc]);
  const path=new Path2D();q.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
  const t={part,ox,oy,ang:0,px:sc,py:sc,poly:q,maxW:sp.w,maxH:h,side:true,visibleW:w,raglan:true,clipPath:path,frameAt:frame.frameAt,points:frame.points};
  drawText(ctx,parts[part]+' · มุมด้านข้าง',layout.width/2,38,27,'#233657','700');drawText(ctx,'ไหล่สโลป · มุมด้านข้างจำลองจากชิ้นแขน · พิกัดเดียวกับแพทเทิร์น',layout.width/2,74,17,'#68788c');
  const frameY=112,frameH=layout.artH-198;ctx.save();ctx.beginPath();ctx.roundRect(layout.width*.06,frameY,layout.width*.88,frameH,18);ctx.clip();ctx.fillStyle='#edf0f4';ctx.fillRect(0,frameY,layout.width,frameH);
  const bodyW=w*sc*1.55,bodyH=h*sc*1.55,bodyX=ox-bodyW/2,bodyY=oy+h*sc*.1;
  ctx.fillStyle=state.color;ctx.beginPath();ctx.roundRect(bodyX,bodyY,bodyW,bodyH,bodyW*.25);ctx.fill();
  ctx.save();ctx.shadowColor='#1b2c4140';ctx.shadowBlur=15;ctx.shadowOffsetY=7;ctx.fillStyle=pieceColor(part);ctx.fill(path);ctx.restore();
  const im=raglanPhotoView('front'),m=raglanPhotoMeta('front');ctx.save();ctx.clip(path);ctx.fillStyle=pieceColor(part);ctx.fillRect(ox-w*sc/2,oy,w*sc,h*sc);
  const textured=fabricCanvas(im,pieceColor(part),pieceTexture(part)),sw=m.bodyW*.6,sh=(m.bottom-m.top)*.56;
  ctx.drawImage(textured,m.cx-sw/2,m.top+(m.bottom-m.top)*.25,sw,sh,ox-w*sc/2,oy,w*sc,h*sc);
  const shade=ctx.createLinearGradient(ox-w*sc/2,0,ox+w*sc/2,0);shade.addColorStop(0,'#15223b33');shade.addColorStop(.46,'#ffffff15');shade.addColorStop(1,'#15223b33');ctx.fillStyle=shade;ctx.fillRect(ox-w*sc/2,oy,w*sc,h*sc);
  const o=poloOptions(),bandH=h*sc*.095,bandY=oy+h*sc-bandH;if(o.cuff){ctx.fillStyle=o.cuff;ctx.fillRect(ox-w*sc/2,bandY,w*sc,bandH);}for(const [at,width,color] of poloTrimRows(o,'cuff')){ctx.fillStyle=color;ctx.fillRect(ox-w*sc/2,oy+h*sc-bandH*(at+width/2),w*sc,bandH*width);}
  ctx.strokeStyle='#5a66703b';ctx.lineWidth=1.5;for(const yy of [oy+h*sc-5,oy+h*sc-9]){ctx.beginPath();ctx.moveTo(ox-w*sc/2,yy);ctx.lineTo(ox+w*sc/2,yy);ctx.stroke();}ctx.restore();
  for(const l of state.layers.filter(l=>l.part===part))drawPlaced(ctx,t,l,editing);
  if(editing&&state.guide){ctx.save();ctx.clip(path);ctx.strokeStyle='#587ba3';ctx.setLineDash([6,6]);ctx.lineWidth=1.4;ctx.beginPath();t.points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke();ctx.restore();}
  ctx.strokeStyle='#6d7c8a66';ctx.lineWidth=1.4;ctx.stroke(path);ctx.restore();
  drawText(ctx,part==='left'?'FRONT':'BACK',layout.width*.22,layout.artH-60,16,'#718197','600');drawText(ctx,part==='left'?'BACK':'FRONT',layout.width*.78,layout.artH-60,16,'#718197','600');drawText(ctx,part==='left'?'LEFT SLEEVE':'RIGHT SLEEVE',layout.width/2,layout.artH-58,18,'#233657','700');drawText(ctx,'กึ่งกลางด้านนอกแขน X = 0 cm · รูปทรงด้านข้างและขนาดแขนโดยประมาณ',layout.width/2,layout.artH-28,15,'#68788c');
}
