/* 익명 행동 로그. 무엇을 보낼 수 있는지는 track-schema.js에만 적는다.
   Mixpanel에는 예전부터 보내던 이벤트만, 데이터센터(data-center/)에는 전부 보낸다. */
(function(){
  const LOG=window.DG_LOG; if(!LOG||navigator.webdriver)return;
  const mixpanel='https://api.mixpanel.com/track', token='0ae4a4cf9b65206d1af1d563565c66f6';
  const collector=window.DG_LOG_URL||'https://dogam-data.weekbiz.com/e';
  const IDLE=30*60e3, DAY=864e5;
  const get=k=>{try{return sessionStorage.getItem(k);}catch(_){return null;}};
  const put=(k,v)=>{try{sessionStorage.setItem(k,v);}catch(_){}};
  const local=k=>{try{return localStorage.getItem(k);}catch(_){return null;}};
  const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('');
  const enabled=()=>{try{return localStorage.getItem('dogam.noTrack')!=='1';}catch(_){return false;}};

  const initial=new URLSearchParams(location.search);
  const sources=[['google',/(^|\.)google\./],['naver',/(^|\.)naver\.(com|me)$/],['daum',/(^|\.)daum\.net$/],['bing',/(^|\.)bing\.com$/],['ai',/(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com)$/],
    ['linkedin',/(^|\.)(linkedin\.com|lnkd\.in|com\.linkedin\.android)$/],['instagram',/(^|\.)instagram\.com$/],['facebook',/(^|\.)facebook\.com$/],['threads',/(^|\.)threads\.(net|com)$/],
    ['x',/(^|\.)(t\.co|x\.com|twitter\.com)$/],['kakao',/(^|\.)kakao(corp)?\.com$/],['youtube',/(^|\.)youtube\.com$/],['disquiet',/(^|\.)disquiet\.io$/],['discord',/(^|\.)discord(app)?\.com$/]];
  function refOf(url){
    if(!url)return 'direct';
    let host='';try{host=new URL(url).hostname;}catch(_){return 'etc';}
    if(host===location.hostname)return 'direct';
    if(/^gemini\.google\./.test(host))return 'ai';
    return (sources.find(x=>x[1].test(host))||['etc'])[0];
  }
  function returning(){
    const today=Math.floor((Date.now()+9*36e5)/DAY), before=Number(local('dg.last'));
    try{localStorage.setItem('dg.last',String(today));}catch(_){}
    if(!before)return 'first';
    const gap=today-before;return gap<1?'day':gap<=7?'week':gap<=30?'month':'later';
  }
  const load=k=>{try{return JSON.parse(get(k));}catch(_){return null;}};
  const campaign=()=>({has_friend:initial.has('c'),...LOG.cleanTags({src:initial.get('utm_source'),camp:initial.get('utm_campaign'),cre:initial.get('utm_content'),med:initial.get('utm_medium'),share_id:initial.get('sh')})});

  /* Mixpanel: 2026-12-14부터 쓰던 그대로. 번호와 꼬리표는 탭이 살아 있는 동안 바뀌지 않는다 */
  const savedTab=load('dg.visit'), {ref:_ref,ret:_ret,...kept}=LOG.cleanTags(savedTab);
  const tab=savedTab?{has_friend:false,...kept}:campaign();
  let tabId=get('dg.sid'), tabLast, viewed=false, tabQuiz=get('dg.quiz_started')==='1';
  if(!/^[a-f0-9]{16}$/.test(tabId||'')){tabId=hex();put('dg.sid',tabId);}
  put('dg.visit',JSON.stringify(tab));

  /* 데이터센터: 방문은 탭 하나에서 30분 넘게 쉬지 않고 이어진 동안. 쉬었다 오면 새 방문이고 광고 꼬리표를 물려받지 않는다 */
  let visit=load('dg.now');
  const save=()=>put('dg.now',JSON.stringify(visit));
  const begin=(tags,ref)=>{visit={s:hex(),at:0,quiz:false,g:{...tags,ref,...(enabled()?{ret:returning()}:{})}};save();};
  if(!/^[a-f0-9]{16}$/.test(visit?.s||''))begin(campaign(),/^chatgpt\.com$/i.test(initial.get('utm_source')||'')?'ai':refOf(document.referrer));
  function renew(){
    const now=Date.now();
    if(visit.at&&now-visit.at>IDLE){
      leave();flush();
      begin({has_friend:false},'direct');
      view=null;spent=0;since=document.hidden?0:now;active=now;
    }
    if(now-visit.at>5e3){visit.at=now;save();}
  }

  /* 누르지 않고 읽기만 해도 방문은 이어진다. 30분 넘게 쉬었다 처음 움직인 순간에 새 방문을 연다 */
  function touch(){
    const now=Date.now();
    if(now-active>IDLE&&!document.hidden){screen();active=now;return;}
    active=now;
    if(visit.at&&now-visit.at>60e3&&now-visit.at<=IDLE){visit.at=now;save();}
  }

  /* ---- 보내기 ---- */
  let queue=[], timer=0, sent=false;
  /* 연결이 끊겼거나 서버가 잠깐 안 되면 같은 묶음 번호로 두 번까지 다시 보낸다(서버가 겹친 묶음을 버린다) */
  function post(pack,left){
    fetch(collector,{method:'POST',body:JSON.stringify({...pack,at:Date.now()}),mode:'cors',credentials:'include',referrerPolicy:'strict-origin',keepalive:true})
      .then(r=>{if(r.status>=500)throw new Error('busy');}).catch(()=>{if(left)setTimeout(()=>{if(enabled())post(pack,left-1);},6000);});
  }
  function flush(){
    clearTimeout(timer);timer=0;
    if(!enabled()){queue=[];try{localStorage.removeItem('dg.last');}catch(_){}return;}
    if(!queue.length)return;
    sent=true;
    /* 로그인해 둔 관리자 기기는 이 요청의 쿠키로 서버가 알아보고 집계에서 뺀다 */
    post({v:LOG.version,s:visit.s,b:crypto.getRandomValues(new Uint32Array(1))[0],own:local('uv_admin')==='1',g:visit.g,e:queue.splice(0)},2);
  }
  function emit(event,values,to,time=Date.now()){
    const clean=enabled()&&LOG.clean(event,values);if(!clean)return;
    if(to!=='center'&&LOG.shared.includes(event)){
      const data=JSON.stringify([{event,properties:{token,app:'v2',...tab,...LOG.old(event,values),distinct_id:tabId,$insert_id:hex(),time}}]);
      fetch(mixpanel,{method:'POST',body:new URLSearchParams({data}),mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
    }
    if(to==='mixpanel')return;
    queue.push([event,time,clean]);
    /* 서버 무료 한도(하루 10만 요청)를 다른 서비스와 나눠 쓴다. 첫 묶음만 빨리, 그 뒤는 20초나 40개마다, 화면을 떠날 때 나머지 */
    if(queue.length>=40)flush();else if(!timer)timer=setTimeout(flush,sent?20000:2000);
  }

  /* ---- 화면, 상세, 머문 시간, 스크롤 ---- */
  const details=[['member',/^#\/의원\/./],['leader',/^#\/단체장\/./],['minister',/^#\/정부\/(?!발언|법안|대통령)./],['presrecord',/^#\/대통령\/(?!발언|법안|공약)./],['bill',/^#\/법안\/의안\/./],
    ['area',/^#\/my\/./],['region',/^#\/(gu|sido|biz)\/./],['money',/^#\/예산\/./],['council',/^#\/의회\/./],['shop',/^#\/spot\/./],['brand',/^#\/brand\/./],['report',/^#\/성적표\/./]];
  let view=null, since=document.hidden?0:Date.now(), active=Date.now(), spent=0, deepest=0, moved=false, settle=0;
  const seen=new Set(), watched=new Map(), waits=new Map();
  function pathOf(){let h=location.hash;try{h=decodeURIComponent(h);}catch(_){}return h.split('?')[0].replace(/\/$/,'');}
  function leave(){
    /* 화면을 켜 둔 채 자리를 비운 시간은 1분까지만 센다. 떠난 시각도 그때로 적는다 */
    const end=Math.min(Date.now(),active+60e3);
    if(since){spent+=Math.max(0,end-since);since=document.hidden?0:Date.now();active=Date.now();}
    const sec=Math.min(1800,Math.round(spent/1000));spent=0;
    if(view&&sec>=1)emit('screen_left',{...view.at,sec},'',end);
  }
  function screen(){
    const entry=window.UI?.NAV.resolve();if(!entry)return;
    renew();
    const ui=document.documentElement?.dataset.ui, known=ui==='app'||ui==='web'?{ui}:{};
    if(!viewed){
      if(!tab.ui)Object.assign(tab,known);
      tab.entry_screen=window.UI.NAV.get(tab.entry_screen)?.id||entry.id;
      put('dg.visit',JSON.stringify(tab));
      viewed=true;emit('page_viewed',{},'mixpanel');
    }
    if(entry.id!==tabLast){tabLast=entry.id;emit('screen_viewed',{screen:entry.id,tab:entry.owner||'none'},'mixpanel');}
    /* 새로 고침은 같은 방문이라 다시 세지 않는다 */
    if(!visit.begun){
      visit.g={...known,entry_screen:entry.id,...visit.g};visit.begun=true;save();
      emit('page_viewed',{},'center');
    }
    /* 의원 이름 뒤 하위 주소(발언, 표결)는 같은 사람 화면으로 본다 */
    const path=pathOf(), kind=(details.find(x=>x[1].test(path))||[])[0]||'';
    const key=entry.id+(kind?'|'+(kind==='bill'?path:path.split('/').slice(0,3).join('/')):'');
    if(view?.key===key)return;
    leave();
    view={key,screen:entry.id,at:{screen:entry.id,...(kind?{detail:kind}:{})}};
    seen.clear();deepest=0;moved=false;clearTimeout(settle);for(const t of waits.values())clearTimeout(t);waits.clear();io?.disconnect();watched.clear();
    /* 한 사람이나 법안 하나를 연 것은 상세로만 센다. 그래야 바로 들어온 사람이 명부를 본 것으로 잡히지 않는다 */
    if(kind)emit('detail_viewed',{kind});
    else emit('screen_viewed',{screen:entry.id,tab:entry.owner||'none'},'center');
    later();
  }
  for(const type of ['pointerdown','pointermove','keydown'])addEventListener(type,touch,{passive:true,capture:true});
  /* 화면이 바뀌거나 목록이 덜 떠서 저절로 생긴 스크롤은 세지 않는다. 사람이 움직이고 멈춘 자리만 본다 */
  for(const type of ['wheel','touchmove','keydown','pointerdown'])addEventListener(type,()=>{moved=true;},{passive:true,capture:true});
  function depth(box){
    if(!view||deepest===100||!box.isConnected)return;
    const page=box===document.documentElement, room=box.scrollHeight-(page?innerHeight:box.clientHeight);if(room<200)return;
    const pct=((page?scrollY:box.scrollTop)+1)/room*100;
    for(const step of [25,50,75,100])if(step>deepest&&pct>=step-1){deepest=step;emit('scroll_reached',{...view.at,pct:step});}
  }
  /* 웹의 사람 화면은 오른쪽 칸만 따로 움직인다. 화면 절반보다 큰 칸이면 함께 본다 */
  addEventListener('scroll',event=>{
    if(!moved)return;touch();if(!view||deepest===100)return;
    const box=!event.target||event.target===document?document.documentElement:event.target;
    if(box!==document.documentElement&&!(box.clientHeight>=innerHeight*.5&&box.closest?.('#app')))return;
    clearTimeout(settle);settle=setTimeout(depth,200,box);
  },{passive:true,capture:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){leave();since=0;flush();}else{since=active=Date.now();screen();}
  });
  addEventListener('pagehide',()=>{leave();since=0;flush();});

  /* ---- 구역: 절반 이상이 1초 넘게 보이면 노출, 안에서 누르면 클릭 ---- */
  const onScreen=(x,id)=>x[1]==='*'||x[1].split(',').includes(id);
  const parts=()=>LOG.map.filter(x=>onScreen(x,view?.screen));
  function partAt(node){
    const planted=node.closest('[data-log]')?.dataset.log;
    if(planted&&LOG.parts.includes(planted))return planted;
    return (parts().find(x=>node.closest(x[2]))||[])[0];
  }
  const io=typeof IntersectionObserver!=='function'?null:new IntersectionObserver(rows=>{
    for(const row of rows){
      const id=[...watched].find(x=>x[1]===row.target)?.[0];if(!id)continue;
      const on=row.isIntersecting&&(row.intersectionRatio>=.5||row.intersectionRect.height>=innerHeight*.4);
      if(!on){clearTimeout(waits.get(id));waits.delete(id);continue;}
      if(seen.has(id)||waits.has(id))continue;
      waits.set(id,setTimeout(()=>{waits.delete(id);if(document.hidden||!view||!row.target.isConnected)return;seen.add(id);io.unobserve(row.target);emit('part_viewed',{...view.at,part:id});},1000));
    }
  },{threshold:[0,.01,.02,.05,.1,.2,.35,.5]});
  let scanning=0;
  function scan(){
    scanning=0;if(!io||!view)return;
    const want=parts().map(x=>[x[0],x[2]]).concat(LOG.planted.map(id=>[id,'[data-log="'+id+'"]'])).filter(x=>!LOG.clickOnly.includes(x[0]));
    for(const [id,q] of want){
      if(seen.has(id))continue;
      const old=watched.get(id);if(old?.isConnected&&old.getClientRects().length)continue;
      if(old)io.unobserve(old);
      const node=[...document.querySelectorAll(q)].find(x=>x.getClientRects().length);
      if(node){watched.set(id,node);io.observe(node);}else watched.delete(id);
    }
  }
  function later(){if(!scanning&&enabled())scanning=setTimeout(scan,400);}
  const app=document.getElementById('app');
  if(app)new MutationObserver(later).observe(app,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});

  function siteOf(url){
    let host='';try{host=new URL(url,location.href).hostname;}catch(_){}
    return /assembly\.go\.kr$/.test(host)?(/^(webcast|w3)\./.test(host)?'video':'assembly'):/nec\.go\.kr$/.test(host)?'election':/namu\.wiki$/.test(host)?'wiki':/(youtube\.com|youtu\.be)$/.test(host)?'video':/\.go\.kr$|korea\.kr$/.test(host)?'gov':'press';
  }
  function clicked(target,frame){
    if(!target?.closest||target.closest('.reader'))return;   // 원문 창의 단추. 원문을 연 것은 목록에서 이미 셌다
    /* 이름표를 누르면 브라우저가 입력칸도 누른 것으로 알려 준다. 한 번만 센다 */
    const label=target.closest('label');if(label?.control&&!label.control.disabled&&!label.control.contains(target))return;
    screen();if(!view)return;
    const hit=target.closest('a[href],button,summary,select,input,label,[role="button"],[role="option"],[role="tab"],[tabindex="0"]');
    const part=frame||partAt(target);
    if(!hit){if(part==='map')emit('part_clicked',{...view.at,part,to:'map'});return;}
    const link=hit.matches('a[href]')&&hit, out=link&&/^https?:/.test(link.protocol)&&link.hostname!==location.hostname;
    if(part)emit('part_clicked',{...view.at,part,to:out?'out':link?'link':hit.matches('summary')?'fold':hit.matches('[role="tab"]')?'tab':hit.matches('select,input,label')?'input':'button'});
    const pick=target.closest('#pickBox,#mySido,#myGu')&&target.closest('[data-sido],[data-tile],[data-web-district],[data-cd]');
    if(pick)emit('area_step',{step:pick.matches('[data-sido],[data-tile]')?'sido':'sigungu'});
    if(out)emit('source_opened',{...view.at,to:siteOf(link.href)});
    const mark=target.closest('[data-star],[data-cmp],#msStar,#lsStar,#msCmp,#mStar,#mCmp');
    if(mark)setTimeout(()=>{
      const star=mark.matches('[data-star],#msStar,#lsStar,#mStar'), id=mark.dataset.star??mark.dataset.cmp;
      const live=mark.isConnected?mark:id&&document.querySelector((star?'[data-star="':'[data-cmp="')+CSS.escape(id)+'"]');
      if(live)emit('save_toggled',{what:star?'star':'compare',kind:mark.id==='lsStar'||/^[hg]\|/.test(id||'')?'leader':'member',on:live.hasAttribute('aria-pressed')?live.getAttribute('aria-pressed')==='true':live.classList.contains('on')});
    },60);
    if(hit.matches('.ui-fchips button,.pr-chips button,.chiprow .chip,.chiprow button,.pr-chips a,.sp-tag,.sp-topic,.sp-own'))emit('filter_used',{...view.at,kind:'chip'});
    else if(hit.matches('.seg2 button,.ui-seg button,#hlseg button,.ui-seg a'))emit('filter_used',{...view.at,kind:'segment'});
    const what=hit.id==='themeBtn'?'theme':/share|copy|copylink/i.test(hit.id)&&!hit.closest('.mx-share')?'link_copy':hit.dataset.a==='print'?'print':/more$/i.test(hit.id)||hit.closest('#hqmorew,#plmore')?'more':hit.matches('.ui-info')?'info':hit.matches('a[download],#dgCsv')?'file':'';
    if(what)emit('ui_used',{what});
  }
  document.addEventListener('click',event=>clicked(event.target),{capture:true,passive:true});
  document.addEventListener('change',event=>{if(view&&event.target.matches?.('select')&&event.target.closest('#app'))emit('filter_used',{...view.at,kind:'select'});},{passive:true});
  let typed='';
  document.addEventListener('input',event=>{
    if(!view||typed===view.key||!event.target.matches?.('#app input[type="search"],#app input[type="text"]')||event.target.getAttribute('role')==='combobox')return;
    typed=view.key;emit('filter_used',{...view.at,kind:'text'});
  },{passive:true});
  /* 안에 띄운 국회 기록 화면(같은 출처). 엔진이 새로 뜰 때마다 local.js가 부른다 */
  window.dgTrackFrame=function(doc){
    if(!doc||doc.__dgLog)return;doc.__dgLog=1;
    doc.addEventListener('click',event=>{
      const t=event.target;if(!t?.closest)return;
      clicked(t,t.closest('#sheet')?'eng_sheet':t.closest('.toolbar,#toolbar')?'eng_tool':t.closest('.seslist')?'eng_list':'eng_body');
    },{capture:true,passive:true});
  };

  let errors=0;
  const failed=kind=>{if(errors++<3)emit('app_error',{kind});};
  addEventListener('error',e=>{if(e.filename?.startsWith(location.origin))failed('script');});
  addEventListener('unhandledrejection',()=>failed('promise'));

  window.dgTrackScreen=screen;
  window.dgTrack=function(event,values={}){
    if(!Object.hasOwn(LOG.events,event)||!enabled())return;
    screen();
    if(event==='quiz_started'){
      const entry=g=>({entry:g.src==='share'?'share':g.src?'ad':'organic'});
      if(!tabQuiz){tabQuiz=true;put('dg.quiz_started','1');emit(event,entry(tab),'mixpanel');}
      if(!visit.quiz){visit.quiz=true;save();emit(event,entry(visit.g),'center');}
      return;
    }
    emit(event,values&&typeof values==='object'?values:{});
  };
  addEventListener('hashchange',screen);
  document.addEventListener('click',event=>{
    const card=event.target.closest?.('a[data-rec-kind][data-rec-place]');
    if(card)window.dgTrack('record_card_clicked',{kind:card.dataset.recKind,place:card.dataset.recPlace});
    const action=event.target.closest?.('#iaMenu,#iaMenuEntry,.ia-menu [data-nav-id]');if(!action)return;
    if(action.id==='iaMenu'||action.id==='iaMenuEntry'){emit('nav_action',{action:'menu_open'});return;}
    const entry=window.UI?.NAV.get(action.dataset.navId);
    if(entry)emit('nav_action',{action:'menu_destination',screen:entry.id});
  },{capture:true,passive:true});
  screen();
})();
