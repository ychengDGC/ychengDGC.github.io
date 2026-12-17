import {icon,avatar,animals,ticket} from './visuals.js'
import * as gomoku from './gomoku.js'
import * as draw from './draw.js'
import * as poker from './poker.js'
import {installWorkView} from './work.js'
import {API_URL} from './config.js'

const gameBase = new URL('./', import.meta.url)
function roomURL(code){
  const target = new URL(gameBase)
  target.searchParams.set('room', code)
  return target.href
}
const games={
  gomoku:{title:'五子棋',module:gomoku,seats:'2',max:2,desc:'黑白对弈，先连成五子就赢。',rules:['黑棋先行，双方轮流在交叉点落子。横、竖或斜向连成至少五子即获胜。','电脑上单击落子，手机上先选位置，再点一次或按确认。悔棋需要对方同意，下一局交换先手。']},
  draw:{title:'你画我猜',module:draw,seats:'2–8',max:8,desc:'轮流画题，看谁最懂你的画。',rules:['按入座顺序每人画一次，每题 60 秒。画手落笔前可换一次题，其他人在输入框里猜词。','首位猜中得 3 分，之后猜中得 2 分。每有一人猜中，画手得 1 分。全部轮次结束后按积分排名。']},
  poker:{title:'德州扑克',module:poker,seats:'2–6',max:6,desc:'看牌、读心，用积分切磋牌技。',rules:['每人 1,000 虚拟积分，盲注 5 / 10。用两张底牌和五张公共牌组合出最强的五张牌。','每次行动限时 45 秒，超时自动过牌或弃牌。下一手轮庄，积分用完时自动补充。虚拟积分仅用于娱乐，不能充值、转让或兑换。']}
}
const $=s=>document.querySelector(s)
const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const pick=n=>Math.floor(Math.random()*n)
function get(obj,k){try{return JSON.parse(window[obj].getItem(k))}catch{return null}}
function set(obj,k,v){try{window[obj].setItem(k,JSON.stringify(v))}catch{}}
const createProfile=(i=pick(8))=>({avatar:i,name:animals[i]+(10+pick(90))})
let profile=get('localStorage','myclub.profile')||createProfile()
set('localStorage','myclub.profile',profile)
let sound=get('localStorage','myclub.sound')??true
let audio
function wake(){if(sound)try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume()}catch{}}
function chime(notes=[523,659]){
  if(!sound||!audio||work.active)return
  try{notes.forEach((hz,i)=>{
    const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*.085
    osc.type='sine';osc.frequency.value=hz;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.05,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+.22)
    osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+.24)
  })}catch{}
}
const root=$('#club')
root.innerHTML=`<header class="bar"><div class="bar-inner">
  <button class="logo" data-op="home"><img width="49" height="44" src="./favicon.svg" alt="">摸鱼俱乐部</button>
  <nav class="bar-tools"><button data-op="sound" class="roundbtn"></button><button data-op="help" class="roundbtn" title="玩法说明" aria-label="玩法说明">${icon('help',22)}</button><button class="user" data-op="profile"></button><button data-op="work" class="roundbtn work-key" title="老板键 · 按 F2 切换工作页" aria-label="老板键，切换工作页" aria-keyshortcuts="F2">${icon('work',20)}<kbd>F2</kbd></button></nav>
  </div></header>
  <main></main>
  <dialog id="popup" aria-labelledby="pop-title"></dialog>
  <div role="status" class="toast" hidden></div>`
const main=$('main'),pop=$('#popup')
let room=null,id=null,key=null,game=null,offset=0,lastGood=0,epoch=0,queue=Promise.resolve(),timer,toastTimer,joining=false,working=false
const work=installWorkView(()=>{
  // Stop any queued chimes and end a pen stroke without leaving the room.
  if(audio){audio.close().catch(()=>{});audio=null}
  game?.finishStroke?.()
},()=>{wake();schedule(0)})
const now=()=>Date.now()+offset
const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),i=>i.toString(16).padStart(2,'0')).join('')
function tools(){
  const s=$('[data-op="sound"]'),p=$('.user')
  const me=room?.players.find(a=>a.id===id)||profile
  s.innerHTML=icon(sound?'sound':'quiet',21);s.title=s.ariaLabel=sound?'关闭音效':'打开音效'
  p.innerHTML=avatar(me)+'<span>'+esc(me.name)+'</span>'+(room&&room.status!=='waiting'?'':icon('edit',15))
  p.title=p.ariaLabel=room&&room.status!=='waiting'?'本局昵称':'修改昵称和头像'
}
function toast(m){
  const t=$('.toast')
  t.hidden=false;t.textContent=m;clearTimeout(toastTimer)
  if(pop.open)pop.append(t);else root.append(t)
  toastTimer=setTimeout(()=>t.hidden=true,2700)
}
pop.onclose=()=>{const t=$('.toast');if(pop.contains(t)){root.append(t);t.hidden=true}}
function close(){if(pop.open)pop.close()}
function popup(title,html){
  if(work.active)return
  const t=$('.toast');if(pop.contains(t))root.append(t)
  pop.innerHTML=`<div class="pop-head"><h2 id="pop-title">${title}</h2><button class="roundbtn" data-op="close" aria-label="关闭">${icon('close')}</button></div>${html}`
  if(!pop.open)pop.showModal()
}
function help(type=room?.type){
  const mode=games[type]
  popup(mode?mode.title+'怎么玩':'怎么玩？',`<div class="instructions">
  ${mode?mode.rules.map(t=>'<p>'+t+'</p>').join(''):`<h3>想开一局</h3><p>点右上角头像改昵称，再选游戏创建房间。把邀请链接或 4 位房间号发给同事，凑齐至少两人后由房主开始。</p>
    <h3>已经有房间号</h3><p>在大厅填入 4 位数字，点击「加入房间」。从邀请链接打开会自动填好房间号。</p>
    <div class="rulelist">${Object.entries(games).map(([k,v])=>`<button class="light" data-op="rule" data-game="${k}">${v.title}</button>`).join('')}</div>`}
  <h3>老板键</h3><p>按 F2 或点右上角的公文包，切换到项目进度表。再按一次即可返回。切换时游戏静音，对局和倒计时继续。</p>
  <p class="fine">知道房间号的人可以加入尚未开局且有空位的房间。请勿填写敏感信息。游戏中退出会中止本局，掉线后请在 2 分钟内刷新重连。</p></div>`)
}
function edit(){
  if(room&&room.status!=='waiting')return toast('请在大厅或等待时修改昵称')
  const original=room?.players.find(a=>a.id===id)||profile
  let ix=original.avatar
  popup('我的资料',`<form id="profile"><p class="fieldlabel">选择头像</p>
    <div class="avatar-grid">${animals.map((a,i)=>`<button type="button" aria-label="${a}" data-i="${i}" class="${i===ix?'chosen':''}">${avatar({avatar:i})}</button>`).join('')}</div>
    <label for="nickname" class="fieldlabel">昵称</label>
    <div class="name-row"><input id="nickname" autocomplete="off" maxlength="10" value="${esc(original.name)}" placeholder="输入 1–10 个字"><button class="light" type="button" title="随机昵称" aria-label="随机昵称" id="randomName">${icon('dice')}</button></div>
    <button class="primary full">保存</button></form>`)
  const name=$('#nickname')
  $('.avatar-grid').onclick=e=>{
    const b=e.target.closest('button');if(!b)return
    $('.chosen').classList.remove('chosen');b.classList.add('chosen')
    ix=+b.dataset.i
  }
  $('#randomName').onclick=()=>name.value=createProfile(ix).name
  $('#profile').onsubmit=async e=>{
    e.preventDefault()
    const next={name:name.value.trim(),avatar:ix}
    if(!next.name)return toast('请先输入昵称')
    if(room&&!(await send('profile',next)))return
    profile=next;set('localStorage','myclub.profile',next);tools();close();toast('资料已保存')
  }
}
function lobby(code=''){
  tools()
  main.className='home'
  main.innerHTML=`<div class="hero">
  <h1><svg viewBox="0 0 65 45" width="62" height="43" aria-hidden="true"><path d="M5 32Q21 2 34 11C44 18 23 34 21 23C19 14 39 10 57 29" fill="none" stroke="#8f77ec" stroke-width="4" stroke-linecap="round"/></svg>今天玩什么<span>？</span><svg viewBox="0 0 54 48" width="49" height="45" aria-hidden="true"><path d="M25 4 32 17 47 18 37 29 40 44 25 37 13 45 14 30 3 20 18 17Z" stroke="#332c4b" stroke-width="3.6" fill="#ffcf4c" stroke-linejoin="round" transform="rotate(13 25 24)"/></svg></h1>
  </div><section class="shelf" aria-label="选择游戏">
    ${Object.entries(games).map(([k,v])=>`<article class="tile t-${k}">
        <button class="art" data-op="create" data-game="${k}" aria-label="创建${v.title}房间" tabindex="-1"><img src="./${k}.svg" alt=""></button>
        <div class="details"><div class="caption"><h2>${v.title}</h2><span class="count">${icon('users',17)}${v.seats} 人</span></div>
          <p>${v.desc}</p>
          <button class="primary create" data-op="create" data-game="${k}">${icon('plus',19)}创建房间</button>
        </div></article>`).join('')}
    </section>
    <form class="join" id="join" autocomplete="off">
      <label for="digits">${ticket}<span>有房间号？<small>输入 4 位数字加入同事的房间</small></span></label>
      <div class="join-right"><div class="boxes"><input id="digits" inputmode="numeric" pattern="[0-9]{4}" aria-label="4 位房间号" autocomplete="off" value="${code}"><div class="cells" aria-hidden="true"><b></b><b></b><b></b><b></b></div></div>
      <button class="primary dark" type="submit">加入房间</button></div>
    </form>`
  const input=$('#digits'),form=$('#join')
  function adjust(){
    const clean=input.value.normalize('NFKC').replace(/[^0-9]/g,'').slice(0,4)
    if(clean!==input.value)input.value=clean
    const k=document.activeElement===input?input.selectionStart:-1
    document.querySelectorAll('.cells b').forEach((b,i)=>{
      b.textContent=clean[i]||'';b.classList.toggle('focus',k===i||k===4&&i===3)
    })
  }
  for(const ev of ['input','click','focus','blur','keyup','select'])input.addEventListener(ev,adjust)
  input.addEventListener('pointerup',e=>{
    if(!input.value.length)return
    const bounds=input.getBoundingClientRect(),pos=Math.min(input.value.length,Math.max(0,Math.round((e.clientX-bounds.left)*4/bounds.width)))
    input.setSelectionRange(pos,pos);adjust()
  })
  input.addEventListener('paste',e=>{
    const n=e.clipboardData.getData('text').normalize('NFKC').match(/(?:^|\D)(\d{4})(?!\d)/)
    if(n){e.preventDefault();input.value=n[1];adjust()}
  })
  form.onsubmit=e=>{
    e.preventDefault();adjust()
    if(input.value.length!==4){toast('请输入 4 位房间号');input.focus();return}
    enter({op:'join',code:input.value})
  }
  form.noValidate=true
  adjust()
  if(code){
    form.classList.add('invited')
    $('label[for="digits"] span').innerHTML='同事邀你加入<small>确认房间号，点击加入房间</small>'
    requestAnimationFrame(()=>form.scrollIntoView({block:'nearest'}))
  }
}
function copy(value,message){
  async function put(){
    try{await navigator.clipboard.writeText(value);toast(message)}
    catch{
      const field=document.createElement('input');field.value=value;field.readOnly=true;field.style.cssText='position:fixed;bottom:1px;left:1px;opacity:0;'
      document.body.appendChild(field);field.select()
      let ok=false;try{ok=document.execCommand('copy')}catch{}field.remove()
      if(ok)toast(message)
      else{popup('复制邀请信息',`<input id="invite" value="${esc(value)}" readonly>`);$('#invite').select()}
    }
  }
  put()
}
function ask(title,message,label,action){
  popup(title,`<p class="ask-text">${message}</p><div class="duo"><button class="light" data-op="close">取消</button><button class="primary" id="yes">${label}</button></div>`)
  $('#yes').onclick=()=>{close();action()}
}
function leave(){
  if(!room)return
  ask('退出房间？',room.status==='playing'?'离开会结束所有人的本局游戏，其他人将回到等待室。':'退出后可以用房间号重新加入。最后一人离开时，房间自动关闭。','确认退出',async()=>{
    if(working||!room)return
    working=true
    try{await post({op:'leave',key,code:room.code},4000)}catch(e){if(![403,404].includes(e.status))toast('本地已退出，席位将在超时后释放')}
    finally{reset();working=false}
  })
}
function reset(){
  epoch++;clearTimeout(timer);queue=Promise.resolve();game?.destroy();game=null
  room=null;id=null;key=null;close();set('sessionStorage','myclub.seat',null)
  history.replaceState(null,'',gameBase.href);work.setGameTitle('摸鱼俱乐部 · 办公室小游戏');lobby();scrollTo(0,0)
}
function roomLayout(){
  const g=games[room.type]
  main.className='inroom'
  main.innerHTML=`<section class="room-head">
    <div class="room-id"><h1>${g.title}</h1><button data-op="code" title="复制房间号">房间号 <b>${room.code}</b> ${icon('copy',16)}</button></div>
    <div class="actions"><button data-op="invite" class="light">${icon('link',18)}邀请同事</button><button data-op="leave" class="subtle">${icon('leave',17)}退出<span>房间</span></button></div>
    </section><p id="offline" hidden>连接中断，正在重连…</p><div id="game"></div><div id="after"></div>`
  work.setGameTitle(`${g.title} · ${room.code} · 摸鱼俱乐部`)
}
function waiting(){
  const {host,players,type,code,note}=room, g=games[type],mine=host===id
  const ready=players.length>1
  $('#game').innerHTML=`<section class="waiting t-${type}">
  <div class="wait-cover"><img src="./${type}.svg" alt=""><p>房间号</p>
  <button data-op="code" title="点击复制房间号" class="big-code">${code}${icon('copy',22)}</button>
  <button class="linkbtn" data-op="invite">${icon('link',19)}复制邀请链接</button></div>
  <div class="wait-group">
    <div class="caption"><h2>${ready?'准备开局':'等待同事加入'}</h2><span class="count">${icon('users',17)}${players.length} / ${g.max} 人</span></div>
    <p class="hint">${note?esc(note):ready?(mine?'人到齐后，点击开始游戏。':'已入座，等房主开始游戏。'):'把房间号或邀请链接发给同事，2 人即可开局。'}</p>
    <div class="players">${players.map(p=>`<div class="person">${avatar(p)}<b>${esc(p.name)}</b>${p.id===id?'<small>我</small>':''}
     ${p.id===host?`<span class="host">${icon('crown',16)}房主</span>`:mine?`<button data-op="kick" data-id="${p.id}" title="移出房间" aria-label="移出${esc(p.name)}">${icon('close',16)}</button>`:''}</div>`).join('')}
     ${players.length<g.max?`<button class="person vacant" data-op="invite">${icon('plus',19)}邀请同事</button>`:''}
    </div>
    <button class="primary full" data-op="start" ${ready&&mine?'':'disabled'}>${!mine?'等待房主开始':ready?'开始游戏':'还差 1 人开局'}</button>
    <button class="rules" data-op="help">${icon('book',17)}玩法说明</button>
  </div></section>`
}
function render(r){
  if(room&&r.rev<=room.rev)return
  const before=room;room=r
  if(!before){roomLayout();scrollTo(0,0);chime()}
  if(!before||r.status!==before.status||r.players.length!==before.players.length||r.status==='waiting')tools()
  if(before&&r.players.length>before.players.length)chime([660,880])
  if(r.status==='waiting'){
    game?.destroy();game=null;waiting();$('#after').innerHTML=''
  }else{
    if(!game||r.round!==before?.round){
      game?.destroy();close();chime([392,523,659])
      const el=$('#game');el.innerHTML=''
      game=games[r.type].module.mount(el,{id,esc,avatar,send:action=>send('act',{action}),toast,now});scrollTo(0,0)
    }
    game.update(r)
    if(r.status==='ended'){
      chime([659,784,988,1046])
      $('#after').innerHTML=`<button class="primary" data-op="start" ${id===r.host?'':'disabled'}>${id===r.host?(r.type==='poker'?'开始下一手':'再来一局'):'等待房主再开一局'}</button>`
    }else $('#after').innerHTML=''
  }
}
async function post(data,timeout=9500){
  const controller=new AbortController(),t0=Date.now(),cancel=setTimeout(()=>controller.abort(),timeout)
  try{
    const res=await fetch(API_URL,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(data),signal:controller.signal})
    const json=await res.json()
    if(!res.ok){const e=new Error(json.error||'暂时无法连接房间');e.status=res.status;throw e}
    if(!json.now)throw new Error('服务响应异常')
    const t1=Date.now()
    if(!lastGood||t1-t0<1500)offset=json.now-(t1+t0)/2
    lastGood=t1
    if($('#offline'))$('#offline').hidden=true
    return json
  }finally{clearTimeout(cancel)}
}
function schedule(delay){
  clearTimeout(timer)
  if(!room)return
  const wait=document.hidden?10000:room.status!=='playing'?1150:room.type==='draw'?315:650
  timer=setTimeout(poll,delay??wait)
}
async function poll(){
  if(!room)return
  const stamp=epoch
  let delay
  try{
    const data=await post({op:'poll',key,code:room.code,after:room.rev})
    if(stamp===epoch&&data.room)render(data.room)
  }catch(e){
    if(stamp!==epoch)return
    if([403,404].includes(e.status)){reset();toast(e.message);return}
    if(Date.now()-lastGood>5000&&$('#offline'))$('#offline').hidden=false
    delay=1800
  }finally{if(stamp===epoch)schedule(delay)}
}
function send(op,fields={}){
  if(!room)return Promise.resolve(false)
  const stamp=epoch,req={op,...fields,code:room.code,key,round:room.round,nonce:newId()}
  const task=async()=>{
    if(stamp!==epoch)return false
    try{
      const data=await post(req)
      if(stamp!==epoch)return false
      if(data.room)render(data.room)
      return true
    }catch(e){
      if(stamp!==epoch)return false
      if([403,404].includes(e.status))reset()
      toast(e.status?e.message:'网络不稳定，正在重新同步')
      schedule(20);return false
    }
  }
  queue=queue.then(task,task);return queue
}
async function enter(payload){
  if(joining||room)return
  joining=true
  document.querySelectorAll('.home button').forEach(b=>b.disabled=true)
  const resume=payload.op==='poll'
  try{
    const res=await post({...profile,...payload})
    key=res.key||payload.key;id=res.id
    set('sessionStorage','myclub.seat',{code:res.room.code,key})
    history.replaceState(null,'',roomURL(res.room.code))
    close();render(res.room);schedule()
  }catch(e){
    if(resume){
      if([403,404].includes(e.status))set('sessionStorage','myclub.seat',null)
      lobby(payload.code)
    }
    toast(e.status?e.message:'连接失败，请检查网络后重试')
  }finally{
    joining=false;document.querySelectorAll('.home button').forEach(b=>b.disabled=false)
  }
}
root.addEventListener('pointerdown',wake,{passive:true})
root.addEventListener('click',e=>{
  const b=e.target.closest('[data-op]')
  if(!b||b.disabled)return
  const op=b.dataset.op
  if(op==='work')work.toggle()
  if(op==='sound'){sound=!sound;set('localStorage','myclub.sound',sound);wake();tools();chime();toast(sound?'音效已打开':'音效已关闭')}
  if(op==='profile')edit()
  if(op==='help')help()
  if(op==='rule')help(b.dataset.game)
  if(op==='close')close()
  if(op==='create')enter({op:'create',type:b.dataset.game})
  if(op==='home')room?leave():scrollTo({top:0,behavior:'smooth'})
  if(!room)return
  if(op==='code')copy(room.code,'房间号已复制')
  if(op==='invite')copy(roomURL(room.code),'邀请链接已复制，发给同事就能加入')
  if(op==='leave')leave()
  if(op==='start'){b.disabled=true;send('start').finally(()=>b.disabled=false)}
  if(op==='kick'){
    const p=room.players.find(x=>x.id===b.dataset.id)
    if(p)ask('移出房间？','确定将「'+esc(p.name)+'」移出房间吗？','移出',()=>send('kick',{target:p.id}))
  }
})
document.addEventListener('visibilitychange',()=>schedule(100))
window.addEventListener('online',()=>schedule(30))
const code=new URLSearchParams(location.search).get('room'),seat=get('sessionStorage','myclub.seat')
if(code&&seat?.code===code&&seat?.key){
  tools();main.innerHTML='<p class="loading">正在重连房间…</p>';enter({op:'poll',...seat})
}else lobby(/^\d{4}$/.test(code||'')?code:'')
