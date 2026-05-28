(function(){
  'use strict';
  const DAY=24*60*60*1000;
  const LIMIT=3;
  const usageKey='macro_daily_test_limit_v1';
  const $=(s,r=document)=>r.querySelector(s);
  const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));

  function onReady(fn){
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',fn);
    else fn();
  }
  function pad(n){return String(n).padStart(2,'0');}
  function formatDateTime(ts){
    if(!ts) return '-';
    const d=new Date(ts);
    return `${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  function getTgId(){
    try{return typeof cleanUserId==='function' ? cleanUserId(tgUserId) : String(window.tgUserId||'').replace(/\D+/g,'');}
    catch(e){return String(window.tgUserId||'').replace(/\D+/g,'');}
  }
  function premiumByCode(){
    try{return typeof hasAnyFullAccessNow==='function' && hasAnyFullAccessNow();}
    catch(e){return false;}
  }
  function isPremiumNow(){
    try{
      const id=getTgId();
      return !!(premiumByCode() && !(typeof banReason==='function' && banReason(id)));
    }catch(e){return false;}
  }
  function getUsageRecords(){
    let arr=[];
    try{arr=JSON.parse(localStorage.getItem(usageKey)||'[]');}catch(e){arr=[];}
    const now=Date.now();
    arr=(Array.isArray(arr)?arr:[])
      .map(Number)
      .filter(x=>Number.isFinite(x) && now-x<DAY)
      .sort((a,b)=>a-b);
    localStorage.setItem(usageKey, JSON.stringify(arr));
    return arr;
  }
  function saveUsageRecords(arr){localStorage.setItem(usageKey, JSON.stringify(arr));}
  function getLimitInfo(){
    const premium=isPremiumNow();
    const records=premium?[]:getUsageRecords();
    const used=records.length;
    const remaining=premium?Infinity:Math.max(0,LIMIT-used);
    const locked=!premium && used>=LIMIT;
    const resetAt=locked && records[0] ? records[0]+DAY : null;
    return {premium,records,used,remaining,locked,resetAt};
  }
  function registerCompletedTest(){
    const info=getLimitInfo();
    if(info.premium) return info;
    const arr=getUsageRecords();
    arr.push(Date.now());
    saveUsageRecords(arr);
    return getLimitInfo();
  }
  function ensureUsageNote(){
    let note=$('#usage-limit-note');
    if(note) return note;
    note=document.createElement('div');
    note.id='usage-limit-note';
    const anchor=$('#resume-card') || $('#start-screen .center') || $('#start-screen');
    if(anchor) anchor.insertAdjacentElement('afterend', note);
    return note;
  }
  function applyUsageLimitState(){
    const info=getLimitInfo();
    const note=ensureUsageNote();
    const badge=$('#premium-badge');
    if(badge){
      badge.classList.remove('hidden');
      badge.classList.toggle('ordinary', !info.premium);
      badge.textContent=info.premium?'Премиум пользователь':'Обычный пользователь';
    }
    if(note){
      note.classList.remove('limit-lock','limit-premium');
      if(info.premium){
        note.classList.add('limit-premium');
        note.innerHTML='👑 <b>Премиум режим:</b> все функции доступны без ограничений.';
      }else if(info.locked){
        note.classList.add('limit-lock');
        note.innerHTML=`⏳ <b>Лимит исчерпан:</b> 3 из 3 тестов за 24 часа уже использованы. Следующий доступ откроется: <b>${formatDateTime(info.resetAt)}</b>. До этого момента функции отключены.`;
      }else{
        note.innerHTML=`👤 <b>Обычный пользователь:</b> использовано <b>${info.used}</b> из <b>${LIMIT}</b> попыток за 24 часа. Осталось <b>${info.remaining}</b>.`;
      }
    }
    document.body.classList.toggle('usage-locked', info.locked);
    if(info.locked){
      try{closeDrawer();}catch(e){}
      try{showScreen('start-screen');}catch(e){}
      const err=$('#config-error');
      if(err){
        err.textContent='Лимит на решение тестов исчерпан. Подождите 24 часа с первой засчитанной попытки.';
        err.classList.remove('hidden');
      }
    }
    return info;
  }
  function unwrapSettingsCollapse(){
    const details=$('#settings-collapse');
    if(details){
      const grid=details.querySelector('.settings-grid');
      if(grid) details.parentNode.insertBefore(grid, details);
      details.remove();
    }
  }
  function mountRealStickyActions(){
    const head=$('#real-exam-screen .real-head');
    if(!head || $('#real-sticky-actions')) return;
    const bar=document.createElement('div');
    bar.id='real-sticky-actions';
    bar.innerHTML='\n      <button type="button" id="sticky-real-finish" class="btn btn-green">Завершить реальный тест</button>\n      <button type="button" id="sticky-real-back" class="btn btn-primary hidden">Вернуться в меню</button>';
    head.appendChild(bar);
    $('#sticky-real-finish',bar).onclick=()=>$('#real-finish-btn')?.click();
    $('#sticky-real-back',bar).onclick=()=>$('#real-back-btn')?.click();
    syncRealStickyActions();
  }
  function syncRealStickyActions(){
    const finishBtn=$('#real-finish-btn');
    const backBtn=$('#real-back-btn');
    const stickyFinish=$('#sticky-real-finish');
    const stickyBack=$('#sticky-real-back');
    if(stickyFinish && finishBtn) stickyFinish.classList.toggle('hidden', finishBtn.classList.contains('hidden'));
    if(stickyBack && backBtn) stickyBack.classList.toggle('hidden', backBtn.classList.contains('hidden'));
  }
  function markScreenState(id){
    document.body.classList.toggle('inner-section-open', id!=='start-screen');
  }
  function blockIfLocked(){
    const info=applyUsageLimitState();
    return info.locked;
  }
  function patchAccessAndBadges(){
    window.sendVisitNotification=function(){};

    window.reportDeviceCheck=function(status,reason=''){
      if(status!=='blocked_new_device') return;
      if(window.sendDeviceControlReport){
        window.sendDeviceControlReport(tgUser,tgUserId,{
          status,
          reason,
          fingerprint:(window.getDeviceFingerprint?window.getDeviceFingerprint():'-'),
          summary:(window.getDeviceSummary?window.getDeviceSummary():'-'),
          device:(window.getDeviceInfo?window.getDeviceInfo():null)
        });
      }
    };

    window.updatePremiumBadge=function(isPremiumUser){
      const el=$('#premium-badge');
      if(!el) return;
      const premium=!!isPremiumUser;
      el.classList.remove('hidden');
      el.classList.toggle('ordinary', !premium);
      el.textContent=premium?'Премиум пользователь':'Обычный пользователь';
    };

    window.refreshPremiumBadge=async function(){
      try{await loadLists();}catch(e){}
      const premium=isPremiumNow();
      updatePremiumBadge(premium);
      applyUsageLimitState();
    };

    window.checkAccess=async function(showMsg=true){
      try{await loadLists();}catch(e){}
      const id=getTgId();
      if(!id){
        updatePremiumBadge(false);
        if(showMsg) showPaywall('Откройте сайт через Telegram Mini App, чтобы получить Telegram ID.');
        return false;
      }
      const reason=typeof banReason==='function' ? banReason(id) : '';
      if(!reason){
        const pay=$('#paywall');
        if(pay && !pay.classList.contains('hidden')){
          const txt=($('#pay-error')?.textContent||'').toLowerCase();
          if(txt.includes('заблок')) hidePaywall();
        }
      }
      if(reason){
        updatePremiumBadge(false);
        clearLocalCode && clearLocalCode();
        showPaywall(reason);
        return false;
      }
      const devReason=typeof deviceLockReason==='function' ? deviceLockReason(id) : '';
      if(devReason){
        updatePremiumBadge(false);
        reportDeviceCheck('blocked_new_device',devReason);
        showPaywall(devReason);
        return false;
      }

      let premium=false;
      if(typeof hasPremium==='function' && hasPremium(id)) premium=true;
      else {
        const code=(typeof getLocalCode==='function' ? getLocalCode() : '');
        if(code && typeof verifySignedKey==='function'){
          try{ await verifySignedKey(code); premium=true; }
          catch(e){ try{clearLocalCode();}catch(err){} }
        }
      }
      unlocked=!!premium;
      updatePremiumBadge(premium);
      hidePaywall();

      const info=applyUsageLimitState();
      if(!premium && info.locked){
        if(showMsg){
          const err=$('#config-error');
          if(err){err.textContent='Лимит на решение тестов исчерпан. Подождите 24 часа.';err.classList.remove('hidden');}
        }
        return false;
      }
      return true;
    };

    window.guardedAction=async function(fn){
      buttonPop(event);
      const ok=await withOneSecondLoader(()=>checkAccess(true));
      if(ok && !blockIfLocked()) fn();
    };
    window.guardedStart=async function(mode){
      buttonPop(event);
      const ok=await withOneSecondLoader(()=>checkAccess(true));
      if(ok && !blockIfLocked()) startTest(mode);
    };
  }
  function patchScreensAndSticky(){
    const oldShowScreen=window.showScreen;
    if(typeof oldShowScreen==='function'){
      window.showScreen=function(id){
        oldShowScreen.apply(this,arguments);
        markScreenState(id);
        unwrapSettingsCollapse();
        mountRealStickyActions();
        syncRealStickyActions();
      };
    }
    mountRealStickyActions();
    const oldRenderRealExam=window.renderRealExam;
    if(typeof oldRenderRealExam==='function'){
      window.renderRealExam=function(){
        oldRenderRealExam.apply(this,arguments);
        mountRealStickyActions();
        syncRealStickyActions();
      };
    }
    const oldBackToMenu=window.backToMenu;
    if(typeof oldBackToMenu==='function'){
      window.backToMenu=function(){
        oldBackToMenu.apply(this,arguments);
        markScreenState('start-screen');
        applyUsageLimitState();
      };
    }
  }
  function patchCompletionCounters(){
    const oldFinishTest=window.finishTest;
    if(typeof oldFinishTest==='function'){
      window.finishTest=function(){
        const before=(typeof getHistory==='function' ? getHistory().length : 0);
        oldFinishTest.apply(this,arguments);
        const after=(typeof getHistory==='function' ? getHistory().length : 0);
        if(after>before){ registerCompletedTest(); applyUsageLimitState(); }
      };
    }
    const oldFinishRealExam=window.finishRealExam;
    if(typeof oldFinishRealExam==='function'){
      window.finishRealExam=function(){
        const before=(typeof getHistory==='function' ? getHistory().length : 0);
        oldFinishRealExam.apply(this,arguments);
        const after=(typeof getHistory==='function' ? getHistory().length : 0);
        if(after>before){ registerCompletedTest(); applyUsageLimitState(); }
        syncRealStickyActions();
      };
    }
  }
  function patchSettingsUi(){
    unwrapSettingsCollapse();
    // Remove old hint about settings section if it exists and is misleading now.
    $('#simple-start-hint')?.remove();
  }
  function boot(){
    patchAccessAndBadges();
    patchScreensAndSticky();
    patchCompletionCounters();
    patchSettingsUi();
    applyUsageLimitState();
    markScreenState('start-screen');
    setTimeout(()=>{ patchSettingsUi(); mountRealStickyActions(); syncRealStickyActions(); applyUsageLimitState(); }, 500);
    setTimeout(()=>{ patchSettingsUi(); mountRealStickyActions(); syncRealStickyActions(); applyUsageLimitState(); }, 1500);
    setTimeout(()=>{ patchSettingsUi(); mountRealStickyActions(); syncRealStickyActions(); applyUsageLimitState(); }, 2600);
  }
  onReady(boot);
})();


/* Hard-fixed real exam timer + finish button */
(function(){
  'use strict';
  const $=(s,r=document)=>r.querySelector(s);

  function ensureFixedRealBar(){
    let bar=$('#real-fixed-top');
    if(bar) return bar;
    bar=document.createElement('div');
    bar.id='real-fixed-top';
    bar.className='hidden';
    bar.innerHTML=`
      <div class="real-fixed-row">
        <div>
          <div class="real-fixed-title">Реальный тест</div>
          <div id="real-fixed-time" class="real-fixed-time">30:00</div>
        </div>
        <button type="button" id="real-fixed-finish" class="btn btn-green real-fixed-finish">Завершить</button>
      </div>
      <div class="real-fixed-line"><div id="real-fixed-fill" class="real-fixed-fill"></div></div>
    `;
    document.body.appendChild(bar);
    $('#real-fixed-finish',bar).onclick=function(){
      const finish=$('#real-finish-btn');
      const back=$('#real-back-btn');
      if(finish && !finish.classList.contains('hidden')) finish.click();
      else if(back && !back.classList.contains('hidden')) back.click();
    };
    return bar;
  }

  function syncFixedRealBar(){
    const bar=ensureFixedRealBar();
    const screen=$('#real-exam-screen');
    const active=!!(screen && !screen.classList.contains('hidden'));
    bar.classList.toggle('hidden', !active);
    document.body.classList.toggle('real-exam-fixed-on', active);

    if(!active) return;

    const time=$('#real-timer')?.textContent || '30:00';
    const fixedTime=$('#real-fixed-time');
    if(fixedTime) fixedTime.textContent=time;

    const fillWidth=$('#real-line-fill')?.style?.width || '100%';
    const fixedFill=$('#real-fixed-fill');
    if(fixedFill) fixedFill.style.width=fillWidth;

    const finish=$('#real-finish-btn');
    const back=$('#real-back-btn');
    const fixedBtn=$('#real-fixed-finish');
    if(fixedBtn){
      const finished=finish && finish.classList.contains('hidden') && back && !back.classList.contains('hidden');
      fixedBtn.textContent=finished ? 'В меню' : 'Завершить';
      fixedBtn.classList.toggle('btn-primary', finished);
      fixedBtn.classList.toggle('btn-green', !finished);
    }
  }

  function patch(){
    if(window.__realFixedTopPatched) return;
    window.__realFixedTopPatched=true;

    const oldShowScreen=window.showScreen;
    if(typeof oldShowScreen==='function'){
      window.showScreen=function(){
        const result=oldShowScreen.apply(this,arguments);
        setTimeout(syncFixedRealBar,0);
        setTimeout(syncFixedRealBar,80);
        return result;
      };
    }

    const oldRender=window.renderRealExam;
    if(typeof oldRender==='function'){
      window.renderRealExam=function(){
        const result=oldRender.apply(this,arguments);
        setTimeout(syncFixedRealBar,0);
        return result;
      };
    }

    const oldTimer=window.startRealExamTimer;
    if(typeof oldTimer==='function'){
      window.startRealExamTimer=function(){
        const result=oldTimer.apply(this,arguments);
        setTimeout(syncFixedRealBar,0);
        return result;
      };
    }

    const oldFinish=window.finishRealExam;
    if(typeof oldFinish==='function'){
      window.finishRealExam=function(){
        const result=oldFinish.apply(this,arguments);
        setTimeout(syncFixedRealBar,0);
        setTimeout(syncFixedRealBar,120);
        return result;
      };
    }

    setInterval(syncFixedRealBar,300);
    window.addEventListener('scroll', syncFixedRealBar, {passive:true});
    window.addEventListener('resize', syncFixedRealBar, {passive:true});
    ensureFixedRealBar();
    syncFixedRealBar();
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',patch);
  else patch();
  setTimeout(patch,800);
  setTimeout(syncFixedRealBar,1400);
})();


/* Compact limit badge + offer/rules in drawer */
(function(){
  'use strict';
  const DAY=24*60*60*1000;
  const LIMIT=3;
  const usageKey='macro_daily_test_limit_v1';
  const $=(s,r=document)=>r.querySelector(s);

  function records(){
    let arr=[];
    try{arr=JSON.parse(localStorage.getItem(usageKey)||'[]');}catch(e){arr=[];}
    const now=Date.now();
    arr=(Array.isArray(arr)?arr:[]).map(Number).filter(x=>Number.isFinite(x)&&now-x<DAY).sort((a,b)=>a-b);
    localStorage.setItem(usageKey,JSON.stringify(arr));
    return arr;
  }
  function isPremium(){
    const badge=$('#premium-badge');
    if(badge && /премиум/i.test(badge.textContent||'')) return true;
    try{
      if(typeof hasAnyFullAccessNow==='function' && hasAnyFullAccessNow()){
        const id=typeof cleanUserId==='function'?cleanUserId(tgUserId):String(tgUserId||'');
        if(!(typeof banReason==='function' && banReason(id))) return true;
      }
    }catch(e){}
    return false;
  }
  function pad(n){return String(n).padStart(2,'0');}
  function fmt(ts){
    if(!ts)return '-';
    const d=new Date(ts);
    return `${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function compactLimit(){
    const note=$('#usage-limit-note');
    if(!note) return;
    const premium=isPremium();
    note.classList.remove('limit-compact');
    if(premium){
      note.classList.add('limit-premium');
      note.style.display='none';
      note.innerHTML='';
      return;
    }
    const rec=records();
    const left=Math.max(0,LIMIT-rec.length);
    const locked=left<=0;
    note.style.display='';
    if(locked){
      note.classList.add('limit-lock');
      note.innerHTML=`⏳ <b>0/${LIMIT}</b><br>Лимит тестов использован. Доступ откроется: <b>${fmt((rec[0]||Date.now())+DAY)}</b>`;
    }else{
      note.classList.remove('limit-lock','limit-premium');
      note.classList.add('limit-compact');
      note.innerHTML=`👤 Лимит тестов: <b>${left}/${LIMIT}</b>`;
    }
  }

  function ensureOfferModal(){
    let modal=$('#offer-modal');
    if(modal) return modal;
    modal=document.createElement('div');
    modal.id='offer-modal';
    modal.className='offer-modal hidden';
    modal.innerHTML=`
      <div class="offer-box" role="dialog" aria-modal="true">
        <div class="offer-head">
          <div class="offer-title">📄 Оферта и правила</div>
          <button type="button" class="offer-close" onclick="window.closeOfferModal()">×</button>
        </div>
        <div class="offer-body">
          <div class="offer-card">
            <b>1. Назначение сайта</b>
            Сайт создан для подготовки к тестам по макроэкономике. Пользователь самостоятельно отвечает за честное использование материалов.
          </div>
          <div class="offer-card">
            <b>2. Запрещено</b>
            <ul>
              <li>читерить, обходить лимиты, подменять Telegram ID или устройство;</li>
              <li>передавать доступ, ключи, файлы сайта или premium-доступ другим людям;</li>
              <li>использовать ботов, автокликеры, скрипты и другие способы накрутки;</li>
              <li>ломать, копировать или изменять защиту сайта без разрешения администратора.</li>
            </ul>
          </div>
          <div class="offer-card">
            <b>3. Лимиты</b>
            У обычного пользователя доступно 3 завершённых теста за 24 часа. У премиум пользователя лимит отсутствует.
          </div>
          <div class="offer-card">
            <b>4. Устройство и безопасность</b>
            Доступ может быть привязан к Telegram ID и устройству. Попытка входа со второго телефона или обхода защиты может привести к блокировке.
          </div>
          <div class="offer-card">
            <b>5. Блокировка</b>
            За нарушение правил администратор может ограничить доступ без возврата оплаты, если нарушение было связано с обходом защиты, передачей доступа или читерством.
          </div>
          <div class="offer-card">
            <b>6. Согласие</b>
            Нажимая «Начать тест» или используя сайт, пользователь соглашается с этими условиями.
          </div>
        </div>
      </div>
    `;
    modal.addEventListener('click',e=>{if(e.target===modal) window.closeOfferModal();});
    document.body.appendChild(modal);
    return modal;
  }
  window.openOfferModal=function(){
    ensureOfferModal().classList.remove('hidden');
    try{closeDrawer();}catch(e){}
  };
  window.closeOfferModal=function(){
    $('#offer-modal')?.classList.add('hidden');
  };

  function addOfferButton(){
    const list=$('.drawer-list');
    if(!list || $('#offer-drawer-btn')) return;
    const btn=document.createElement('button');
    btn.id='offer-drawer-btn';
    btn.type='button';
    btn.className='drawer-item';
    btn.innerHTML='📄 Оферта и правила';
    btn.onclick=window.openOfferModal;
    list.appendChild(btn);
  }

  function boot(){
    ensureOfferModal();
    addOfferButton();
    compactLimit();
    setInterval(()=>{addOfferButton(); compactLimit();},700);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot);
  else boot();
})();

/* Stable single limit renderer — removes startup flicker */
(function(){
  'use strict';
  const DAY=86400000,LIMIT=3,KEY='macro_daily_test_limit_v1';
  const $=(s,r=document)=>r.querySelector(s);
  function recs(){
    let a=[];try{a=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
    const n=Date.now();
    a=(Array.isArray(a)?a:[]).map(Number).filter(x=>Number.isFinite(x)&&n-x<DAY).sort((a,b)=>a-b);
    localStorage.setItem(KEY,JSON.stringify(a));return a;
  }
  function premium(){
    try{
      const b=$('#premium-badge');
      if(b&&/премиум/i.test(b.textContent||''))return true;
      if(typeof hasAnyFullAccessNow==='function'&&hasAnyFullAccessNow()){
        const id=typeof cleanUserId==='function'?cleanUserId(tgUserId):String(tgUserId||'');
        if(!(typeof banReason==='function'&&banReason(id)))return true;
      }
    }catch(e){}
    return false;
  }
  function pad(n){return String(n).padStart(2,'0')}
  function fmt(t){const d=new Date(t);return `${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`}
  function note(){
    let n=$('#usage-limit-note');
    if(n)return n;
    n=document.createElement('div');n.id='usage-limit-note';
    const a=$('#resume-card')||$('#start-screen .center')||$('#start-screen');
    if(a)a.insertAdjacentElement('afterend',n);
    return n;
  }
  function render(){
    const n=note();
    n.className='';
    if(premium()){
      n.classList.add('limit-ready','limit-premium');
      n.innerHTML='';n.style.display='none';return;
    }
    const r=recs(),left=Math.max(0,LIMIT-r.length);
    n.style.display='';
    if(left<=0){
      n.classList.add('limit-ready','limit-lock');
      n.innerHTML=`⏳ <b>0/${LIMIT}</b><br>Лимит тестов использован. Доступ откроется: <b>${fmt((r[0]||Date.now())+DAY)}</b>`;
    }else{
      n.classList.add('limit-ready','limit-compact');
      n.innerHTML=`👤 Лимит тестов: <b>${left}/${LIMIT}</b>`;
    }
    const e=$('#config-error');
    if(e&&/лимит/i.test(e.textContent||'')){e.classList.add('limit-auto-message','hidden');e.textContent=''}
  }
  function stabilize(){render();[0,60,150,320,700,1200].forEach(t=>setTimeout(render,t))}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',stabilize);else stabilize();
  setInterval(render,1000);
  const old=localStorage.setItem;
  localStorage.setItem=function(k,v){const r=old.apply(this,arguments);if(k===KEY)setTimeout(render,0);return r}
})();
