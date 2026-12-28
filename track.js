/* Anonymous event allowlist. Never attach raw URLs, text, member or question identifiers, or answers. */
(function(){
  const endpoint='https://api.mixpanel.com/track';
  const token='0ae4a4cf9b65206d1af1d563565c66f6';
  const schemas=Object.freeze({
    page_viewed:{}, screen_viewed:{screen:'word',tab:'word'}, nav_action:{action:['menu_open','menu_destination'],screen:'word'},
    record_card_clicked:{kind:['speech','bills','pledges','president'],place:['home','asm','head']},
    quiz_started:{entry:['ad','share','organic']}, quiz_answered:{q_no:'number',round:'number',kind:['decided','unsure']},
    quiz_round_completed:{round:'number',decided_n:'number',tie_n:'number',top_same:'number'}, quiz_result_viewed:{round:'number',final:'boolean'},
    quiz_more_clicked:{from_round:'number',placement:['inline','sticky']},
    share_clicked:{method:['native','copy','image'],placement:['result','final'],round:'number',sent_share_id:'share'},
    share_completed:{method:['native','copy','image'],round:'number',sent_share_id:'share'}, share_cancelled:{method:['native','copy','image'],round:'number'},
    friend_compare_viewed:{both_n:'number',same_n:'number'}, result_member_clicked:{rank:'number'}, result_profile_switched:{rank:'number'}, result_local_rep_clicked:{},
    quiz_undo:{q_no:'number'}, quiz_reset:{q_no:'number'}, quiz_bill_opened:{}, chat_open:{}, chat_send:{},
  });
  const get=k=>{try{return sessionStorage.getItem(k);}catch(_){return null;}};
  const put=(k,v)=>{try{sessionStorage.setItem(k,v);}catch(_){}};
  const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('');
  const word=/^[A-Za-z0-9_-]{1,20}$/, share=/^[A-Za-z0-9]{8}$/;
  const valid=(v,type)=>Array.isArray(type)?type.includes(v):type==='number'?Number.isSafeInteger(v)&&v>=0:
    type==='boolean'?typeof v==='boolean':typeof v==='string'&&(type==='share'?share:word).test(v);
  const enabled=()=>{try{return localStorage.getItem('dogam.noTrack')!=='1';}catch(_){return false;}};
  const initial=new URLSearchParams(location.search);
  function readVisit(){
    let saved;
    try{saved=JSON.parse(get('dg.visit'));}catch(_){}
    const tags={};
    for(const [query,key] of [['utm_source','src'],['utm_campaign','camp'],['utm_content','cre'],['utm_medium','med']]){
      const v=saved?saved[key]:initial.get(query);
      if(typeof v==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(v))tags[key]=v;
    }
    const id=saved?saved.share_id:initial.get('sh');
    if(typeof id==='string'&&share.test(id))tags.share_id=id;
    tags.has_friend=saved?saved.has_friend===true:initial.has('c');
    const ui=saved?.ui;
    if(ui==='app'||ui==='web')tags.ui=ui;
    if(valid(saved?.entry_screen,'word'))tags.entry_screen=saved.entry_screen;
    return tags;
  }
  const visit=readVisit();
  let sid=get('dg.sid'), last, viewed=false, started=get('dg.quiz_started')==='1';
  if(!/^[a-f0-9]{16}$/.test(sid||'')){sid=hex();put('dg.sid',sid);}
  put('dg.visit',JSON.stringify(visit));
  function emit(event,values){
    if(!enabled()||!Object.hasOwn(schemas,event))return;
    const clean={};
    for(const [key,type] of Object.entries(schemas[event]))if(Object.hasOwn(values,key)&&valid(values[key],type))clean[key]=values[key];
    const data=JSON.stringify([{event,properties:{token,app:'v2',...visit,...clean,distinct_id:sid,$insert_id:hex(),time:Date.now()}}]);
    fetch(endpoint,{method:'POST',body:new URLSearchParams({data}),mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
  }
  function screen(){
    const entry=window.UI?.NAV.resolve();if(!entry)return;
    if(!viewed){
      const ui=document.documentElement?.dataset.ui;
      if(!visit.ui&&(ui==='app'||ui==='web'))visit.ui=ui;
      visit.entry_screen=window.UI.NAV.get(visit.entry_screen)?.id||entry.id;
      put('dg.visit',JSON.stringify(visit));
      viewed=true;emit('page_viewed',{});
    }
    if(entry.id===last)return;
    last=entry.id;emit('screen_viewed',{screen:entry.id,tab:entry.owner||'none'});
  }
  window.dgTrackScreen=screen;
  window.dgTrack=function(event,values={}){
    if(!Object.hasOwn(schemas,event)||!enabled())return;
    screen();
    if(event==='quiz_started'){
      if(started)return;
      started=true;put('dg.quiz_started','1');
      values={entry:visit.src==='share'?'share':visit.src?'ad':'organic'};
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
