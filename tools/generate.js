/* Génère au hasard des positions de filet et de double atari, garde celles qui n’ont
   qu’une seule bonne réponse et les enregistre dans tools/found.json (≈ 5 minutes). */
const S=require('./solver.js');const {libCount,groupOf}=require('../engine.js');
function show(rows){return rows.join('\n');}
function rnd(n){return Math.floor(Math.random()*n);}
const found={net:[],dbl:[],snap:[]};
for(let it=0;it<20000&&(found.net.length<3||found.dbl.length<3||found.snap.length<2);it++){
 const g=Array.from({length:9},()=>Array(9).fill('.'));
 const kind=it%3; // 0 net,1 double,2 snap (edge)
 let targets;
 if(kind===0){g[4][4]='O';targets=[[4,4]];if(Math.random()<.5){g[4][5]='O';}}
 else if(kind===1){g[3][3]='O';const o=[[5,4],[4,5],[5,3],[3,5]][rnd(4)];g[o[1]][o[0]]='O';targets=[[3,3],o];}
 else {for(let x=2;x<5;x++)if(Math.random()<.7)g[0][x]='O';g[1][3]='O';targets=[[3,1]];}
 const nb=3+rnd(3);for(let k=0;k<nb;k++){const x=1+rnd(6),y=(kind===2?0:1)+rnd(kind===2?3:6);if(g[y][x]==='.')g[y][x]='X';}
 if(kind===2&&Math.random()<.5){const x=1+rnd(6),y=rnd(3);if(g[y][x]==='.')g[y][x]='O';}
 const rows=g.map(r=>r.join(''));
 const p=S.parse(rows);
 // all targets need >=2 libs and target groups not adjacent to black in atari
 if(targets.some(([x,y])=>libCount(p,y*9+x)<2))continue;
 let bad=false;for(let i=0;i<81;i++)if(p.s[i]&&libCount(p,i)<2)bad=true;if(bad)continue;
 const r=S.run(rows,targets,4);if(r.dn>4||r.dn<2)continue;
 const ok=Object.keys(r.tree.ok);if(ok.length!==1)continue;
 const [mx,my]=ok[0].split(',').map(Number),m=my*9+mx;
 const tlibs=new Set();for(const [x,y] of targets)for(const j of groupOf(p,y*9+x))for(const k of p.g.nb[j])if(p.s[k]===0)tlibs.add(k);
 const first=r.tree.ok[ok[0]];
 if(kind===0&&!tlibs.has(m)&&r.dn>=3)found.net.push({rows,targets,dn:r.dn,tree:r.tree});
 if(kind===1&&r.dn===2){// double atari: move reduces both to 1 lib
   const q=p.clone();require('../engine.js').play(q,m,1);if(targets.every(([x,y])=>libCount(q,y*9+x)===1))found.dbl.push({rows,targets,dn:r.dn,tree:r.tree});}
 if(kind===2){const q=p.clone();const E=require('../engine.js');E.play(q,m,1);if(first.r&&first.r!=='pass'){const [wx,wy]=first.r.split(',').map(Number);if(E.play(q,wy*9+wx,2)>0)found.snap.push({rows,targets,dn:r.dn,tree:r.tree});}}
}
for(const k in found){for(const f of found[k]){console.log('==',k,'depth',f.dn,'targets',JSON.stringify(f.targets),'move',Object.keys(f.tree.ok));console.log(show(f.rows.slice(0,8)));console.log(JSON.stringify(f.tree).length);}}
require('fs').writeFileSync(__dirname+'/found.json',JSON.stringify(found));
