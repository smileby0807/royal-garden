'use strict'
const $=id=>document.getElementById(id),tiles=$('tiles'),c=tiles.getContext('2d'),atlas=new Image(),props=new Image()
atlas.src='gems.png';props.src='decor.png'
let saveData={last:1,coins:450,stars:0,won:{},streak:0,sound:true,tools:[3,2,2],day:'',lots:[],flags:[],theme:0,lights:false,run:null}
try{Object.assign(saveData,JSON.parse(localStorage.royalGardenV1||'{}'))}catch{}
const D=saveData
let G=null,busy=false,chosen=-1,drag=null,tool=-1,tip=null,idle=0,ac,beat=0,toastTimer,stamp=0,over=false
if(location.protocol==='file:'&&document.querySelector('script[src="garden.js"]')===null){
 const dataUrl='SCENE_PNG'
 const bytes=Uint8Array.from(atob(dataUrl.split(',')[1]),v=>v.charCodeAt(0))
 document.documentElement.style.setProperty('--bg','url('+URL.createObjectURL(new Blob([bytes],{type:'image/png'}))+')')
}
const items=['황금 망치','무지개 구슬','폭탄'],itemIds=[14,8,7],prices=[100,250,150],descriptions=['한 칸을 한 번 타격 · 방패와 잠긴 상자 제외','선택한 조각을 무지개로','선택한 조각을 폭탄으로']
const places=['장미 화분','천사의 분수','나선 정원수','꽃그네','여름 정자','벚나무','황금 가로등','사랑의 아치','왕실 마차']
const lots=[[27,82,19],[50,79,32],[75,81,20],[18,68,22],[52,61,26],[86,61,25],[12,85,13],[23,59,24],[75,88,28]]
const cost=[1,2,3,4,5,6,7,8,9]
function save(){try{localStorage.royalGardenV1=JSON.stringify(D)}catch{$('credit').textContent='저장 공간을 확인해 주세요'}}
function soundOn(){if(!D.sound)return;try{ac??=new AudioContext();if(ac.state!=='running')ac.resume()}catch{}}
document.addEventListener('pointerdown',soundOn,true)
function note(hz,d=.24,v=.055,type='sine',end=hz,delay=0){
 if(!D.sound||!ac||ac.state!=='running'||document.hidden)return
 let osc=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime+delay
 osc.type=type;osc.frequency.value=hz;osc.frequency.exponentialRampToValueAtTime(end,t+d)
 gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(v,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+d)
 osc.connect(gain).connect(ac.destination);osc.start(t);osc.stop(t+d)
}
function chime(a){a.forEach((n,i)=>note(n,.48,.075,'sine',n,.084*i))}
setInterval(()=>{
 if(document.hidden||!D.sound)return
 let k=beat++%32,root=[261.63,220,174.61,196][k>>3]
 if(!(k%4))note(root/2,.52,.047,'triangle')
 if(k%4===2){note(root*1.5,.23,.018);note(root*2,.26,.019)}
 let n=[0,4,7,12,11,7,4,7,9,12,16,12,7,4,0,-1,5,9,12,16,17,12,9,5,7,11,14,12,11,7,2,7][k]
 if(k%4!==3||G)note(261.63*2**(n/12),.45,.026,'triangle')
},196)
const powerNames={24:'슈퍼 폭탄',25:'슈퍼 무지개',26:'왕관 폭탄'}
function royalPower(ctx,id,x,y,size){
 ctx.save();ctx.translate(x,y);ctx.scale(size/128,size/128)
 let gold=ctx.createLinearGradient(0,-49,0,46)
 ;['#fffdda','#ffb113','#fff48a','#ec7006'].forEach((v,i)=>gold.addColorStop(i/3,v))
 function shape(path,fill,edge='#512147',width=5){
  let p=new Path2D(path);ctx.lineJoin='round';ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke(p);ctx.fillStyle=fill;ctx.fill(p)
 }
 ctx.shadowColor=id===MEGA?'#ff7d13':'#ffec60';ctx.shadowBlur=9
 ctx.beginPath();ctx.arc(0,1,49,0,Math.PI*2);ctx.fillStyle=id===MEGA?'#dd173b':'#6531be';ctx.fill()
 ctx.strokeStyle=gold;ctx.lineWidth=7;ctx.stroke();ctx.shadowBlur=0
 if(id===CROWN){
  shape('M-50 -26 L-22 -9 L0 -46 L22 -9 L50 -26 L37 24 L-37 24Z',gold)
  shape('M-36 22 L36 22 L33 35 L-33 35Z',gold)
  shape('M0 -20 L13 0 L0 18 L-13 0Z','#f42064','#fff9a2')
  for(let a of [-1,0,1]){ctx.beginPath();ctx.arc(a*49,a?-27:-46,8,0,7);ctx.fillStyle=gold;ctx.fill()}
 }else{
  sprite(ctx,id===MEGA?7:8,0,0,101)
  if(id===MEGA)shape('M4 -18 L-23 14 L-3 12 L-12 39 L23 2 L4 3 L15 -18Z',gold)
  else shape('M-50 6 Q-14 42 54 -16 Q26 32 -39 29Z',gold,'#fffad5',3)
 }
 for(let a of [-1,1]){
  ctx.save();ctx.translate(39*a,36*a)
  shape('M0 -18 L5 -5 L16 0 L5 5 L0 18 L-5 5 L-16 0 L-5 -5Z','white','#ffb322',3);ctx.restore()
 }
 ctx.restore()
}
function sprite(ctx,id,x,y,size,r=0,src=atlas){
 if(src===atlas&&powerNames[id])return royalPower(ctx,id,x,y,size)
 if(src===atlas&&id>=17)return obstacle(ctx,['key','crate','safe','vine','chest','wall','shield'][id-17],x,y,size)
 if(!src.naturalWidth)return
 let n=src===atlas?4:3
 if(id===16){id=6;r+=Math.PI/2}
 let xs=n===4?[0,.25,.5,.75,1]:[0,.33,.66,1],ys=n===4?[0,.249,.497,.732,1]:[0,.323,.647,1]
 let col=id%n,row=Math.floor(id/n),sx=xs[col]*src.width,sy=ys[row]*src.height,w=xs[col+1]*src.width-sx,h=ys[row+1]*src.height-sy
 ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.drawImage(src,sx,sy,w,h,-size/2,-size/2,size,size);ctx.restore()
}
function icon(id,size=36,art=false){return '<canvas aria-hidden="true" class="icon" width="'+size*2+'" height="'+size*2+'" style="width:'+size+'px;height:'+size+'px" data-id="'+id+'" data-art="'+(art?1:0)+'"></canvas>'}
function icons(){
 for(let e of document.querySelectorAll('canvas.icon:not([data-ready])')){
 let source=+e.dataset.art?props:atlas;if(!source.naturalWidth)continue
 sprite(e.getContext('2d'),+e.dataset.id,e.width/2,e.height/2,e.width,0,source);e.dataset.ready='1'
 }
}
atlas.onload=props.onload=()=>{icons();if(G&&!busy)draw()}
const btn=(text,action,style='')=>'<button class="'+style+'" onclick="'+action+'">'+text+'</button>'
const today=()=>new Date().toLocaleDateString('sv-SE')
const maxStage=()=>Math.min(LAST,Object.keys(D.won).length+1)
function hide(){$('shade').hidden=true;idle=performance.now();drag=null}
function modal(title,html,close='hide()'){
 $('panel').innerHTML='<h2>'+title+'</h2>'+html+(close?btn('×',close,'close pink'):'')
 $('shade').hidden=false;$('panel').scrollTop=0;icons();drag=null
}
const prizes=[[3,12,'200 골드'],[8,7,'폭탄 2개'],[15,8,'무지개 구슬 2개']]
function fairDay(){
 if(D.fair?.date!==today())D.fair={date:today(),points:0,claimed:0}
 return D.fair
}
function meter(n,max){
 return '<span class="meter"><i style="width:'+Math.min(100,n/max*100)+'%"></i><b>'+n+' / '+max+'</b></span>'
}
function fairButton(){
 let {points,claimed}=fairDay(),next=prizes[claimed],ready=next&&points>=next[0]
 $('festival').classList.toggle('ready',!!ready)
 $('festival').innerHTML=icon(8,70)+'무지개 축제'+(ready?'보상 받기':next?meter(points,next[0]):'완료 ✓')
}
function timer(){
 let end=new Date();end.setHours(24,0,0,0)
 let secs=Math.max(0,Math.ceil((end-Date.now())/1000))
 return [Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60].map(x=>String(x).padStart(2,'0')).join(':')
}
function festival(){
 let {points,claimed}=fairDay()
 modal('무지개 축제','<div class="fair">'+icon(8,72)+'<br>남은 시간　<span id="clock">'+timer()+'</span>'+meter(points,15)+'</div><p>특수 조각을 만들 때마다 1점<br>특수 조각 두 개를 서로 밀어 합치면 2점!</p>'+prizes.map(([n,id,name],i)=>'<div class="entry">'+icon(id,47)+'<div>'+name+'<small>'+n+'점 달성</small></div>'+(claimed>i?'받음 ✓':claimed===i&&points>=n?btn('받기','claim('+i+')','green'):points>=n?'달성 ✓':(n-points)+'점 남음')+'</div>').join('')+'<p>매일 자정에 초기화돼요. 그전에 보상을 받아 주세요.</p>'+btn('플레이','resume()','primary'))
}
function claim(i){
 let f=fairDay()
 if(f.claimed!==i||!prizes[i]||f.points<prizes[i][0])return festival()
 if(!i)D.coins+=200
 else D.tools[i===1?2:1]+=2
 f.claimed++;save();refresh();festival();chime([523,784,1046,1318]);celebrate()
}
setInterval(()=>{
 if($('home').hidden)return
 let open=!$('shade').hidden&&$('clock')
 if(D.fair?.date!==today()){refresh();if(open)festival()}
 else if(open)open.textContent=timer()
},1000)
function refresh(){
 fairButton()
 $('wallet').innerHTML=icon(12,30)+D.coins.toLocaleString()+' ＋'
 $('stars').innerHTML=icon(2,30)+D.stars
 $('start').innerHTML=(D.run?'이어하기':'스테이지 '+maxStage())+'<small>'+(D.run?'스테이지 '+D.run.n:D.streak?'연속 성공 '+D.streak+'회':'플레이')+'</small>'
 $('gift').classList.toggle('ready',D.day!==today());$('gift').innerHTML=icon(13,57)+(D.day===today()?'받음':'일일 선물')
 icons()
}
function home(){
 if(busy)return
 G=null;over=false;hide();$('play').hidden=true;$('home').hidden=false;$('garden').hidden=true;refresh()
}
function daily(){
 if(D.day===today())return modal('일일 선물',icon(13,110)+'<p>오늘 선물을 받았어요. 내일 또 만나요!</p>')
 D.day=today();D.coins+=150;D.tools[0]++;save();refresh();chime([523,659,784,1046])
 modal('오늘의 선물',icon(13,116)+'<p>'+icon(12)+' 150 골드　'+icon(14)+' 망치 1개</p>'+btn('좋아요','hide()','primary'))
}
function shop(text=''){
 modal('정원 상점','<p>'+icon(12,28)+' '+D.coins.toLocaleString()+' 골드　'+text+'</p>'+items.map((name,i)=>'<div class="entry">'+icon(itemIds[i],48)+'<div>'+name+' × '+D.tools[i]+'<small>'+descriptions[i]+'</small></div>'+btn(icon(12,22)+prices[i],'buy('+i+')','green')+'</div>').join('')+'<p>도구는 사용해도 이동 횟수가 줄지 않아요.</p>',G?'closeShop()':'hide()')
}
function closeShop(){hide();hud()}
function buy(i){
 if(D.coins<prices[i])return shop('골드가 부족해요')
 D.coins-=prices[i];D.tools[i]++;save();refresh();chime([660,880]);shop('구매 완료!')
}
function garden(){
 hide();let el=$('garden');el.hidden=false
 el.style.setProperty('--tone',['0deg','-22deg','24deg','-51deg'][D.theme])
 el.innerHTML='<div class="sign">'+icon(2,28)+D.stars+'　나의 정원　'+D.lots.length+' / 9</div>'+(D.theme?[26,69].map(x=>'<div class="flag" style="left:'+x+'%;--hue:'+['','#ef5297','#048c7e','#942d92'][D.theme]+'"></div>').join(''):'')+(D.lights?Array.from({length:19},(_,j)=>'<span class="palaceLight" style="left:'+(8+j*4.5)+'%;top:'+(35-Math.sin(j*Math.PI/18)*12+Math.sin(j*2)*2)+'%;animation-delay:-'+j*.42+'s">✦</span>').join(''):'')+D.lots.map(i=>{
 let [x,y,w]=lots[i];return '<div class="ornament" style="left:'+x+'%;top:'+y+'%;width:'+w+'%">'+icon(i,200,true)+'</div>'
 }).join('')+'<div class="row">'+btn('메인','home()')+btn('성 꾸미기','castle()','orange')+btn('정원 꾸미기','decorate()','green')+'</div>'
 icons()
}
function castle(text=''){
 const palette=['왕실 정원','벚꽃 궁전','민트 궁전','장미 궁전']
 modal('성 꾸미기','<p>'+icon(2,25)+D.stars+'　'+(text||'왕실 깃발과 정원 색상을 골라 보세요.')+'</p>'+palette.map((name,i)=>'<div class="entry">'+icon([1,0,3,4][i],42)+'<div>'+name+'</div>'+(D.theme===i?'사용 중':btn(!i||D.flags.includes(i)?'적용':icon(2,23)+(i*8),'paint('+i+')','green'))+'</div>').join('')+'<div class="entry">'+icon(6,44,true)+'<div>축제 조명</div>'+(D.lights?'완성 ✓':btn(icon(2,23)+' 12','paint(4)','green'))+'</div>')
}
function paint(i){
 let price=i===4?12:D.flags.includes(i)?0:i*8
 if(D.stars<price)return castle('별이 '+(price-D.stars)+'개 더 필요해요')
 if(i===4)D.lights=true
 else{if(price)D.flags.push(i);D.theme=i}
 D.stars-=price;save();garden();chime([392,523,784,1046])
}
function decorate(text=''){
 modal('정원 꾸미기','<p>'+icon(2,26)+D.stars+'　'+(text||'첫 클리어마다 별 1개를 받아요.')+'</p>'+places.map((name,i)=>'<div class="entry">'+icon(i,55,true)+'<div>'+name+'</div>'+(D.lots.includes(i)?'완성 ✓':btn(icon(2,24)+cost[i],'plant('+i+')','green'))+'</div>').join(''))
}
function plant(i){
 if(D.lots.includes(i))return
 if(D.stars<cost[i])return decorate('별이 '+(cost[i]-D.stars)+'개 더 필요해요')
 D.lots.push(i);D.stars-=cost[i];save();garden();chime([523,659,784,988,1046])
}
const formatScore=value=>value.toLocaleString('ko-KR')
function starsFor(n,score){
 const count=rating(n,score,true)
 return '<div class="rating">'+'★'.repeat(count)+'<span>'+'★'.repeat(3-count)+'</span></div>'
}
let shownScore=0,marks=[],starNodes=[]
function resetPoints(){
 marks=scoreTargets(G.n)
 starNodes=[...$('track').querySelectorAll('i')]
 starNodes.forEach((node,i)=>{node.style.left=marks[i]/marks[2]*100+'%';node.title=formatScore(marks[i])+'점'})
 $('message').classList.remove('finale')
 displayPoints(G.score,false,true)
}
function displayPoints(value,won=false,reset=false){
 shownScore=value
 $('points').textContent=formatScore(value)+'점'
 $('scoreFill').style.width=Math.min(100,100*Math.max(won?marks[0]:0,value)/marks[2])+'%'
 starNodes.forEach((node,i)=>{
  let lit=value>=marks[i]||won&&i===0
  if(lit&&!reset&&!node.classList.contains('lit')){
   node.animate([{scale:1},{scale:1.65},{scale:1}],{duration:360})
   note([784,988,1318][i],.48,.073)
  }
  node.classList.toggle('lit',lit)
 })
}
function mapPage(page=Math.floor((maxStage()-1)/20)){
 const unlocked=maxStage()
 const ranges=Array.from({length:LAST/100},(_,i)=>'<option value="'+(i*5)+'" '+(i===Math.floor(page/5)?'selected':'')+'>'+(100*i+1)+' – '+(100*i+100)+'</option>').join('')
 let html='<div class="jump">구간 이동 <select aria-label="스테이지 구간" onchange="mapPage(Number(this.value))">'+ranges+'</select>'+btn('현재 위치','mapPage()')+'</div><div class="row">'+btn('‹','mapPage('+Math.max(0,page-1)+')')+'<div>스테이지 '+(page*20+1)+' – '+(page*20+20)+'</div>'+btn('›','mapPage('+Math.min(LAST/20-1,page+1)+')')+'</div><p>완료 '+Object.keys(D.won).length+' / '+LAST+'　·　주황 어려움 · 분홍 초고난도</p><div class="grid">'
 for(let i=page*20+1;i<=page*20+20;i++)html+=i>unlocked?'<button disabled class="'+(i%10?'':i%50?'orange':'pink')+'">'+i+'</button>':btn(i+(D.won[i]?starsFor(i,D.won[i])+'<small class="record">'+formatScore(D.won[i])+'</small>':''),'begin('+i+')',D.won[i]?'green':i%10?'':i%50?'orange':'pink')
 modal('스테이지',html+'</div>')
}
function settings(){modal('설정',btn('음악 · 효과음　'+(D.sound?'켜짐':'꺼짐'),'toggle()')+btn('게임 설명서','guide()')+'<p>Royal Garden 1.2.1　·　Made by Arizin</p>')}
function toggle(){D.sound=!D.sound;soundOn();note(880);save();G?pause():settings()}
function guide(){
 if(busy)return
 let rows=[[6,'가로·세로 4개','로켓이 한 줄을 지워요.'],[8,'일렬로 5개 이상','무지개 구슬과 바꾼 조각의 색을 모두 지워요.'],[7,'L자 · T자 · 십자','폭탄으로 주변 5×5칸을 지워요.'],[24,'슈퍼 폭탄 · 6개 T자 또는 L자','중심에서 7×7칸을 공격해요.'],[25,'슈퍼 무지개 · 일렬 6개 이상','바꾼 색과 가장 많은 다른 색을 지워요. 탭하면 가장 많은 두 색을 지워요.'],[26,'왕관 폭탄 · 7개 이상 교차','보드 전체를 한 번 공격해요.'],[9,'2×2 사각형','프로펠러가 미션 대상을 찾아가요.'],[10,'나무 상자','옆에서 조각을 없애거나 특수 아이템을 써요.'],[11,'얼음 · 21부터 2겹','얼음 위에서 두 번 맞추세요.'],[18,'41 · 3단 나무 상자','옆에서 3번 맞추면 깨져요.'],[19,'61 · 철제 금고','옆에서 맞추거나 직접 공격해 4번 타격하세요.'],[20,'81 · 덩굴','한 수 동안 덩굴을 자르지 않으면 한 칸 번져요. 최대 5칸까지 자라요.'],[21,'101 · 보물상자','열쇠 표시가 있는 칸을 모두 지우면 열려요.'],[22,'131 · 강화 방벽','5번 맞혀야 깨져요.'],[23,'161 · 방패','로켓, 폭탄, 프로펠러 또는 무지개 구슬 2개로 직접 공격하세요.']]
 modal('게임 설명서','<p>옆 칸으로 밀거나 두 칸을 차례로 눌러 같은 조각 3개 이상을 모으세요. 이동 횟수 안에 위쪽 목표를 모두 달성하면 성공!</p>'+rows.map(([i,a,b])=>'<div class="entry">'+icon(i,46)+'<div>'+a+'<small>'+b+'</small></div></div>').join('')+'<p>클리어하면 평가 별을 최소 1개 받아요. 점수에 따라 최대 3개까지 채울 수 있어요. 정원 꾸미기용 별은 첫 성공 때 1개만 받아요. 성공하면 남은 이동 1회마다 일반 조각 하나가 무작위 특수 조각으로 변해요. 기존 특수 조각도 함께 터져요. 특수 조각은 하나당 100점, 추가로 지운 일반 조각은 한 칸당 10점이에요.</p><p>나무 상자 목표에는 모든 장애물이 포함돼요. 숫자는 남은 타격 횟수예요. 191~203에서는 모든 종류가 함께 나와요. 201~203의 첫 힌트를 따라 새 조합을 만들어 보세요.</p><p>특수 아이템은 한 번 눌러도 발동해요. 두 개를 서로 밀어 합쳐 보세요. 무지개 구슬과 로켓 또는 폭탄을 합치면 같은 색 조각이 특수 조각으로 변한 뒤 차례로 터져요. 무지개 구슬 두 개를 합치면 보드 전체가 사라져요.</p>'+btn('확인','hide()','green'))
}
function pause(){
 if(busy||over)return
 modal('잠시 쉬어가요','<p>최고 점수 '+formatScore(D.won[G.n]||0)+'점<br>★ '+marks.map(formatScore).join('　★ ')+'</p>'+btn('계속하기','hide()','primary')+btn('음악 · 효과음　'+(D.sound?'켜짐':'꺼짐'),'toggle()')+btn('다시 시작','restart()','orange')+btn('저장하고 메인으로','home()'))
}
function restart(){if(!D.won[G.n])D.streak=0;begin(G.n,true)}
function resume(){begin(D.run?.n||maxStage())}
function begin(n,fresh=false){document.querySelectorAll('.confetti').forEach(el=>el.remove())
 if(n>maxStage()||n<1||busy)return
 if(!fresh&&D.run&&D.run.n!==n&&!D.won[n]&&!D.won[D.run.n])return
 G=(!fresh&&D.run?.n===n)?structuredClone(D.run):make(n)
 chosen=tool=-1;tip=null;over=false;stamp++;hide();$('home').hidden=true;$('play').hidden=false
 upgrade(G)
 $('stage').textContent='스테이지 '+n+(n%10?'':n%50?' · 어려움':' · 초고난도')
 resetPoints()
 $('scoreCard').style.background=n%10?'':n%50?'linear-gradient(#ff9c20,#b84810)':'linear-gradient(#ed4c92,#8c175c)'
 $('chant').textContent=''
 if(!D.won[n]){D.run=structuredClone(G);save()}
 hud();draw();chime([392,523,659]);idle=performance.now()-((n===1||n>=201&&n<=203)&&!G.score?4700:0)
}
function hud(goal=G.goal){
 $('moves').textContent=G.moves;$('moves').style.color=G.moves<=5?'#de3426':'#146374'
 $('missions').innerHTML=Object.keys(goal).map(v=>'<div data-gem="'+v+'" class="target '+(goal[v]?'':'done')+'">'+icon(+v,64)+(goal[v]||'✓')+'</div>').join('')
 $('tools').innerHTML=items.map((name,i)=>btn(icon(itemIds[i],38)+'<span class="badge">'+(D.tools[i]||'+')+'</span>','selectTool('+i+')',(i===tool?'chosen ':'')+['orange','','pink'][i])).join('')+btn('힌트','reveal()','green')
 document.querySelectorAll('#tools button').forEach((e,i)=>{e.title=items[i]||'힌트';e.setAttribute('aria-label',e.title)})
 $('message').textContent=tool>=0?items[tool]+' · '+descriptions[tool]:G.n===1&&!G.score?'빛나는 하트를 위로 밀어 5개를 이으세요!':advice()
 icons()
}
function selectTool(i){
 if(busy||over)return
 if(!D.tools[i])return shop()
 tool=tool===i?-1:i;chosen=-1;tip=null;hud();draw()
}
function reveal(){if(busy||over)return;tool=chosen=-1;tip=hint(G);hud();note(780);draw()}
function finish(bonus=0,count=0,unused=0){
 over=true;let n=G.n,win=cleared(G),first=!D.won[n]
 if(first)D.run=null
 if(win){
 let reward=first?70+Math.min(++D.streak,5)*10+unused*3:15
 D.coins+=reward;if(first)D.stars++
 const previous=D.won[n]||0
 D.won[n]=Math.max(D.won[n]||0,G.score);save()
 chime([523,659,784,1046,1318,1568]);celebrate()
 modal('스테이지 '+n+' 성공!','<div class="award">'+starsFor(n,G.score)+'</div><div class="totalScore">'+formatScore(G.score)+'점</div>'+(bonus?'<p class="bonusText">'+(unused?'남은 이동 '+unused+'회 → 특수 조각 '+unused+'개 추가<br>':'')+'기본 '+formatScore(G.score-bonus)+'점 · 특수 조각 '+count+'개 +'+formatScore(bonus)+'점</p>':'')+'<p>'+(previous&&G.score>previous?'최고 기록 갱신!　':'')+'최고 '+formatScore(D.won[n])+'점</p><p>'+(first?icon(2,38)+' +1　':'')+icon(12,37)+' +'+reward+'</p><p>'+'연속 성공 '+D.streak+'회</p><p>무지개 축제　'+fairDay().points+' / 15점</p>'+(n===LAST?'<p>왕실 정원의 모든 스테이지를 완성했어요!</p>':btn('다음 스테이지　▶','begin('+(n+1)+')','primary'))+btn('정원 꾸미기','home();garden();decorate()')+btn('메인 화면','home()'),'')
 }else{
 if(first)D.streak=0;save();note(320,.5,.07,'triangle',120)
 modal('이동 횟수를 다 썼어요',icon(15,94)+'<p>'+formatScore(G.score)+'점　·　최고 '+formatScore(D.won[n]||0)+'점</p><p>특수 아이템을 합쳐 보세요!</p>'+btn('다시 도전','begin('+n+',true)','primary')+btn('메인 화면','home()'),'')
 }
}
function collect(e){
 const r=tiles.getBoundingClientRect()
 for(let v in e.goal){
  let target=$('missions').querySelector('[data-gem="'+v+'"]')
  if(!target||target.classList.contains('done'))continue
  let i=e.hit.find(i=>e.before[i]===+v&&!e.nextBlocks[i]||(+v===11&&e.ice[i]===1)||(+v===17&&e.keys.includes(i)))
  if(i==null)continue
  let end=target.getBoundingClientRect(),x=r.x+px(i)/1024*r.width-18,y=r.y+py(i)/1024*r.height-18
  let dx=end.x+end.width/2-18-x,dy=end.y+end.height/2-18-y
  let el=document.createElement('canvas');el.width=el.height=80;el.style.cssText='position:fixed;pointer-events:none;width:36px;height:36px;z-index:7;left:'+x+'px;top:'+y+'px;filter:drop-shadow(0 0 6px #fff18c)'
  document.body.append(el);sprite(el.getContext('2d'),+v,40,40,80)
  el.animate([{transform:'scale(.5)'},{transform:'translate('+dx*.44+'px,'+(dy*.5-42)+'px) scale(1.16)'},{transform:'translate('+dx+'px,'+dy+'px) scale(.58)'}],{duration:440,easing:'ease-in-out'}).onfinish=()=>el.remove()
 }
}
function celebrate(){
 for(let i=0;i<72;i++){
 let e=document.createElement('i');e.className='confetti';e.style.cssText='position:fixed;z-index:12;pointer-events:none;width:8px;height:14px;top:-16px;left:'+Math.random()*100+'%;background:'+['#ffdf3f','#f54775','#4ecfff','#7fda44'][i%4]
 document.body.append(e)
 e.animate([{transform:'rotate(0)'},{transform:'translate('+(Math.random()*300-150)+'px,110vh) rotate(720deg)'}],{duration:1400+Math.random()*1300,delay:Math.random()*620}).onfinish=()=>e.remove()
 }
}

const px=i=>X(i)*128+64,py=i=>Y(i)*128+64,colors=['#ff3940','#28acff','#ffdc32','#70ee40','#de51ff','#ff9737']
const bg=document.createElement('canvas');bg.width=bg.height=1024
let z=bg.getContext('2d')
for(let i of cells){
 let x=X(i)*128,y=Y(i)*128
 z.fillStyle=(X(i)+Y(i))%2?'#357298':'#285e86';z.fillRect(x,y,128,128)
 z.strokeStyle='#addbf21c';z.lineWidth=2;z.strokeRect(x,y,128,128)
}
function highlight(i,col,width=8){
 c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.roundRect(px(i)-60,py(i)-60,120,120,24);c.stroke()
}
function piece(id,x,y,s=1,r=0){
 if(id<0||s<=0)return
 let size=(id===10?139:special(id)?128:119)*s
 c.save();c.shadowColor='#00193499';c.shadowOffsetY=6;c.shadowBlur=4
 sprite(c,id,x,y,size,r);c.restore()
}
function line(x,y,u,v,color,w){
 c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
const obstacleNames={wood:'나무 상자',crate:'3단 나무 상자',safe:'철제 금고',wall:'강화 방벽',chest:'보물상자',shield:'방패',vine:'덩굴'}
function obstacle(ctx,kind,x,y,size,hp=strength[kind]){
 ctx.save();ctx.translate(x,y);ctx.scale(size/128,size/128)
 function gradient(a,b,d){
  let g=ctx.createLinearGradient(-20,-56,20,54);g.addColorStop(0,a);g.addColorStop(.46,b);g.addColorStop(1,d);return g
 }
 const gold=gradient('#fffbc7','#ffcb31','#fb830a'),steel=gradient('#d7fbff','#83b3db','#3c527f'),ink='#2b2046'
 function shape(path,fill,stroke=ink,w=5){
  ctx.lineJoin='round';ctx.lineCap='round'
  if(fill){ctx.fillStyle=fill;ctx.fill(path)}
  ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke(path)
 }
 function box(x,y,w,h,r,fill,stroke,width){let p=new Path2D();p.roundRect(x,y,w,h,r);shape(p,fill,stroke,width)}
 function circle(x,y,r,col,line,width){let p=new Path2D();p.arc(x,y,r,0,7);shape(p,col,line,width)}
 function path(s,...style){shape(new Path2D(s),...style)}
 if(kind==='key'){
  ctx.rotate(.75)
  box(-9,-10,18,67,5,gold);box(0,23,24,12,4,gold);box(0,44,23,12,4,gold)
  circle(0,-25,30,gold);circle(0,-25,13,'#74319a','#fff7bb',5)
  path('M-19 -37 Q-12 -48 1 -46',null,'white',5)
 }else if(kind==='wood'||kind==='crate'){
  sprite(ctx,10,0,0,139)
  if(kind==='crate'){
   for(let y of [-34,28]){
    box(-55,y,110,15,5,gold,'#782f11',4)
    for(let x of [-44,43])circle(x,y+7,3,'#fffcbd','#925020',2)
   }
  }
 }else if(kind==='chest'){
  sprite(ctx,13,0,0,134)
  box(-18,0,36,35,7,gold,'#772617',4)
  circle(0,14,6,ink);box(-3,15,6,12,1,ink)
 }else if(kind==='shield'){
  path('M0 -59 Q23 -40 54 -39 Q58 30 0 59 Q-58 30 -54 -39 Q-23 -40 0 -59Z',gold)
  path('M0 -44 L40 -29 Q39 18 0 43 Q-39 18 -40 -29Z',gradient('#f5b1ff','#a447ed','#4223a3'),'#771a72',4)
  path('M0 -30 L7 -9 L27 -4 L7 4 L0 26 L-7 4 L-27 -4 L-7 -9Z','#fffadb','#ffc124',3)
 }else if(kind==='vine'){
  circle(0,0,49,'#195933','#12384c')
  for(let j=0;j<6;j++){
   ctx.rotate(Math.PI/3)
   path('M-8 4 Q-50 -15 -9 -60 Q31 -36 -8 4Z',gradient('#eaff65','#56ca26','#148143'),'#17552d',4)
   path('M-7 -5 L-9 -42',null,'#d3f75d',4)
  }
  for(let j=0;j<5;j++){ctx.rotate(Math.PI*.4);circle(0,-13,13,'#ff679c','#bd2357',3)}
  circle(0,0,10,gold,'#b45209',3)
 }else{
  box(-57,-57,114,114,17,steel)
  if(kind==='safe'){
   box(-45,-46,90,90,11,'#374b75','#eefcff',4)
   for(let y of [-30,13])box(-54,y,17,25,5,steel)
   circle(3,0,36,steel);circle(3,0,24,ink,'#aedcfe',4)
   for(let j=0;j<3;j++){ctx.rotate(Math.PI*2/3);box(-5,-32,12,32,5,gold,'#61313d',3)}
   circle(0,0,10,gold)
  }else{
   for(let r=0;r<3;r++){
    let y=r*33-49
    for(let [x,w] of r===1?[[-50,100]]:[[-50,49],[1,49]])box(x,y,w,32,6,gradient('#d6dfff','#8575cc','#453688'),'#352864',4)
   }
   path('M0 -33 L26 0 L0 33 L-26 0Z',gold);path('M0 -19 L13 0 L0 19 L-13 0Z','#ec4770','#fff2a0',4)
  }
 }
 if(hp<strength[kind])cracks(ctx,strength[kind]-hp)
 ctx.restore()
}
function cracks(ctx,n){
 ctx.save()
 for(let k=0;k<n;k++){
  ctx.rotate(Math.PI/2)
  let p=new Path2D('M-29 -53 L-10 -27 L-21 -21 L-5 -6 M-10 -27 L5 -34')
  ctx.lineWidth=8;ctx.strokeStyle='#271638bf';ctx.stroke(p);ctx.lineWidth=3;ctx.strokeStyle='#fff5dd';ctx.stroke(p)
 }
 ctx.restore()
}
function counter(i,n,blue=false){
 let x=px(i)+36,y=py(i)+34
 c.fillStyle=blue?'#0753a2':'#662c23';c.beginPath();c.arc(x,y,24,0,7);c.fill()
 c.lineWidth=4;c.strokeStyle=blue?'#b7ffff':'#ffdb64';c.stroke()
 c.fillStyle='white';c.font='900 35px Arial';c.textAlign='center';c.fillText(n,x,y+12)
}
function advice(){
 if(G.n>=201&&G.n<=203&&!G.score&&G.b[36]===1&&G.b[35]===2)return '파란 조각을 왼쪽으로 밀어 '+powerNames[MEGA+G.n-201]+' 만들기'
 let power=G.b.find(v=>powerNames[v])
 if(power)return powerNames[power]+' · '+({24:'주변 7×7칸 공격',25:'두 가지 색 제거',26:'전체 보드 공격'})[power]
 let kinds=Object.values(G.blocks).map(v=>v.kind)
 if(G.keys.length)return '황금 열쇠가 있는 칸을 지워 보물상자를 여세요'
 if(kinds.includes('vine'))return '덩굴 옆에서 맞춰야 번지지 않아요'
 if(kinds.includes('shield'))return '방패는 특수 조각으로 직접 맞히세요'
 let toughest=Object.values(G.blocks).sort((a,b)=>b.hp-a.hp)[0]
 if(toughest)return obstacleNames[toughest.kind]+' 옆에서 맞추세요 · 숫자는 남은 횟수'
 if(G.goal[11])return '얼음 위에서 맞추세요 · 숫자는 남은 횟수'
 return G.b.includes(8)?'무지개 구슬을 원하는 색과 바꿔 보세요!':'같은 조각을 3개 이상 이으세요'
}
function draw(b=G.b,ice=G.ice,anim=null){
 let blocks=anim?.blocks||G.blocks,keys=anim?.keys||G.keys
 c.drawImage(bg,0,0)
 for(let i of cells){
 if(ice[i]){sprite(c,11,px(i),py(i),146);highlight(i,'#b0ffff',5)}
 if(i===chosen){c.fillStyle='#ffdd4870';c.fillRect(px(i)-64,py(i)-64,128,128);highlight(i,'#ffff98')}
 }
 let now=performance.now()/1000
 for(let i of cells){
 let x=px(i),y=py(i),s=1,r=0
 if(anim){
 if(anim.swap&&anim.swap.includes(i)){
 let other=anim.swap.find(k=>k!==i)
 x+=(px(other)-x)*anim.t;y+=(py(other)-y)*anim.t;s+=.09*Math.sin(Math.PI*anim.t)
 }
 if(anim.delay?.has(i)){let f=Math.max(0,Math.min(1,(anim.time-anim.delay.get(i))/78));s=1+.24*Math.sin(f*5)-f*f;r=f*.35}
 let from=anim.from?.get(i)
 if(from!==undefined){y=py(from)+(y-py(from))*anim.t}
 }else if(tip?.includes(i)){
 highlight(i,'#fff78b',7);s+=.08*Math.sin(now*7)
 }else if(special(b[i])){s+=.033*Math.sin(now*4+i);if(b[i]===9)r=.12*Math.sin(now*5)}
 if(b[i]===10&&blocks[i]){
  let {kind,hp}=blocks[i]
  let age=anim?.time-anim?.delay?.get(i)
  let kick=age>=0&&age<165?Math.sin(age*.15)*6:0
  obstacle(c,kind,x+kick,y,128,hp)
  if(strength[kind]>1)counter(i,hp)
 }else piece(b[i],x,y,s,r)
 }
 for(let i of cells)if(ice[i]&&G.n>=21){
  if(ice[i]===1){c.save();c.translate(px(i),py(i));cracks(c,1);c.restore()}
  counter(i,ice[i],true)
 }
 for(let i of keys)obstacle(c,'key',px(i)+21,py(i)+15,93)
 if(tip&&!anim){
 let [a,d]=tip,x=(px(a)+px(d))/2,y=(py(a)+py(d))/2
 c.save();c.translate(x,y);c.rotate(Math.atan2(py(d)-py(a),px(d)-px(a)))
 c.shadowColor='#583300';c.shadowBlur=6
 for(let sign of [-1,1]){line(-16,0,16,0,'#fffacd',10);line(16*sign,0,sign*3,-13,'#fffacd',9);line(16*sign,0,sign*3,13,'#fffacd',9)}
 c.restore()
 }
}
function tween(ms,cb){
 return new Promise(resolve=>{
 let start=performance.now()
 function tick(now){
 let v=Math.max(0,Math.min(1,(now-start)/ms));cb(v)
 if(v===1)resolve();else requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
 })
}
function chant(text){
 let el=$('chant');el.textContent=text
 el.animate([{opacity:0,scale:.45},{opacity:1,scale:1.15,offset:.26},{opacity:1,scale:1,offset:.74},{opacity:0,scale:1.12,translate:'0 -25px'}],{duration:780,easing:'ease-out'})
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.textContent='',765)
}
let noiseBuffer
function swish(){
 if(!D.sound||!ac||ac.state!=='running'||document.hidden)return
 if(!noiseBuffer){
  noiseBuffer=ac.createBuffer(1,Math.ceil(ac.sampleRate*.105),ac.sampleRate)
  let samples=noiseBuffer.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 }
 let src=ac.createBufferSource(),filter=ac.createBiquadFilter(),vol=ac.createGain(),t=ac.currentTime
 src.buffer=noiseBuffer;filter.type='bandpass';filter.Q.value=.9
 filter.frequency.setValueAtTime(4800,t);filter.frequency.exponentialRampToValueAtTime(520,t+.1)
 vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(.086,t+.012);vol.gain.exponentialRampToValueAtTime(.001,t+.1)
 src.connect(filter).connect(vol).connect(ac.destination);src.start()
}
function ring(i,t,color='#fffaaa'){
 let x=px(i),y=py(i)
 c.save();c.fillStyle='#fff47736';c.beginPath();c.roundRect(x-59,y-59,118,118,22);c.fill()
 highlight(i,color,6);highlight(i,'#ffffff',2)
 let a=t*.007+i*1.8,u=x+53*Math.cos(a),v=y+53*Math.sin(a)
 line(u-13,v,u+13,v,'white',5);line(u,v-13,u,v+13,'white',5);c.restore()
}
function timeline(e){
 let delay=new Map(),changed=new Map(e.convert),created=new Map(e.create)
 let rays=e.fx.filter(([v,a,d])=>v===8||v===9&&changed.has(d)&&!changed.has(a))
 let targets=[...new Set(rays.map(r=>r[2]))]
 let order=changed.size?[...changed.keys()]:targets.length?targets:e.hit
 let gap=Math.min(changed.size?96:targets.length?52:39, (changed.size?940:650)/order.length)
 let beats=new Map(order.map((a,i)=>[a,i*gap]))
 let start=targets.length?310+Math.min(600,targets.length*32):e.fx.length?230:104
 let effects=[]
 const mark=(i,t)=>delay.set(i,Math.min(delay.get(i)??Infinity,t))
 if(targets.length||!e.fx.length)for(let [i,t] of beats)mark(i,t)
 for(let [id,a,d,r=2] of e.fx){
  if(id===8||id===9&&changed.has(d)&&!changed.has(a))continue
  let at=beats.get(a)??delay.get(a)??0
  if(!targets.length&&!changed.size)at=Math.min(delay.get(a)??0,280)
  if(id===9){mark(d,at+230);around[a].forEach(k=>mark(k,at+45))}
  else for(let k of e.hit){
   let x=Math.abs(X(a)-X(k)),y=Math.abs(Y(a)-Y(k))
   if(id===7&&Math.max(x,y)<=r)mark(k,at+Math.hypot(x,y)*38)
   if(id===16&&!y||id===6&&!x)mark(k,at+(x+y)*35)
  }
  mark(a,at);effects.push({id,a,d,r,at})
 }
 for(let a of changed.keys())delay.set(a,beats.get(a))
 for(let i of e.hit)if(!delay.has(i)&&e.before[i]!==10)mark(i,0)
 for(let i of e.hit)if(!delay.has(i))mark(i,Math.min(...around[i].map(k=>delay.get(k)??1100))+37)
 if(e.fx.length&&!targets.length)beats=new Map(delay)
 let end=Math.max(...delay.values())+200
 return {delay,changed,created,rays,targets,start,end,beats,effects}
}
async function burst(e,chain,cap=650){
 let {delay,changed,created,rays,targets,start,end,beats,effects}=timeline(e)
 let blocks={...e.blocks},keys=e.keys.slice(),show=e.before.slice(),ice=e.ice.slice(),sounded=new Set(),last=-100,collected=false
 let total=start+end,fast=e.bonus?Math.min(.85,cap/total):chain>=3&&!targets.length ? .78 : 1
 let initial=shownScore
 if(changed.size)$('message').textContent='빛나는 '+changed.size+'칸이 특수 조각으로 변해요!'
 else if(!e.bonus&&targets.length)$('message').textContent='빛나는 '+targets.length+'칸을 차례로 지워요!'
 let priority=new Set(targets.length?targets:e.hit)
 await tween(total*fast,t=>{
  let ms=t*total,time=ms-start
  if(time>=0)displayPoints(initial+Math.round((e.score-initial)*Math.min(1,time/end)))

  for(let [i,v] of changed)if(ms>=140+targets.indexOf(i)*Math.min(32,600/targets.length))show[i]=v
  for(let i of e.hit)if(time>=delay.get(i)+78){show[i]=e.nextBlocks[i]?10:-1;ice[i]=e.nextIce[i];blocks[i]=e.nextBlocks[i];if(keys.includes(i))keys=keys.filter(k=>k!==i)}
  draw(show,ice,{time,delay,blocks,keys})
  if(e.bonus&&time<0)ring(e.origin,ms,'#fff192')
  for(let i of e.hit){
   let age=time-delay.get(i)
   if(age<0){
    if(priority.has(i)||created.has(i))ring(i,ms,changed.has(i)?'#7effff':'#ffdf52')
    else if(age>-210||time<0)highlight(i,'#ffe78799',4)
   }
   if(age>=0&&age<200){
    let f=age/200,x=px(i),y=py(i)
    c.save();c.globalAlpha=1-f
    c.fillStyle='#ffffcf';c.beginPath();c.arc(x,y,46*(1-f),0,7);c.fill()
    if(e.blocks[i]||e.ice[i]){
     let broken=!e.nextBlocks[i]&&!e.nextIce[i]
     let tint=e.ice[i]?'#a1faff':({vine:'#9aea36',wall:'#b9a3ff',safe:'#95caf9',shield:'#ffdb37'})[e.blocks[i].kind]||'#f6a442'
     for(let k=0;k<(broken?12:4);k++){
      c.save();c.translate(x,y);c.rotate(k*2.4+i)
      c.translate(18+f*(broken?115:51),0);c.rotate(f*5)
      c.fillStyle=tint;c.strokeStyle='#fffbe4';c.lineWidth=3
      c.beginPath();c.moveTo(-14,-9);c.lineTo(17,-5);c.lineTo(5,18);c.closePath();c.fill();c.stroke();c.restore()
     }
    }
    for(let j=0;j<7;j++){
     let a=i*7+j*.898,r=26+(55+((i*j*31)%68))*f
     c.fillStyle=j%2?'#fff6bd':colors[e.before[i]]||'#ffae32'
     c.beginPath();c.arc(x+Math.cos(a)*r,y+Math.sin(a)*r+46*f*f,(1-f)*(j%2?9:16),0,7);c.fill()
    }
    c.restore()
   }
   if(created.has(i)){
    if(age<0)sprite(c,created.get(i),px(i)+31,py(i)-30,72)
    else piece(created.get(i),px(i),py(i),Math.min(1,age/98)+.25*Math.sin(Math.PI*Math.min(1,age/195)))
   }
  }
  rays.forEach(([id,a,d],k)=>{
   let f=(ms-k*Math.min(32,600/rays.length))/165
   if(f<0||f>1.45)return
   let x=px(a),y=py(a),u=x+(px(d)-x)*Math.min(f,1),v=y+(py(d)-y)*Math.min(f,1)
   c.save();c.globalAlpha=Math.min(1,1.45-f)
   line(x,y,u,v,colors[k%6],14);line(x,y,u,v,'white',5)
   if(id===9)sprite(c,9,u,v,122,f*12)
   else{c.fillStyle='#ffffbc';c.beginPath();c.arc(u,v,13,0,7);c.fill()}
   c.restore()
  })
  for(let {id,a,d,r,at} of effects){
   let f=(time-at)/285,x=px(a),y=py(a)
   if(f<0||f>=1)continue
   c.save();c.globalAlpha=1-f*f
   if(id===7){
    c.fillStyle=r===10?'#ffd14350':r===3?'#ff466946':'#ffba332e';c.strokeStyle='#fff4a7';c.lineWidth=13
    if(r===10)for(let k=0;k<16;k++){
     let a=Math.PI*k/8
     line(x,y,x+Math.sin(a)*1460*f,y+Math.cos(a)*1460*f,'#fff7a788',22)
    }
    c.beginPath();c.arc(x,y,(r+.5)*128*(1-(1-f)**2),0,7);c.fill();c.stroke()
   }else if(id===9){
    let u=x+(px(d)-x)*f,v=y+(py(d)-y)*f
    line(x,y,u,v,'#fff49e',8);sprite(c,9,u,v,145,f*15)
   }else{
    let dx=id===16?1040*f:0,dy=id===6?1040*f:0
    line(x-dx,y-dy,x+dx,y+dy,'#ffa63099',55);line(x-dx,y-dy,x+dx,y+dy,'#fffaca',14)
    for(let side of [-1,1])sprite(c,6,x+dx*side,y+dy*side,124,dx?side*Math.PI/2:side>0?Math.PI:0)
   }
   c.restore()
  }
  for(let [a,at] of beats)if(time>=at&&!sounded.has(a)){
   sounded.add(a)
   if(time-last>=32){
    let hz=440*2**([0,4,7,9,12,16,19,21][(sounded.size-1)%8]/12)
    swish();note(hz,.13,.044,'sine',hz*1.33);note(changed.has(a)?480:200,.084,.036,'triangle',52);last=time
   }
  }
  if(time>=0&&!collected){
   collected=true;if(!e.bonus)collect(e)
   if(e.fx.length){note(164,.27,.105,'triangle',28);$('board').animate([{translate:'0 0'},{translate:'-4px 2px'},{translate:'3px -3px'},{translate:'0 0'}],{duration:185})}
  }
 })
}
async function dealGifts(round,remaining){
 const {before,gifts}=round
 if(!gifts.length)return
 const gap=Math.min(155,1800/gifts.length),flight=300,span=flight+gap*(gifts.length-1)+190
 const start=$('moves').getBoundingClientRect(),dest=tiles.getBoundingClientRect()
 const sx=start.left+start.width/2,sy=start.top+start.height/2
 const board=before.slice(),sparks=[]
 let sent=0
 $('message').textContent='남은 이동 '+remaining+'회 · 보너스 변신!'
 $('moves').style.color='#a84906'
 try{
  await tween(span,t=>{
   let ms=t*span
   while(sent<gifts.length&&ms>=sent*gap){
    let [i,id]=gifts[sent]
    const el=document.createElement('canvas')
    el.width=el.height=120
    const size=dest.width/7
    el.style.cssText='position:fixed;pointer-events:none;z-index:8;left:0;top:0;width:'+size+'px;height:'+size+'px;filter:drop-shadow(0 0 6px #fff471)'
    sprite(el.getContext('2d'),id,60,60,116)
    document.body.append(el);sparks.push(el)
    note(440*2**((sent%12)/12),.18,.045,'sine',880)
    sent++
    $('moves').textContent=remaining-sent
    $('message').textContent='이동 보너스　'+sent+' / '+gifts.length+'개 생성'
   }
   for(let k=0;k<sent;k++){
    let [i,id]=gifts[k],f=Math.min(1,(ms-gap*k)/flight)
    if(f>=1){board[i]=id;sparks[k].hidden=true;continue}
    let x=dest.left+px(i)/1024*dest.width,y=dest.top+py(i)/1024*dest.height
    let u=sx+(x-sx)*f,v=sy+(y-sy)*f-46*Math.sin(f*Math.PI)
    sparks[k].style.transform='translate('+u+'px,'+v+'px) translate(-50%,-50%) scale('+(.35+.65*f+.36*Math.sin(Math.PI*f))+') rotate('+(f-1)*90+'deg)'
   }
   draw(board,G.ice,{})
   for(let k=0;k<sent;k++){
    const [i]=gifts[k],age=ms-k*gap-flight
    if(age<0)highlight(i,'#fff594',7)
    else if(age<250)ring(i,ms,'#fff08e')
   }
  })
 }finally{sparks.forEach(el=>el.remove())}
}
async function move(i,j,hammer=false){
 if(busy||over)return
 let oldBlocks={...G.blocks},oldKeys=G.keys,prev=G.b.slice(),oldIce=G.ice.slice()
 busy=true;tip=drag=null;chosen=-1;tool=-1
 let steps=play(G,i,j,hammer)
 if(i!==j&&!hammer){
 note(380,.12,.035,'triangle',650)
 await tween(130,t=>draw(prev,oldIce,{blocks:oldBlocks,keys:oldKeys,swap:[i,j],t}))
 }
 if(!steps){
 note(220,.18,.05,'triangle',130)
 if(i!==j)await tween(120,t=>draw(prev,G.ice,{swap:[i,j],t:1-t}))
 busy=false;draw();idle=performance.now();return
 }
 let f=fairDay(),points=steps.reduce((a,e)=>a+(e.create?.length||0),0)+(!hammer&&i!==j&&special(prev[i])&&special(prev[j])?2:0)
 f.points=Math.min(15,f.points+points)
 let chain=0
 for(let e of steps){
 if(e.grow!=null){
  hud(e.goal);$('message').textContent='덩굴이 한 칸 자랐어요!'
  note(260,.21,.05,'triangle',440)
  await tween(280,t=>{draw(e.after,G.ice,{});ring(e.grow,t*500,'#baff74')})
  continue
 }
 if(e.shuffle){chant('다시 섞기');await tween(250,t=>draw(e.after));continue}
 chain++
 let kind=e.create[0]?.[1]
 if(kind)chant(powerNames[kind]?powerNames[kind]+'!':({8:'무지개 구슬!',9:'프로펠러!',7:'폭탄!'})[kind]||'로켓!')
 else if(e.convert.length)chant('마법 변신!')
 else if(chain>1)chant(chain+' COMBO!')
 let freq=370*2**(Math.min(12,chain*2)/12)
 note(freq,.18,.075,'sine',freq*1.7)
 note(freq*1.51,.25,.05,'sine',freq*1.51,.062)
 if(kind)chime(powerNames[kind]?[523,659,784,1046,1318,1568]:[523,784,1046])
 await burst(e,chain);displayPoints(e.score)
 hud(e.goal)
 let from=new Map(e.falls),postIce=e.nextIce
 await tween(220+Math.min(110,e.falls.length*3),t=>{
 let f=t<.8?(t/.8)**2:1+.035*Math.sin((t-.8)*Math.PI*5)
 draw(e.after,postIce,{from,t:f,blocks:e.nextBlocks,keys:e.nextKeys})
 })
 }
 const base=G.score,unused=G.moves,rounds=victoryRounds(G)
 const total=rounds.reduce((sum,r)=>sum+r.events.length,0)
 let remaining=unused,activated=0
 if(total){
  $('message').classList.add('finale')
  $('moves').textContent=unused
  chime([523,659,784,1046])
  for(let round of rounds){
   const finale=round.events
   await dealGifts(round,remaining)
   remaining-=round.gifts.length
   $('moves').textContent=remaining
   $('message').textContent='클리어! 특수 조각 '+finale.length+'개 발동!'
   await tween(480,t=>{
   draw(finale[0].before)
   for(let e of finale)ring(e.origin,t*480,'#fff58a')
  })
  for(let e of finale){
   const index=activated++
   let id=e.before[e.origin],name=powerNames[id]||({7:'폭탄',8:'무지개 구슬',9:'프로펠러'})[id]||'로켓'
   $('message').textContent='보너스 '+(index+1)+' / '+total+'　'+name+' +'+e.bonus+'점'
   note(523*2**(Math.min(index,12)/12),.3,.065)
   await burst(e,index+1,Math.max(210,5200/total))
   displayPoints(e.score)
  }
  }
  $('message').textContent='보너스 합계 +'+formatScore(G.score-base)+'점'
  await tween(430,()=>{})
 }
 busy=false;idle=performance.now();hud();draw();displayPoints(G.score,cleared(G))
 if(cleared(G)||G.moves<=0)finish(G.score-base,total,unused)
 else {if(!D.won[G.n])D.run=structuredClone(G);save()}
}
function point(e){
 let r=tiles.getBoundingClientRect(),x=(e.clientX-r.x)*8/r.width,y=(e.clientY-r.y)*8/r.height
 return {x,y,i:Math.floor(y)*8+Math.floor(x)}
}
tiles.onpointerdown=e=>{
 if(busy||over||drag||!$('shade').hidden)return
 let p=point(e);if(!cells.includes(p.i))return
 tiles.setPointerCapture(e.pointerId)
 drag={...p,id:e.pointerId};tip=null;idle=performance.now();draw()
}
function swipe(e){
 if(!drag||e.pointerId!==drag.id||tool>=0)return false
 let p=point(e),dx=p.x-drag.x,dy=p.y-drag.y,i=drag.i
 if(Math.max(Math.abs(dx),Math.abs(dy))<.32)return false
 let j=i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*8)
 drag=null
 if(cells.includes(j)&&near(i,j)&&G.b[i]!==10&&G.b[j]!==10)move(i,j)
 return true
}
tiles.onpointermove=swipe
tiles.onpointercancel=()=>drag=null
tiles.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id||swipe(e))return
 let i=drag.i;drag=null
 if(tool>=0){
 if(!tool&&['shield','chest'].includes(G.blocks[i]?.kind)){$('message').textContent='여기에는 망치를 쓸 수 없어요';return}
 if(tool&&G.b[i]>=6){$('message').textContent='일반 조각을 선택해 주세요';return}
 let id=tool;tool=-1;D.tools[id]--;save()
 if(!id)move(i,i,true)
 else{G.b[i]=itemIds[id];if(!D.won[G.n])D.run=structuredClone(G);save();hud();draw();chime([587,880])}
 return
 }
 if(G.b[i]===10){
 let {kind,hp}=G.blocks[i]
 $('message').textContent=obstacleNames[kind]+' · '+(kind==='shield'?'특수 조각으로 직접 맞히세요':kind==='chest'?'남은 열쇠 '+G.keys.length+'개':kind==='vine'?'옆에서 맞춰 확산을 막으세요':hp+'번 더 맞히세요')
 chosen=-1;draw();return
 }
 if(chosen>=0&&near(chosen,i)){move(chosen,i);return}
 if(special(G.b[i])){move(i,i);return}
 chosen=chosen===i?-1:i;note(523,.1);draw()
}
oncontextmenu=e=>e.preventDefault()
function loop(now){
 if(G&&!busy&&!over&&$('shade').hidden&&!drag){
 if(tool<0&&chosen<0&&!tip&&now-idle>5100)tip=hint(G)
 if(now-stamp>33&&(tip||G.b.some(special))){draw();stamp=now}
 }
 requestAnimationFrame(loop)
}
for(let i=0;i<22;i++)$('home').insertAdjacentHTML('afterbegin','<i class="mote" style="top:'+Math.random()*100+'%;left:'+Math.random()*100+'%;animation-delay:-'+Math.random()*6+'s"></i>')
$('friend').innerHTML=icon(15,234)
$('levels').innerHTML=icon(2)+'스테이지'
$('decor').innerHTML=icon(0,40,true)+'정원'
$('store').innerHTML=icon(12)+'상점'
home();requestAnimationFrame(loop)

