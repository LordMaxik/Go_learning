/* Solveur de tsumego de capture : cherche les coups noirs qui capturent les pierres cibles
   en N coups au plus, contre la meilleure défense blanche, et construit l’arbre de réponses. */
const {Pos,play,PASS,libCount,groupOf}=require('../engine.js');
function parse(rows){const n=9,p=new Pos(n);rows.forEach((r,y)=>[...r].forEach((ch,x)=>{p.s[y*n+x]=ch==='X'?1:ch==='O'?2:0}));return p;}
function libsOf(p,i){const g=groupOf(p,i),L=new Set();for(const j of g)for(const k of p.g.nb[j])if(p.s[k]===0)L.add(k);return [...L];}
let T=[];const gone=p=>T.some(t=>p.s[t]!==2);const minL=p=>Math.min(...T.map(t=>libCount(p,t)));
function cands(p){const L=[...new Set(T.flatMap(t=>libsOf(p,t)))],S=new Set(L);for(const l of L)for(const k of p.g.nb[l])if(p.s[k]===0)S.add(k);
 // diagonal points of libs too (nets)
 for(const l of L)for(const k of p.g.dg[l])if(p.s[k]===0)S.add(k);return [...S];}
function wc(p){const S=new Set(T.flatMap(t=>libsOf(p,t)));const g=T.flatMap(t=>groupOf(p,t));for(const j of g)for(const k of p.g.nb[j])if(p.s[k]===1&&libCount(p,k)<=2)for(const l of libsOf(p,k))S.add(l);return [...S];}
function bWin(p,d){if(gone(p))return true;if(d===0)return false;if(minL(p)>d)return false;
 for(const m of cands(p)){const q=p.clone();if(play(q,m,1)<0)continue;if(gone(q))return true;if(wLose(q,d))return true;}return false;}
function wLose(q,d){for(const m of [...wc(q),PASS]){const r=q.clone();if(play(r,m,2)<0)continue;if(!bWin(r,d-1))return false;}return true;}
const key=i=>i===PASS?'pass':(i%9)+','+((i/9)|0);
// build tree: node = {ok:{bm:{r:wm|null,n:node}}, bad:{bm:wm}}
function depthNeeded(p,dmax){for(let d=1;d<=dmax;d++)if(bWin(p,d))return d;return 99;}
function build(p,d){const node={ok:{},bad:{}};
 for(const m of cands(p)){const q=p.clone();if(play(q,m,1)<0)continue;
  if(gone(q)){node.ok[key(m)]={r:null};continue;}
  if(wLose(q,d)){ // pick most resisting white reply
    let best=null,bd=-1;for(const w of [...wc(q),PASS]){const r=q.clone();if(play(r,w,2)<0)continue;const dn=depthNeeded(r,d-1);if(dn>bd||(dn===bd&&w!==PASS&&best===PASS)){bd=dn;best=w;}}
    const r=q.clone();play(r,best,2);node.ok[key(m)]={r:key(best),n:build(r,d-1)};
  } else { for(const w of [...wc(q),PASS]){const r=q.clone();if(play(r,w,2)<0)continue;if(!bWin(r,d-1)){if(w!==PASS){node.bad[key(m)]=key(w);break;}}} }
 }
 return node;}
module.exports={parse,run(rows,t,d){const p=parse(rows);T=t.map(([x,y])=>y*9+x);const dn=depthNeeded(p,d);return {dn,tree:dn<99?build(p,dn):null};}};
if(require.main===module){
 const probs=JSON.parse(require('fs').readFileSync(process.argv[2]));
 for(const pr of probs){const r=module.exports.run(pr.rows,pr.t,pr.d);console.log(pr.name,'depth',r.dn,'first moves',r.tree&&Object.keys(r.tree.ok));console.log(JSON.stringify(r.tree));}
}
