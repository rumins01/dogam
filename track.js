/* Anonymous aggregate counts. No SDK defaults, referrer, raw route, response, text or stored identity. Ad link tags (utm_*) only, per visit. */
(function(){
  const endpoint='https://api.mixpanel.com/track';
  const token='0ae4a4cf9b65206d1af1d563565c66f6';
  let last;
  /* 2026-12-14: 광고 효과를 소재별로 보려고 링크 꼬리표(utm_source·utm_campaign·utm_content)만 이번 방문 동안 붙여요. 영숫자·_-만 40자까지, 저장하지 않아요. */
  const camp=(()=>{try{const q=new URLSearchParams(location.search),o={};[['utm_source','src'],['utm_campaign','camp'],['utm_content','cre']].forEach(([k,n])=>{const v=q.get(k);if(v&&/^[A-Za-z0-9_-]{1,40}$/.test(v))o[n]=v;});return o;}catch(_){return {};}})();
  const enabled=()=>{try{return localStorage.getItem('dogam.noTrack')!=='1';}catch(_){return false;}};
  function emit(event,values){
    if(!enabled())return;
    const data=JSON.stringify([{event,properties:{token,app:'v2',...camp,...values}}]);
    fetch(endpoint,{method:'POST',body:new URLSearchParams({data}),mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
  }
  function screen(){
    const entry=window.UI?.NAV.resolve();if(!entry||entry.id===last)return;
    last=entry.id;emit('screen_viewed',{screen:entry.id,tab:entry.owner||'none'});
  }
  window.dgTrackScreen=screen;
  // Withdraw old unrestricted match/click instrumentation without affecting its callers.
  window.dgTrack=function(event){
    if (event === "chat_open" || event === "chat_send") emit(event,{});
  };
  addEventListener('hashchange',screen);
  document.addEventListener('click',event=>{
    const action=event.target.closest?.('#iaMenu,#iaMenuEntry,.ia-menu [data-nav-id]');if(!action)return;
    if(action.id==='iaMenu'||action.id==='iaMenuEntry'){emit('nav_action',{action:'menu_open'});return;}
    const entry=window.UI?.NAV.get(action.dataset.navId);
    if(entry)emit('nav_action',{action:'menu_destination',screen:entry.id});
  }, {capture:true,passive:true});
  emit('page_viewed',{});
})();
