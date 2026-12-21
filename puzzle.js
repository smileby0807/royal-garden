'use strict'
const LAST=300,MEGA=24,PRISM=25,CROWN=26
const rainbow=v=>v===8||v===PRISM
const cells=Array.from({length:64},(_,i)=>i),X=i=>i%8,Y=i=>i>>3,near=(i,j)=>Math.abs(X(i)-X(j))+Math.abs(Y(i)-Y(j))===1
const around=cells.map(i=>cells.filter(j=>near(i,j))),special=v=>v>=MEGA&&v<=CROWN||v===16||v>=6&&v<=9
const pairs=cells.flatMap(i=>around[i].filter(j=>j>i).map(j=>[i,j]))
const lines=Array.from({length:16},(_,i)=>Array.from({length:8},(_,j)=>i<8?i*8+j:i-8+8*j))
function random(g){g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;return g.seed/4294967296}
function pick(g,n){return Math.floor(random(g)*n)}
function mix(g,arr){for(let i=arr.length-1;i>0;i--){let j=pick(g,i+1);[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
function swap(b,i,j){[b[i],b[j]]=[b[j],b[i]]}
function matches(b){
 let out=[]
 function push(a,kind){
  let set=new Set(a)
  for(let j=out.length-1;j>=0;j--){
   let prev=out[j]
   if(!prev.a.some(k=>set.has(k)))continue
   for(let k of prev.a)set.add(k)
   let line5=kind===8||prev.kind===8
   let cross=[...set].some(i=>[...set].filter(k=>X(k)===X(i)).length>=3&&[...set].filter(k=>Y(k)===Y(i)).length>=3)
   kind=set.size>=7&&cross?CROWN:set.size===6&&cross?MEGA:kind===PRISM||prev.kind===PRISM?PRISM:line5?8:7
   out.splice(j,1)
  }
  out.push({a:[...set],kind})
 }
 for(let l=0;l<16;l++){
  let r=lines[l]
  for(let s=0,e;s<8;s=e){
   let k=b[r[s]];e=s+1
   if(k>=6)continue
   while(e<8&&k===b[r[e]])e++
   if(e-s>=3)push(r.slice(s,e),e-s>=6?PRISM:e-s>=5?8:e-s===4?l<8?16:6:0)
  }
 }
 for(let i=0;i<55;i++)if(X(i)<7&&b[i]<6&&b[i]===b[i+1]&&b[i]===b[i+8]&&b[i]===b[i+9])push([i,i+1,i+8,i+9],9)
 return out
}
function valid(b,i,j){
 if(i===j)return special(b[i])
 if(!near(i,j)||b[i]===10||b[j]===10)return false
 if(special(b[i])||special(b[j]))return true
 if(b[i]===b[j])return false
 swap(b,i,j);let ok=matches(b).length>0;swap(b,i,j);return ok
}
function options(b){return pairs.filter(([i,j])=>valid(b,i,j))}
function fill(g){
 let b=g.b
 for(let trial=0;trial<100;trial++){
  for(let i of cells){
   if(b[i]===10||special(b[i]))continue
   let v=pick(g,g.colors)
   for(let j=0;j<g.colors;j++,v=(v+1)%g.colors){
    if(X(i)>1&&b[i-1]===v&&b[i-2]===v||i>=16&&b[i-8]===v&&b[i-16]===v||X(i)>0&&i>=8&&b[i-1]===v&&b[i-8]===v&&b[i-9]===v)continue
    break
   }
   b[i]=v
  }
  if(!matches(b).length&&pairs.some(([i,j])=>valid(b,i,j)))return
 }
 throw Error('No opening')
}
const strength={wood:1,crate:3,safe:4,wall:5,vine:1,chest:1,shield:1}
function addBlock(g,i,kind){
 g.blocks[i]={kind,hp:strength[kind]}
 g.b[i]=10;g.goal[10]=(g.goal[10]||0)+1
}
function upgrade(g){
 if(!g.blocks){
  g.blocks={};g.keys=[]
  for(let i of cells)if(g.b[i]===10)g.blocks[i]={kind:'wood',hp:1}
 }
 return g
}
// Matching the blue square drops the red pieces into the new shapes.
function lesson(g){
 let reds=[24,25,10,19]
 if(g.n!==201)reds.push(28,29)
 if(g.n!==202)reds.push(18,42)
 for(let trial=0;trial<300;trial++){
  fill(g)
  for(let i of reds)g.b[i]=0
  for(let i of [26,27,34,36])g.b[i]=1
  g.b[35]=2
  if(matches(g.b).length)continue
  let events=play(structuredClone(g),36,35)
  if(events?.[0]?.create?.[0]?.[1]===9&&events[1]?.create?.some(([,kind])=>kind===MEGA+g.n-201))return
 }
 throw Error('lesson '+g.n)
}
function populate(g,zones){
 const n=g.n,tier=n%50===0?2:n%10===0?1:0
 let pool=n>=191?['wood','crate','safe','wall','chest','shield','vine']:
 n>=161?['shield','wall','shield','safe','crate','shield','wood']:
 n>=131?['wall','crate','wall','safe','wood','wall']:
 n>=101?['chest','safe','crate','wood','chest','crate']:
 n>=81?['vine','safe','crate','wood','vine','crate']:
 n>=61?['safe','crate','wood','safe','crate','safe']:
 n>=41?['crate','wood','crate','crate','wood']:['wood','wood','wood']
 let qty=(n>=191?7:n>=61?5:n>=41?4:3)+tier+(n%3===0?1:0)
 if(n>203){
  let chapter=Math.floor((n-201)/20)
  pool=[['crate','vine','safe','wall','wood'],['chest','shield','safe','crate','wood'],['shield','wall','safe','vine','wood'],['vine','chest','wall','safe','shield','crate'],['wall','safe','shield','chest','vine','crate','wood','wall']][chapter]
  qty=7+Math.floor(chapter/2)+tier+n%2
 }
 let spots=[]
 for(let i of zones){
  if(n>=201&&n<=203&&i<48&&X(i)<6)continue
  if(Y(i)===0||around[i].some(k=>spots.includes(k)))continue
  spots.push(i)
  if(spots.length===qty)break
 }
 spots.forEach((i,j)=>addBlock(g,i,pool[j%pool.length]))
 let free=zones.filter(i=>g.b[i]!==10)
 let count=4+Math.floor(n/40)+tier*2
 for(let i of free.slice(0,count))g.ice[i]=2
 g.goal[11]=count
 if(pool.includes('chest')){
  g.keys=mix(g,free.slice(count)).slice(0,3+tier)
  g.goal[17]=g.keys.length
 }
 let colors=mix(g,Array.from({length:g.colors},(_,i)=>i))
 for(let v of colors.slice(0,g.keys.length||n<41?1:2))g.goal[v]=12+Math.floor(n/22)+tier*3
 g.moves=limits[n]||32
 if(n>=201&&n<=203)lesson(g);else fill(g)
 return g
}
const limits={"21":18,"22":18,"23":18,"24":16,"25":16,"26":19,"27":17,"28":17,"29":16,"30":15,"31":17,"32":20,"33":20,"34":16,"35":16,"36":16,"37":17,"38":16,"39":16,"40":14,"41":17,"42":16,"43":16,"44":17,"45":17,"46":20,"47":17,"48":17,"49":17,"50":13,"51":18,"52":18,"53":20,"54":27,"55":17,"56":25,"57":19,"58":22,"59":18,"60":17,"61":18,"62":22,"63":22,"64":20,"65":20,"66":19,"67":18,"68":19,"69":19,"70":18,"71":18,"72":18,"73":19,"74":19,"75":22,"76":18,"77":22,"78":17,"79":17,"80":15,"81":18,"82":20,"83":18,"84":18,"85":17,"86":19,"87":27,"88":19,"89":26,"90":16,"91":22,"92":21,"93":18,"94":25,"95":23,"96":22,"97":21,"98":22,"99":22,"100":16,"101":25,"102":19,"103":22,"104":28,"105":27,"106":22,"107":20,"108":22,"109":19,"110":20,"111":23,"112":19,"113":24,"114":23,"115":25,"116":18,"117":23,"118":22,"119":19,"120":19,"121":18,"122":21,"123":22,"124":22,"125":23,"126":23,"127":26,"128":28,"129":21,"130":23,"131":24,"132":21,"133":20,"134":28,"135":28,"136":20,"137":27,"138":24,"139":24,"140":23,"141":30,"142":21,"143":19,"144":19,"145":24,"146":21,"147":19,"148":19,"149":24,"150":18,"151":30,"152":25,"153":22,"154":19,"155":21,"156":26,"157":19,"158":23,"159":20,"160":20,"161":20,"162":19,"163":19,"164":27,"165":24,"166":27,"167":22,"168":19,"169":19,"170":17,"171":19,"172":22,"173":25,"174":22,"175":27,"176":19,"177":29,"178":21,"179":25,"180":21,"181":27,"182":20,"183":20,"184":20,"185":26,"186":20,"187":20,"188":20,"189":23,"190":21,"191":22,"192":27,"193":20,"194":21,"195":28,"196":20,"197":23,"198":26,"199":24,"200":26,"201":24,"202":21,"203":24,"204":26,"205":21,"206":21,"207":22,"208":26,"209":22,"210":20,"211":22,"212":21,"213":24,"214":21,"215":27,"216":22,"217":21,"218":27,"219":22,"220":21,"221":25,"222":23,"223":26,"224":21,"225":22,"226":25,"227":21,"228":25,"229":21,"230":20,"231":21,"232":22,"233":33,"234":21,"235":29,"236":21,"237":21,"238":25,"239":29,"240":19,"241":26,"242":23,"243":21,"244":21,"245":23,"246":25,"247":24,"248":21,"249":33,"250":26,"251":21,"252":21,"253":22,"254":21,"255":22,"256":21,"257":23,"258":36,"259":22,"260":29,"261":22,"262":29,"263":25,"264":22,"265":21,"266":23,"267":22,"268":21,"269":35,"270":23,"271":27,"272":21,"273":28,"274":26,"275":24,"276":22,"277":30,"278":21,"279":25,"280":25,"281":25,"282":21,"283":25,"284":22,"285":31,"286":23,"287":33,"288":24,"289":26,"290":27,"291":28,"292":34,"293":23,"294":21,"295":28,"296":21,"297":21,"298":30,"299":23,"300":24}
const layouts={"20":1,"21":2,"31":2,"33":1,"40":1,"50":8,"52":1,"54":1,"55":8,"56":2,"60":1,"62":1,"64":1,"68":3,"73":2,"76":6,"77":1,"78":1,"79":5,"81":4,"83":3,"86":1,"90":1,"94":1,"99":1,"101":1,"105":1,"108":1,"109":1,"112":2,"113":1,"114":1,"115":1,"120":2,"121":1,"126":1,"132":2,"134":1,"140":1,"142":1,"143":1,"144":1,"145":1,"149":1,"150":1,"151":1,"154":1,"165":1,"167":2,"170":4,"171":3,"186":1,"200":2,"201":0,"202":2,"203":0,"205":1,"206":1,"208":1,"209":2,"210":3,"215":1,"217":1,"220":5,"221":1,"222":1,"225":2,"227":1,"228":2,"232":2,"233":1,"235":1,"236":4,"238":1,"239":2,"246":1,"249":1,"252":1,"253":1,"254":1,"260":1,"262":2,"267":2,"274":1,"278":1,"280":1,"281":1,"300":1};function make(n,variant=layouts[n]||0){
 let g={n,seed:(n*37691+13973+variant*58391)>>>0,colors:n<=10?4:n<=85?5:6,b:Array(64).fill(0),ice:Array(64).fill(0),goal:{},moves:n<11?15:n<41?18:n<81?20:24-Math.floor((n-1)/48),score:0}
 let hard=n%10===0,stage=(n-1)%10
 let crate=n>=6&&(stage!==1&&stage!==6),ice=n>=11&&stage!==2&&stage!==7
 let layout=(n+Math.floor(n/10)*3)%10
 let zones=mix(g,cells.slice()).sort((a,b)=>rank(a)-rank(b))
 function rank(i){
  let x=X(i),y=Y(i),u=Math.abs(x-3.5),v=Math.abs(y-3.5)
  return [u+v,7-y,Math.abs(u-v),7-u-v,Math.abs(u+v-4),Math.min(u,v),Math.abs(x-y),Math.max(u,v),3.5-u,(x+y)%3][layout]
 }
 g.blocks={};g.keys=[]
 if(n>=21)return populate(g,zones)
 if(crate){
  let count=4+Math.floor(n/26)+(hard?2:0),remaining=count
  for(let i of zones){
   if(!remaining)break
   if(around[i].filter(j=>g.b[j]===10).length>=2||Y(i)===0)continue
   addBlock(g,i,'wood');remaining--
  }
  g.goal[10]=count-remaining
 }
 if(ice){
  let places=zones.filter(i=>g.b[i]!==10),qty=6+Math.floor(n/18)+(hard?3:0)
  for(let i of places.slice(0,qty))g.ice[i]=1
  g.goal[11]=qty
 }
 let colors=mix(g,Array.from({length:g.colors},(_,i)=>i))
 let types=crate&&ice?(n>60?2:1):n===1?1:n>32?3:2
 for(let v of colors.slice(0,types))g.goal[v]=Math.round((n<6?11:14)+n*.053+(hard?2:0)-(types>2?3:0))
 if(n===1){g.goal={0:16,2:6};g.moves=14}
 if(hard)g.moves-=2
 fill(g)
 if(n===1){
  do{
   fill(g);for(let k of [25,26,28,29,35])g.b[k]=0;g.b[27]=1
  }while(matches(g.b).length)
 }
 return g
}
const cleared=g=>Object.values(g.goal).every(x=>x===0)
function settle(g){
 let b=g.b,falls=[]
 for(let x=0;x<8;x++){
  let dest=56+x
  function refill(top){
   let start=top-8
   while(dest>=top){b[dest]=pick(g,g.colors);falls.push([dest,start]);dest-=8;start-=8}
  }
  for(let i=x+56;i>=0;i-=8){
   if(b[i]===10){refill(i+8);dest=i-8}
   else if(b[i]!==-1){if(dest!==i){b[dest]=b[i];falls.push([dest,i])}dest-=8}
  }
  refill(x)
 }
 return falls
}
function play(g,i,j,tool=false){
 let b=g.b,events=[],cut=false
 if(!tool&&!valid(b,i,j))return null
 if(!tool){swap(b,i,j);g.moves--}
 let first=true
 for(let loop=0;loop<70;loop++){
  let blocks={...g.blocks},keys=g.keys.slice(),before=b.slice(),ice=g.ice.slice(),hit=new Set(),create=[],convert=[],fx=[],used=new Set()
  const add=k=>hit.add(k)
  function area(k,r){for(let a of cells)if(Math.abs(X(a)-X(k))<=r&&Math.abs(Y(a)-Y(k))<=r)add(a)}
  function line(k,h){for(let a of lines[h?Y(k):8+X(k)])add(a);fx.push([h?16:6,k])}
  function target(){
   let open=cells.filter(a=>!hit.has(a)),priority=open.filter(a=>b[a]===10&&blocks[a]?.kind!=='chest'||g.ice[a]||keys.includes(a)),list=priority.length?priority:open.filter(a=>g.goal[b[a]]>0)
   if(!list.length)list=open
   return list[pick(g,list.length)]
  }
  function palette(v,color){
   let counts=Array(g.colors).fill(0)
   for(let a of b)if(a<6)counts[a]++
   let sorted=counts.map((_,i)=>i).sort((a,b)=>counts[b]-counts[a])
   if(Number.isInteger(color)&&color>=0&&color<6)sorted=[color,...sorted.filter(a=>a!==color)]
   return sorted.slice(0,v===PRISM?2:1)
  }
  function activate(k,v,color){
   if(v===16||v===6)line(k,v===16)
   if(v===7||v===MEGA){let r=v===MEGA?3:2;area(k,r);fx.push([7,k,undefined,r])}
   if(v===CROWN){cells.forEach(add);fx.push([7,k,undefined,10])}
   if(rainbow(v)){
    let chosen=palette(v,color)
    for(let a of cells)if(chosen.includes(b[a])){add(a);fx.push([8,k,a])}
   }
   if(v===9){
    around[k].forEach(add);let a=target()
    if(a!=null){fx.push([9,k,a]);add(a)}
   }
  }
  if(first&&tool)add(i)
  else if(first&&(special(b[i])||special(b[j]))){
   let p=special(b[j])?j:i,q=p===i?j:i,v=b[p],w=b[q]
   add(p);used.add(p)
   if(p===q||!special(w))activate(p,v,p===q?null:w)
   else{
    add(q);used.add(q)
    if(v===CROWN||w===CROWN)activate(p,CROWN)
    else if(rainbow(v)&&rainbow(w)){cells.forEach(a=>{add(a);fx.push([8,p,a])})}
    else if(rainbow(v)||rainbow(w)){
     let power=rainbow(v)?w:v
     let color=b.find(a=>a<6&&g.goal[a]>0)??b.find(a=>a<6)
     let selected=palette(rainbow(v)?v:w,color)
     for(let a of cells)if(selected.includes(b[a])){add(a);fx.push([8,p,a]);let id=power===6||power===16?(a%2?6:16):power;convert.push([a,id]);activate(a,id)}
    }else if(v===9||w===9){
     for(let n=0;n<(v===w?5:2);n++){
      let a=target();if(a==null)break
      add(a);fx.push([9,p,a]);if(v!==w){let id=v===9?w:v;convert.push([a,id]);activate(a,id)}
     }
    }else if(v===MEGA||w===MEGA){activate(p,MEGA);activate(q,v===MEGA?w:v)}
    else if(v===7&&w===7){area(p,4);fx.push([7,p,undefined,4])}
    else if(v===7||w===7){
     for(let a of cells){if(X(a)===X(p)&&Math.abs(Y(a)-Y(p))<=1)line(a,true);if(Y(a)===Y(p)&&Math.abs(X(a)-X(p))<=1)line(a,false)}
    }else{line(p,true);line(p,false)}
   }
  }else{
   let groups=matches(b);if(!groups.length)break
   for(let {a,kind} of groups){
    a.forEach(add)
    if(kind)create.push([first&&a.includes(j)?j:first&&a.includes(i)?i:a[Math.floor(a.length/2)],kind])
   }
  }
  // Adjacency damage cannot penetrate a shield. Only direct hits can.
  const direct=new Set(hit)
  for(let a of hit){
   if(special(b[a])&&!used.has(a)){used.add(a);activate(a,b[a]);for(let k of hit)if(blocks[k]?.kind==='shield')direct.add(k)}
   if(b[a]!==10)for(let k of around[a])if(b[k]===10&&blocks[k].kind!=='shield')hit.add(k)
  }
  if(keys.length){
   g.keys=keys.filter(k=>!hit.has(k));g.goal[17]=g.keys.length
   if(!g.keys.length)for(let k of cells)if(blocks[k]?.kind==='chest')add(k)
  }
  for(let a of hit){
   let block=blocks[a]
   if(block){
    if(block.kind==='chest'&&g.keys.length||block.kind==='shield'&&(!direct.has(a)||!fx.length)){
     hit.delete(a);continue
    }
    if(block.kind==='vine')cut=true
    if(block.hp>1){g.blocks[a]={...block,hp:block.hp-1};continue}
    delete g.blocks[a]
   }
   if(g.goal[b[a]])g.goal[b[a]]--
   if(g.ice[a]&&!--g.ice[a])g.goal[11]--
   b[a]=-1
  }
  for(let [a,v] of create)b[a]=v
  g.score+=hit.size*(loop+1)*10
  let falls=settle(g)
  events.push({before,ice,keys,blocks,nextBlocks:{...g.blocks},nextKeys:g.keys.slice(),nextIce:g.ice.slice(),hit:[...hit],fx,create,convert,falls,after:b.slice(),goal:{...g.goal},score:g.score})
  first=false
 }
 if(!cut&&!tool&&g.n>=81){
  let vines=cells.filter(i=>g.blocks[i]?.kind==='vine')
  if(vines.length&&vines.length<5){
   let spots=vines.flatMap(a=>around[a]).filter(i=>b[i]<6&&!g.ice[i]&&!g.keys.includes(i)&&Y(i)>0)
   if(spots.length){
    let k=spots[pick(g,spots.length)]
    addBlock(g,k,'vine')
    events.push({grow:k,after:b.slice(),goal:{...g.goal}})
   }
  }
 }
 if(matches(b).length||!pairs.some(([a,d])=>valid(b,a,d))){
  fill(g);events.push({shuffle:true,after:b.slice()})
 }
 return events
}
function damageLeft(g){
 return Object.values(g.blocks).reduce((s,v)=>s+(v.kind==='shield'?4:v.kind==='vine'?2:v.hp),0)+g.ice.reduce((s,v)=>s+v,0)+g.keys.length*3
}
function hint(g){
 if(g.n>=201&&g.n<=203&&!g.score&&g.b[35]===2&&g.b[36]===1&&valid(g.b,36,35))return [36,35]
 if(g.n>=21){
  let best=-Infinity,choice
  for(let pair of options(g.b)){
   let copy={...g,blocks:{...g.blocks},ice:g.ice.slice(),b:g.b.slice(),goal:{...g.goal}}
   play(copy,...pair)
   let value=-damageLeft(copy)*8-Object.values(copy.goal).reduce((a,b)=>a+b,0)+copy.b.reduce((s,v)=>s+(v===CROWN?95:v===PRISM?62:v===MEGA?30:v===8?32:v===7?15:v===9?13:special(v)?9:0),0)
   if(cleared(copy))return pair
   if(value>best){best=value;choice=pair}
  }
  return choice
 }
 let best=-1,move
 for(let [a,d] of options(g.b)){
  let b=g.b,s=0
  if(special(b[a])&&special(b[d]))s=150
  else if(special(b[a])||special(b[d]))s=b[a]===8||b[d]===8?38:13
  else{
   swap(b,a,d)
   for(let m of matches(b)){
    s+=m.a.length+(m.kind>=MEGA?100:m.kind===8?55:m.kind===7?27:m.kind?14:0)
    for(let k of m.a)s+=(g.goal[b[k]]?1:0)+(g.ice[k]?5:0)+around[k].filter(x=>b[x]===10).length*3
   }
   swap(b,a,d)
  }
  if(s>best){best=s;move=[a,d]}
 }
 return move
}


