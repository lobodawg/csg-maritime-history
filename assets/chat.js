/* "Ask the archive": a small search-and-answer widget. Everything runs in the browser against the data this page already loads
   (window.TIMELINE, HERITAGE, MUSEUM, VIDEOS, ENTRY_GAL). It is a keyword search, not a person and not an AI. It makes no network requests,
   sets no cookies and stores nothing. */
(function(){
"use strict";
var W=window,T=W.TIMELINE||[],H=W.HERITAGE||[],FQ=W.FAQ||[],V=W.VIDEOS||[],EG=W.ENTRY_GAL||{},M=W.MUSEUM||{};
function strip(h){var t=document.createElement("div");t.innerHTML=h;return (t.textContent||"").replace(/\s+/g," ").trim();}
var CAT={D:"Drill",M:"Mission",V:"Vessel acquisition",X:"Maintenance",A:"Admin"};
var MON=["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
var MONNAME={january:"jan",february:"feb",march:"mar",april:"apr",june:"jun",july:"jul",august:"aug",september:"sep",sept:"sep",october:"oct",november:"nov",december:"dec",jan:"jan",feb:"feb",mar:"mar",apr:"apr",may:"may",jun:"jun",jul:"jul",aug:"aug",sep:"sep",oct:"oct",nov:"nov",dec:"dec"};
var STOP={};("a an the of to in on at for from by with and or but if so as is are was were be been being am do does did done doing has have had having will would can could should shall may might must what whats when where who whom whose which why how whether tell me my us we our you your i it its this that these those there their they them he she his her about any some please show find search give list get got know info information happen happened happening mention mentioned mentions happens ask want need look looking let lets up out into than then also ever really just much many more most other another there here yes no not nor too very")
  .split(" ").forEach(function(w){STOP[w]=1;});
var VIDW={video:1,videos:1,watch:1,film:1,films:1,youtube:1,clip:1,clips:1,footage:1};
var PHW={photo:1,photos:1,picture:1,pictures:1,pic:1,pics:1,image:1,images:1,photograph:1,photographs:1};
/* aliases: every phrase in a group stands in for the others (at a lower weight) */
var GROUPS=[["marcom","marscom","maritime command","maritime component","maritime support command"],["csg","casg","csmr","state guard","california state guard"],["sf","san francisco","san fran"],["mlb","motor lifeboat","motor life boat"],["mccone","maritime coastal command"],["vallejo","vmm","vallejo municipal marina"],["uta","drill","drill weekend","unit training assembly"],["move","relocate","transfer","home port"],["rb160","rrb","rescue boat"],["smoy","service member of the year"],["nhd1","north harbor","north harbor det"],["fleet week","sffw"],["uscg","coast guard"],["ftx","annual training"],["boat","vessel"],["47","forty seven"],["first","1st"],["second","2nd"],["third","3rd"]];

function norm(s){s=String(s).toLowerCase().replace(/[\u2019']s\b/g,"").replace(/[\u2019']/g,"");
  s=s.replace(/calguard/g,"cal guard").replace(/haul[\s-]?outs?/g,"haulout").replace(/swift[\s-]?water/g,"swiftwater").replace(/\bmcc[\s-]?(one|1)\b/g,"mccone").replace(/\bnhd[\s-]?(one|1)\b/g,"nhd1").replace(/\bsf\.?\b/g,"sf");
  return s.replace(/[^a-z0-9]+/g," ").trim();}
function stem(w){
  if(/^\d/.test(w))return w.replace(/^0+(?=\d)/,"");
  if(MONNAME[w])return MONNAME[w];
  if(w.length>4&&/ies$/.test(w))w=w.slice(0,-3)+"y";
  else if(w.length>4&&/sses$/.test(w))w=w.slice(0,-2);
  else if(w.length>3&&/s$/.test(w)&&!/(ss|us|is)$/.test(w))w=w.slice(0,-1);
  if(w.length>5&&/ing$/.test(w))w=w.slice(0,-3);
  else if(w.length>4&&/ed$/.test(w))w=w.slice(0,-2);
  if(w.length>4&&/(.)\1$/.test(w)&&!/(ss|ll)$/.test(w))w=w.slice(0,-1);
  if(w.length>3&&/e$/.test(w))w=w.slice(0,-1);
  return w;}
function words(s){var n=norm(s);return n?n.split(" "):[];}
function stems(s){return words(s).map(stem);}
function isYear(w){return /^(1[6-9]\d\d|20[0-3]\d)$/.test(w);}
function fmt(d){var p=String(d).split("-");if(p.length===3)return p[2]+" "+MON[+p[1]-1]+" "+p[0];if(p.length===2)return MON[+p[1]-1]+" "+p[0];return d;}
function yearsOf(y){var m=String(y).match(/^(\d{4})(?:\D+(\d{2,4}))?/);if(!m)return[];var a=+m[1],b=a;if(m[2]){b=m[2].length===2?Math.floor(a/100)*100+(+m[2]):+m[2];}var o=[];for(var i=a;i<=b&&i<a+60;i++)o.push(String(i));return o;}

/* ---- index (built on first use) ---- */
var docs=null,IDF={},VOCAB=[],GMAP={},G2I={};
function build(){
  if(docs)return;docs=[];
  GROUPS.forEach(function(g,gi){g.forEach(function(p){GMAP[stems(p).join(" ")]=gi;});});
  Object.keys(EG).forEach(function(k){(EG[k].i||[]).forEach(function(i){(G2I[i]=G2I[i]||[]).push(k);});});
  function doc(kind,i,sort,yrs){var d={k:kind,i:i,sort:sort,yrs:yrs,f:{},txt:" "};docs.push(d);return d;}
  function add(d,s,w,txt){var a=stems(s);a.forEach(function(k){var e=d.f[k]||(d.f[k]={w:0,n:0});if(w>e.w)e.w=w;e.n++;});if(txt)d.txt+=a.join(" ")+" ";}
  T.forEach(function(r,i){var y=r.d.slice(0,4),d=doc("t",i,r.d,[y]);
    add(d,r.p||"",4);add(d,r.l||"",3);add(d,r.v||"",3);add(d,y,4);
    var pp=r.d.split("-");if(pp[1])add(d,MON[+pp[1]-1],3);if(pp[2])add(d,pp[2],3);
    add(d,r.e,1.5,true);add(d,(r.s||[]).join(" "),1);add(d,(CAT[r.c]||""),1);
    (r.a||[]).forEach(function(x){add(d,x.t,2);});
    (G2I[i]||[]).forEach(function(k){EG[k].p.forEach(function(p){add(d,p.t,1);});});});
  H.forEach(function(h,i){var ys=yearsOf(h.y),d=doc("h",i,ys[0]||"0",ys);
    add(d,h.h,4);ys.forEach(function(y){add(d,y,4);});add(d,h.b,1.5,true);(h.s||[]).forEach(function(k){if(M[k])add(d,M[k].t,1);});});
  FQ.forEach(function(f,i){var d=doc("f",i,"0",[]);add(d,f.q,4);add(d,f.tags||"",3);add(d,strip(f.a),1.5,true);});
  V.forEach(function(v,i){var ys=[v.y,(v.u||"").slice(0,4)].filter(Boolean),d=doc("v",i,v.u||"0",v.y?[v.y]:ys);
    add(d,v.t,4);add(d,v.c,1.5);add(d,v.n,1.5,true);add(d,v.y||"",3);add(d,(v.u||"").slice(0,4),1);});
  var df={};docs.forEach(function(d){Object.keys(d.f).forEach(function(k){df[k]=(df[k]||0)+1;});});
  VOCAB=Object.keys(df);VOCAB.forEach(function(k){IDF[k]=Math.log(1+docs.length/df[k]);});
}
function ed1(a,b){var la=a.length,lb=b.length;if(Math.abs(la-lb)>1)return false;var i=0;while(i<la&&i<lb&&a[i]===b[i])i++;
  if(la===lb)return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
  return la>lb?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);}

/* ---- query ---- */
function parse(q){
  build();
  var raw=words(q).slice(0,24),flags={video:false,photo:false},items=[];
  raw.forEach(function(w,i){
    if(VIDW[w]){flags.video=true;return;}if(PHW[w]){flags.photo=true;return;}
    if(w==="may"){var nb=(raw[i-1]||"")+" "+(raw[i+1]||"");if(!/\d/.test(nb))return;}
    else if(STOP[w])return;
    items.push({w:w,k:stem(w)});});
  var terms=[],i=0,years=[];
  while(i<items.length){
    var hit=null;
    for(var n=Math.min(3,items.length-i);n>=1&&!hit;n--){var key=items.slice(i,i+n).map(function(x){return x.k;}).join(" ");if(GMAP.hasOwnProperty(key))hit={n:n,key:key,g:GMAP[key]};}
    if(hit){var alts=[];GROUPS[hit.g].forEach(function(p){var k=stems(p);alts.push({k:k,w:k.join(" ")===hit.key?1:.6});});
      terms.push({type:"w",label:items.slice(i,i+hit.n).map(function(x){return x.w;}).join(" "),alts:alts});i+=hit.n;continue;}
    var it=items[i],t={type:"w",label:it.w,alts:[{k:[it.k],w:1}]};
    if(isYear(it.w)){t.type="y";years.push(it.w);}
    else if(MONNAME[it.w])t.type="m";
    else if(!IDF[it.k]){
      var seen={};if(it.k.length>=4)VOCAB.forEach(function(v){if(v!==it.k&&v.indexOf(it.k)===0&&!/^\d/.test(v)&&t.alts.length<9&&!seen[v]){seen[v]=1;t.alts.push({k:[v],w:.6});}});
      if(it.k.length>=5)VOCAB.forEach(function(v){if(!seen[v]&&(ed1(it.k,v)||ed1(it.w,v)||ed1(it.w.replace(/s$/,""),v))&&t.alts.length<9){seen[v]=1;t.alts.push({k:[v],w:.5});}});}
    terms.push(t);i++;}
  return {q:q,terms:terms,years:years,flags:flags};
}
function scoreDoc(d,Q){
  var tot=0,hit={},cN=0,cM=0,wN=0,wM=0,prev=null;
  Q.terms.forEach(function(t){
    var best=0,ba=null,content=t.type==="w",tw=0;if(content){cN++;t.alts.forEach(function(a){var x=0;a.k.forEach(function(k){x+=IDF[k]||0;});x/=a.k.length;if(a.w===1||!tw)tw=Math.max(tw,x);});if(!tw)tw=2.5;wN+=tw;}
    t.alts.forEach(function(a){var w=1e9,n=0,idf=0,ok=true;
      a.k.forEach(function(k){var e=d.f[k];if(!e){ok=false;return;}w=Math.min(w,e.w);n=Math.max(n,e.n);idf+=IDF[k];});
      if(!ok)return;var v=a.w*(idf/a.k.length)*w*(1+.2*Math.min(3,n-1));if(v>best){best=v;ba=a;}});
    if(best>0){tot+=best;if(content){cM++;wM+=tw;}ba.k.forEach(function(k){hit[k]=1;});
      if(prev&&content&&prev.ok&&t.alts.length&&ba.k.length===1&&prev.k.length===1&&d.txt.indexOf(" "+prev.k[0]+" "+ba.k[0]+" ")>=0)tot+=.8*Math.min(IDF[prev.k[0]],IDF[ba.k[0]])*1.5;}
    prev=best>0&&content?{ok:true,k:ba.k}:null;});
  if(cN>0){if(!cM)return null;var cov=wM/wN;tot*=.3+.7*cov*cov;}
  else if(!tot)return null;
  if(Q.years.length){var ym=Q.years.some(function(y){return d.yrs.indexOf(y)>=0;});if(cN===0&&!ym)return null;tot*=ym?1.4:.55;}
  if(Q.flags.video&&d.k==="v")tot*=2.5;
  if(Q.flags.photo&&d.k==="t"&&G2I[d.i])tot*=1.6;
  return {score:tot,hit:hit};
}
/* returns {results:[{k,i,score,hit}], total, kind:"none"|"empty"|"list"|"year"|"videos"|"photos", ...} */
function search(q){
  var Q=parse(String(q||"").slice(0,200)),content=Q.terms.filter(function(t){return t.type==="w";}).length;
  if(!Q.terms.length&&!Q.flags.video&&!Q.flags.photo)return {kind:"empty",results:[],total:0,Q:Q};
  if(!Q.terms.length&&Q.flags.photo&&!Q.flags.video)return {kind:"photos",results:[],total:0,Q:Q};
  var out=[];
  if(!Q.terms.length&&Q.flags.video){V.forEach(function(v,i){out.push({k:"v",i:i,score:(v.g==="m"?2:1),hit:{},sort:v.u||""});});
    out.sort(function(a,b){return b.score-a.score||(a.sort<b.sort?1:-1);});return {kind:"videos",results:out.slice(0,5),total:out.length,Q:Q};}
  docs.forEach(function(d){var s=scoreDoc(d,Q);if(s)out.push({k:d.k,i:d.i,score:s.score,hit:s.hit,sort:d.sort});});
  out.sort(function(a,b){return b.score-a.score||(a.sort<b.sort?-1:1);});
  if(!out.length)return {kind:"none",results:[],total:0,Q:Q};
  var top=out[0].score,keep=out.filter(function(r,i){return i<3||r.score>=top*.3;}).slice(0,5);
  var onlyYear=content===0&&Q.years.length===1&&Q.terms.every(function(t){return t.type==="y";});
  return {kind:onlyYear?"year":"list",year:onlyYear?Q.years[0]:null,results:keep,total:out.length,Q:Q};
}
W.CSGAsk={search:search,parse:parse,stem:stem,norm:norm};
if(typeof document==="undefined")return;

/* ---- interface ---- */
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function marked(parent,text,hit){
  var re=/[A-Za-z0-9]+/g,last=0,m;
  while((m=re.exec(text))){var k=stem(m[0].toLowerCase());
    if(hit[k]&&!STOP[m[0].toLowerCase()]){if(m.index>last)parent.appendChild(document.createTextNode(text.slice(last,m.index)));parent.appendChild(el("mark",null,m[0]));last=m.index+m[0].length;}}
  if(last<text.length)parent.appendChild(document.createTextNode(text.slice(last)));}
function snippet(text,hit){
  var re=/[A-Za-z0-9]+/g,m,pos=-1;
  while((m=re.exec(text))){if(hit[stem(m[0].toLowerCase())]&&!STOP[m[0].toLowerCase()]){pos=m.index;break;}}
  var s=0,e=Math.min(text.length,230);
  if(pos>70){s=text.lastIndexOf(" ",pos-60);if(s<0)s=0;e=Math.min(text.length,s+240);}
  if(e<text.length){var c=text.lastIndexOf(" ",e);if(c>s+100)e=c;}
  return {t:text.slice(s,e).trim(),pre:s>0,post:e<text.length};}
function card(r){
  var a=el("article","ask-card"),meta=el("p","ask-meta"),txt,hit=r.hit,go=el("p","ask-links"),title=null,extra=null;
  if(r.k==="t"){var t=T[r.i];txt=t.e;meta.appendChild(el("time",null,fmt(t.d)));meta.appendChild(el("span","ask-kind","Timeline \u00B7 "+(CAT[t.c]||"")));
    var bits=[];if(t.l)bits.push("Where: "+t.l);if(t.p)bits.push("People: "+t.p);
    if(bits.length){var ml=bits.join("  \u00B7  ");if(stems(ml).some(function(k){return hit[k];})){extra=el("p","ask-sub");marked(extra,ml,hit);}}
    var g=el("a","ask-go","Go to entry");g.href="#tl-"+r.i;g.addEventListener("click",function(e){e.preventDefault();jump(function(){return W.CSG_NAV&&W.CSG_NAV.entry(r.i);});});go.appendChild(g);}
  else if(r.k==="h"){var h=H[r.i];txt=h.b;title=h.h;meta.appendChild(el("time",null,h.y));meta.appendChild(el("span","ask-kind","Heritage"));
    var g2=el("a","ask-go","Go to entry");g2.href="#her-"+r.i;g2.addEventListener("click",function(e){e.preventDefault();jump(function(){return W.CSG_NAV&&W.CSG_NAV.heritage(r.i);});});go.appendChild(g2);}
  else if(r.k==="f"){var fq=FQ[r.i];txt=strip(fq.a);title=fq.q;meta.appendChild(el("span","ask-kind","FAQ"));
    var g4=el("a","ask-go","Go to entry");g4.href="#faq-"+r.i;g4.addEventListener("click",function(e){e.preventDefault();jump(function(){return W.CSG_NAV&&W.CSG_NAV.faq&&W.CSG_NAV.faq(r.i);});});go.appendChild(g4);}
  else{var v=V[r.i];txt=v.n;title=v.t;meta.appendChild(el("time",null,v.y||fmt(v.u)));meta.appendChild(el("span","ask-kind","Video \u00B7 "+v.c));
    var yt=el("a","ask-go","\u25B6 Watch on "+(v.site||"YouTube"));yt.href=v.url||"https://www.youtube.com/watch?v="+v.id;yt.target="_blank";yt.rel="noopener";go.appendChild(yt);
    if(v.ti!=null&&T[v.ti]){var g3=el("a","ask-go alt","Go to timeline entry");g3.href="#tl-"+v.ti;g3.addEventListener("click",function(e){e.preventDefault();jump(function(){return W.CSG_NAV&&W.CSG_NAV.entry(v.ti);});});go.appendChild(g3);}}
  a.appendChild(meta);
  if(title){var ti=el("p","ask-title");marked(ti,title,hit);a.appendChild(ti);}
  var sn=snippet(txt||"",hit),p=el("p","ask-snip");if(sn.pre)p.appendChild(document.createTextNode("\u2026"));marked(p,sn.t,hit);if(sn.post)p.appendChild(document.createTextNode("\u2026"));
  a.appendChild(p);if(extra)a.appendChild(extra);a.appendChild(go);return a;}

var btn,panel,log,input,lastFocus=null;
function jump(fn){close(true);setTimeout(function(){fn();},60);}
function say(who,text){var m=el("div","ask-msg "+who);if(text!=null)m.appendChild(el("p",null,text));log.appendChild(m);return m;}
function toEnd(m){log.scrollTop=m?Math.max(0,m.offsetTop-8):log.scrollHeight;}
function linkBtn(parent,label,href,fn){var a=el("a","ask-go",label);a.href=href;a.addEventListener("click",function(e){e.preventDefault();jump(fn);});parent.appendChild(a);}
function ask(q){
  q=String(q||"").trim();if(!q)return;
  var u=say("user",q);u.setAttribute("aria-label","You asked");
  var res=search(q),m=say("bot");
  var q2=q.length>80?q.slice(0,80)+"\u2026":q;
  if(res.kind==="empty")m.appendChild(el("p",null,"Give me a name, a year, a place or an event to look for, for example \u201CCoggan\u201D, \u201C2019\u201D or \u201CMorro Bay\u201D."));
  else if(res.kind==="photos"){m.appendChild(el("p",null,"Photos are in the Gallery, and many timeline entries carry a photo thumbnail. Add a name, place or year, such as \u201Cphotos Fleet Week\u201D, and I\u2019ll find the entries."));var p=el("p","ask-links");linkBtn(p,"Open the Gallery","#gallery",function(){var g=document.getElementById("gallery");if(g)g.scrollIntoView();});m.appendChild(p);}
  else if(res.kind==="none"){m.appendChild(el("p",null,"I couldn\u2019t find anything in the archive for \u201C"+q2+"\u201D. Try a name, a year or a place, for example \u201CRio Vista\u201D, \u201C2021\u201D or \u201CHornet\u201D."));}
  else{
    var n=res.results.length,intro;
    if(res.kind==="videos")intro="Here are "+n+" of the "+res.total+" videos on this site.";
    else if(res.kind==="year")intro=res.total+" archive items mention "+res.year+". Here "+(n===1?"is the first":"are the first "+n)+".";
    else intro=(n===1?"Here is the closest match":"Here are the closest matches")+" in the archive for \u201C"+q2+"\u201D"+(res.total>n?" ("+res.total+" items matched, best "+n+" shown)":"")+".";
    m.appendChild(el("p",null,intro));
    res.results.forEach(function(r){m.appendChild(card(r));});
    var f=el("p","ask-links");
    if(res.kind==="year")linkBtn(f,"Show all "+res.year+" entries in the timeline","#timeline",function(){return W.CSG_NAV&&W.CSG_NAV.year(res.year);});
    if(res.kind==="videos")linkBtn(f,"Open the Videos section","#videos",function(){var g=document.getElementById("videos");if(g)g.scrollIntoView();});
    if(f.firstChild)m.appendChild(f);
    if(res.kind==="list"&&res.total>n)m.appendChild(el("p","ask-hint","Add a year, name or place to narrow it down."));}
  toEnd(m);}
function open(){panel.hidden=false;btn.setAttribute("aria-expanded","true");btn.classList.add("open");lastFocus=document.activeElement;input.focus();}
function close(noFocus){if(panel.hidden)return;panel.hidden=true;btn.setAttribute("aria-expanded","false");btn.classList.remove("open");if(!noFocus)btn.focus();}
function init(){
  btn=el("button","ask-btn");btn.type="button";btn.setAttribute("aria-expanded","false");btn.setAttribute("aria-controls","ask-panel");
  btn.appendChild(el("span","ask-ico","\u2693"));btn.appendChild(el("span",null,"Ask the archive"));
  panel=el("section","ask-panel");panel.id="ask-panel";panel.hidden=true;panel.setAttribute("role","dialog");panel.setAttribute("aria-label","Ask the archive");
  var head=el("div","ask-head");head.appendChild(el("h2",null,"Ask the archive"));
  var x=el("button","ask-x","\u00D7");x.type="button";x.setAttribute("aria-label","Close Ask the archive");x.addEventListener("click",function(){close();});head.appendChild(x);
  log=el("div","ask-log");log.setAttribute("role","log");log.setAttribute("aria-live","polite");log.tabIndex=0;log.setAttribute("aria-label","Conversation");
  var form=el("form","ask-form");form.setAttribute("autocomplete","off");
  var lab=el("label","ask-vh","Your question");lab.htmlFor="ask-input";
  input=el("input");input.id="ask-input";input.type="text";input.maxLength=200;input.placeholder="Ask about a name, place or year";input.setAttribute("enterkeyhint","search");
  var go=el("button","ask-send","Ask");go.type="submit";
  form.appendChild(lab);form.appendChild(input);form.appendChild(go);
  form.addEventListener("submit",function(e){e.preventDefault();var q=input.value;input.value="";ask(q);input.focus();});
  panel.addEventListener("keydown",function(e){if(e.key==="Escape"){e.stopPropagation();close();}});
  panel.appendChild(head);panel.appendChild(log);panel.appendChild(form);
  var g=say("bot","Hello. I\u2019m a search tool, not a person and not an AI. I look through this site\u2019s own archive (the timeline, the heritage section, the FAQ and the videos) and point you to the matching entry. Nothing you type leaves your browser.");
  g.appendChild(el("p","ask-hint","Try one of these, or type your own:"));
  var chips=el("div","ask-chips");
  ["When did MARCOM move to Vallejo?","Fleet Week","Battle of Machias","Camp Roberts"].forEach(function(c){var b=el("button","ask-chip",c);b.type="button";b.addEventListener("click",function(){ask(c);input.focus();});chips.appendChild(b);});
  g.appendChild(chips);
  btn.addEventListener("click",function(){if(panel.hidden)open();else close();});
  document.body.appendChild(panel);document.body.appendChild(btn);
  var h=location.hash.match(/^#ask(?:=(.*))?$/);
  if(h){open();if(h[1]){var q;try{q=decodeURIComponent(h[1]);}catch(e){q=h[1];}ask(q);}}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
