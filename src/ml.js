// DevPulse: genuine, unsupervised ML, trained on the selected log dataset.
export const MAX_ROWS=2500;
const LEVELS=['ERROR','WARN','INFO','DEBUG','FATAL','TRACE','UNKNOWN'];
function level(x){x=String(x||'').toUpperCase();return x==='WARNING'?'WARN':x==='CRITICAL'?'FATAL':LEVELS.includes(x)?x:'UNKNOWN'}
function timestamp(x){if(!x)return null;let t;if(typeof x==='number')t=x<1e12?x*1000:x;else t=Date.parse(String(x).replace(' ','T'));return Number.isFinite(t)?t:null}
function csvRows(text){let rows=[],r=[],v='',q=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(q&&text[i+1]==='"'){v+='"';i++}else q=!q;}else if(c===','&&!q){r.push(v);v='';}else if(c==='\n'&&!q){r.push(v.replace(/\r$/,''));rows.push(r);r=[];v='';}else v+=c;}if(v||r.length){r.push(v.replace(/\r$/,''));rows.push(r)}return rows}
function field(o,keys){for(const k of keys){const found=Object.keys(o).find(x=>x.toLowerCase()===k.toLowerCase());if(found!==undefined&&o[found]!==null&&o[found]!==undefined&&o[found]!=='')return o[found]}}
function record(o,i,raw=''){
 const message=String(field(o,['message','msg','log','event','body','description','text'])??raw??'');
 const l=level(field(o,['level','severity','loglevel','status'])??message.match(/\b(FATAL|CRITICAL|ERROR|WARNING|WARN|INFO|DEBUG|TRACE)\b/i)?.[1]); 
 const time=timestamp(field(o,['timestamp','time','datetime','date','ts','@timestamp']));
 const service=String(field(o,['service','logger','component','source','application','app','module'])??'unknown').slice(0,100);
 const latency=Number(field(o,['latency_ms','duration_ms','duration','latency'])??message.match(/\b(?:latency|duration|elapsed)[=: ]+(\d+(?:\.\d+)?)\s*ms?/i)?.[1]??0);
 const truth=field(o,['expected_anomaly','is_anomaly']);
 return {id:i+1,time,level:l,service,message:message.slice(0,12000),latency:Number.isFinite(latency)&&latency>=0?Math.min(latency,1e9):0,truth:truth===undefined?null:['true','1','yes'].includes(String(truth).toLowerCase()),raw:raw||JSON.stringify(o)};
}
function plain(line,i){
 const m=line.match(/^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d\d:?\d\d)?)\s*(?:\[?(FATAL|CRITICAL|ERROR|WARNING|WARN|INFO|DEBUG|TRACE)\]?\s*)?(?:\[([^\]]+)\]\s*)?(.*)$/i);
 if(m)return record({timestamp:m[1].replace(',','.'),level:m[2],service:m[3],message:m[4]},i,line);
 const generic=line.match(/^\[?(FATAL|CRITICAL|ERROR|WARNING|WARN|INFO|DEBUG|TRACE)\]?\s+(.*)$/i);
 return record({level:generic?.[1],message:generic?.[2]??line},i,line);
}
export function parseLogs(text,filename='logs.txt'){
 text=String(text).replace(/^\uFEFF/,'');if(!text.trim())throw Error('The selected file is empty.');
 let all=[],format='Text / log';
 if(/\.csv$/i.test(filename)||/^(?:timestamp|time|date|level|severity|message|service),/i.test(text.trim())){
  let rows=csvRows(text);let hdr=rows.shift().map(x=>x.trim());
  if(!hdr.some(h=>['message','msg','log','event','body','text','description'].includes(h.toLowerCase())))throw Error('CSV must include a message, msg, log, event or text column.');
  all=rows.filter(r=>r.some(v=>v.trim())).map((r,i)=>record(Object.fromEntries(hdr.map((h,j)=>[h,r[j]??''])),i));format='CSV';
 }else if(text.trimStart().startsWith('[')){try{const a=JSON.parse(text);if(Array.isArray(a)){all=a.map((o,i)=>typeof o==='object'&&o!==null?record(o,i):plain(String(o),i));format='JSON array';}}catch{/* plain log */}}
 if(!all.length){
  const lines=text.split(/\r?\n/).filter(x=>x.trim());let jsonCount=0;
  for(const line of lines){if(/^\s+(?:at |\.\.\.|Caused by:)/.test(line)&&all.length){all.at(-1).message+='\n'+line.trim();continue}
   if(line.trimStart().startsWith('{')){try{const o=JSON.parse(line);all.push(record(o,all.length,line));jsonCount++;continue}catch{}}
   all.push(plain(line,all.length));
  }
  if(jsonCount===all.length)format='JSON Lines';else if(jsonCount)format='Mixed logs';
 }
 if(!all.length)throw Error('No log entries found.');
 const originalCount=all.length;
 return {rows:all.slice(0,MAX_ROWS),originalCount,format};
}
export function normalize(text){
 return text.toLowerCase().replace(/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/gi,' uuid ').replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g,' ip ').replace(/\b0x[0-9a-f]+\b/g,' hex ').replace(/\b[0-9a-f]{12,}\b/gi,' hash ').replace(/\b\d+(?:\.\d+)?\b/g,' num ').replace(/[^a-z0-9_/-]+/g,' ').trim().replace(/\s+/g,' ');
}
function tokens(s){const words=s.split(/\s+/).filter(Boolean);return [...words,...words.slice(1).map((w,i)=>words[i]+' '+w)]}
function createVectors(templates){
 const docs=templates.map(x=>tokens(x.key)),df=new Map();
 docs.forEach(d=>new Set(d).forEach(t=>df.set(t,(df.get(t)||0)+1)));
 return docs.map(d=>{const tf=new Map();d.forEach(t=>tf.set(t,(tf.get(t)||0)+1));let norm=0;
  for(const [t,c] of tf){const w=(1+Math.log(c))*(Math.log((1+docs.length)/(1+df.get(t)))+1);tf.set(t,w);norm+=w*w}
  norm=Math.sqrt(norm)||1;for(const [t,w] of tf)tf.set(t,w/norm);return tf});
}
function cosine(a,b){if(a.size>b.size)[a,b]=[b,a];let s=0;for(const [k,v] of a)s+=v*(b.get(k)||0);return Math.min(1,s)}
export function dbscan(templates,eps=.50,minPts=3){
 const vs=createVectors(templates),cache=new Map(),labels=new Int32Array(templates.length).fill(-2);
 const neighbors=i=>{if(cache.has(i))return cache.get(i);const n=[];for(let j=0;j<vs.length;j++)if(i===j||1-cosine(vs[i],vs[j])<=eps)n.push(j);cache.set(i,n);return n};
 const enough=n=>n.reduce((s,j)=>s+templates[j].rows.length,0)>=minPts;
 let group=0;
 for(let i=0;i<vs.length;i++){if(labels[i]!==-2)continue;let near=neighbors(i);if(!enough(near)){labels[i]=-1;continue}
  labels[i]=group;const q=[...near],seen=new Set(q);
  for(let k=0;k<q.length;k++){const j=q[k];if(labels[j]===-1)labels[j]=group;if(labels[j]!==-2)continue;labels[j]=group;const nj=neighbors(j);if(enough(nj))for(const x of nj)if(!seen.has(x)){seen.add(x);q.push(x)}}
  group++;
 }
 return labels;
}
function rng(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
const c=n=>n<=1?0:n===2?1:2*(Math.log(n-1)+0.5772156649)-2*(n-1)/n;
function isolationForest(features,seed=42,numTrees=100){
 const rand=rng(seed),sampleSize=Math.min(features.length,128),depthCap=Math.ceil(Math.log2(sampleSize)),dim=features[0].length;
 function grow(ids,depth){
  if(ids.length<=1||depth>=depthCap)return {size:ids.length};
  const valid=[];for(let f=0;f<dim;f++){let lo=Infinity,hi=-Infinity;for(const id of ids){const v=features[id][f];if(v<lo)lo=v;if(v>hi)hi=v}if(hi>lo)valid.push([f,lo,hi])}
  if(!valid.length)return {size:ids.length};const [f,lo,hi]=valid[Math.floor(rand()*valid.length)],cut=lo+(hi-lo)*(0.000001+rand()*.999998);
  const left=[],right=[];ids.forEach(id=>(features[id][f]<cut?left:right).push(id));
  if(!left.length||!right.length)return {size:ids.length};return {f,cut,left:grow(left,depth+1),right:grow(right,depth+1)};
 }
 function depth(node,row,d=0){if('size'in node)return d+c(node.size);return depth(row[node.f]<node.cut?node.left:node.right,row,d+1)}
 if(features.length<2)return features.map(()=>0);
 const trees=[];for(let t=0;t<numTrees;t++){const ids=features.map((_,i)=>i);for(let i=0;i<sampleSize;i++){const j=i+Math.floor(rand()*(ids.length-i));[ids[i],ids[j]]=[ids[j],ids[i]]}trees.push(grow(ids.slice(0,sampleSize),0))}
 return features.map(row=>2**(-(trees.reduce((s,t)=>s+depth(t,row),0)/trees.length)/(c(sampleSize)||1)));
}
export function analyze(rows,opts={},onProgress=()=>{}){
 onProgress(1);
 const contamination=opts.contamination??.1,eps=opts.eps??.50,minPts=opts.minPts??3;
 const normalized=rows.map(r=>normalize(r.message)),map=new Map();
 rows.forEach((r,i)=>{const key=normalized[i]||'(empty)';if(!map.has(key))map.set(key,{key,rows:[]});map.get(key).rows.push(i)});
 const templates=[...map.values()],labels=dbscan(templates,eps,minPts),clusterByRow=new Int32Array(rows.length).fill(-1),freq=new Map(),density=new Map(),services=new Map();
 templates.forEach((t,i)=>{t.rows.forEach(r=>clusterByRow[r]=labels[i]);freq.set(t.key,t.rows.length)});
 rows.forEach(r=>{const b=r.time===null?null:Math.floor(r.time/60000);if(b!==null)density.set(b,(density.get(b)||0)+1);services.set(r.service,(services.get(r.service)||0)+1)});
 const f=rows.map((r,i)=>[Math.log1p(freq.get(normalized[i])||1),Math.log1p(r.message.length),Math.log1p(r.latency),({DEBUG:0,TRACE:0,INFO:1,WARN:2,ERROR:3,FATAL:4,UNKNOWN:1}[r.level]),Math.log1p(services.get(r.service)),r.time===null?0:Math.log1p(density.get(Math.floor(r.time/60000))||0),(r.message.match(/\d/g)||[]).length/Math.max(1,r.message.length),(r.message.match(/[^\w\s]/g)||[]).length/Math.max(1,r.message.length),new Set(normalized[i].split(' ')).size]);
 onProgress(2);
 const scores=isolationForest(f);
 const order=scores.map((s,i)=>[s,i]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]);const flags=new Set();
 if(rows.length>=5&&order[0][0]-order.at(-1)[0]>1e-7){const n=Math.max(1,Math.ceil(rows.length*contamination)),cut=order[n-1][0];order.forEach(([s,i])=>{if(s>=cut&&s>order.at(-1)[0]+1e-7)flags.add(i)})}
 onProgress(3);
 const entries=rows.map((r,i)=>({...r,score:scores[i],anomaly:flags.has(i),cluster:clusterByRow[i]}));
 const clusters=new Map();
 entries.forEach(r=>{if(r.cluster<0)return;if(!clusters.has(r.cluster))clusters.set(r.cluster,{id:r.cluster,entries:[]});clusters.get(r.cluster).entries.push(r)});
 const groups=[...clusters.values()].map(g=>{const count=new Map();for(const r of g.entries)count.set(r.message,(count.get(r.message)||0)+1);
  return {id:g.id,count:g.entries.length,errors:g.entries.filter(r=>['ERROR','FATAL'].includes(r.level)).length,anomalies:g.entries.filter(r=>r.anomaly).length,representative:[...count.entries()].sort((a,b)=>b[1]-a[1])[0][0],service:[...new Set(g.entries.map(r=>r.service))].join(', ')}}).sort((a,b)=>b.count-a.count);
 const severity=Object.fromEntries(LEVELS.map(l=>[l,entries.filter(r=>r.level===l).length]));
 let evaluation=null;const truth=entries.filter(r=>r.truth!==null);if(truth.length===entries.length&&truth.some(r=>r.truth)&&truth.some(r=>!r.truth)){const tp=truth.filter(r=>r.truth&&r.anomaly).length,fp=truth.filter(r=>!r.truth&&r.anomaly).length,fn=truth.filter(r=>r.truth&&!r.anomaly).length,tn=truth.filter(r=>!r.truth&&!r.anomaly).length;evaluation={tp,fp,fn,tn,precision:tp/Math.max(1,tp+fp),recall:tp/Math.max(1,tp+fn)}}
 return {entries,groups,severity,anomalyCount:flags.size,errorCount:severity.ERROR+severity.FATAL,noiseCount:entries.filter(r=>r.cluster<0).length,templateCount:templates.length,evaluation,features:f,settings:{contamination,eps,minPts}};
}
export function trend(rows,bins=20){
 const timed=rows.filter(r=>r.time!==null);const source=timed.length?timed:rows;
 if(!source.length)return [];
 let lo=timed.length?Math.min(...timed.map(r=>r.time)):0,hi=timed.length?Math.max(...timed.map(r=>r.time)):source.length-1;
 const span=Math.max(1,hi-lo+1);const a=Array.from({length:bins},(_,i)=>({label:timed.length?new Date(lo+span*i/bins).toISOString().slice(11,16):'#'+Math.round(lo+span*i/bins),total:0,errors:0,anomaly:0}));
 source.forEach((r,i)=>{const j=Math.min(bins-1,Math.floor(((timed.length?r.time:i)-lo)*bins/span)),b=a[Math.max(0,j)];b.total++;if(['ERROR','FATAL'].includes(r.level))b.errors++;if(r.anomaly)b.anomaly++});return a;
}
