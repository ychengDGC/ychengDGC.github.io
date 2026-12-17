import {icon,avatar,ticket} from './visuals.js?v=63ea5cdda6'
import * as gomoku from './gomoku.js?v=63ea5cdda6'
import * as draw from './draw.js?v=63ea5cdda6'
import * as landlord from './landlord.js?v=63ea5cdda6'
import * as poker from './poker.js?v=63ea5cdda6'
import {installWorkView} from './work.js?v=63ea5cdda6'
import {API_URL} from './config.js?v=63ea5cdda6'
import {showCatalog,playSky,skyHelp} from './solo.js?v=63ea5cdda6'
import {accountViews,signed} from './account.js?v=63ea5cdda6'

const gameBase = new URL('./', import.meta.url)
function roomURL(code){
  const target = new URL(gameBase)
  target.searchParams.set('room', code)
  return target.href
}

const games={
  gomoku:{title:'五子棋',module:gomoku,seats:'2',max:2,desc:'黑白对弈，先连成五子就赢。',rules:[
    '黑棋先行，双方轮流在交叉点落子。横、竖或斜向连成至少五子即获胜。再来一局交换先手。',
    '电脑单击落子，手机先选位置，再点一次或按确认。悔棋需要对方同意。',
    '胜方得 2 币，负方扣 1 币，平局不变。同一对玩家每天仅前 5 局计分，之后只娱乐。中途退出或超时掉线判负。'
  ],reward:'胜方 +2，负方 −1。与同一对手每天前 5 局计分。'},
  draw:{title:'你画我猜',module:draw,seats:'2–8',max:8,desc:'轮流画题，看谁最懂你的画。',rules:[
    '每人按入座顺序画一次，每题 60 秒。落笔前可换一次题。其他人在输入框里猜词。',
    '首位猜中得 3 分，之后猜中得 2 分。每有一人猜中，画手得 1 分。',
    '结束时按总分排名，最高分得 2 币，最低分扣 1 币。中间名次不变，并列同奖罚，全员同分不增减。中途离开按弃赛判负。'
  ],reward:'最高分 +2，最低分 −1。并列同奖罚，全员同分不变。'},
  poker:{title:'德州扑克',module:poker,seats:'2–6',max:6,desc:'选普通局或积分局，轮流坐庄。',rules:[
    '每个系列 5 或 10 手，逐手轮庄。从 2 张底牌和 5 张公共牌中选出最强的 5 张。每次行动 45 秒，超时自动过牌或弃牌。',
    '普通局每人 1,000 筹码，盲注 5 / 10，输光即淘汰，不补筹码。系列结束时只看总筹码，最高得 2 币，最低扣 2 币。并列同奖罚，全员同分不增减。',
    '积分局至少 10 币，盲注 1 / 2。开局锁定个人全部余额，按最终净输赢结算，可能清零。',
    '中途退出自动弃牌，已下注不退。已全下的牌仍参与本手摊牌。普通局中途离场不能获胜，积分局按实际盈亏结算。'
  ]},
  landlord:{title:'斗地主',module:landlord,seats:'3',min:3,max:3,desc:'三人对战，6 轮比总分。',rules:[
    '每场固定 6 轮，三人开局。每轮每人 17 张牌，另留 3 张底牌。轮流叫 1 至 3 分或不叫，后叫必须更高。叫到 3 分直接成为地主，全员不叫重发一次，再次无人叫分则由首家以 1 分当地主。',
    '地主收下 3 张底牌并先出牌。农民两人组队，任意一人先出完，所在一方获胜。连续两人不出，上一位出牌者重新领出。',
    '牌点由小到大为 3、4、5、6、7、8、9、10、J、Q、K、A、2、小王、大王。跟牌须同牌型、同张数且比上家大。炸弹能压普通牌，王炸最大。',
    '支持单张、对子、三张、三带一、三带一对、顺子、连对、飞机及带单或带对、四带两单或两对。顺子至少 5 张，连对至少 3 对，飞机至少 2 组，均不能包含 2 或王。',
    '点击或滑过手牌选牌，重复点提示可以切换出法。每回合 30 秒。超时自动不叫或不出，必须领出时自动出牌。',
    '每轮以叫分为底分。炸弹、王炸、春天或反春各翻倍一次。两位农民各得或失底分乘倍数，地主得失为单个农民的两倍，三人合计为零。',
    '前 5 轮只累加牌局分，第 6 轮结束后按个人总分排名。最高分 +2 币，最低分 −2 币，中间名次不变。并列同奖罚，三人同分不增减，余额最低为 0。',
    '每轮结束后自动发下一轮。中途退出或断线超过 120 秒将托管至本场结束，仍按总分结算。全员离席则解散，本场不结算。'
  ],reward:'固定 6 轮，按个人总分结算。最高 +2 币，最低 −2 币，三人同分不变。'}
}
const $=s=>document.querySelector(s)
const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const num=n=>Number(n).toLocaleString('zh-CN')
function get(obj,k){try{return JSON.parse(window[obj].getItem(k))}catch{return null}}
function set(obj,k,v){try{if(v===null)window[obj].removeItem(k);else window[obj].setItem(k,JSON.stringify(v))}catch{}}
const authKey='myclub.token'
let token=get('localStorage',authKey),user=null,accountVersion=0,blockedCode=null
let accountTimer,dayTimer
let sound=get('localStorage','myclub.sound')??true

let audio
function wake(){if(sound)try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}}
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
  <nav class="bar-tools"><button data-op="ranking" class="rank-btn" title="排行榜" aria-label="排行榜">${icon("trophy",19)}<span>排行榜</span></button><button data-op="sound" class="roundbtn"></button><button data-op="help" class="roundbtn" title="玩法说明" aria-label="玩法说明">${icon('help',22)}</button><button class="user" data-op="profile"></button><button data-op="work" class="roundbtn work-key" title="老板键 · 按 F2 切换工作页" aria-label="老板键，切换工作页" aria-keyshortcuts="F2">${icon('work',20)}<kbd>F2</kbd></button></nav>
  </div></header>
  <main></main>
  <dialog id="popup" aria-labelledby="pop-title"></dialog>
  <div role="status" class="toast" hidden></div>`
const main=$('main'),pop=$('#popup')
let room=null,id=null,game=null,offset=0,lastGood=0,epoch=0,queue=Promise.resolve(),timer,toastTimer,joining=false,working=false
let solo=null,soloBusy=false
const work=installWorkView(()=>{
  // Stop any queued chimes and end a pen stroke without leaving the room.
  if(audio){audio.close().catch(()=>{});audio=null}
  game?.finishStroke?.()
  solo?.pause?.()
},()=>{wake();schedule(0)})
const now=()=>Date.now()+offset
const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),i=>i.toString(16).padStart(2,'0')).join('')
const accounts=accountViews({$,esc,popup,close,pop,post,toast,current:()=>user,exit:logout,backToRoom:()=>resume()})
const promo='注册即得 20 个摸鱼币。从次日起，每天北京时间 00:00 自动发放 5 个，离线也会补发。余额最低为 0，不能充值、转让或兑换。'
const disconnect='断线后请在 120 秒内重新连接。超时将按离席处理，计时期间牌局和画题倒计时照常进行。'
function tools(){
  const s=$('[data-op="sound"]'),p=$('.user')
  s.innerHTML=icon(sound?'sound':'quiet',21);s.title=s.ariaLabel=sound?'关闭音效':'打开音效'
  p.classList.toggle('guest',!user)
  p.innerHTML=user?`${avatar(user)}<div id="ac-userlabel"><strong>${esc(user.name)}</strong><span class="ac-wallet">${icon('balance',16)}${num(user.balance)}</span></div>`:icon('account',18)+'登录'
  p.title=p.ariaLabel=user?`${user.name}，余额 ${num(user.balance)} 个摸鱼币，查看我的账户`:'登录或注册'
  resumeBar()
}
function resumeBar(){
  const bar=$('#ac-resume')
  if(!bar)return
  clearTimeout(accountTimer)
  const active=user?.active
  const pending=!!active&&active===blockedCode
  bar.hidden=!active&&(!token||!!user)
  if(bar.hidden){bar.innerHTML='';return}
  if(!active){
    bar.innerHTML=`${icon('reconnect')}<span>正在恢复账号</span><button class="light" data-op="retry">重试</button>`
    return
  }
  bar.innerHTML=`${icon(pending?'clock':'reconnect')}<div><b>房间 ${esc(active)}</b><span>${pending?'已离席，待本局结算后可再开局。':'你的席位仍在房间内。'}</span></div>
    ${pending?'<button class="light" data-op="resume">刷新状态</button>':'<button class="light" data-op="resume">返回房间</button><button class="ac-link" data-op="resume-leave">退出</button>'}`
  if(pending)accountTimer=setTimeout(()=>resume(false,true),9000)
}
function toast(m){
  const t=$('.toast')
  if(!t)return
  t.hidden=false;t.textContent=m;clearTimeout(toastTimer)
  if(pop.open)pop.append(t);else root.append(t)
  toastTimer=setTimeout(()=>t.hidden=true,3100)
}
pop.onclose=()=>{
  if(pop.open)return
  const t=$('.toast')
  if(t&&pop.contains(t)){root.append(t);t.hidden=true}
  // No password fields or full account details remain in a closed dialog.
  pop.replaceChildren()
}
function close(){if(pop.open)pop.close()}
function popup(title,html,wide=false){
  if(work.active)return false
  solo?.pause?.()
  const t=$('.toast');if(t&&pop.contains(t))root.append(t)
  pop.classList.toggle('acc-wide',wide)
  pop.innerHTML=`<div class="pop-head"><h2 id="pop-title">${title}</h2><button class="roundbtn" data-op="close" aria-label="关闭">${icon('close')}</button></div>${html}`
  if(!pop.open)pop.showModal()
  else pop.querySelector('[autofocus],.pop-head button')?.focus({preventScroll:true})
  pop.scrollTop=0
  return true
}
function help(type=room?.type){
  if(solo)return popup('云端蹦蹦怎么玩',skyHelp,true)
  const mode=games[type]
  popup(mode?mode.title+'怎么玩':'怎么玩？',`<div class="instructions">
  ${mode?mode.rules.map(t=>'<p>'+t+'</p>').join(''):`<h3>开房和加入</h3><p>登录后选择游戏创建房间。把邀请链接或 4 位房间号发给同事，斗地主需 3 人，其他游戏至少 2 人，由房主开始。</p>
    <div class="rulelist">${Object.entries(games).map(([k,v])=>`<button class="light" data-op="rule" data-game="${k}">${v.title}</button>`).join('')}</div>`}
  ${mode?'':'<h3>单人小游戏</h3><p>登录后切换到单人小游戏，选择游戏即可开始。个人最佳成绩随账号保存，不影响摸鱼币。单人游戏切到工作表时会暂停。</p>'}
  <h3>摸鱼币</h3><p>${promo}</p>
  <h3>老板键</h3><p>按 F2 或点右上角的公文包切换到项目进度表。再按一次返回。切换时游戏静音，多人对局和倒计时继续。</p>
  <p class="fine">${disconnect} 知道房间号的人能加入尚未开局且有空位的房间。请勿填写敏感信息。</p></div>`,true)
}
function requireLogin(action){
  if(user)return action()
  if(!token)return accounts.auth(action)
  syncAccount().then(()=>{if(user&&!work.active)action()}).catch(e=>{if(e.status===401)accounts.auth(action);else toast('账号连接失败，请重试')})
}
function risk(code,hands,confirm,cancel){
  const balance=user.balance
  const joining=!!code
  if(!popup('积分局风险确认',`<div class="ac-tip ac-warn"><strong>${joining?'房间 '+esc(code)+' · ':''}德州扑克 · 积分局 · ${hands} 手</strong>
    <p>每人至少 10 个摸鱼币，盲注 1 / 2。开局后会锁定你的<strong>全部余额</strong>，按最终净输赢结算，<strong>可能输光全部摸鱼币</strong>。</p></div>
    <div class="ac-line ac-cost-text"><span>当前余额</span><b class="ac-wallet">${icon('balance',20)}${num(balance)} 个摸鱼币</b></div>
    <p class="ac-muted">中途退出或断线超过 120 秒会自动弃牌，已下注不退。已全下的牌仍参与本手摊牌。摸鱼币不能充值或兑换。</p>
    ${balance<10?'<p class="ac-error">余额不足 10 币，可选择普通局。</p>':''}
    <div class="duo"><button id="risk-cancel" class="light">取消</button><button id="risk-confirm" class="primary" ${balance<10?'disabled':''}>${joining?'确认加入':'确认切换'}</button></div>`))return
  $('#risk-cancel').onclick=cancel
  $('#risk-confirm').onclick=e=>{
    e.currentTarget.disabled=true
    if(user.balance!==balance||user.balance<10)return risk(code,hands,confirm,cancel)
    confirm()
  }
}
function pokerOptions(mode='normal',hands=5){
  const stake=mode==='stake'
  if(!popup('创建德州扑克房间',`<div class="ac-settings">
    <div class="ac-line"><b>牌局模式</b><span class="ac-wallet ac-muted">${icon('balance',18)}余额 ${num(user.balance)}</span></div>
    <div class="ac-switch" id="ac-mode"><button data-mode="normal" aria-pressed="${!stake}">普通局</button><button data-mode="stake" aria-pressed="${stake}">积分局</button></div>
    <div class="ac-tip ${stake?'ac-warn':''}">${stake?'<b>盲注 1 / 2，最低 10 币。</b> 开局锁定全部摸鱼币，按实际净输赢结算，可能清零。':'<b>每人 1,000 筹码，盲注 5 / 10。</b> 输光淘汰，不再补充。只在系列结束时结算，最高 +2 币，最低 −2 币，全员同分不变。'}</div>
    <label class="fieldlabel">系列手数</label>
    <div class="ac-switch" id="ac-hands">${[5,10].map(n=>`<button data-hands="${n}" aria-pressed="${n===hands}">${n} 手</button>`).join('')}</div>
    <p class="ac-muted">每手轮庄，自动发下一手。只剩一人有筹码时提前结束，开房后模式和手数固定。</p>
    <button class="primary full" id="ac-create">${icon('plus',19)}创建${stake?'积分':'普通'}局</button></div>`))return
  $('#ac-mode').onclick=e=>{
    const next=e.target.closest('button')?.dataset.mode
    if(!next||next===mode)return
    if(next==='stake')risk(null,hands,()=>pokerOptions('stake',hands),()=>pokerOptions('normal',hands))
    else pokerOptions('normal',hands)
  }
  $('#ac-hands').onclick=e=>{
    const n=Number(e.target.closest('button')?.dataset.hands)
    if(n===5||n===10)pokerOptions(mode,n)
  }
  const balance=user.balance
  $('#ac-create').onclick=()=>{
    if(stake&&balance!==user.balance)return risk(null,hands,()=>pokerOptions('stake',hands),()=>pokerOptions('normal',hands))
    enter({op:'create',type:'poker',mode,hands,...(stake?{confirmRisk:true}:{})})
  }
}
function createGame(type){
  requireLogin(()=>{
    if(user.active)return resume()
    if(type==='poker')return pokerOptions()
    enter({op:'create',type,mode:'normal',hands:5})
  })
}
async function joinRoom(code){
  if(user.active)return resume()
  if(joining||room)return
  busy(true)
  try{
    const [info]=await Promise.all([post({op:'peek',code}),syncAccount()])
    if(!user||work.active||room)return
    if(user.active){toast('你已有房间，请先返回原房间');return}
    const join={op:'join',code,mode:info.mode}
    if(info.mode==='stake'){
      risk(code,info.hands,()=>enter({...join,confirmRisk:true}),close)
    }else{
      busy(false)
      return enter(join)
    }
  }catch(e){toast(e.status?e.message:'无法读取房间信息，请重试')}
  finally{if(!opening)busy(false)}
}

function header(single){
  return `<div class="hero">
  <h1><svg viewBox="0 0 65 45" width="62" height="43" aria-hidden="true"><path d="M5 32Q21 2 34 11C44 18 23 34 21 23C19 14 39 10 57 29" fill="none" stroke="#8f77ec" stroke-width="4" stroke-linecap="round"/></svg>今天玩什么<span>？</span><svg viewBox="0 0 54 48" width="49" height="45" aria-hidden="true"><path d="M25 4 32 17 47 18 37 29 40 44 25 37 13 45 14 30 3 20 18 17Z" stroke="#332c4b" stroke-width="3.6" fill="#ffcf4c" stroke-linejoin="round" transform="rotate(13 25 24)"/></svg></h1>
  </div>
  <nav class="game-tabs" aria-label="游戏分类">
    <button type="button" aria-pressed="${!single}" data-op="multi">${icon('users',21)}多人房间</button>
    <button type="button" aria-pressed="${single}" data-op="solo">${icon('pad',22)}单人小游戏</button>
  </nav>`
}
function endSolo(){
  const active=solo
  solo=null
  active?.destroy?.()
  if(active)work.setGameTitle('摸鱼俱乐部 · 办公室小游戏')
}
function multiplayer(){
  if(room||joining||!solo)return
  endSolo()
  lobby(/^\d{4}$/.test(code||'')&&location.search?code:'')
  scrollTo(0,0)
}
function bestKey(){return 'myclub.sky.'+user.id}
const better=(a,b)=>a.height>b.height||(a.height===b.height&&a.stars>b.stars)
function updateBest(result){
  if(!user||!result)return
  const previous=get('localStorage',bestKey())
  if(!Number.isSafeInteger(previous?.height)||!Number.isSafeInteger(previous?.stars)||better(result,previous))set('localStorage',bestKey(),result)
  solo?.updateBest?.(result)
}
async function openSolo(){
  if(soloBusy||joining||room||work.active||!user)return
  if(solo)return
  const uid=user.id
  const btn=$('[data-op="solo"]')
  soloBusy=true
  if(btn){btn.disabled=true;btn.setAttribute('aria-busy','true')}
  try{
    const {best}=await post({op:'soloBest'})
    if(user?.id!==uid||work.active||room||joining||pop.open)return
    clearTimeout(accountTimer)
    const saved=get('localStorage',bestKey())
    const valid=Number.isSafeInteger(saved?.height)&&Number.isSafeInteger(saved?.stars)&&saved.height>=0&&saved.stars>=0
    const personal=valid&&better(saved,best)?saved:best
    catalog(personal)
    updateBest(personal)
    if(personal!==best)saveBest(personal)
  }catch(e){toast(e.status?e.message:'未能载入单人游戏，请重试')}
  finally{soloBusy=false;if(btn){btn.disabled=false;btn.removeAttribute('aria-busy')}}
}
async function saveBest(score){
  if(!user)return
  const uid=user.id
  updateBest(score)
  try{
    const result=await post({op:'soloSave',height:score.height,stars:score.stars})
    if(user?.id===uid)updateBest(result.best)
  }catch(e){
    if(user?.id===uid&&!work.active)toast('已暂存到本机，下次打开单人小游戏时同步')
  }
}
function catalog(best){
  if(!user)return
  endSolo()
  main.className='home solo-home'
  main.innerHTML=header(true)+'<section id="solo-list" aria-label="单人小游戏"></section>'
  solo=showCatalog($('#solo-list'),best,startSky)
  work.setGameTitle('单人小游戏 · 摸鱼俱乐部')
  scrollTo(0,0)
}
function startSky(best){
  if(!user||room||!solo||solo.playing||work.active)return
  endSolo()
  work.setGameTitle('云端蹦蹦 · 摸鱼俱乐部')
  solo=playSky(main,{best,chime,wake,onBest:saveBest,back:catalog})
  scrollTo(0,0)
}
function lobby(code=''){
  tools()
  main.className='home'
  main.innerHTML=`<section id="ac-resume" hidden aria-live="polite"></section>${header(false)}
  <section class="shelf" aria-label="选择游戏">
    ${Object.entries(games).map(([k,v])=>`<article class="tile t-${k}">
        <button class="art" data-op="create" data-game="${k}" aria-label="创建${v.title}房间" tabindex="-1"><img src="./${k}.svg" alt=""></button>
        <div class="details"><div class="caption"><h2>${v.title}<button data-op="rule" data-game="${k}" title="${v.title}玩法" aria-label="${v.title}玩法">${icon("help",17)}</button></h2><span class="count">${icon('users',17)}${v.seats} 人</span></div>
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
    const nextCode=input.value;requireLogin(()=>joinRoom(nextCode))
  }
  form.noValidate=true
  adjust();resumeBar()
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
      else{popup('复制邀请信息',`<input id="invite" value="${esc(value)}" readonly>`);$('#invite')?.select()}
    }
  }
  put()
}
function ask(title,message,label,action){
  popup(title,`<p class="ask-text">${message}</p><div class="duo"><button class="light" data-op="close">取消</button><button class="primary" id="yes">${label}</button></div>`)
  $('#yes').onclick=()=>{close();action()}
}
function leave(){
  if(!room||working)return
  const {status,type,mode,round}=room
  const description=status!=='playing'?'离开后会让出席位，最后一人离开时房间自动关闭。':
    type==='landlord'?'退出后将由系统托管，无法重新入座。第 6 轮后仍按个人总分结算，最多扣 2 币。结算前无法加入新房间。若全员离席，本场解散，不结算。':
    type==='poker'?
      '退出会自动弃牌，已下注不退。已全下的牌仍参与本手摊牌。'+(mode==='stake'?'已锁定的摸鱼币将在系列结束后按实际盈亏结算，可能清零。':'中途离席不能获胜。')+'请等本系列结算后再开新局。':
      type==='draw'?'中途退出按弃赛判负，扣 1 个摸鱼币，余额最低为 0。其他玩家可能继续游戏，结算后才能再开局。':'中途退出按认输处理。计分局将扣 1 个摸鱼币，余额最低为 0。'
  ask('退出房间？',description,'确认退出',async()=>{
    if(working||!room)return
    if(room.round!==round||room.status!==status)return leave()
    working=true
    const stamp=epoch,code=room.code
    try{
      await post({op:'leave',code,round,nonce:newId()})
      if(epoch!==stamp)return
      if(user)user.active=null
      reset()
      if(status==='playing')blockedCode=code
      await syncAccount()
      if(user?.active===code&&status==='playing')toast('你已离席，等待本局结束后结算')
    }catch(e){
      if(stamp===epoch&&[403,404].includes(e.status))lostRoom(e)
      else if(e.status!==401)toast(e.status?e.message:'网络异常，请检查房间状态后重试')
    }finally{working=false}
  })
}
function reset(){
  epoch++;clearTimeout(timer);queue=Promise.resolve();game?.destroy();game=null
  room=null;id=null;close();set('sessionStorage','myclub.seat',null)
  history.replaceState(null,'',gameBase.href);work.setGameTitle('摸鱼俱乐部 · 办公室小游戏');lobby();scrollTo(0,0)
}
function logout(){
  token=null;user=null;blockedCode=null;accountVersion=0
  clearTimeout(accountTimer);clearTimeout(dayTimer)
  set('localStorage',authKey,null)
  if(room)reset()
  else{close();multiplayer();tools()}
}
function lostRoom(e){
  const code=room?.code
  if(e.status===409)blockedCode=code
  else if(user)user.active=null
  reset();toast(e.message)
  refresh()
}
function modeLabel(r){
  return r.type==='poker'?`${r.mode==='stake'?'积分局':'普通局'} · ${r.hands} 手`:''
}
function roomLayout(){
  const g=games[room.type]
  main.className='inroom'
  main.innerHTML=`<section class="room-head">
    <div class="room-id"><h1>${g.title}</h1><button data-op="code" title="复制房间号">房间号 <b>${room.code}</b> ${icon('copy',16)}</button></div>
    <div class="actions"><button data-op="invite" class="light">${icon('link',18)}邀请同事</button><button data-op="leave" class="subtle">${icon('leave',17)}退出<span>房间</span></button></div>
    </section><p id="offline" hidden role="status">连接中断，正在重连。请在 120 秒内恢复网络。<button class="ac-link" data-op="retry">立即重试</button></p><div id="game"></div><div id="after"></div>`
  work.setGameTitle(`${g.title} · ${room.code} · 摸鱼俱乐部`)
}
const present=r=>r.players.filter(p=>!p.left)
function waiting(){
  const {host,type,code,note,mode}=room, g=games[type],mine=host===id,players=present(room)
  const needed=(g.min||2)-players.length,ready=needed<=0,stake=mode==='stake'
  const info=type==='poker'?(stake?'盲注 1 / 2。开局锁定全部余额，按实际盈亏结算，可能清零。':'每人 1,000 筹码，盲注 5 / 10。系列最高 +2 币，最低 −2 币。'):g.reward
  $('#game').innerHTML=`<section class="waiting t-${type}">
  <div class="wait-cover"><img src="./${type}.svg" alt=""><p>房间号</p>
  <button data-op="code" title="点击复制房间号" class="big-code">${code}${icon('copy',22)}</button>
  <button class="linkbtn" data-op="invite">${icon('link',19)}复制邀请链接</button></div>
  <div class="wait-group">
    <div class="caption"><h2>${ready?'准备开局':'等待同事加入'}</h2><span class="count">${icon('users',17)}${players.length} / ${g.max} 人</span></div>
    <p class="hint">${note?esc(note):ready?(mine?'人到齐后，点击开始游戏。':'已入座，等房主开始游戏。'):type==='landlord'?'把房间号或邀请链接发给同事，3 人到齐即可开局。':'把房间号或邀请链接发给同事，2 人即可开局。'}</p>
    <div class="ac-tip ac-room-info ${stake?'ac-warn':''}">${type==='poker'?`<b>${modeLabel(room)}</b>　`:''}${info}</div>
    <div class="players">${players.map(p=>`<div class="person">${avatar(p)}<b>${esc(p.name)}</b>${p.id===id?'<small>我</small>':''}
     ${p.id===host?`<span class="host">${icon('crown',16)}房主</span>`:mine?`<button data-op="kick" data-id="${p.id}" title="移出房间" aria-label="移出${esc(p.name)}">${icon('close',16)}</button>`:''}</div>`).join('')}
     ${players.length<g.max?`<button class="person vacant" data-op="invite">${icon('plus',19)}邀请同事</button>`:''}
    </div>
    <button class="primary full" data-op="start" ${ready&&mine?'':'disabled'}>${!mine?'等待房主开始':ready?stake?'开始积分局':'开始游戏':'还差 '+needed+' 人开局'}</button>
    <button class="rules" data-op="help">${icon('book',17)}玩法说明</button>
  </div></section>`
}
function settlement(r){
  const stake=r.mode==='stake',ready=present(r).length>=(games[r.type].min||2)
  const unit=['landlord','draw'].includes(r.type)?'分':stake?'币':'筹码'
  const results={win:'胜',loss:'负',draw:'平',other:'完成'}
  const summary=r.settlement
  const mine=summary?.rows.find(p=>p.id===id)
  const ranking=summary?.rows.slice().sort((a,b)=>stake?b.delta-a.delta:
    (r.type==='landlord'?0:Number(!!a.left)-Number(!!b.left))||(b.score??b.delta)-(a.score??a.delta))
  $('#after').innerHTML=`<section class="ac-results">
      ${summary?`<div class="ac-line"><h2>${r.type==='landlord'?'6 轮总排名':r.type==='poker'?modeLabel(r)+'结算':'本局结算'}</h2>${mine?`<span class="ac-wallet">${icon('balance')}我 ${signed(mine.delta)} 币</span>`:''}</div>
      <p class="ac-muted">${esc(summary.reason)}</p>
      <div class="ac-board">${ranking.map(s=>`<div class="ac-row" data-self="${s.id===id}">
        ${avatar(s)}<div><b>${esc(s.name)}</b>${s.id===id?' · 我':''}
        ${s.left?'<small>中途离席</small>':''}</div>
        <span class="ac-muted">${s.score===null?results[s.result]:num(s.score)+' '+unit}</span><strong>${signed(s.delta)} 币</strong></div>`).join('')}</div>`:''}
      ${stake?'<p class="ac-note">每场积分局需重新确认风险。退出后可另开一桌。</p>':''}
      <div class="duo"><button class="light" data-op="leave">退出房间</button>
      ${stake?'':`<button class="primary" data-op="start" ${id===r.host&&ready?'':'disabled'}>${!ready?'等待更多玩家':id===r.host?(r.type==='landlord'?'再开 6 轮':r.type==='poker'?'再开一场':'再来一局'):'等待房主开局'}</button>`}</div>
    </section>`
}
function render(r){
  if(room&&r.rev<=room.rev)return
  const before=room;room=r
  const changed=!before||r.status!==before.status||r.round!==before.round
  if(!before){
    blockedCode=null
    if(user)user.active=r.code
    roomLayout();scrollTo(0,0);chime()
  }
  if(changed||r.status==='waiting')tools()
  if(changed)refresh()
  if(before&&present(r).length>present(before).length)chime([660,880])
  $('.actions [data-op="invite"]').hidden=r.status==='playing'||r.status==='ended'&&r.mode==='stake'
  if(r.status==='waiting'){
    game?.destroy();game=null;waiting();$('#after').innerHTML=''
  }else{
    if(!game||r.round!==before?.round){
      game?.destroy();close();chime([392,523,659])
      const el=$('#game');el.innerHTML=''
      game=games[r.type].module.mount(el,{id,esc,avatar,chime,send:action=>send('act',{action}),toast,now});scrollTo(0,0)
    }
    game.update(r)
    if(r.status==='ended'){
      if(changed)chime([659,784,988,1046])
      settlement(r)
    }else $('#after').innerHTML=''
  }
}
function updateUser(value,version){
  if(version<accountVersion)return
  accountVersion=version
  user=value
  if(!user.active)blockedCode=null
  tools()
  // Refresh shortly after midnight in Beijing, even if the lobby stays open.
  clearTimeout(dayTimer)
  dayTimer=setTimeout(refresh,86400000-(now()+28800000)%86400000+1500)
}
let accountQuery=0
async function post(data,timeout=10500){
  const controller=new AbortController(),t0=Date.now(),cancel=setTimeout(()=>controller.abort(),timeout)
  const session=token,version=++accountQuery
  const signing=['register','login'].includes(data.op)
  try{
    const res=await fetch(API_URL,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(signing?data:{...data,token:session}),signal:controller.signal})
    const json=await res.json()
    if(session!==token)throw new Error('会话已更换')
    if(!res.ok){
      if(res.status===401&&!signing)logout()
      const e=new Error(json.error||'暂时无法连接房间');e.status=res.status;throw e
    }
    if(!json.now)throw new Error('服务响应异常')
    const t1=Date.now()
    if(!lastGood||t1-t0<1500)offset=json.now-(t1+t0)/2
    if(!['me','history','profile','ranking','logout'].includes(data.op)){
      lastGood=t1
      if($('#offline'))$('#offline').hidden=true
    }
    if(signing){token=json.token;set('localStorage',authKey,token)}
    if(json.user)updateUser(json.user,version)
    return json
  }finally{clearTimeout(cancel)}
}
async function syncAccount(){
  if(token)return post({op:'me'})
}
function refresh(){
  if(!token)return
  return syncAccount().catch(e=>{
    if(e.status===401)toast(e.message)
    else if(token){
      clearTimeout(dayTimer);dayTimer=setTimeout(refresh,15000)
      if(!user&&$('#ac-resume'))$('#ac-resume span').textContent='账号连接失败，请重试'
    }
  })
}
function schedule(delay){
  clearTimeout(timer)
  if(!room)return
  const wait=document.hidden?10000:room.status!=='playing'?1150:room.type==='draw'?315:650
  timer=setTimeout(poll,delay??wait)
}
const seatLost=e=>[403,404].includes(e.status)||e.status===409&&e.message.includes('离席')
async function poll(){
  if(!room)return
  const stamp=epoch
  let delay
  try{
    const data=await post({op:'poll',code:room.code,after:room.rev})
    if(stamp===epoch&&data.room)render(data.room)
  }catch(e){
    if(e.status===401){toast(e.message);return}
    if(stamp!==epoch)return
    if(seatLost(e)){lostRoom(e);return}
    if(Date.now()-lastGood>5000&&$('#offline'))$('#offline').hidden=false
    delay=1800
  }finally{if(stamp===epoch)schedule(delay)}
}
function send(op,fields={}){
  if(!room)return Promise.resolve(false)
  const stamp=epoch,req={op,...fields,code:room.code,round:room.round,nonce:newId()}
  const task=async()=>{
    if(stamp!==epoch)return false
    try{
      const data=await post(req)
      if(stamp!==epoch)return false
      if(data.room)render(data.room)
      return true
    }catch(e){
      if(e.status===401){toast(e.message);return false}
      if(stamp!==epoch)return false
      if(seatLost(e)){lostRoom(e);return false}
      toast(e.status?e.message:'网络不稳定，正在重新同步')
      schedule(20);return false
    }
  }
  queue=queue.then(task,task);return queue
}
let opening=false
function busy(flag){
  joining=flag
  document.querySelectorAll('.home button,#ac-create').forEach(b=>b.disabled=flag)
  if($('#risk-confirm'))$('#risk-confirm').disabled=flag||!user||user.balance<10
}
function resume(after=false,silent=false){
  const code=user?.active
  if(!code||room||joining)return
  return enter({op:'poll',code},after,silent)
}
async function enter(payload,after=false,silent=false){
  if(joining||room||!user||solo)return
  opening=true;busy(true)
  const stamp=epoch
  const restore=payload.op==='poll'
  try{
    const res=await post(payload)
    if(epoch!==stamp)return
    id=res.id
    history.replaceState(null,'',roomURL(res.room.code))
    close();render(res.room);schedule()
    if(after)leave()
  }catch(e){
    if(restore&&seatLost(e)){
      if(e.status===409)blockedCode=payload.code
      else if(user)user.active=null
      resumeBar()
    }
    if(!silent)toast(e.status?e.message:'连接失败，请检查网络后重试')
    if(e.status!==401)refresh()
  }finally{
    opening=false;busy(false)
  }
}
root.addEventListener('pointerdown',wake,{passive:true})
root.addEventListener('click',e=>{
  const b=e.target.closest('[data-op]')
  if(!b||b.disabled)return
  const op=b.dataset.op
  if(op==='work')work.toggle()
  if(op==='sound'){sound=!sound;set('localStorage','myclub.sound',sound);wake();tools();chime();toast(sound?'音效已打开':'音效已关闭')}
  if(op==='profile')requireLogin(accounts.profile)
  if(op==='ranking')requireLogin(accounts.ranking)
  if(op==='matches'||op==='ledger')requireLogin(()=>accounts.records(op))
  if(op==='help')help()
  if(op==='rule')help(b.dataset.game)
  if(op==='close')close()
  if(op==='create')createGame(b.dataset.game)
  if(op==='solo'&&!solo&&!joining&&!room)requireLogin(openSolo)
  if(op==='multi'&&solo)multiplayer()
  if(op==='home')room?leave():solo?multiplayer():scrollTo({top:0,behavior:'smooth'})
  if(op==='resume'||op==='resume-leave')resume(op==='resume-leave')
  if(op==='retry'){if(room)schedule(0);else refresh()}
  if(!room)return
  if(op==='code')copy(room.code,'房间号已复制')
  if(op==='invite')copy(roomURL(room.code),'邀请链接已复制，发给同事就能加入')
  if(op==='leave')leave()
  if(op==='start'){
    b.disabled=true
    send('start').finally(()=>b.disabled=false)
  }
  if(op==='kick'){
    const p=room.players.find(x=>x.id===b.dataset.id)
    if(p)ask('移出房间？','确定将「'+esc(p.name)+'」移出房间吗？','移出',()=>send('kick',{target:p.id}))
  }
})
function reconnect(){
  schedule(30)
  if(!document.hidden)refresh()
}
window.addEventListener('online',reconnect)
document.addEventListener('visibilitychange',reconnect)
window.addEventListener('storage',e=>{
  if(e.key!==authKey)return
  const replacement=get('localStorage',authKey)
  if(replacement===token)return
  token=replacement;user=null;accountVersion=0;blockedCode=null
  if(room)reset()
  else{close();multiplayer();tools()}
  if(token)refresh()
  else toast('已在其他标签页退出登录')
})
const code=new URLSearchParams(location.search).get('room')
lobby(/^\d{4}$/.test(code||'')?code:'')
if(token)refresh().then(()=>{
  if(user?.active&&user.active===code&&!pop.open)resume()
})

