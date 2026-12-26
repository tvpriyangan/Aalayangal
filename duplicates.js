/* Duplicate-temple check. Turns Tamil and English spellings into one rough sound-form,
   so "ஸ்ரீ முருகன் கோவில்", "Murugan Kovil" and "Murukan Koyil" all compare as equal. */
const CONS={"க":"k","ங":"n","ச":"s","ஞ":"n","ட":"t","ண":"n","த":"t","ந":"n","ப":"p","ம":"m","ய":"y","ர":"r","ல":"l","வ":"v","ழ":"l","ள":"l","ற":"r","ன":"n","ஜ":"s","ஷ":"s","ஸ":"s","ஶ":"s","ஹ":"h"};
const VOW={"அ":"a","ஆ":"a","இ":"i","ஈ":"i","உ":"u","ஊ":"u","எ":"e","ஏ":"e","ஐ":"ai","ஒ":"o","ஓ":"o","ஔ":"au"};
const SIGN={"ா":"a","ி":"i","ீ":"i","ு":"u","ூ":"u","ெ":"e","ே":"e","ை":"ai","ொ":"o","ோ":"o","ௌ":"au","்":""};

function latin(s){let o="";const c=[...s.normalize("NFC").toLowerCase().replace(/ற்ற/g,"த்த")];
  for(let i=0;i<c.length;i++){
    if(CONS[c[i]]){o+=CONS[c[i]];if(c[i+1] in SIGN)o+=SIGN[c[++i]];else o+="a"}
    else if(VOW[c[i]])o+=VOW[c[i]];
    else o+=c[i]}
  return o.normalize("NFD").replace(/[\u0300-\u036f]/g,"")}

function sound(w){return latin(w).replace(/[^a-z0-9]/g,"")
  .replace(/zh/g,"l").replace(/tch/g,"ch").replace(/ch|sh/g,"s").replace(/ph|bh/g,"p").replace(/h/g,"")
  .replace(/ee/g,"i").replace(/oo|ou|au/g,"u").replace(/a[iy](?=y|[^aeiou]|$)/g,"a")
  .replace(/x/g,"ks").replace(/[gcq]/g,"k").replace(/[jz]/g,"s").replace(/d/g,"t").replace(/[bf]/g,"p").replace(/w/g,"v")
  .replace(/e/g,"i").replace(/o/g,"u").replace(/i(?=[au])/g,"iy").replace(/(.)\1+/g,"$1")}
const words=s=>String(s||"").split(/[^\p{L}\p{M}\p{N}]+/u).map(sound).filter(Boolean);

const list=s=>[...new Set(words(s))].sort((a,b)=>b.length-a.length);
const PLACE=list("கோவில் கோயில் ஆலயம் ஆலயங்கள் தேவஸ்தானம் தேவாலயம் கோட்டம் kovil koil koyil kovilu temple alayam aalayam devasthanam thevasthanam");
const TITLE=list("ஸ்ரீ ஸ்ரீமத் திரு அருள்மிகு அருள்மிக்க சுவாமி சாமி அம்மன் அம்பாள் அம்பிகை sri shri shree sree siri thiru arulmigu arulmiku swami swamy suwami samy saami amman ambal ambaal the");
const has=(a,x)=>a.includes(x);
/* drop generic words, also when joined to the end of the name (பிள்ளையார்கோவில்) */
function strip(ws,drop){let r=ws.filter(w=>!has(drop,w));if(!r.length)return ws.join("");
  let s=r.join(""),again=true;
  while(again){again=false;for(const d of drop)if(d.length>3&&s.endsWith(d)&&s.length-d.length>=3){s=s.slice(0,-d.length);again=true;break}}
  return s.replace(/iy$/,"i")}

export function similarity(a,b){if(a===b)return a?1:0;if(!a||!b)return 0;
  let p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(p[j]+1,n[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=n}
  return 1-p[b.length]/Math.max(a.length,b.length)}

/* different names of one deity: never rejected on this alone, only asked about */
const DEITY=["முருகன் கந்த ஸ்கந்த சுப்பிரமணிய subramaniya வேலாயுத கதிர்வேல் ஆறுமுக சண்முக","பிள்ளையார் விநாயக கணேச கணபதி","சிவன் ஈஸ்வர ஈசன்","விஷ்ணு பெருமாள் கிருஷ்ண நாராயண","வைரவர் பைரவர் bhairavar"].map(words);
const deity=s=>DEITY.findIndex(g=>g.some(d=>s.includes(d)));

const gsCode=s=>{const m=latin(String(s||"")).match(/([a-z]{0,4})[\s\/.-]*(\d+)\s*([a-z]?)(?![a-z0-9])/);return m?m[1]+m[2]+m[3]:""};
const mapKey=s=>String(s||"").trim().replace(/^https?:\/\/(www\.)?/i,"").replace(/[?&](g_st|utm_[a-z]+|entry)=[^&]*/g,"").replace(/\/$/,"");

function sameVillage(a,b){const x=words(a),y=words(b),s=x.join(""),t=y.join("");
  if(similarity(s,t)>=.8)return true;
  const [p,q]=x.length<y.length?[x,y]:[y,x];           // "கொக்குவில்" / "கொக்குவில் கிழக்கு"
  return p.length>0&&p.join("").length>=4&&p.every(w=>q.some(v=>similarity(w,v)>=.85))}

/* "same" | "maybe" | "no" */
function compareNames(a,b){
  const vill=[...words(a.village),...words(b.village)];
  const cut=n=>{const w=words(n),r=w.filter(x=>!vill.some(v=>v.length>3&&similarity(x,v)>=.85));
    return r.some(x=>!has(PLACE,x)&&!has(TITLE,x))?r:w};
  const core=ws=>ws.some(w=>!has(PLACE,w)&&!has(TITLE,w))?strip(ws,[...PLACE,...TITLE]):strip(ws,PLACE);
  const x=cut(a.name),y=cut(b.name),p=core(x),q=core(y),s=similarity(p,q);
  if(s>=.84)return "same";
  const f=strip(x,PLACE),g=strip(y,PLACE),[m,n]=f.length<g.length?[f,g]:[g,f];
  if(s>=.7||(m.length>=4&&n.includes(m))||(Math.min(p.length,q.length)>=4&&(p.includes(q)||q.includes(p))))return "maybe";
  const d=deity(p);return d>=0&&d===deity(q)?"maybe":"no"}

/* "same" = reject, "maybe" = ask the user, "no" = different temple */
export function compareTemples(a,b){
  if(a.district!==b.district)return "no";
  const n=compareNames(a,b),ga=gsCode(a.gs),gb=gsCode(b.gs),ma=mapKey(a.map);
  if(ma&&ma===mapKey(b.map))return n==="no"?"maybe":"same";
  if(n==="no"||!(sameVillage(a.village,b.village)||(ga&&ga===gb)))return "no";
  return n==="same"&&!(ga&&gb&&ga!==gb)?"same":"maybe"}

export function findDuplicates(rec,all){const same=[],maybe=[];
  for(const t of all){const r=compareTemples(rec,t);if(r==="same")same.push(t);else if(r==="maybe")maybe.push(t)}
  return {same,maybe}}

/* the public index holds only these fields: no mobile, priest or collector */
export const indexOf=r=>({name:r.name,village:r.village,district:r.district,gs:r.gs||"",map:r.map||""});

/* same temple details -> same record id, so two people saving at once cannot both succeed */
export async function templeId(r){
  const k=[r.district,words(r.village).join(""),words(r.name).join(""),gsCode(r.gs)].join("|");
  const h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(k));
  return [...new Uint8Array(h)].slice(0,16).map(x=>x.toString(16).padStart(2,"0")).join("")}
