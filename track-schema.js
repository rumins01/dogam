/* 로그 허용 목록. 화면(track.js)과 수집 서버(data-center)가 이 파일 하나를 함께 쓴다.
   여기 없는 이벤트, 속성, 값은 보내지도 저장하지도 않는다. 이름, 동네, 검색어, 법안, 문항, 찬반 답, 주소 원문은 넣지 않는다. */
globalThis.DG_LOG = (() => {
  const screens = ['home','president','assembly','gov','leaders','neighborhood','district','speech','presSpeech','memberSpeech','govSpeech','leaderQuotes','bills','presBills','committees','partyVotes','presPledges','pledges','matching','favorites','report','compare','budget','council','economy','shops','brands','tax','dots','pledgeStats','areaStats','insight','localEconomy'];
  /* [구역 이름, 화면(* = 모든 화면), 선택자, 누름만 세면 1]. 위에 있는 것부터 맞춰 본다. 코드에 data-log를 단 구역은 이 표보다 먼저 본다 */
  const map = [
    ['chat','*','#dg-chat',1], ['menu_all','*','#iaMenu,.ia-menu-sheet',1], ['top_search','*','#iaAppSearch,.finder-sheet,header.top .searchbox',1],
    ['menu_main','*','nav.tabs',1], ['path','*','#iaPath,#uiBack,.web-detail-bar',1],
    ['home_search','home','.h-search'], ['home_area','home','.hm-local,#homeMine'], ['home_records','home','.hm-go'], ['home_star','home','.hm-star'],
    ['home_speech','home','.hm-say'], ['home_match','home','[data-nav="matching"]'], ['home_votes','home','.hm-vote'],
    ['ps_tabs','*','.ps-strip'], ['ps_actions','*','.ps-act'], ['ps_chart','*','.ps-summary .pg-viz'], ['ps_numbers','*','.ps-summary .pg-stat'],
    ['ps_trends','*','.person-trends'], ['ps_panel','*','.ps-panel:not(.ps-summary):not([hidden])'],
    ['pr_nav','*','.pr-nav'], ['pr_numbers','*','.pr-num'],
    ['dir_search','assembly,leaders,gov','.pg-hd .searchbox,.dir-mast .searchbox'], ['dir_records','assembly,leaders,gov','.rec-grid,.rec-shortcuts'],
    ['dir_filter','assembly,leaders','.ui-fchips,#hlseg'], ['dir_chart','assembly,leaders','.dir-panel'],
    ['dir_list','assembly,leaders,gov','#msList,#hlout,.gv-depts,.gv-heads'], ['dir_side','assembly','.pg-side'],
    ['sp_people','speech','.rec-switch'], ['bl_links','bills','.rec-shortcuts'], ['bl_search','bills','.bl-search'],
    ['pl_tool','pledges','.pltool,#plc'], ['pl_list','pledges','#pllist'], ['hq_tool','leaderQuotes','.hqbar'], ['hq_list','leaderQuotes','#hqout'],
    ['list_search','*','.pr-search'], ['list_chips','*','.pr-chips'], ['list_cards','*','.pr-cards'],
    ['qz_friend','matching','.mx-share-compare,.mx-friend-banner'], ['qz_share','matching','.mx-share'], ['qz_rank','matching','.mx-rank'],
    ['qz_more','matching','.mx-next,.mx-sticky-more'], ['qz_local','matching','[data-mx-local]'], ['qz_list','matching','.mxres2'],
    ['qz_chart','matching','.mx-overview'], ['qz_mine','matching','.mxmine'], ['qz_question','matching','.mxhero,.mxq,[data-pg="match"]'],
    ['map','district,tax','.geo-explorer'], ['pick_region','neighborhood','#pickBox'],
    ['stat_votes','partyVotes','#hdParty'], ['stat_dots','dots','#hdDots'], ['stat_pledges','pledgeStats','#hdPledge'], ['stat_gu','areaStats','#hdGu'],
    ['stat_seats','insight','#frontSeats'], ['stat_activity','insight','#frontActivity'], ['stat_cards','insight,economy','#insights'],
    ['eco_grade','economy,localEconomy','#gradeBox'], ['eco_sido','economy','#sidoBox'], ['eco_links','economy','.sidoacc'],
    ['bud_pick','budget','.fb-pick'], ['bud_items','budget','#fbBiz'], ['bud_ask','budget','#fbFoi'], ['bud_chart','budget','.pg-viz,.vzgrid'],
    ['cn_pick','council','#fcPick'], ['cn_chart','council','.fc-sec'], ['rp_tool','report','.fr-tool'], ['rp_list','report','.fr-sec'],
    ['shop_body','shops','#spotBody'], ['brand_list','brands','.rule-card'], ['cmp_pick','compare','.area-picker'],
    ['area_people','neighborhood','.mys,.my-people,.local-reps'],
    ['more','*','.ui-more'], ['sources','*','#pgSrc,.pg-src,.pr-src,.bl-src'], ['footer','*','#foot',1], ['sheet','*','.ui-sheet',1],
  ];
  /* data-log로 심은 구역 */
  const planted = ['sec_speech','sec_bills','sec_meetings','sec_pledges','sec_tasks','sec_assets','sec_mp','sec_none','bl_sum','bl_feed','bl_pos','bl_laws','bl_votes','bl_months','eng_tool','eng_list','eng_body','eng_sheet'];
  const parts = [...new Set([...map.map(x => x[0]), ...planted])];
  /* 노출은 재지 않고 누름만 세는 구역. eng_*는 안에 띄운 국회 기록 화면이라 보였는지 알 수 없다 */
  const clickOnly = [...map.filter(x => x[3]).map(x => x[0]), ...planted.filter(x => x.startsWith('eng_'))];
  const kinds = ['member','minister','leader','presrecord','bill','area','region','money','council','shop','brand','report'];
  const panels = ['committee','votes','bills','speech','assets','news','report','profile','schedule','pledges','quotes','budget','council','people','sources'];
  const method = ['native','copy','image'], round = 'number';
  /* 2026-12-14부터 Mixpanel에도 보내는 이벤트. 이름과 속성을 바꾸지 않는다 */
  const shared = {
    page_viewed:{}, screen_viewed:{screen:screens,tab:'word'}, nav_action:{action:['menu_open','menu_destination'],screen:screens},
    record_card_clicked:{kind:['speech','bills','pledges','president'],place:['home','asm','head']},
    quiz_started:{entry:['ad','share','organic']}, quiz_answered:{q_no:'number',round,kind:['decided','unsure']},
    quiz_round_completed:{round,decided_n:'number',tie_n:'number',top_same:'number'}, quiz_result_viewed:{round,final:'boolean'},
    quiz_more_clicked:{from_round:'number',placement:['inline','sticky']},
    share_clicked:{method,placement:['result','final'],round,sent_share_id:'share'},
    share_completed:{method,round,sent_share_id:'share'}, share_cancelled:{method,round},
    friend_compare_viewed:{both_n:'number',same_n:'number'}, result_member_clicked:{rank:'number'}, result_profile_switched:{rank:'number'}, result_local_rep_clicked:{},
    quiz_undo:{q_no:'number'}, quiz_reset:{q_no:'number'}, quiz_bill_opened:{}, chat_open:{}, chat_send:{},
  };
  /* 2026-12-28부터 데이터센터에만 쌓는 이벤트. at은 어디서 일어났나: 화면 이름, 사람이나 법안 하나를 연 화면이면 detail도 붙는다 */
  const at = {screen:screens, detail:kinds};
  const own = {
    detail_viewed:{kind:kinds}, panel_viewed:{kind:['member','leader','minister'],panel:panels},
    part_viewed:{...at,part:parts}, part_clicked:{...at,part:parts,to:['link','out','button','tab','fold','input','map']},
    search_opened:{place:['home','top','sheet']}, search_used:{place:['home','top','sheet'],found:'boolean'},
    search_picked:{place:['home','top','sheet'],group:['person','area','menu'],rank:'number'},
    area_step:{step:['gps_start','gps_ok','gps_fail','sido','sigungu','saved']},
    save_toggled:{what:['star','compare'],kind:['member','leader'],on:'boolean'},
    source_opened:{...at,to:['assembly','gov','election','wiki','video','press']},
    filter_used:{...at,kind:['chip','select','segment','text']},
    ui_used:{what:['theme','link_copy','print','more','info','file']},
    scroll_reached:{...at,pct:[25,50,75,100]}, screen_left:{...at,sec:'number'}, app_error:{kind:['script','promise']},
  };
  /* 데이터센터에는 퀴즈가 몇 단계였는지만 남긴다. 답의 종류, 문항 순서, 같은 답 수는 Mixpanel에만 예전처럼 간다 */
  const less = {quiz_answered:{round}, quiz_round_completed:{round}, friend_compare_viewed:{}, quiz_undo:{}, quiz_reset:{}};
  const events = {...shared, ...less, ...own};
  /* 광고 주소(utm)에서 받는 값. 여기 없고 데이터센터에 등록하지도 않은 값은 서버가 other로 바꿔 저장한다 */
  const codes = ['share','meta','google','naver','kakao','instagram','facebook','threads','x','youtube','linkedin','discord','disquiet','native','copy','image','cpc','paid','paid_social','social','email',
    'quiz_share','r1','r2','r3','2026q4_test','q1_imagine','q2_reveal','q3_actual'];
  const tags = {src:'tag',camp:'tag',cre:'tag',med:'tag',share_id:'share',has_friend:'boolean',ui:['app','web'],entry_screen:screens,
    ref:['direct','google','naver','daum','bing','ai','linkedin','instagram','facebook','threads','x','kakao','youtube','disquiet','discord','etc'],
    ret:['first','day','week','month','later']};
  const re = {word:/^[A-Za-z0-9_-]{1,20}$/, share:/^[A-Za-z0-9]{8}$/, tag:/^[A-Za-z0-9_-]{1,40}$/};
  const valid = (v, type) => Array.isArray(type) ? type.includes(v) : type==='number' ? Number.isSafeInteger(v) && v>=0 && v<1e6 :
    type==='boolean' ? typeof v==='boolean' : typeof v==='string' && re[type].test(v);
  const pick = (schema, values) => {
    const out = {};
    if (values && typeof values==='object') for (const [k,type] of Object.entries(schema)) if (Object.hasOwn(values,k) && valid(values[k],type)) out[k] = values[k];
    return out;
  };
  return Object.freeze({version:1, screens, map, planted, parts, clickOnly, events, codes, shared:Object.keys(shared), tags,
    old:(name, values) => Object.hasOwn(shared,name) ? pick(shared[name],values) : null,
    clean:(name, values) => Object.hasOwn(events,name) ? pick(events[name],values) : null, cleanTags:values => pick(tags,values)});
})();
