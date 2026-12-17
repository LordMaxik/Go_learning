/* Construit problems.js : minimise les positions trouvées, recalcule les arbres de solution
   avec le solveur et ajoute les problèmes de vie et de mort écrits à la main. */
const S=require('./solver.js');const fs=require('fs');
const found=JSON.parse(fs.readFileSync(__dirname+'/found.json'));
function check(rows,t,d){const r=S.run(rows,t,d);return r.dn<=d&&Object.keys(r.tree.ok).length===1?r:null;}
function minimize(rows,t,d){const base=check(rows,t,d);const mv=Object.keys(base.tree.ok)[0];
 let cur=rows.slice();
 for(let y=0;y<9;y++)for(let x=0;x<9;x++)if(cur[y][x]==='X'){const tr=cur.slice();tr[y]=tr[y].slice(0,x)+'.'+tr[y].slice(x+1);const r=check(tr,t,d);if(r&&Object.keys(r.tree.ok)[0]===mv&&r.dn===base.dn)cur=tr;}
 return cur;}
function win(rows){let x0=9,y0=9,x1=0,y1=0;rows.forEach((r,y)=>[...r].forEach((c,x)=>{if(c!=='.'){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}));
 x0=Math.max(0,x0-1);y0=Math.max(0,y0-1);x1=Math.min(8,x1+1);y1=Math.min(8,y1+1);
 while(x1-x0<5){if(x0>0)x0--;if(x1-x0<5&&x1<8)x1++;} while(y1-y0<4){if(y0>0)y0--;if(y1-y0<4&&y1<8)y1++;}
 return [x0,y0,x1,y1];}
const probs=[];
function addCap(id,tag,title,goal,rows,t,d,win_msg,miss){rows=minimize(rows,t,d);const r=check(rows,t,d);console.log(id,r.dn,Object.keys(r.tree.ok));console.log(rows.join('\n'));probs.push({id,tag,title,goal,rows,win:win(rows),tree:r.tree,win_msg,miss});}
addCap('edge','Capture · facile','Vers le bord','Noir joue et capture la pierre blanche.',
 [".........","..XO.....","...X.....",".........",".........",".........",".........",".........","........."],[[3,1]],4,
 'En faisant atari du côté du centre, tu pousses Blanc contre le bord, où il manque de libertés.','Blanc s’échappe vers le centre : fais atari de l’autre côté.');
const dbl=found.dbl[0];
addCap('double','Capture · facile','Double atari','Noir joue et capture au moins une pierre blanche.',dbl.rows,dbl.targets,3,
 'Un seul coup met deux pierres en atari : Blanc ne peut en sauver qu’une.','Cherche un coup qui menace les deux pierres à la fois.');
const n1=found.net[0];
addCap('net1','Capture · moyen','Le filet','Noir joue et capture la pierre blanche.',n1.rows,n1.targets,4,
 'C’est un filet (geta) : au lieu de faire atari, tu fermes la sortie en diagonale. Blanc est pris quoi qu’il fasse.','Un atari direct laisse Blanc courir. Essaie de bloquer sa sortie sans le toucher.');
const n2=found.net[1];
addCap('net2','Capture · moyen','Filet, deuxième essai','Noir joue et capture la pierre blanche.',n2.rows,n2.targets,4,
 'Encore un filet : le bon coup ne touche pas la pierre blanche, mais toutes ses fuites sont coupées.','Blanc s’en sort. Regarde dans quelle direction il veut fuir.');
// manual life & death
const kill=["...OX....","OOOOX....","XXXXX....",".........",".........",".........",".........",".........","........."];
probs.push({id:'kill3',tag:'Vie et mort · facile',title:'Le point vital',goal:'Noir joue et tue le groupe blanc.',rows:kill,win:[0,0,5,4],
 tree:{ok:{'1,0':{r:null}},bad:{'0,0':'1,0','2,0':'1,0'}},
 win_msg:'Le milieu d’un « trois en ligne » est son point vital : Blanc ne pourra plus faire qu’un seul œil.',miss:'Blanc prend le milieu et se fait deux yeux.'});
const live=[".........","OO.......","XXO......",".XO......",".XO......",".XO......","XXO......","OO.......","........."];
probs.push({id:'live3',tag:'Vie et mort · facile',title:'Deux yeux',goal:'Noir joue et fait vivre son groupe.',rows:live,win:[0,0,4,8],
 tree:{ok:{'0,4':{r:null}},bad:{'0,3':'0,4','0,5':'0,4'}},
 win_msg:'En jouant au milieu, Noir divise son espace en deux yeux : le groupe est vivant.',miss:'Blanc joue au point vital : Noir n’aura qu’un œil.'});
fs.writeFileSync(__dirname+'/../problems.js','/* Généré par tools/build-problems.js — ne pas modifier à la main. */\nwindow.PROBLEMS = '+JSON.stringify(probs,null,1)+';\n');
console.log(probs.length+' problèmes écrits dans problems.js');
