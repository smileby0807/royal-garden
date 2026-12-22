const fs=require('fs'),assert=require('node:assert/strict')
const source=fs.readFileSync(__dirname+'/puzzle.js','utf8')
const {LAST,make,options,play,hint,matches,cleared}=new Function(source+';return {LAST,make,options,play,hint,matches,cleared}')()
assert.equal(LAST,2000)
const {victoryRounds,victoryBursts,scoreTargets,rating,special}=new Function(source+';return {victoryRounds,victoryBursts,scoreTargets,rating,special}')()
let converted=0,seed=134
function verifyRewards(game){
 const g=structuredClone(game),start=g.score,unused=g.moves,existing=g.b.filter(special).length
 const rounds=victoryRounds(g,()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296))
 if(!cleared(g)){assert.deepEqual(g,game);assert.equal(rounds.length,0);return}
 let expected=start
 for(let {before,gifts,events} of rounds){
  let board=before.slice()
  for(let [i,id] of gifts){
   assert(board[i]<6);assert([6,16,7,8,9].includes(id))
   board[i]=id;converted++
  }
  assert.deepEqual(events[0].before,board)
  for(let e of events){
   assert.deepEqual(e.before,board)
   assert(special(board[e.origin]))
   for(let i of e.hit){assert(i===e.origin||board[i]>=0&&board[i]<6);board[i]=-1}
   expected+=100+(e.hit.length-1)*10
   assert.equal(e.score,expected)
  }
 }
 assert.equal(rounds.flatMap(r=>r.gifts).length,unused)
 assert.equal(rounds.flatMap(r=>r.events).length,existing+unused)
 assert.equal(g.score,expected)
 assert.equal(g.moves,0);assert(!g.b.some(special));assert.deepEqual(victoryRounds(g),[])
}
let boards=new Set(),stats=Array.from({length:20},()=>({moves:0,spare:0})),total=0,bursts=0
for(let n=1;n<=LAST;n++){
 let g=make(n),budget=g.moves
 assert.deepEqual(g,make(n))
 assert(g.moves>0&&g.moves<=40)
 assert(Object.keys(g.goal).length<=4)
 assert.equal(matches(g.b).length,0)
 assert(options(g.b).length)
 boards.add(JSON.stringify(g.b))
 while(g.moves>0&&!cleared(g)){
  if(g.moves===budget-1)g=JSON.parse(JSON.stringify(g))
  let move=hint(g);assert(move);let steps=play(g,...move)
  total++;assert(steps.length>0)
  assert(Object.values(g.goal).every(x=>Number.isInteger(x)&&x>=0))
  assert(g.keys.every(i=>g.b[i]!==10))
  assert(g.ice.every((v,i)=>!v||g.b[i]!==10))
  assert(!g.b.includes(-1));assert(!matches(g.b).length)
  assert.equal(g.goal[10]||0,g.b.filter(v=>v===10).length)
  assert.equal(g.goal[11]||0,g.ice.filter(Boolean).length)
  assert.equal(g.goal[17]||0,g.keys.length)
  assert.equal(Object.keys(g.blocks).length,g.goal[10]||0)
 }
 assert(cleared(g),'Stage '+n)
 verifyRewards(g)
 let original=g.b.slice(),base=g.score,remaining=g.moves
 let events=victoryBursts(g)
 bursts+=events.length
 assert.deepEqual(events.map(e=>e.origin),original.flatMap((v,i)=>special(v)?[i]:[]))
 for(let e of events){
  assert.equal(e.before[e.origin],original[e.origin])
  assert(e.hit.every(i=>e.before[i]>=0&&(i===e.origin||!special(e.before[i]))))
  base+=100+10*(e.hit.length-1)
  assert.equal(e.score,base)
 }
 assert.equal(g.score,base)
 assert.equal(g.moves,remaining)
 assert(!g.b.some(special))
 assert.deepEqual(victoryBursts(g),[])
 assert.equal(g.score,base)
 scoreTargets(n).forEach((v,j)=>assert.equal(rating(n,v),j+1))
 let group=stats[Math.floor((n-1)/100)]
 group.moves+=budget-g.moves;group.spare+=g.moves
 if(n>300)assert(g.moves>=3)
}
assert.equal(boards.size,LAST)
console.log(total,stats,bursts,'bonus activations')
console.log('Converted remaining moves:',converted)
let overflow=make(1)
verifyRewards(overflow)
overflow.goal={0:0};overflow.b.fill(7);overflow.moves=40;verifyRewards(overflow)
overflow.moves=0;verifyRewards(overflow)
overflow.b.fill(2);verifyRewards(overflow)
let ending=make(1)
ending.moves=0;ending.b.fill(0)
ending.b.splice(0,8,26,8,6,7,9,16,24,25)
assert.deepEqual(victoryBursts(ending),[])
ending.goal={0:0}
assert.equal(victoryBursts(ending).length,8)
assert.equal(ending.score,8*100+56*10)
assert.equal(ending.moves,0)
let patterns=[[16,[16,17,18,19]],[6,[0,8,16,24]],[7,[0,1,2,8,16]],[7,[0,1,2,9,17]],[8,[1,9,17,25,33]],[9,[17,18,25,26]]]
for(let [type,idx] of patterns){
 let b=Array(64).fill(10);idx.forEach(i=>b[i]=0)
 assert.equal(matches(b)[0].kind,type)
}
let first=make(1);assert.deepEqual(play(first,35,27)[0].create,[[27,8]])
assert.equal(first.b[27],8)
let used=play(first,27,28)[0]
assert(used.before.every((v,i)=>v!==0||used.hit.includes(i)))
for(let a of [6,7,8,9,16,24,25,26])for(let b of [6,7,8,9,16,24,25,26]){
 let g=make(1);g.b[27]=a;g.b[28]=b
 let e=play(g,27,28)[0]
 assert(e.hit.includes(27)&&e.hit.includes(28))
 if(a===8&&b===8)assert.equal(e.hit.length,64)
 assert(!matches(g.b).length)
}
console.log('PASS - 2000 unique stages, 6 base shapes, rainbow tutorial, 64 ordered special pairs')
const {addBlock,options:legal}=new Function(source+';return {addBlock,options}')()
for(let [kind,hp] of [['crate',3],['safe',4],['wall',5]]){
 let g=make(1)
 addBlock(g,27,kind)
 while(hp){
  let e=play(g,27,27,true)[0]
  assert.equal(e.blocks[27].hp,hp--)
  assert.equal(e.nextBlocks[27]?.hp||0,hp)
  assert.equal(e.goal[10],Number(hp>0))
 }
}
let frost=make(1)
frost.ice[27]=2;frost.goal[11]=1
let frozen=play(frost,27,27,true)[0]
assert.equal(frozen.nextIce[27],1)
assert.equal(frozen.goal[11],1)
let shield=make(1)
addBlock(shield,27,'shield')
play(shield,26,26,true)
assert(shield.blocks[27])
shield.b[26]=16
play(shield,26,26)
assert(!shield.blocks[27])
let chest=make(1)
addBlock(chest,27,'chest')
chest.keys=[1,2];chest.goal[17]=2
play(chest,27,27,true)
assert(chest.blocks[27])
play(chest,1,1,true)
assert(chest.blocks[27])
play(chest,2,2,true)
assert(!chest.blocks[27])
let vine=make(81)
assert(legal(vine.b).some(pair=>play(structuredClone(vine),...pair).some(e=>e.grow!=null)))
for(let n=191;n<=203;n++)assert.equal(new Set(Object.values(make(n).blocks).map(x=>x.kind)).size,7)
console.log('PASS - durability, ice, shield, keys, vine and final stages')
for(let [id,shape] of [[24,[0,1,2,3,9,17]],[24,[0,1,2,3,8,16]],[25,[0,1,2,3,4,5]],[25,[0,8,16,24,32,40]],[26,[0,1,2,3,9,17,25]]]){
 let board=Array(64).fill(10)
 shape.forEach(i=>board[i]=1)
 assert.equal(matches(board)[0].kind,id)
}
for(let id of [24,25,26]){
 let g=make(1)
 g.b[27]=id
 let e=play(g,27,27)[0]
 if(id===25){
  let colors=new Set(e.hit.map(k=>e.before[k]).filter(x=>x<6))
  assert.equal(colors.size,2)
  assert(e.before.every((x,i)=>!colors.has(x)||e.hit.includes(i)))
 }else assert.equal(e.hit.length,id===24?49:64)
 let demo=make(id+177)
 play(demo,36,35)
 let k=demo.b.indexOf(id)
 assert(k>=0)
 play(demo,k,k)
 while(!cleared(demo)&&demo.moves>0)play(demo,...hint(demo))
 assert(cleared(demo))
}
console.log('PASS - new shapes, radii, two colors, tutorial direct activation')
