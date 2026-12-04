const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{createCanvas,loadImage,Image}=require('@napi-rs/canvas');
global.Path2D=require('@napi-rs/canvas').Path2D;
global.DOMMatrix=require('@napi-rs/canvas').DOMMatrix;
const crypto=require('node:crypto');
const root=process.env.STUDIO_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf-8');
const master={'85':'#3e949c','19':'#01a996','25':'#87dbde','34':'#028f9b'};
function app(file,seed){
 const nodes=new Map();const html=fs.readFileSync(file||path.join(root,'index.html'),'utf8');
 const el=id=>{if(nodes.has(id))return nodes.get(id);let n=id==='canvas'?createCanvas(1,1):{};Object.assign(n,{click(){n.checked=!n.checked;n.onchange?.()},before(w){n.wrap=w},dispatchEvent(e){n.oninput?.({target:n})},getAttribute(){return id},id,value:'',options:[],style:{},checked:false,hidden:false,dataset:{},children:[],querySelector(){return this},querySelectorAll(){return []},closest(){return this},append(){},setAttribute(){},addEventListener(){},classList:{toggle(){},add(){},remove(){}}});nodes.set(id,n);return n;};
 const doc={getElementById:el,querySelector:()=>el('stub'),querySelectorAll:q=>q.includes('#poloOptions input')?[...html.matchAll(/<input type="color" id="(polo[^"]+)"/g)].map(x=>el(x[1])):[],createElement:k=>k==='canvas'?createCanvas(1,1):{dataset:{},values:[],set innerHTML(_){this.values=[]},append(...v){this.values.push(...v)},setAttribute(){},addEventListener(){}}};
 const script=html.split('<script>').at(-1).split('</script>')[0];const code=script.slice(0,script.lastIndexOf('(async()=>{try{logo='));
 const win={addEventListener(){}};global.Option=function(label,value){this.label=label;this.value=value};new Function('window',read('raglan-geometry.js'))(win);
 new Function('window',read('raglan-long-geometry.js'))(win);
 return new Function('document','window','Image','localStorage','getComputedStyle','localLoader',
 read('raglan-renderer.js')+'\n'+read('oversize-model.js')+'\n'+read('slim-fit-model.js')+'\n'+code+`
 for(const k of ['4XL','5XL','6XL']) {META[k]=META['3XL'];V_NECK_META[k]=V_NECK_META['3XL'];} let result; dl=(b,name)=>{result={b,name}};
 draw=()=>{};updateV3=()=>{};ui=()=>{};
 for(const key of POLO_TOGGLE_COLORS) $('poloColor_'+key).value=POLO_OPTION_COLORS[key];
 const fileLoader=imgLoad;
 imgLoad=s=>!s.startsWith('data:')?localLoader(s):fileLoader(s); 
 return {
 get state(){return state}, libraries,
 sizeTables:{unisex:sizes,kidsSmall:CHILD_DIMS[1],kidsBig:CHILD_DIMS[2],polo:POLO_DIMS,poloSmall:POLO_CHILD_DIMS[1],poloBig:POLO_CHILD_DIMS[2],slimFit:SLIM_FIT_SIZES,oversize:OVERSIZE_SIZES}, slimMeasures:SLIM_FIT_MEASURES, add:addFiles,
 applyFlex(layer){state.selected=layer.id;$('applyFlexReference').onclick();}, fits:typeof printFitsPanel==='function'?printFitsPanel:null,
 flexEnabled(v){$('flexVisual').checked=v;$('flexVisual').onchange();},
 pose(part,mode,l){const lay=sceneLayout(mode),g=mode==='pair'?lay[(['left','right'].includes(part)?'front':part)]:geom((['left','right'].includes(part)?'front':part),800);const t=mode==='pattern'?patternTransform(part):mode==='side'?sideSleeveTransform(part,sceneLayout(part)):transform(g,part);return {p:screenPos(t,l),base:[g.x,g.y,g.bodyW,g.sx,g.sy],height:g.hem-g.topY,poly:t.poly,scale:t.px};},
  ready, modes:MODELS, sizes:activeSizes, model, geom, approve:approvedSizeLabel,
 slim:initSlim, oversize:startOversizeReferences, spec:sleeveSpec,
 colors(c){state.color=c.body;state.pieceColors=Object.fromEntries(['back','left','right','neck'].map(k=>[k,{hex:c[k]}]));},
 image(view){let g=geom(view,500);return garmentFabric(garmentImage(view),g);},
 art(part,im){let id='p'+part,l={id,src:im.src,part,w:part==='front'||part==='back'?18:7,h:4,x:0,y:part==='front'||part==='back'?19:2,rot:0,opacity:100,shade:false,ratio:2};state.layers.push(l);artImages.set(id,im);},
 data:projectData, chest:()=>typeof studioChestLabel==='function'?studioChestLabel():null, adultCollar:m=>typeof hasAdultCollarChart==='function'&&hasAdultCollarChart(m),
 signature(){
   const counter={size:activeSizes()[state.size],sleeve:sleeveSpec(),views:[]};
   const enumerate=(g,part)=>{const t=g?transform(g,part):patternTransform(part);return compact(t,part);};
   function compact(t,part){
     const probes=[];
     for(const rot of [0,22]) for(const flexVisual of [undefined,false,true]){
       const back=part==='back',sleeve=part==='left'||part==='right';
       for(const [w,h,x,y] of [[back?29:sleeve?8:10,back?34.7:sleeve?9:5.2,0,back?12.3:3],[14,20,4,12.3]]){
         const p=screenPos(t,{part,w,h,x,y,rot,flexVisual,ratio:w/h});probes.push(p);
       }
     }
     return {poly:t.poly,origin:[t.ox,t.oy,t.px,t.py,t.ang,t.maxW,t.maxH],probes};
   }
   for(const flag of [false,true]){
     const l=sceneLayout('pair',flag);
     for(const v of ['front','back']){
       const g=l[v];counter.views.push({box:[g.x,g.y,g.bodyW,g.sx,g.sy,g.topY,g.hem,g.collarY],art:[v,'left','right'].map(part=>enumerate(g,part))});
     }
   }
   for(const part of ['front','back','left','right']){
     counter.views.push(enumerate(null,part));
     if(part==='left'||part==='right')counter.views.push(compact(sideSleeveTransform(part,sceneLayout(part)),part));
   }
   return counter;
 },
 identity(m,size,cuff){return typeof studioSizeRef==='function'?studioSizeRef(m,size,cuff):null;},
 approved(m,k){return typeof approvedStudioSize==='function'?approvedStudioSize(m,k):null;},
 picker(q){$('modelSearch').value=q;listModels();return $('modelList').innerHTML;},

 sleeveProbe(view,part,w,h){const layout=sceneLayout('pair'),g=layout[view],t=transform(g,part),d=patternTransform(part),l={part,w,h,x:1,y:3,rot:22,ratio:w/h};let {w:mw,h:mh,x,y}=screenPos(t,l);return {mw,mh,x,y,flat:[d.maxW,d.maxH,d.px,d.py]};},
 position(view,part,image,mode,theta){const lay=sceneLayout(mode),g=(mode==='pair'?lay[view]:geom(view,800));const t=mode==='pattern'?patternTransform(part):mode==='side'?sideSleeveTransform(part,sceneLayout(part)):transform(g,part);
  const id='sample';artImages.set(id,image);const l={id,part,w:29,h:29*image.height/image.width,x:0,y:12.3,rot:theta};return {p:screenPos(t,l),g:[g.bodyW,g.sx,g.sy],y:g.topY,t:{px:t.px,py:t.py,posPy:t.posPy}}; },
 measure(view,mode,w,h,x,y){
 const lay=sceneLayout(mode),g=mode==='pair'?lay[view]:geom(view,800);
 const t=mode==='pattern'?patternTransform(view):transform(g,view);
 const l={id:'comparison-no-image',part:view,w,h,x,y,rot:0,ratio:w/h};
 const p=screenPos(t,l);
 let min=Infinity,max=-Infinity;
 for(let i=0;i<=30;i++){
  const y=p.y+i*p.h/30, intersections=[];
  for(let j=0;j<t.poly.length;j++){
   const a=t.poly[j],b=t.poly[(j+1)%t.poly.length];
   if((a[1]>y)!==(b[1]>y))intersections.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));
  }
  if(intersections.length<2){min=-Infinity;break;}
  min=Math.min(min,p.x-p.w/2-Math.min(...intersections),Math.max(...intersections)-p.x-p.w/2);
 }
 let d=(v)=>Math.round(v*1000)/1000;
 return {view,mode,size:state.size,sizes:activeSizes()[state.size],actualW:p.actualW,actualH:p.actualH,photoChestPercent:d(p.w/g.bodyW*100),photoLengthPercent:d(p.h/(g.hem-g.topY)*100),projectArtRatio:d(p.w/p.h),actualRatio:d(w/h),minSideMarginCM:Number.isFinite(min)?d(min/t.px):'extends beyond seam/hem',depth:t.torsoProjection?true:false,maxWidth:t.maxW,maxHeight:t.maxH,origin:[p.x,p.y],geometry:[g.bodyW,g.x,g.y,g.sx,g.sy,g.topY,g.hem]};
},
 
 
 material:typeof pieceTexture==='function'?pieceTexture:()=>'',
 textile(im,color,key){return fabricCanvas(im,color,key)},

 choose(id,sz){Object.assign(state,{model:id,size:sz,cuff:'loose'});normalizeKidSize();loaded=true;},
 pieces(){return hasPieceColors()?(isPoloPhoto()?['body','left','right']:['body','left','right','neck']):['body'];},
 select(fabric,part,c){paletteData=libraries[fabric];state.fabric=fabric;pieceColorTarget=part;state.pieceColors={};$('palette').onclick({target:{closest:()=>({dataset:{code:c}})}});const p=currentPieceColor();return p;},
 initRaglan: startRaglanReferences,initPolo:startPoloReferences,
 initKids:()=>Promise.all(kidPhotoVariants.map(loadKidPhoto)),
 initLong:(loader)=>Promise.all(Object.entries(LONG_REFERENCE_ASSETS).map(async ([k,v])=>{longReferenceImages[k]={front:await loader(v.front.src),back:await loader(v.back.src)}})),

 configure(){state.poloStyle={collarStyle:'duo',cuffStyle:'duo'};state.poloPlacket={style:'two',finish:'flat'};},
 pickDetail(id,c){const picker=$(id).wrap.values[1];picker.onfocus?.();picker.value=c;picker.onchange();return {value:$(id).value,options:picker.values.slice(1).map(o=>o.value),style:state.poloStyle,placket:state.poloPlacket};},
 async load(loader){const id=state.model,size=state.size;
 if(!model().poloPhoto&&model().group==='basic'){images[size]={front:await localLoader(ASSETS[size].front),back:await localLoader(ASSETS[size].back)};vFronts[size]=await localLoader(V_ASSETS[size]);}
 },
 layout:sceneLayout, bounds:garmentBounds, scene(v){state.guide=false;const l=sceneLayout(v,true),c=createForTest(l.width,l.height); W=l.width;H=l.height;renderScene(c.getContext('2d'),v,true,l);return c;},
 async export(v){state.view=v;$('res').value='6000';$('format').value='png';$('exportView').value=v==='pair'?'pair':'current';result=null;await exportImage();return result;},
 openProject:data=>$('projectFile').onchange({target:{files:[{text:async()=>JSON.stringify(data)}]}}),
 search:q=>{ $('colorSearch').value=q;paletteUI();return $('palette').innerHTML;},
 libraryNormalizer:typeof withMasterColors==='function'?withMasterColors:null
 } 
 function initSlim(){return startSlimFitReferences()}
 function createForTest(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c;}
 `)(doc,win,Image,{getItem:k=>k.endsWith('v3')&&seed?JSON.stringify(seed):null,setItem(){}},()=>({paddingLeft:'0',paddingRight:'0',paddingTop:'0',paddingBottom:'0'}),async s=>{const i=await loader(s.startsWith('data:')?s:path.resolve(root,s));return i;});
}
global.FileReader=class {readAsDataURL(f){this.result=f.src;this.onload()}};
async function loader(s){const i=await loadImage(s.split('?')[0]);Object.defineProperty(i,'src',{value:s});Object.defineProperty(i,'naturalWidth',{value:i.width});Object.defineProperty(i,'naturalHeight',{value:i.height});return i;}
function count(image,hex){
 const c=createCanvas(450,Math.round(image.height*450/image.width));const ctx=c.getContext('2d');ctx.drawImage(image,0,0,c.width,c.height);const d=ctx.getImageData(0,0,c.width,c.height).data;let n=0;
 const rgb=hex.slice(1).match(/.{2}/g).map(x=>parseInt(x,16)),max=Math.max(...rgb);
 for(let i=0;i<d.length;i+=4){const v=[d[i],d[i+1],d[i+2]],m=Math.max(...v);if(d[i+3]>245&&m-Math.min(...v)>8&&v.reduce((s,x,k)=>s+Math.abs(x/m-rgb[k]/max),0)<.075)n++;}
 return n;
}



function stable(value){if(typeof value==='number')return Number.isFinite(value)?+value.toFixed(9):String(value);if(Array.isArray(value))return value.map(stable);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])]));return value;}
const variants=m=>m.group==='basic'&&m.long?['loose','jump']:[m.cuff||'loose'];
async function snapshot(file,codes){
 const a=app(file);await Promise.all([a.slim(),a.oversize(),a.initRaglan(),a.initPolo(),a.initKids(),a.initLong(loader)]);
 const result={};
 for(const m of a.modes){
   a.choose(m.id,'L');if(!a.ready())continue;
   for(const size of Object.keys(a.sizes()))for(const cuff of variants(m)){
    a.choose(m.id,size);a.state.cuff=cuff;const k=m.id+'|'+size+'|'+cuff;
    const getCode=()=>{const code='MW-'+codes.find(x=>x[0]===m.id)[1];return code+(m.group==='basic'&&m.long?(cuff==='jump'?'-J':'-P'):'')+'-'+(size==='Free Size'?'FREE':size);};
    const identity=a.identity(m,size,cuff)||getCode();
    result[k]={code:identity,approved:a.approved(m,size)??true,size:a.sizes()[size].slice(0,2),...(a.adultCollar(m)?{range:a.chest()}:{}),digest:crypto.createHash('sha256').update(JSON.stringify(stable(a.signature()))).digest('hex')};
   }
 }
 return result;
}
const fs397=path.join(__dirname,'adult-collar-chart-v397.json');
const targets=new Set(['polo-short','polo-short-rib','polo-long','polo-long-rib','raglan-collar-round-short','raglan-collar-v-short','raglan-polo-short','raglan-collar-round-long','raglan-collar-round-long-rib','raglan-collar-v-long','raglan-collar-v-long-rib']);
const adultPoloApproved=new Set(['polo-short','polo-short-rib','polo-long','polo-long-rib']);
const expected397={
 SS:[33,34,25],S:[35,36,26],M:[37,38,27],L:[39,40,28],'Free Size':[41,42,29],XL:[43,44,29],'2XL':[47,48,30],
 '3XL':[51,52,31],'4XL':[55,56,32],'5XL':[59,60,32],'6XL':[63,64,32]
};
(async()=>{
 const samplePath=path.join(__dirname,'approved-v395.json');
 const {rows:baseline}=JSON.parse(fs.readFileSync(samplePath,'utf8'));
 const next=await snapshot(process.env.STUDIO_HTML);
 for(const [k,row] of Object.entries(baseline)){
   if(!targets.has(k.split('|')[0]))assert.deepEqual(next[k],row,'Unaffected approved row changed: '+row.code);
 }
 let n=0;
 for(const [k,row] of Object.entries(next)){
   const [m,s]=k.split('|');
   if(!targets.has(m)&&!Object.hasOwn(baseline,k)){assert.equal(row.approved,false,'New size or model approved without consent: '+row.code);continue;}
   if(!targets.has(m))continue;
   const [min,max,len]=expected397[s]||[];
   if(min===undefined){assert.equal(row.approved,false,'Future size requires approval');continue;}
   assert.equal(row.approved,adultPoloApproved.has(m),'Adult collar approval scope: '+row.code);
   assert.deepEqual(row.size,[(min+max)/2,len]);assert.equal(row.range,min+'–'+max);
   n++;
 }
 assert.equal(n,121,'all 11 adult collar patterns × 11 chart rows');
 const changed=Object.fromEntries(Object.entries(next).filter(([k])=>{const [m,size]=k.split('|');return targets.has(m)&&Object.hasOwn(expected397,size);}));
   const {rows}=JSON.parse(fs.readFileSync(fs397,'utf8'));
   const preview=JSON.parse(fs.readFileSync(path.join(__dirname,'polo-preview-v398.json'),'utf8')).rows;
   const allowedPreview=new Set(['polo-short','polo-short-rib','polo-long','polo-long-rib']);
   assert.equal(Object.keys(preview).length,44);
   for(const [k,row] of Object.entries(preview)){
     assert(allowedPreview.has(k.split('|')[0])&&Object.hasOwn(rows,k),'Invalid preview exception: '+k);
     assert.deepEqual({...row,digest:rows[k].digest},rows[k],'Preview exception may not change the chart: '+k);
   }
   const grade=JSON.parse(fs.readFileSync(path.join(__dirname,'adult-polo-approved-v312.json'),'utf8')).rows;
   const gradeSizes=new Set(['SS','S','M','L','Free Size','XL','2XL','3XL','4XL','5XL','6XL']);
   assert.equal(Object.keys(grade).length,44);
   for(const [k,row] of Object.entries(grade)){
     assert(Object.hasOwn(preview,k)&&gradeSizes.has(k.split('|')[1]),'Unexpected preview-only grading: '+k);
     assert.deepEqual({...row,digest:preview[k].digest,approved:preview[k].approved},preview[k],'Preview grading may not change chart: '+k);
   }
   assert.deepEqual(changed,{...rows,...preview,...grade},'Adult collar chart or preview changed beyond scoped revisions');
 console.log('Adult collar rows verified: '+n+'; all other approved rows unchanged.');
})().catch(e=>{console.error(e);process.exit(1)});
