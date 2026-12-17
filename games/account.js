import {animals,avatar,icon} from './visuals.js?v=63ea5cdda6'

const resultNames={win:'获胜',loss:'落败',draw:'平局',other:'完成'}
const coin=icon('balance',20)
const names={gomoku:'五子棋',draw:'你画我猜',poker:'德州扑克',landlord:'斗地主'}
const ranks={wealth:'财富榜',weekly:'周收益榜',wins:'胜场榜'}
const rankNote={wealth:'按摸鱼币总余额排名，包含已锁定的部分。',weekly:'从北京时间本周一零点起，按游戏净收益排名。不计注册、每日福利和改名支出。',wins:'按多人游戏累计胜场排名，德州每个系列只算一场。'}
const number=n=>Number(n).toLocaleString('zh-CN')
const stamp=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const randomName=i=>animals[i]+String(1000+Math.floor(Math.random()*9000))
export const signed=n=>`<b class="${n>0?'ac-up':n<0?'ac-down':''}">${n>0?'+':''}${number(n)}</b>`
const tab=(k,sel,labels)=>Object.entries(labels).map(([v,name])=>`<button type="button" data-${k}="${v}" aria-pressed="${v===sel}">${name}</button>`).join('')

export function accountViews({$,esc,popup,close,pop,post,toast,current,exit,backToRoom}){
  const view=s=>pop.querySelector(s)
  const active=el=>pop.open&&el&&pop.contains(el)
  function fail(form,msg){
    const text=form.querySelector('.ac-error')
    if(text){text.textContent=msg;text.scrollIntoView({block:'nearest'})}
    else toast(msg)
  }
  const errors=e=>e.status?e.message:'网络连接失败，请稍后重试'
  function avatarOptions(i){
    return `<fieldset class="ac-pick"><legend class="fieldlabel">头像</legend>
      <div class="avatar-grid">${animals.map((label,n)=>`<button type="button" title="${label}" aria-label="${label}" data-i="${n}" aria-pressed="${i===n}" class="${i===n?'chosen':''}">${avatar({avatar:n})}</button>`).join('')}</div>
    </fieldset>`
  }
  function nickInput(name){
    return `<label class="fieldlabel" for="nickname">昵称 <small>1–10 个字，全站唯一</small></label>
    <div class="name-row"><input id="nickname" name="nickname" maxlength="20" autocomplete="off" required value="${esc(name)}" placeholder="游戏昵称">
    <button type="button" class="light" id="randomName" aria-label="随机昵称" title="随机昵称">${icon('dice')}</button></div>`
  }
  function wirePicker(){
    const options=view('.avatar-grid')
    options.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      const prev=options.querySelector('.chosen')
      prev.classList.remove('chosen');prev.setAttribute('aria-pressed','false')
      b.classList.add('chosen');b.setAttribute('aria-pressed','true')
    }
    view('#randomName').onclick=()=>{view('#nickname').value=randomName(+view('.chosen').dataset.i)}
  }
  function readProfile(form){
    const name=view('#nickname').value.normalize('NFKC').trim()
    if(!name||[...name].length>10){
      fail(form,'昵称需要 1–10 个字')
      view('#nickname').focus()
      return
    }
    return {name,avatar:+view('.chosen').dataset.i}
  }
  function auth(done,register=false,username=''){
    const ix=Math.floor(Math.random()*8)
    const action=register?'注册并登录':'登录'
    if(!popup(register?'创建账号':'登录俱乐部',`<form id="ac-auth" class="ac-form">
    <div class="ac-switch">${tab('auth',register?'register':'login',{login:'登录',register:'注册'})}</div>
    ${register?`<div class="ac-tip ac-reward">${coin}<div>注册即得 <b>20 摸鱼币</b>，次日起每天再领 5 币。</div></div>`:''}
    <label class="fieldlabel" for="username">用户名 <small>3–24 位</small></label>
    <input autofocus id="username" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="字母、数字或下划线" maxlength="24" required value="${esc(username)}">
    <label class="fieldlabel" for="password">密码</label><div class="ac-pass">
    <input id="password" name="password" type="password" autocomplete="${register?'new-password':'current-password'}" required placeholder="${register?'8–64 个字符':'请输入密码'}">
    <button id="ac-reveal" type="button" aria-label="显示密码">${icon('eye',19)}</button></div>
    ${register?nickInput('')+avatarOptions(ix)+'<div class="ac-muted">首次取名免费，改名每次 5 摸鱼币。换头像免费。</div>':''}
    <p class="ac-error" role="alert"></p>
    <button type="submit" class="primary full">${action}</button>
    <div class="ac-foot">${register?'已有账号？':'第一次来？'} <button type="button" data-auth="${register?'login':'register'}" class="ac-link">${register?'去登录':'注册账号'}</button></div>
    </form>`))return
    const form=view('#ac-auth'),pass=view('#password'),uid=view('#username')
    if(register)wirePicker()
    form.querySelectorAll('[data-auth]').forEach(b=>b.onclick=()=>{
      if(form.dataset.busy||b.getAttribute('aria-pressed')==='true')return
      auth(done,b.dataset.auth==='register',uid.value)
    })
    view('#ac-reveal').onclick=e=>{
      const concealed=pass.type==='password';pass.type=concealed?'text':'password'
      e.currentTarget.innerHTML=icon(concealed?'blind':'eye',19)
      e.currentTarget.ariaLabel=concealed?'隐藏密码':'显示密码'
    }
    form.onsubmit=async e=>{
      e.preventDefault()
      if(form.dataset.busy)return
      const username=uid.value.trim(),password=pass.value
      if(!/^[a-zA-Z0-9_]{3,24}$/.test(username))return fail(form,'用户名请填写 3–24 位英文字母、数字或下划线')
      if([...password].length<8||[...password].length>64)return fail(form,'密码长度须为 8–64 个字符')
      const info=register?readProfile(form):{}
      if(!info)return
      const submit=view('[type=submit]')
      submit.disabled=true;submit.textContent=register?'正在注册…':'正在登录…'
      form.dataset.busy='yes'
      view('.ac-error').textContent=''
      try{
        await post({op:register?'register':'login',username,password,...info},18000)
        pass.value=''
        if(!active(form))return
        close()
        if(done)done()
        else if(current().active)backToRoom()
        else toast(register?'注册成功，20 摸鱼币已到账':'登录成功')
      }catch(e){
        if(active(form))fail(form,errors(e))
      }finally{delete form.dataset.busy;submit.disabled=false;submit.textContent=action}
    }
  }

  function profile(){
    const u=current()
    if(!u)return auth()
    const held=u.locked||0
    if(!popup('我的账户',`<div class="ac-identity">
      ${avatar(u)}<div><h3>${esc(u.name)}</h3><span class="ac-muted">${esc(u.username)}</span></div>
      <button id="edit-user" class="ac-action">${icon('edit',16)}编辑资料</button></div>
      <div class="ac-funds"><div class="ac-line"><span>摸鱼币余额</span><span class="ac-score">${icon('balance',27)}${number(u.balance)}</span></div>
      ${held?`<p>已锁定 ${number(held)}　可用 ${number(u.balance-held)}</p>`:''}
      <p>每天北京时间 00:00 自动发放 5 币，离线也会补发。</p></div>
      <div class="ac-menu">
      <button data-op="ledger">${icon('balance')}摸鱼币明细<small>查看收支</small></button>
      <button data-op="matches">${icon('clock')}对局记录<small>查看战绩</small></button>
      <button data-op="ranking">${icon('trophy')}排行榜<small>财富、周收益、胜场</small></button>
      </div>
      <p class="ac-note">摸鱼币仅供娱乐，不支持充值、转让或兑换。</p>
      <div class="ac-authbar"><button data-op="help" class="ac-link">玩法与奖励</button><button id="logout" class="ac-action">${icon('leave',16)}退出登录</button></div>`))return
    view('#edit-user').onclick=()=>u.active?toast('请先离开房间，结算完成后再编辑资料'):edit()
    view('#logout').onclick=()=>{
      if(current()?.active&&$('.inroom'))return toast('请先通过房间的退出按钮离开对局')
      if(!popup('退出登录？',`<p class="ask-text">将退出本设备上的账号「${esc(u.username)}」。余额和战绩会保留。</p>
      <div class="duo"><button class="light" id="ac-cancel">取消</button><button class="primary" id="ac-exit">退出登录</button></div>`))return
      view('#ac-cancel').onclick=profile
      view('#ac-exit').onclick=async e=>{
        const b=e.currentTarget;b.disabled=true
        try{await post({op:'logout'});exit();toast('已退出登录')}
        catch(error){if(error.status!==401)toast(errors(error));b.disabled=false}
      }
    }
  }
  function edit(draft=current()){
    const u=current()
    if(!u)return auth()
    if(!popup('编辑资料',`<form id="profile" class="ac-form">
      ${nickInput(draft.name)}${avatarOptions(draft.avatar)}
      <div class="ac-tip">更换头像免费。每次修改昵称需 <b>5 个摸鱼币</b>，当前可用 ${number(u.balance-u.locked)} 个。</div>
      <p class="ac-error" role="alert"></p><div class="duo"><button type="button" class="light" id="ac-prev">取消</button><button type="submit" class="primary">保存</button></div></form>`))return
    wirePicker()
    view('#ac-prev').onclick=profile
    const form=view('#profile')
    form.onsubmit=e=>{
      e.preventDefault()
      const next=readProfile(form)
      if(!next)return
      if(next.name===u.name){
        if(next.avatar===u.avatar)return profile()
        return saveProfile(form,next,false)
      }
      if(u.balance-u.locked<5)return fail(form,'可用余额不足 5 个摸鱼币，暂时无法修改昵称。')
      if(!popup('确认修改昵称？',`<div id="ac-cost">
        <div class="ac-identity">${avatar(next)}<div><span class="ac-muted">新昵称</span><h3>${esc(next.name)}</h3></div></div>
        <p class="ac-cost-text">将从余额中扣除 <b>5 个摸鱼币</b>，余额由 ${number(u.balance)} 变为 ${number(u.balance-5)}。之后每次修改都将再次收费。</p>
        <p class="ac-error" role="alert"></p>
        <div class="duo"><button class="light" id="ac-prev">返回修改</button><button id="ac-confirm" class="primary">确认扣 5 币</button></div></div>`))return
      view('#ac-prev').onclick=()=>edit(next)
      view('#ac-confirm').onclick=()=>saveProfile(view('#ac-cost'),next,true)
    }
  }
  async function saveProfile(form,next,paid){
    const buttons=form.querySelectorAll('button')
    buttons.forEach(b=>b.disabled=true)
    try{
      await post({op:'profile',...next,...(paid?{confirmCost:5}:{})})
      if(active(form))profile()
      toast(paid?'昵称已修改，已扣除 5 个摸鱼币':'头像已更新')
    }catch(e){if(active(form))fail(form,errors(e))}
    finally{buttons.forEach(b=>b.disabled=false)}
  }
  function records(initial='ledger'){
    if(!current())return auth(()=>records(initial))
    if(!popup('我的记录',`<div id="ac-records">
      <div class="ac-switch">${tab('log',initial,{ledger:'摸鱼币明细',matches:'对局记录'})}</div>
      <div class="ac-stats"></div>
      <div class="ac-list"></div>
      <button class="ac-load" disabled>正在加载…</button>
      <div class="ac-authbar"><button class="ac-link" data-op="profile">我的账户</button><span class="ac-muted">北京时间</span></div></div>`,true))return
    const wrapper=view('#ac-records'),list=view('.ac-list'),load=view('.ac-load')
    let offset=0,selected=initial,stats=[],busy=false
    const rows={ledger:[],matches:[]}
    function draw(){
      const history=selected==='matches'
      view('.ac-stats').innerHTML=history?
        stats.map(s=>`<span>${names[s.type]}<b>${number(s.played)} 场 · ${number(s.wins)} 胜</b></span>`).join(''):
        `<div class="ac-line"><span class="ac-wallet">${coin}当前余额</span><b>${number(current().balance)} 摸鱼币</b></div>`
      list.innerHTML=rows[selected].map(item=>{
        const title=history?names[item.type]+(item.type==='poker'?(item.mode==='stake'?' · 积分局':' · 普通局'):''):item.reason
        const line=history?resultNames[item.result]:'余额 '+number(item.balance)
        return `<div class="ac-history"><div><b>${esc(title)}</b>
          ${history?`<small>${esc(item.detail||'')}</small>`:''}
          <small>${stamp.format(item.ts)}</small></div>
          <div>${signed(item.delta)}<small>${esc(line||'')}</small></div></div>`
      }).join('')||`<p class="ac-empty">${history?'还没有完成的对局':'暂无收支明细'}</p>`
    }
    wrapper.querySelectorAll('[data-log]').forEach(btn=>btn.onclick=()=>{
      selected=btn.dataset.log
      wrapper.querySelectorAll('[data-log]').forEach(b=>b.setAttribute('aria-pressed',b===btn))
      draw();list.scrollTop=0
    })
    async function more(){
      if(busy)return
      busy=true;load.disabled=true;load.textContent='正在加载…'
      try{
        const data=await post({op:'history',offset})
        if(!active(wrapper))return
        offset+=20;stats=data.stats
        const count=rows[selected].length,previous=list.scrollHeight
        for(const k in rows)rows[k].push(...data[k])
        draw()
        if(count)list.scrollTop=Math.max(0,previous-list.clientHeight+90)
        load.hidden=!data.more
        load.textContent='加载更早记录'
      }catch(e){if(active(wrapper)){load.textContent='重新加载';toast(errors(e))}}
      finally{busy=false;load.disabled=false}
    }
    load.onclick=more
    more()
  }
  function ranking(){
    if(!current())return auth(ranking)
    if(!popup('排行榜',`<div id="ac-ranking">
      <div class="ac-switch">${tab('ranktab','wealth',ranks)}</div><p class="ac-muted">${rankNote.wealth}</p>
      <div class="ac-list"><p class="ac-empty">正在加载…</p></div>
      <div class="ac-authbar"><span class="ac-muted">各榜显示前 50 名</span><button id="ac-refresh" class="ac-action">${icon('reconnect',15)}刷新</button></div></div>`,true))return
    const wrapper=view('#ac-ranking'),list=view('.ac-list'),refresh=view('#ac-refresh')
    let selected='wealth',data
    function draw(){
      view('#ac-ranking .ac-muted').textContent=rankNote[selected]
      if(!data)return
      list.innerHTML=data[selected].map((item,i)=>{
        const isMe=item.name===current().name
        return `<div class="ac-row" data-self="${isMe}" data-rank="${i+1}">
          <span class="ac-rank">${i+1}</span>${avatar(item)}
          <div><b>${esc(item.name)}</b>${isMe?' · 我':''}</div>
          <strong>${selected==='weekly'?signed(item.value):number(item.value)} ${selected==='wins'?'胜':'币'}</strong></div>`
      }).join('')||'<p class="ac-empty">暂无排名，先完成一局吧</p>'
      list.scrollTop=0
    }
    wrapper.querySelectorAll('[data-ranktab]').forEach(btn=>btn.onclick=()=>{
      selected=btn.dataset.ranktab
      wrapper.querySelectorAll('[data-ranktab]').forEach(b=>b.setAttribute('aria-pressed',b===btn))
      draw()
    })
    async function reload(){
      refresh.disabled=true
      try{
        data=await post({op:'ranking'})
        if(active(wrapper))draw()
      }catch(e){if(active(wrapper)){list.innerHTML='<p class="ac-empty">加载失败，请点击刷新重试</p>';toast(errors(e))}}
      finally{refresh.disabled=false}
    }
    refresh.onclick=reload;reload()
  }
  return {auth,profile,records,ranking}
}
