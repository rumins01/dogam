/* 정치인 도감 — 우리 동네 한 장 · 국회의원 화면 (local.js)
   시·군·구 ↔ 제22대 국회의원 지역구 연결표(local/index.json)와
   정치인 도감 지역구 의원 요약(local/reps.json)을 기존 세금·공약·상권 데이터와 한 화면에 엮는다.
   app.js의 공용 함수(esc, fmtWon, pct, partyTag, avatar, loadNation, GRADE_FILL, D, APP)를 쓴다. */
var LOCAL = null;
var ENGINE_URL = 'full/?embed=1';   /* 발언·법안·매칭·지역구 지도 엔진 (옛 도감 앱을 머리말 없이 이 페이지 안에 띄운다) */
var LOCAL_V = 17;
function loadLocal(){
  if (LOCAL) return Promise.resolve(LOCAL);
  function get(f){ return fetch('local/'+f+'?v='+LOCAL_V).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }); }
  return Promise.all([get('index.json'), get('reps.json')]).then(function(a){
    LOCAL = {index:a[0].index, reps:a[1].reps, meta:a[1].meta, heads:a[1].heads||{}, headsMeta:a[1].headsMeta||{}};
    return LOCAL;
  });
}

/* 2026-07-01 인천 행정체제 개편: 새 구 이름으로 찾는 사람을 옛 구(데이터 기준)로 안내한다 */
var INCHEON_NEW = {
  '제물포구': {old:['중구','동구'], note:'옛 중구 내륙과 옛 동구가 합쳐진 구예요. 영종도 쪽이 아닌 중구 동네라면 중구를, 옛 동구 동네라면 동구를 골라 주세요.'},
  '영종구':   {old:['중구'], note:'옛 중구의 영종도·용유도 지역이에요.'},
  '서해구':   {old:['서구'], note:'옛 서구의 경인아라뱃길 남쪽 지역이에요.'},
  '검단구':   {old:['서구'], note:'옛 서구의 경인아라뱃길 북쪽 지역이에요.'}
};
function incheonNote(b){
  if (!b || b.sido!=='인천') return '';
  var hit = Object.keys(INCHEON_NEW).filter(function(k){ return INCHEON_NEW[k].old.indexOf(b.name)>=0; });
  if (!hit.length) return '';
  return '<div class="rule-card" style="border-left:3px solid var(--warn); margin:0 0 16px; font-size:13.5px; line-height:1.6"><b>2026년 7월 1일 인천 행정구역 개편</b> · 이 지역은 지금 '+hit.map(esc).join('·')+'에 속해요. 세금·가게 숫자는 개편 전 '+esc(b.name)+' 기준이고, 국회의원 지역구는 2024년 선거 때 그대로예요.</div>';
}

function cdOfName(sido, name){
  return Object.keys(D.basic).filter(function(c){ return D.basic[c].sido===sido && D.basic[c].name===name; })[0];
}
function govKeyOf(sido){ return (sido==='광주'||sido==='전남') ? '전남광주' : sido; }
function nameOfCd(cd){
  if (cd==='#세종') return '세종시'; if (cd==='#제주') return '제주도';
  var b = D.basic[cd]; return b ? b.sido+' '+b.name : cd;
}
function wa(w){ var c=String(w).charCodeAt(String(w).length-1); return (c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28)?'과':'와'; }
/* 비동기로 늦게 도착한 화면이 이미 바뀐 주소 위에 그려지지 않게 */
function stillOn(re){ var h = location.hash||''; try{ h = decodeURIComponent(h); }catch(e){} return re.test(h); }
function myHref(cd, dong){ return '#/my/'+encodeURIComponent(cd)+(dong?'/'+encodeURIComponent(dong):''); }

/* ---------- 검색: 동 이름과 새 구 이름까지 ---------- */
function localSearchItems(add){
  loadLocal().then(function(L){
    var items = [];
    Object.keys(L.index).forEach(function(cd){
      var base = nameOfCd(cd);
      items.push({t:base, s:'우리 동네 한 장', href:myHref(cd)});
      L.index[cd].forEach(function(d){
        d.dongs.forEach(function(dn){ items.push({t:base+' '+dn, s:'우리 동네 한 장', href:myHref(cd, dn)}); });
      });
    });
    Object.keys(INCHEON_NEW).forEach(function(k){
      INCHEON_NEW[k].old.forEach(function(o){ var cd = cdOfName('인천', o); if (cd) items.push({t:'인천 '+k+' (옛 '+o+')', s:'2026-07 개편 · 우리 동네 한 장', href:myHref(cd)}); });
    });
    loadMembers().then(function(M){
      add(items.concat(M.list.map(function(m){ return {t:m.name+' 의원', s:m.party+' · '+m.dist, href:memHref(m)}; })));
    }).catch(function(){ add(items); });
  }).catch(function(){});
}

/* ---------- 지역 고르기 ---------- */
function renderMyPick(){
  document.title = '우리 동네 한 장 · 정치인 도감';
  var h = '<div class="crumb"><a href="#">홈</a> › 우리 동네</div>';
  h += '<section class="hero" style="padding-top:12px">';
  h += '<h1>우리 동 이름만 넣으면<br>한 장으로 모아 드려요</h1>';
  h += '<p class="lead">내 국회의원은 누구고 무엇에 찬성했는지, 시·도지사는 무얼 약속했는지, 우리 구 살림과 동네 가게는 어떤지. 같은 구라도 동에 따라 국회의원이 달라서, 동 이름으로 찾는 게 가장 정확해요.</p>';
  h += '<div class="searchbox"><span class="ico"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5 18 18"/></svg></span><input id="mq" placeholder="동 이름이나 시·군·구 (예: 옥수동, 해룡면, 수원시)" autocomplete="off" aria-label="동네 검색"><div class="suggest" id="msg" hidden role="listbox" aria-live="polite" aria-label="검색 제안"></div></div>';
  h += '</section>';
  h += '<section><h2>시·도부터 고르기</h2><div class="chiprow" id="mySido">';
  var sidos = []; Object.keys(D.basic).forEach(function(c){ var s=D.basic[c].sido; if (sidos.indexOf(s)<0) sidos.push(s); });
  sidos.concat(['세종','제주']).forEach(function(s){ h += '<button class="chip sm" data-s="'+esc(s)+'">'+esc(s)+'</button>'; });
  h += '</div><div class="chiprow" id="myGu" style="margin-top:12px"></div></section>';
  APP.innerHTML = h;

  document.getElementById('mySido').addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    var s = b.dataset.s;
    [].forEach.call(this.children, function(x){ x.classList.toggle('on', x===b); });
    if (s==='세종'||s==='제주'){ location.hash = myHref('#'+s); return; }
    var gu = document.getElementById('myGu');
    gu.innerHTML = Object.keys(D.basic).filter(function(c){ return D.basic[c].sido===s; })
      .map(function(c){ return '<a class="chip sm" href="'+myHref(c)+'">'+esc(D.basic[c].name)+'</a>'; }).join('');
  });
  var q = document.getElementById('mq'), sg = document.getElementById('msg'), items = [];
  localSearchItems(function(more){ items = more; });
  q.addEventListener('input', function(){
    var v = q.value.trim().replace(/\s+/g,' ');
    if (!v){ sg.hidden = true; return; }
    var hit = items.filter(function(it){ return it.t.indexOf(v) >= 0; });
    hit.sort(function(a,b){ return (a.t.length-b.t.length); });
    hit = hit.slice(0, 12);
    sg.innerHTML = hit.map(function(it){ return '<a href="'+it.href+'"><span>'+esc(it.t)+'</span><span class="muted">'+esc(it.s)+'</span></a>'; }).join('') || '<a><span class="muted">결과가 없어요. 동 이름을 줄여서 넣어 보세요 (예: 행당1동 → 행당)</span></a>';
    sg.hidden = false;
  });
  document.addEventListener('click', function(e){ if (!sg.contains(e.target) && e.target!==q) sg.hidden = true; });
  setTimeout(function(){ try{ q.focus({preventScroll:true}); }catch(e){} }, 50);
}

/* ---------- 국회의원 카드 ---------- */
function repCard(r, d, L, big){
  var S = L.meta.stats || {};
  var h = '<div class="rule-card"'+(big?' style="border-top:2px solid var(--accent)"':'')+'>';
  if (r.vacant){
    h += '<h3>'+esc(r.dn)+'</h3><p class="muted" style="margin-top:6px">이 지역구는 지금 국회의원 자리가 비어 있어요.'+(r.why?' '+esc(r.why)+(r.src?' <a class="lk" href="'+esc(r.src)+'" target="_blank" rel="noopener">보도↗</a>':''):' 정치인 도감 데이터('+esc(L.meta.dogamGen)+' 기준)에 현직 의원이 없어요.')+'</p></div>';
    return h;
  }
  h += '<div style="display:flex; gap:14px; align-items:center">';
  h += r.ph ? '<img class="ava" src="local/'+esc(r.ph)+'" alt="'+esc(r.name)+' 의원 사진" width="'+(big?64:44)+'" height="'+(big?64:44)+'" loading="lazy" style="width:'+(big?64:44)+'px;height:'+(big?64:44)+'px">' : '';
  h += '<div><div style="font-size:'+(big?22:17)+'px; font-weight:800; letter-spacing:-.03em">'+esc(r.name)+' <span style="font-size:13px">'+partyTag(r.party)+'</span></div>';
  h += '<div class="muted" style="font-size:13px; margin-top:3px">'+esc(r.dist)+' · '+esc(r.reele)+(r.cmt?' · '+esc(r.cmt.split(',')[0]):'')+'</div></div></div>';
  if (d && d.with && d.with.length) h += '<div class="fine" style="margin-top:8px">이 지역구는 '+d.with.map(nameOfCd).map(esc).join(', ')+wa(nameOfCd(d.with[d.with.length-1]))+' 함께 국회의원 한 명을 뽑아요.</div>';
  if (!big){
    h += '<div class="muted" style="font-size:12.5px; margin-top:8px; line-height:1.6">'+(d? esc(d.dongs.slice(0,8).join(', '))+(d.dongs.length>8?' 외 '+(d.dongs.length-8)+'곳':''):'')+'</div></div>';
    return h;
  }
  h += '<div class="grid g3" style="margin-top:14px">';
  h += '<div class="stat"><b>'+pct(r.part)+'</b><span>본회의 표결 참여율 · '+S.n+'명 중 '+r.partRank+'위<br>전체 중앙값 '+pct(S.medPart)+'</span></div>';
  h += '<div class="stat"><b>'+(r.cdef==null?'—':pct(r.cdef))+'</b><span>쟁점 표결에서 같은 당 다수와 다르게 투표한 비율 · '+(r.cdefN||0)+'건 중 '+(r.cdefD||0)+'건<br>전체 중앙값 '+pct(S.medCdef)+'</span></div>';
  h += '<div class="stat"><b>'+(r.prop==null?'—':r.prop.toLocaleString()+'건')+'</b><span>대표발의 법안 · 그중 통과·반영 '+(r.pass||0)+'건<br>'+S.n+'명 중 '+r.propRank+'위 · 중앙값 '+S.medProp+'건</span></div>';
  h += '</div>';
  if (r.cv && r.cv.length){
    var RC = {'찬성':'var(--pos)','반대':'var(--neg)','기권':'var(--warn)','불참':'var(--ink3)'};
    h += '<h3 style="margin-top:16px">최근 의견이 갈린 표결</h3><div style="margin-top:4px">';
    r.cv.forEach(function(v){
      h += '<div style="display:flex; gap:10px; padding:8px 0; border-bottom:1px dashed var(--rule2); font-size:13.5px; line-height:1.5"><b style="color:'+(RC[v.r]||'var(--ink2)')+'; min-width:34px">'+esc(v.r)+'</b><span style="flex:1"><a class="lk" href="'+esc(v.link)+'" target="_blank" rel="noopener">'+esc(v.name)+'</a> <span class="muted tn" style="white-space:nowrap">'+esc(v.dt)+' · 찬성 '+v.y+' · 반대 '+v.n+'</span></span></div>';
    });
    h += '</div>';
  }
  if (r.bills && r.bills.length){
    h += '<h3 style="margin-top:16px">최근 대표발의</h3><div style="margin-top:4px">';
    r.bills.forEach(function(b){ h += '<div style="padding:7px 0; border-bottom:1px dashed var(--rule2); font-size:13.5px"><a class="lk" href="'+esc(b.link)+'" target="_blank" rel="noopener">'+esc(b.name)+'</a> <span class="muted tn">'+esc(b.dt)+'</span></div>'; });
    h += '</div>';
  }
  h += '<div style="margin-top:14px; display:flex; gap:8px; flex-wrap:wrap"><a class="chip sm on2" href="'+memHref(r)+'">'+esc(r.name)+' 의원 기록 보기 →</a><a class="chip sm" href="'+memHref(r)+'/'+encodeURIComponent('발언')+'">국정감사·언론 발언</a></div>';
  h += '<p class="fine">표결 참여율은 본회의 출석률이 아니에요(국회가 출석률을 공개하지 않아요). 쟁점 표결은 반대가 10표 이상 나온 기명표결만 셌어요. 정치인 도감 '+esc(L.meta.dogamGen)+' 데이터 기준.</p>';
  h += '</div>';
  return h;
}

/* ---------- 내 동네 한 장 ---------- */
function renderMy(cd, dong){
  if (!cd){ renderHome(); return; }
  APP.innerHTML = '<div class="skel">우리 동네 한 장을 만드는 중이에요…</div>';
  loadLocal().then(function(L){ drawMy(L, cd, dong||null); })
    .catch(function(){ APP.innerHTML = '<div class="skel">국회의원 데이터를 불러오지 못했어요. 로컬 서버나 호스팅 환경에서 열어 주세요.</div>'; });
}

function drawMy(L, cd, dong){
  if (!stillOn(/^#\/my\//)) return;
  var ds = L.index[cd];
  if (!ds){ APP.innerHTML = '<div class="skel">해당 지역을 찾지 못했어요. <a class="lk" href="#/my">다시 고르기</a></div>'; return; }
  var special = cd.charAt(0)==='#';
  var b = special ? null : D.basic[cd];
  var sido = special ? cd.slice(1) : b.sido;
  var place = nameOfCd(cd);
  var pick = null;
  if (ds.length===1) pick = ds[0];
  else if (dong) pick = ds.filter(function(d){ return d.dongs.indexOf(dong)>=0; })[0] || null;
  document.title = place+(dong?' '+dong:'')+' · 정치인 도감';
  if (pick){ try{ localStorage.setItem('dg_my_sg', pick.sg); }catch(e){} }

  var h = '<div class="crumb"><a href="#">홈</a> › <a href="#/my">우리 동네</a> › '+esc(place)+(dong&&pick?' › '+esc(dong):'')+'</div>';
  h += '<section style="margin-top:8px"><h1>'+esc(place)+(dong&&pick?' '+esc(dong):'')+', 한 장으로</h1>';
  h += '<p class="muted">국회의원, 시·도지사, 우리 '+(special?'시·도':'시·군·구')+' 살림, 동네 가게를 한 화면에 모았어요. 숫자는 모두 공공데이터 원자료에서 계산했어요.</p></section>';
  h += incheonNote(b);

  /* 내 대표들: 누가 무엇을 맡나 */
  var gov0 = (D.govs||[]).filter(function(g){ return g.key===govKeyOf(sido); })[0];
  var heads = L.heads[cd] || [];
  var repTxt;
  if (pick){ var rp = L.reps[pick.sg]; repTxt = rp.vacant ? '지금 공석' : '<b>'+esc(rp.name)+'</b> <span class="muted">'+esc(rp.party)+'</span>'; }
  else repTxt = '<a class="lk" href="#myDong" style="color:var(--accent)">동을 고르면 정해져요 ('+ds.length+'명 중)</a>';
  var cols = [
    ['국회의원', repTxt, '법을 만들고 나라 예산(국비)을 심사해요.'],
    ['시·도지사', gov0 ? '<b>'+esc(gov0.name)+'</b> <span class="muted">'+esc(gov0.party)+'</span>' : '—', '광역 교통·광역 개발과 시·도 예산을 맡아요.']
  ];
  if (!special) cols.push([heads.length ? heads[0].title : '시장·군수·구청장',
    heads.length ? heads.map(function(x){ return '<b>'+esc(x.name)+'</b> <span class="muted">'+esc(x.party)+(heads.length>1||x.note?' · '+esc(x.area)+(x.note?'('+esc(x.note)+')':''):'')+'</span>'; }).join('<br>') : '—',
    '인허가, 주차·보도, 청소, 복지 창구처럼 생활 행정과 우리 '+esc(b.name.slice(-1))+' 살림을 맡아요.']);
  else cols.push(['시·도 살림', '<span class="muted">세종·제주는 기초단체가 없어요</span>', '시·도가 생활 행정까지 함께 맡아요.']);
  h += '<div class="grid g3" style="margin-bottom:28px">';
  cols.forEach(function(x){ h += '<div class="rule-card" style="padding:13px 15px"><div class="muted" style="font-size:12px; font-weight:700">'+esc(x[0])+'</div><div style="font-size:16px; margin-top:4px; line-height:1.5">'+x[1]+'</div><div class="muted" style="font-size:12.5px; line-height:1.55; margin-top:6px">'+x[2]+'</div></div>'; });
  h += '</div>';

  /* 1. 국회의원 */
  h += '<section><h2><span class="emo">🏛️</span>우리 국회의원 <small>제22대 · 2024년 4월 선거 지역구</small></h2>';
  if (pick){
    h += repCard(L.reps[pick.sg], pick, L, true);
    if (ds.length>1) h += '<p class="fine">'+esc(place)+'에는 국회의원이 '+ds.length+'명 있어요. <a class="lk" href="'+myHref(cd)+'">다른 동 고르기</a></p>';
  } else {
    h += '<div class="rule-card" style="border-left:3px solid var(--accent); margin-bottom:14px"><b>'+esc(place)+'는 국회의원이 '+ds.length+'명이에요.</b> 사는 동을 고르면 한 명으로 좁혀 드려요.'+(dong?' <span class="muted">("'+esc(dong)+'"은 이 지역 동 목록에 없어요.)</span>':'')+'</div>';
    var all = []; ds.forEach(function(d){ d.dongs.forEach(function(n){ all.push(n); }); });
    all.sort(function(a,c){ return a.localeCompare(c,'ko'); });
    h += '<div class="chiprow" id="myDong" style="margin-bottom:16px">'+all.map(function(n){ return '<a class="chip sm" href="'+myHref(cd,n)+'">'+esc(n)+'</a>'; }).join('')+'</div>';
    h += '<div class="grid g2">'+ds.map(function(d){ return repCard(L.reps[d.sg], d, L, false); }).join('')+'</div>';
  }
  h += '</section>';

  /* 2. 시·도지사 */
  var gov = (D.govs||[]).filter(function(g){ return g.key===govKeyOf(sido); })[0];
  if (gov){
    h += '<section><h2><span class="emo">🗺️</span>우리 시·도지사 <small>제9회 지방선거(2026-06-03) 당선 · 민선 9기</small></h2>';
    h += '<div class="rule-card"><div style="display:flex; gap:14px; align-items:center">'+avatar(gov, 56)+'<div><div style="font-size:19px; font-weight:800">'+esc(gov.name)+' <span style="font-size:13px">'+partyTag(gov.party)+'</span></div><div class="muted" style="font-size:13px; margin-top:3px">'+esc(gov.region)+(gov.vote?' · 득표율 '+gov.vote+'%':'')+(gov.note?' · '+esc(gov.note):'')+'</div></div></div>';
    var ps = (gov.pledges||[]).slice().sort(function(a,c){ return (c.top?1:0)-(a.top?1:0); }).slice(0,3);
    if (ps.length){
      h += '<h3 style="margin-top:14px">선거 때 약속한 것 <span class="muted" style="font-weight:400; font-size:12.5px">이행 여부가 아니라 당선 당시 공약이에요</span></h3>';
      ps.forEach(function(p){ h += '<div style="padding:8px 0; border-bottom:1px dashed var(--rule2); font-size:13.5px; line-height:1.55">'+(p.top&&!/^1호/.test(p.text)?'<span class="tag" style="border-color:var(--accent); color:var(--accent); margin-right:6px">1호</span>':'')+esc(p.text)+(p.src?' <a href="'+esc(p.src)+'" target="_blank" rel="noopener" class="muted" style="font-size:11.5px; white-space:nowrap">출처↗</a>':'')+'</div>'; });
    }
    h += '<div style="margin-top:12px"><a class="chip sm" href="#/sido/'+esc(gov.key)+'">공약 '+(gov.pledges||[]).length+'건 전체와 시·도 살림 보기 →</a></div></div>';
    h += '</section>';
  }

  /* 3. 우리 구 살림 */
  if (b){
    var rep = b.report || {};
    h += '<section><h2><span class="emo">💰</span>우리 '+esc(b.name)+' 살림 <small>세금 성적표 · 같은 유형끼리 비교</small></h2><div class="grid g4">';
    h += '<div class="stat"><b style="color:'+(GRADE_FILL[rep.grade]||'var(--ink)')+'">'+(rep.grade||'—')+'등급</b><span>세금 성적표 · 같은 '+esc(rep.peerType||'')+' '+(rep.peerN||'')+'곳 중 백분위 평균 '+(rep.score!=null?rep.score:'—')+'</span></div>';
    h += '<div class="stat"><b>'+pct(b.jarip25)+'</b><span>재정자립도(2025) · 살림 중 스스로 버는 몫</span></div>';
    h += '<div class="stat"><b>'+(rep.chRatio!=null?pct(rep.chRatio,2):'—')+'</b><span>지방세 체납 비율(2024 결산) · 낮을수록 좋아요</span></div>';
    h += '<div class="stat"><b>'+(b.pc26?fmtManFromChun(b.pc26.pc):'—')+'</b><span>주민 1명당 지방세(2026 예산) · 전체 지방세를 인구로 나눈 값이라 내가 낸 세금과 달라요</span></div>';
    h += '</div>';
    var w = b.wallet||{};
    if (w.festa || (w.giwan && w.giwan.chief)){
      h += '<p class="muted" style="margin-top:12px; font-size:13.5px">2026년 예산 편성액: '+(w.giwan&&w.giwan.chief?'단체장 업무추진비 '+fmtWon(w.giwan.chief):'')+(w.giwan&&w.giwan.chief&&w.festa?' · ':'')+(w.festa?'행사·축제 경비 '+fmtWon(w.festa.amt)+'(세출의 '+pct(w.festa.rt,2)+')':'')+'. 실제 지출액이 아니라 편성 계획이에요.</p>';
    }
    h += '<div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap"><a class="chip sm" href="#/gu/'+cd+'">세금 이야기 전체 보기 →</a></div>';
    heads.forEach(function(x){
      h += '<div class="rule-card" style="margin-top:14px"><h3>'+esc(x.area)+' '+esc(x.title)+' '+esc(x.name)+' <span style="font-size:13px">'+partyTag(x.party)+'</span>'+(x.note?' <span class="muted" style="font-weight:400; font-size:12.5px">'+esc(x.note)+'</span>':'')+'</h3>';
      if (x.pledges && x.pledges.length){
        h += '<div class="muted" style="font-size:12.5px; margin:4px 0 2px">선거 때 낸 5대 공약 · 이행 여부가 아니라 당선 당시 약속이에요</div>';
        x.pledges.forEach(function(p){ h += '<div style="padding:7px 0; border-bottom:1px dashed var(--rule2); font-size:13.5px; line-height:1.55"><b class="tn" style="color:var(--accent); margin-right:8px">'+p.r+'</b>'+esc(p.t)+'</div>'; });
        if (x.psrc) h += '<div class="fine"><a class="lk" href="'+esc(x.psrc)+'" target="_blank" rel="noopener">선관위 정책·공약마당 원문↗</a></div>';
      } else if (x.pstatus==='none'){
        h += '<p class="muted" style="font-size:13px; margin-top:6px">무투표로 당선돼 선관위에 공약을 내지 않았어요.</p>';
      }
      h += '</div>';
    });
    if (heads.length) h += '<p class="fine">제9회 지방선거 당선인 기준(<a class="lk" href="'+esc(L.headsMeta.u)+'" target="_blank" rel="noopener">선관위 당선인명부</a>).</p>';
    h += '</section>';
  }

  /* 4. 동네 가게 */
  h += '<div id="myBiz"></div>';

  /* 기준과 출처 */
  h += '<section><details class="metric"><summary>이 한 장은 어떤 기준으로 만들었나요?</summary><div class="body">';
  h += '국회의원 지역구는 '+esc(L.meta.basis)+' 기준이에요. 행정동 경계 안쪽 점이 어느 지역구에 들어가는지로 동마다 국회의원을 정했고, 선관위 구역표의 예시(성동구 행당1동은 중구성동갑, 옥수동은 중구성동을, 순천 해룡면은 순천광양곡성구례을)와 맞는지 확인했어요.';
  h += ' 2026년 7월 1일 공직선거법 별표 1(국회의원 선거구 구역표) 개정과 인천·전남광주 행정구역 개편이 있었지만, 지금 국회의원은 2024년 선거구로 뽑혔기 때문에 그 기준을 써요.';
  h += '<br><br>출처: '+L.meta.sources.map(function(s){ return '<a class="lk" href="'+esc(s.u)+'" target="_blank" rel="noopener">'+esc(s.t)+'</a> ('+esc(s.s)+')'; }).join(' · ')+' · 의원 기록은 국회 열린국회정보와 국회공보에서 모은 정치인 도감 데이터예요.</div></details></section>';

  h += '<section><div style="display:flex; gap:10px; flex-wrap:wrap"><button class="footnote-btn" id="myCopy" style="border:1.5px solid var(--accent); padding:9px 16px; border-radius:4px; font-size:13.5px; font-weight:600">이 한 장 링크 복사</button><span id="myMsg" class="muted" style="align-self:center"></span></div></section>';
  APP.innerHTML = h;

  var cp = document.getElementById('myCopy');
  if (cp) cp.addEventListener('click', function(){
    var url = 'https://rumins01.github.io/dogam/r/'+(cd==='#세종'?'sejong':cd==='#제주'?'jeju':cd)+'/';
    var ok = function(){ document.getElementById('myMsg').textContent = '링크를 복사했어요'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function(){ prompt('이 주소를 복사해 주세요', url); });
    else prompt('이 주소를 복사해 주세요', url);
  });

  var bizKey = special ? null : b.sido+'|'+b.name;
  if (bizKey) loadNation().then(function(N){
    var box = document.getElementById('myBiz'); if (!box) return;
    var u = N.units[bizKey]; if (!u) return;
    var c = (u.cats||{})['일반음식점'], k = (u.cats||{})['카페·휴게음식점'];
    function row(nm, x){
      if (!x) return '';
      var o = (x.ob||{})['2025']||0, cl = (x.cb||{})['2025']||0, net = o-cl;
      return '<div class="stat"><b class="'+(net>=0?'pos':'neg')+'">'+(net>0?'+':'')+net.toLocaleString()+'곳</b><span>'+esc(nm)+' 2025년 순증감 · 새로 연 곳 '+o.toLocaleString()+' · 문 닫은 곳 '+cl.toLocaleString()+'<br>지금 영업 중 '+(x.open||0).toLocaleString()+'곳</span></div>';
    }
    var hh = '<section><h2><span class="emo">🏪</span>우리 동네 가게 <small>인허가 개업·폐업 신고 · 기준 '+esc(N.asOf||'')+'</small></h2><div class="grid g3">';
    hh += row('음식점', c) + row('카페', k);
    if (u.surv && u.surv.s && u.surv.s.length>5) hh += '<div class="stat"><b>'+u.surv.s[3].toFixed(0)+'% → '+u.surv.s[5].toFixed(0)+'%</b><span>2019~2020년에 문 연 음식점·카페 중 3년 뒤, 5년 뒤에도 영업 중인 비율 · '+u.surv.n.toLocaleString()+'곳 추적</span></div>';
    hh += '</div><div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap"><a class="chip sm" href="#/gu/'+cd+'">업종별 흥망사 보기 →</a><a class="chip sm" href="#/spot/'+cd+'">그 자리, 뭐가 있었지? →</a></div>';
    hh += '<p class="fine">개업·폐업 신고 기록으로 센 숫자예요. 공실, 매출, 임대료를 뜻하지 않고, 사장님이 바뀌어도 인허가가 이어지면 같은 가게로 세요.</p></section>';
    box.innerHTML = hh;
  }).catch(function(){});
}

/* ---------- 시·군·구 화면에 붙이는 국회의원 줄 ---------- */
function fillGuReps(cd){
  var box = document.getElementById('guReps'); if (!box) return;
  loadLocal().then(function(L){
    var ds = L.index[cd]; if (!ds || !box.isConnected) return;
    var names = ds.map(function(d){ var r = L.reps[d.sg]; return r.vacant ? esc(r.dn)+' (공석)' : '<b>'+esc(r.name)+'</b> <span class="muted">'+esc(r.party)+'</span>'; });
    box.innerHTML = '<a class="rule-card" href="'+myHref(cd)+'" style="display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin:0 0 24px; font-size:14px"><span class="emo">🏛️</span><span>이 지역 국회의원 '+ds.length+'명: '+names.join(', ')+'</span><span class="lk" style="margin-left:auto; color:var(--accent); font-weight:700">우리 동네 한 장으로 보기 →</span></a>';
  }).catch(function(){});
}


/* ---------- 국회의원 (도감 데이터에서 뽑은 의원별 작은 파일) ---------- */
var MEMBERS = null, MEMBER_CACHE = {};
function loadMembers(){
  if (MEMBERS) return Promise.resolve(MEMBERS);
  return fetch('local/members.json?v='+LOCAL_V).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){ MEMBERS=j; return j; });
}
function memHref(m){ return '#/의원/'+encodeURIComponent(m.name); }
function loadMember(cd){
  if (MEMBER_CACHE[cd]) return Promise.resolve(MEMBER_CACHE[cd]);
  return fetch('local/m/'+encodeURIComponent(cd)+'.json?v='+LOCAL_V).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){ MEMBER_CACHE[cd]=j; return j; });
}
function photoImg(ph, name, sz){
  return ph ? '<img class="ava" src="local/'+esc(ph)+'" alt="'+esc(name)+' 의원 사진" width="'+sz+'" height="'+sz+'" loading="lazy" style="width:'+sz+'px;height:'+sz+'px;border-radius:4px">' : '<span class="ava noimg" style="width:'+sz+'px;height:'+sz+'px;border-radius:4px">'+esc(name.charAt(0))+'</span>';
}

var PCL = {'더불어민주당':'#152484','국민의힘':'#E61E2B','조국혁신당':'#0073CF','개혁신당':'#FF7210','진보당':'#D6001C','기본소득당':'#00D2C3','사회민주당':'#F58400','무소속':'#8b8d93'};
var PCD = {'더불어민주당':'#5B79E8','국민의힘':'#FF6470','조국혁신당':'#4DA6FF','개혁신당':'#FF9A4D','진보당':'#FF5C6E','기본소득당':'#2FE3D6','사회민주당':'#FFA83D','무소속':'#A8ADB8'};
function isDark(){ var t=document.documentElement.getAttribute('data-theme'); return t ? t==='dark' : (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); }
function pcol(p){ return (isDark()?PCD[p]:PCL[p]) || (isDark()?'#A8ADB8':'#8b8d93'); }
var MSORT = [
  ['name','가나다순', function(a,b){ return a.name.localeCompare(b.name,'ko'); }],
  ['part','표결 참여 높은 순', function(a,b){ return (b.part||0)-(a.part||0); }],
  ['part_a','표결 참여 낮은 순', function(a,b){ return (a.tot?(a.part||0):999)-(b.tot?(b.part||0):999); }],
  ['prop','대표발의 많은 순', function(a,b){ return b.pn-a.pn; }],
  ['cdef','당론 이탈 높은 순', function(a,b){ return (b.cdef||0)-(a.cdef||0); }],
  ['asset','재산 많은 순', function(a,b){ return (b.at||-1e15)-(a.at||-1e15); }],
  ['again','1년 새 재산 증가 순', function(a,b){ return ((b.at!=null?b.at-b.ap:-1e15))-((a.at!=null?a.at-a.ap:-1e15)); }]
];
function mcard(m, sortKey){
  var h = '<a class="mcard" href="'+memHref(m)+'" style="--pc:'+pcol(m.party)+'" aria-label="'+esc(m.name)+' · '+esc(m.party)+' · '+esc(m.dist)+' 상세 보기">';
  h += '<div class="mhd">'+(m.ph?'<span class="mph"><img src="local/'+esc(m.ph)+'" alt="" loading="lazy" width="44" height="56"></span>':'<span class="mph nb">'+esc(m.name.charAt(0))+'</span>');
  h += '<div class="mtx"><div class="mnm">'+esc(m.name)+'</div><div class="mpt">'+esc(m.party)+'</div><div class="mdg">'+esc(m.prop?m.party+' 비례대표':m.dist)+'</div></div></div>';
  if (m.tot){
    var cast = m.tot-m.absent, sum = Math.max(1, m.yes+m.no+m.abs);
    h += '<div class="macard"><div class="marow"><span class="mal">표결 참여</span><b>'+(m.part!=null?m.part:'–')+'%</b><em>'+cast.toLocaleString()+'/'+m.tot.toLocaleString()+'</em>'+(m.partRank?'<span class="mark">'+m.partRank+'<i>위</i></span>':'')+'</div>';
    h += '<div class="mmix"><i class="vy" style="width:'+(m.yes/sum*100).toFixed(1)+'%"></i><i class="vn" style="width:'+(m.no/sum*100).toFixed(1)+'%"></i><i class="va" style="width:'+(m.abs/sum*100).toFixed(1)+'%"></i></div>';
    h += '<div class="mleg"><span><i class="vy"></i>찬성 '+Math.round(m.yes/sum*100)+'%</span><span><i class="vn"></i>반대 '+Math.round(m.no/sum*100)+'%</span><span><i class="va"></i>기권 '+Math.round(m.abs/sum*100)+'%</span></div></div>';
  } else h += '<div class="macard none">표결 · 이제 막 등원했어요</div>';
  if (m.at!=null){ var d=m.at-m.ap;
    h += '<div class="macard"><div class="marow"><span class="mal">재산</span><b>'+fmtWon(m.at*1000)+'</b><em class="'+(d>=0?'pos':'neg')+'">'+(d>=0?'+':'')+fmtWon(d*1000)+'</em></div></div>'; }
  var badge = {prop:['대표발의', m.pn+'건'], cdef:['당론 이탈', (m.cdef!=null?m.cdef:0)+'%']}[sortKey];
  if (badge) h += '<div class="msb"><span>'+badge[0]+'</span><b>'+esc(badge[1])+'</b></div>';
  h += '</a>';
  return h;
}
function renderMembers(isHome){
  document.title = isHome ? '정치인 도감 · 국회부터 우리 동네까지' : '국회의원 299명 · 정치인 도감';
  APP.innerHTML = '<div class="skel">국회의원 카드를 불러오는 중이에요…</div>';
  loadMembers().then(function(M){
    if (!stillOn(/^(#\/?)?$|^#\/의원(\?|$)/)) return;
    var parties = {}; M.list.forEach(function(m){ parties[m.party]=(parties[m.party]||0)+1; });
    var plist = Object.keys(parties).sort(function(a,b){ return parties[b]-parties[a]; });
    var h = '<section class="mhero"><h1>제22대 국회의원 '+M.list.length+'명</h1>';
    h += '<p class="muted">표결·발의·발언·재산을 국회 공공데이터로 정리했어요. 동 이름을 넣으면 우리 동네 국회의원과 구청장, 세금, 가게까지 한 장으로 이어져요. 기준 '+esc(M.meta.gen||'')+'.</p>';
    h += '<div class="searchbox" style="margin-top:14px"><span class="ico"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5 18 18"/></svg></span><input id="mf" placeholder="의원 이름·정당·지역구, 또는 우리 동 이름 (예: 박성준, 옥수동)" autocomplete="off" aria-label="의원·동네 찾기"><div class="suggest" id="msg2" hidden role="listbox"></div></div></section>';
    h += '<div class="mctl"><div class="chiprow" id="mp"><button class="chip sm on" data-p="">전체 '+M.list.length+'</button>'+plist.map(function(p){ return '<button class="chip sm" data-p="'+esc(p)+'"><i class="psw" style="background:'+pcol(p)+'"></i>'+esc(p)+' '+parties[p]+'</button>'; }).join('')+'</div>';
    h += '<select id="ms" class="search" aria-label="정렬" style="max-width:220px; padding:8px 12px; font-size:14px">'+MSORT.map(function(x){ return '<option value="'+x[0]+'">'+esc(x[1])+'</option>'; }).join('')+'</select><span class="muted tn" id="mcnt"></span></div>';
    h += '<div id="ml" class="mgrid"></div>';
    APP.innerHTML = h;
    var q = document.getElementById('mf'), sg = document.getElementById('msg2'), party = '', items = [];
    localSearchItems(function(more){ items = more.filter(function(it){ return !/ 의원$/.test(it.t); }); });
    function draw(){
      var v = q.value.trim(), sk = document.getElementById('ms').value;
      var rows = M.list.filter(function(m){ return (!party||m.party===party) && (!v || (m.name+' '+m.party+' '+m.dist+(m.prop?' 비례대표':'')).indexOf(v)>=0); });
      rows.sort((MSORT.filter(function(x){ return x[0]===sk; })[0]||MSORT[0])[2]);
      document.getElementById('ml').innerHTML = rows.map(function(m){ return mcard(m, sk); }).join('') || '<p class="muted">찾는 의원이 없어요.</p>';
      document.getElementById('mcnt').textContent = rows.length+'명';
      /* 의원 이름에 안 맞으면 동네 후보를 보여 준다 */
      var near = v ? items.filter(function(it){ return it.t.indexOf(v)>=0; }).sort(function(a,b){ return a.t.length-b.t.length; }).slice(0,6) : [];
      sg.innerHTML = near.map(function(it){ return '<a href="'+it.href+'"><span>'+esc(it.t)+'</span><span class="muted">'+esc(it.s)+'</span></a>'; }).join('');
      sg.hidden = !near.length;
    }
    q.addEventListener('input', draw);
    document.getElementById('ms').addEventListener('change', draw);
    document.getElementById('mp').addEventListener('click', function(e){
      var b2 = e.target.closest('button'); if (!b2) return;
      party = b2.dataset.p; [].forEach.call(this.children, function(x){ x.classList.toggle('on', x===b2); }); draw();
    });
    document.addEventListener('click', function(e){ if (!sg.contains(e.target) && e.target!==q) sg.hidden = true; });
    draw();
  }).catch(function(){ APP.innerHTML = '<div class="skel">국회의원 명단을 불러오지 못했어요.</div>'; });
}

function renderMember(key, tab){
  APP.innerHTML = '<div class="skel">의원 기록을 불러오는 중이에요…</div>';
  loadMembers().then(function(M){
    var hits = M.list.filter(function(m){ return m.cd===key; });
    if (!hits.length) hits = M.list.filter(function(m){ return m.name===key; });
    if (!hits.length){ APP.innerHTML = '<div class="skel">"'+esc(key)+'" 의원을 찾지 못했어요. <a class="lk" href="#/의원">명단에서 찾기</a></div>'; return; }
    if (hits.length>1){
      APP.innerHTML = '<div class="crumb"><a href="#">홈</a> › <a href="#/의원">국회의원</a> › '+esc(key)+'</div><section><h1>'+esc(key)+' 의원은 '+hits.length+'명이에요</h1><div class="grid g2" style="margin-top:12px">'+hits.map(function(m){ return '<a class="rule-card" href="#/의원/'+encodeURIComponent(m.cd)+'" style="display:flex; gap:12px; align-items:center">'+photoImg(m.ph,m.name,44)+'<span><b>'+esc(m.name)+'</b> <span class="muted">'+esc(m.party)+'</span><br><span class="muted">'+esc(m.dist)+'</span></span></a>'; }).join('')+'</div></section>';
      return;
    }
    return Promise.all([loadMember(hits[0].cd), loadLocal().catch(function(){ return null; })]).then(function(a){ drawMember(a[0], M, a[1], tab); });
  }).catch(function(){ APP.innerHTML = '<div class="skel">의원 기록을 불러오지 못했어요.</div>'; });
}

function drawMember(x, M, L, tab){
  if (!stillOn(/^#\/의원\//)) return;
  var S = M.meta.stats || {};
  document.title = x.name+' 의원 · 정치인 도감';
  var base = memHref(x);
  var TABS = [['','국회 활동'],['발언','발언 '+(x.quoteN||0)],['뉴스','뉴스'],['재산','재산'],['일정','일정']];
  if (!TABS.some(function(t){ return t[0]===tab; })) tab = '';
  var h = '<div class="crumb"><a href="#">홈</a> › <a href="#/의원">국회의원</a> › '+esc(x.name)+'</div>';
  h += '<section style="margin-top:8px"><div style="display:flex; gap:18px; align-items:center; flex-wrap:wrap">'+photoImg(x.ph, x.name, 84);
  h += '<div><h1 style="font-size:clamp(28px,4vw,40px)">'+esc(x.name)+' <span style="font-size:15px; vertical-align:middle">'+partyTag(x.party)+'</span></h1>';
  h += '<p class="muted" style="margin-top:6px">'+esc(x.dist)+' · '+esc(x.reele||'')+(x.cmt?' · '+esc(x.cmt):'')+'</p></div></div>';
  if (x.cds && x.cds.length){
    h += '<div class="chiprow" style="margin-top:14px"><span class="muted" style="font-size:13px; align-self:center">이 의원의 지역구 동네</span>'+x.cds.map(function(cd){ return '<a class="chip sm" href="'+myHref(cd)+'">'+esc(nameOfCd(cd))+' 한 장 →</a>'; }).join('')+'</div>';
  }
  h += '</section>';
  h += '<nav class="mtabs" aria-label="의원 기록">'+TABS.map(function(t){ return '<a href="'+base+(t[0]?'/'+encodeURIComponent(t[0]):'')+'"'+(t[0]===tab?' class="on" aria-current="page"':'')+'>'+esc(t[1])+'</a>'; }).join('')+'</nav>';
  if (tab){ h += memberTab(x, tab, M); APP.innerHTML = h; return; }

  var V = x.vote||{}, C = x.cvote||{}, CD = x.cdefect||{}, P = x.prop||{};
  h += '<section><h2>국회에서 한 일 <small>정치인 도감 '+esc(M.meta.gen||'')+' 기준</small></h2><div class="grid g3">';
  h += '<div class="stat"><b>'+pct(V.part)+'</b><span>본회의 표결 참여율 · '+S.n+'명 중 '+x.partRank+'위 · 중앙값 '+pct(S.medPart)+'<br>기명표결 '+(V.tot||0).toLocaleString()+'건 중 불참 '+(V.absent||0).toLocaleString()+'건</span></div>';
  h += '<div class="stat"><b>'+(CD.rate==null?'—':pct(CD.rate))+'</b><span>쟁점 표결에서 같은 당 다수와 다르게 투표한 비율 · '+(CD.n||0)+'건 중 '+(CD.d||0)+'건 · 중앙값 '+pct(S.medCdef)+'</span></div>';
  h += '<div class="stat"><b>'+(P.n==null?'—':P.n.toLocaleString()+'건')+'</b><span>대표발의 법안 · 통과·반영 '+(P.pass||0)+'건('+pct(P.rate)+') · '+S.n+'명 중 '+x.propRank+'위 · 중앙값 '+S.medProp+'건</span></div>';
  h += '</div>';
  /* 표결 성향 막대: 색만으로 구분하지 않도록 기호 병기 */
  function bar(items){
    var tot = items.reduce(function(a,b){ return a+(b[1]||0); },0)||1;
    return '<div style="display:flex; height:10px; border-radius:2px; overflow:hidden; border:1px solid var(--rule); margin:8px 0 6px">'+items.map(function(it){ return '<i style="display:block; width:'+((it[1]||0)/tot*100).toFixed(2)+'%; background:'+it[2]+'"></i>'; }).join('')+'</div><div class="muted tn" style="font-size:12.5px; display:flex; gap:12px; flex-wrap:wrap">'+items.map(function(it){ return '<span>'+it[3]+' '+esc(it[0])+' '+(it[1]||0).toLocaleString()+'</span>'; }).join('')+'</div>';
  }
  h += '<div class="grid g2" style="margin-top:14px">';
  h += '<div class="rule-card"><h3>본회의 표결 전체</h3>'+bar([['찬성',V.yes,'var(--pos)','✓'],['반대',V.no,'var(--neg)','✕'],['기권',V.abs,'var(--warn)','−'],['불참',V.absent,'var(--rule)','·']])+'</div>';
  var ctot=(C.y||0)+(C.n||0)+(C.a||0)+(C.x||0);
  h += '<div class="rule-card"><h3>의견이 갈린 쟁점 표결 '+ctot+'건</h3>'+bar([['찬성',C.y,'var(--pos)','✓'],['반대',C.n,'var(--neg)','✕'],['기권',C.a,'var(--warn)','−'],['불참',C.x,'var(--rule)','·']])+'<div class="fine">반대가 10표 이상 나온 기명표결만 셌어요.</div></div>';
  h += '</div>';
  var res = x.propRes||{}, rk = Object.keys(res).sort(function(a,b){ return res[b]-res[a]; });
  if (rk.length) h += '<p class="muted" style="margin-top:12px; font-size:13.5px">대표발의 '+(P.n||0)+'건의 처리 결과: '+rk.map(function(k){ return esc(k)+' '+res[k]+'건'; }).join(' · ')+'</p>';
  h += '</section>';

  if (x.votes && x.votes.length){
    var MK = {'찬성':['✓','var(--pos)'],'반대':['✕','var(--neg)'],'기권':['−','var(--warn)'],'불참':['·','var(--ink3)']};
    h += '<section><h2>최근 본회의 표결 <small>최근 '+x.votes.length+'건</small></h2><div class="rule-card">';
    x.votes.forEach(function(v){ var mk = MK[v.r]||['','var(--ink2)'];
      h += '<div style="display:flex; gap:10px; padding:9px 0; border-bottom:1px dashed var(--rule2); font-size:13.5px; line-height:1.5"><b style="color:'+mk[1]+'; min-width:44px">'+mk[0]+' '+esc(v.r)+'</b><span style="flex:1"><a class="lk" href="'+esc(v.link)+'" target="_blank" rel="noopener">'+esc(v.name)+'</a> <span class="muted tn" style="white-space:nowrap">'+esc(v.dt)+' · 찬성 '+v.y+' · 반대 '+v.n+'</span>'+((v.n||0)>=10?' <span class="tag" style="font-size:11px">쟁점</span>':'')+'</span></div>'; });
    h += '</div></section>';
  }
  if (x.bills && x.bills.length){
    h += '<section><h2>최근 대표발의 법안 <small>최근 '+x.bills.length+'건</small></h2><div class="rule-card">';
    x.bills.forEach(function(b){ h += '<div style="padding:9px 0; border-bottom:1px dashed var(--rule2); font-size:13.5px; line-height:1.5"><a class="lk" href="'+esc(b.link)+'" target="_blank" rel="noopener">'+esc(b.name)+'</a> <span class="muted tn">'+esc(b.dt)+(b.cmt?' · '+esc(b.cmt):'')+(b.proc?' · '+esc(b.proc):'')+'</span></div>'; });
    h += '</div></section>';
  }
  if (x.asset){
    var d = x.asset.t - x.asset.p;
    h += '<section><h2>재산 <small>'+esc((M.meta.ameta||{}).src||'국회공보')+'</small></h2><div class="grid g2">';
    h += '<div class="stat"><b>'+fmtWon(x.asset.t*1000)+'</b><span>신고 재산 총액</span></div>';
    h += '<div class="stat"><b class="'+(d>=0?'pos':'neg')+'">'+(d>=0?'+':'')+fmtWon(d*1000)+'</b><span>1년 새 변동 · 종전 '+fmtWon(x.asset.p*1000)+'</span></div></div></section>';
  }
  if (x.bio && x.bio.length){
    h += '<section><details class="metric"><summary>약력</summary><div class="body">'+x.bio.map(esc).join('<br>')+'</div></details></section>';
  }
  APP.innerHTML = h;
}


/* ---------- 의원 탭: 발언 · 뉴스 · 재산 · 일정 ---------- */
function memberTab(x, tab, M){
  var h = '';
  if (tab==='발언'){
    var qs = x.quotes||[];
    h += '<section><h2>발언 <small>국정감사 회의록과 언론 기사 본문의 따옴표 안 발언 · 전체 '+(x.quoteN||0)+'건 중 최근 '+qs.length+'건</small></h2>';
    h += '<div class="chiprow" id="qsrc" style="margin-bottom:12px"><button class="chip sm on" data-s="">전체</button><button class="chip sm" data-s="감사">국정감사</button><button class="chip sm" data-s="언론">언론</button></div><div id="qlist">';
    qs.forEach(function(q){
      h += '<div class="rule-card qitem" data-s="'+esc(q.src)+'" style="margin-bottom:10px"><div style="font-size:15px; line-height:1.7">“'+esc(q.s)+'”</div>';
      h += '<div class="muted tn" style="font-size:12.5px; margin-top:8px">'+esc(q.d)+' · '+(q.src==='감사'?esc(q.m)+' 국정감사':esc(q.ms||'언론'))+((q.t||[]).length?' · '+q.t.map(function(t){ return '#'+esc(t); }).join(' '):'')+(q.u?' · <a class="lk" href="'+esc(q.u)+'" target="_blank" rel="noopener">'+esc(q.mt||'기사 원문')+'↗</a>':'')+'</div></div>';
    });
    h += (qs.length?'':'<p class="muted">모은 발언이 없어요.</p>')+'</div>';
    h += '<p class="fine">국정감사 발언은 의원당 최대 40건까지 모았어요. 언론 발언은 인용문에서 가장 가까운 이름이 이 의원일 때만 넣었어요. 전체 발언을 주제별로 보려면 <a class="lk" href="#/발언?q='+encodeURIComponent(x.name)+'">발언 화면에서 이 의원 찾기</a>.</p></section>';
    setTimeout(function(){
      var bar = document.getElementById('qsrc'); if (!bar) return;
      bar.addEventListener('click', function(e){ var b2=e.target.closest('button'); if(!b2) return;
        [].forEach.call(bar.children, function(c){ c.classList.toggle('on', c===b2); });
        [].forEach.call(document.querySelectorAll('.qitem'), function(el){ el.hidden = !!b2.dataset.s && el.dataset.s!==b2.dataset.s; }); });
    }, 0);
  } else if (tab==='뉴스'){
    h += '<section><h2>언론 보도 <small>이 의원 이름이 들어간 최근 기사</small></h2><div class="rule-card">';
    (x.news||[]).forEach(function(n){ h += '<div style="padding:9px 0; border-bottom:1px dashed var(--rule2); font-size:13.5px; line-height:1.5"><a class="lk" href="'+esc(n.u)+'" target="_blank" rel="noopener">'+esc(n.t)+'</a> <span class="muted tn">'+esc(n.d)+' · '+esc(n.ms)+'</span></div>'; });
    h += ((x.news||[]).length?'':'<p class="muted">모은 기사가 없어요.</p>')+'</div><p class="fine">구글 뉴스 검색 결과예요. 기사 본문은 저작권 때문에 모으지 않고 원문으로 연결해요.</p></section>';
    if ((x.blog||[]).length){
      h += '<section><h2>의원 블로그 <small>의원이 직접 올린 최근 글</small></h2><div class="rule-card">';
      x.blog.forEach(function(n){ h += '<div style="padding:9px 0; border-bottom:1px dashed var(--rule2); font-size:13.5px"><a class="lk" href="'+esc(n.u)+'" target="_blank" rel="noopener">'+esc(n.t)+'</a> <span class="muted tn">'+esc(n.d)+'</span></div>'; });
      h += '</div></section>';
    }
  } else if (tab==='재산'){
    if (!x.asset){ h += '<section><p class="muted">이 의원의 재산 공개 자료가 없어요. 장관 겸직 등은 정부공직자윤리위원회가 따로 공개해요.</p></section>'; }
    else {
      var d = x.asset.t - x.asset.p;
      h += '<section><h2>재산 <small>'+esc((M.meta.ameta||{}).src||'국회공보')+' · 단위 천원을 원으로 바꿔 표시</small></h2><div class="grid g3">';
      h += '<div class="stat"><b>'+fmtWon(x.asset.t*1000)+'</b><span>신고 재산 총액</span></div>';
      h += '<div class="stat"><b class="'+(d>=0?'pos':'neg')+'">'+(d>=0?'+':'')+fmtWon(d*1000)+'</b><span>1년 새 변동 · 종전 '+fmtWon(x.asset.p*1000)+'</span></div>';
      h += '<div class="stat"><b>'+(x.assetItems||[]).length+'건</b><span>신고 항목</span></div></div>';
      if ((x.assetCats||[]).length){
        h += '<div class="rule-card" style="margin-top:14px"><h3>종류별</h3><table class="tn" style="margin-top:6px">'+x.assetCats.map(function(c){ return '<tr><td>'+esc(c.k)+'</td><td class="right">'+fmtWon(c.v*1000)+'</td></tr>'; }).join('')+'</table><div class="fine">채무는 총액에서 빼는 항목이에요.</div></div>';
      }
      if ((x.assetItems||[]).length){
        h += '<div class="rule-card" style="margin-top:14px; overflow-x:auto"><h3>항목</h3><table class="tn" style="margin-top:6px"><tr><th>종류</th><th>내용</th><th class="right">현재</th></tr>'+x.assetItems.map(function(it){ return '<tr><td style="white-space:nowrap">'+esc(it.kind)+'</td><td>'+esc(it.desc)+'</td><td class="right" style="white-space:nowrap">'+fmtWon((it.cur||0)*1000)+'</td></tr>'; }).join('')+'</table></div>';
      }
      h += '<p class="fine">'+esc((M.meta.ameta||{}).by||'')+'</p></section>';
    }
  } else if (tab==='일정'){
    h += '<section><h2>최근 회의 일정 <small>본회의·위원회</small></h2><div class="rule-card">';
    (x.cal||[]).forEach(function(c){ h += '<div style="display:flex; gap:12px; padding:8px 0; border-bottom:1px dashed var(--rule2); font-size:13.5px"><span class="tn muted" style="min-width:120px">'+esc(c.d)+' '+esc(c.t||'')+'</span><span>'+esc(c.k)+(c.c&&c.c!==c.k?' · '+esc(c.c):'')+(c.g?' '+esc(c.g):'')+'</span></div>'; });
    h += ((x.cal||[]).length?'':'<p class="muted">일정이 없어요.</p>')+'</div><p class="fine">국회 의사일정 기준이에요. 실제 출석 여부는 국회가 공개하지 않아요.</p></section>';
  }
  return h;
}

/* ---------- 발언·법안·매칭·지역구 지도: 같은 페이지 안의 엔진 ---------- */
var ENG = {frame:null, ready:false, mute:false};
var ENGINE_RE = /^#\/(의원|발언|법안|내의원)(\/|\?|$)/;   /* 표결 매칭은 새 화면(renderMatch) */   /* 의원 카드·의원 상세·발언·법안·매칭은 정치인 도감 엔진 그대로. 지역구 지도는 합친 지도(renderMap) */
function engineHost(){
  var host = document.getElementById('engHost');
  if (!host){
    host = document.createElement('div'); host.id = 'engHost'; host.hidden = true;
    host.innerHTML = '<div id="engBar" class="wrap" hidden><div class="searchbox engsb"><span class="ico"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5 18 18"/></svg></span><input id="engQ" placeholder="우리 동네 국회의원 찾기: 동 이름이나 시·군·구 (예: 옥수동, 수원시)" autocomplete="off" aria-label="우리 동네 찾기"><div class="suggest" id="engSg" hidden role="listbox"></div></div><a class="engcta" href="#/매칭">실제 쟁점 법안에 투표하고 나와 같은 표결을 한 국회의원 찾기 →</a></div>'
      + '<div id="engLoad" class="skel" style="padding:40px 0">국회 기록을 불러오는 중이에요. 처음 한 번은 조금 걸려요…</div>';
    var items = [];
    localSearchItems(function(more){ items = more.filter(function(it){ return !/ 의원$/.test(it.t); }); });
    setTimeout(function(){
      var q = document.getElementById('engQ'), sg = document.getElementById('engSg');
      q.addEventListener('input', function(){
        var v = q.value.trim(); if (!v){ sg.hidden = true; return; }
        var hit = items.filter(function(it){ return it.t.indexOf(v)>=0; }).sort(function(a,b){ return a.t.length-b.t.length; }).slice(0,8);
        sg.innerHTML = hit.map(function(it){ return '<a href="'+it.href+'"><span>'+esc(it.t)+'</span><span class="muted">'+esc(it.s)+'</span></a>'; }).join('') || '<a><span class="muted">동 이름을 줄여서 넣어 보세요 (예: 행당1동 → 행당)</span></a>';
        sg.hidden = false;
      });
      document.addEventListener('click', function(e){ if (!sg.contains(e.target) && e.target!==q) sg.hidden = true; });
    }, 0);
    APP.parentNode.insertBefore(host, APP.nextSibling);
  }
  return host;
}
function engineFit(){
  if (!ENG.frame || document.getElementById('engHost').hidden) return;
  var top = ENG.frame.getBoundingClientRect().top;
  ENG.frame.style.height = Math.max(320, window.innerHeight - Math.max(0, top)) + 'px';
}
function engineTheme(){
  if (!ENG.ready) return;
  try{ var t = document.documentElement.getAttribute('data-theme'), r = ENG.frame.contentDocument.documentElement;
    if (t) r.setAttribute('data-theme', t); else r.removeAttribute('data-theme'); }catch(e){}
}
function engineHook(){
  var cw = ENG.frame.contentWindow;
  ENG.ready = true;
  var ld = document.getElementById('engLoad'); if (ld) ld.remove();
  engineTheme();
  /* 엔진 안에서 의원을 누르면 이 페이지의 의원 화면으로.
     옛 앱은 데이터를 다 받은 뒤 open()을 여러 번 다시 정의하므로, 바뀔 때마다 다시 끼운다. */
  /* 엔진 주소 → 바깥 주소 (기록만 바꾸고 다시 그리지 않음) */
  function up(){
    if (ENG.mute) return;
    var h = cw.location.hash || '';
    var dh = h; try{ dh = decodeURIComponent(h); }catch(e){}
    if (/^#\/매칭/.test(dh)){ location.hash = '#/매칭'; return; }
    if (ENGINE_RE.test(dh) && h !== location.hash){ try{ history.replaceState(null, '', h); }catch(e){} syncTabs(dh); }
  }
  ['pushState','replaceState'].forEach(function(k){ var o = cw.history[k]; cw.history[k] = function(){ var r = o.apply(cw.history, arguments); setTimeout(up, 0); return r; }; });
  cw.addEventListener('hashchange', up); cw.addEventListener('popstate', up);
  engineFit();
}
function syncTabs(dh){
  var bar = document.getElementById('engBar'); if (bar){ var was = bar.hidden; bar.hidden = !/^#\/의원(\?|$)/.test(dh); if (was !== bar.hidden) requestAnimationFrame(engineFit); }
  var tab = /^#\/발언/.test(dh)?'speech':/^#\/법안/.test(dh)?'bill':/^#\/매칭/.test(dh)?'match':'home';
  document.querySelectorAll('nav.tabs a').forEach(function(a){ a.classList.toggle('on', a.dataset.tab===tab); });
}
function renderEngine(hash){
  if (!hash || hash==='#' || hash==='#/') hash = '#/의원';
  var host = engineHost();
  APP.hidden = true; host.hidden = false; document.body.classList.add('eng-on');
  var titles = {'발언':'발언','법안':'법안','매칭':'표결 매칭','지역구':'지역구 지도','내의원':'내 의원'};
  var dh = hash; try{ dh = decodeURIComponent(hash); }catch(e){}
  var slug = (dh.match(ENGINE_RE)||[])[1];
  document.title = slug==='의원' ? '정치인 도감 · 국회부터 우리 동네까지' : (titles[slug]||'국회 기록')+' · 정치인 도감';
  document.getElementById('engBar').hidden = !/^#\/의원(\?|$)/.test(dh);
  if (!ENG.frame){
    ENG.frame = document.createElement('iframe');
    ENG.frame.title = '국회 기록'; ENG.frame.setAttribute('loading','eager');
    ENG.frame.style.cssText = 'display:block; width:100%; border:0; background:transparent';
    ENG.frame.src = ENGINE_URL + '&v=' + LOCAL_V + hash;   /* 화면 코드가 바뀌면 엔진 파일도 새로 받게 */
    loadMembers();   /* 엔진 안에서 의원을 누르는 즉시 이동하도록 미리 받아 둔다 */
    ENG.frame.addEventListener('load', engineHook);
    host.appendChild(ENG.frame);
    window.addEventListener('resize', engineFit);
    new MutationObserver(engineTheme).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
  } else if (ENG.ready){
    var cw = ENG.frame.contentWindow;
    if (cw.location.hash !== hash){
      ENG.mute = true;
      try{ cw.history.replaceState(null, '', hash); if (typeof cw.applyRoute==='function') cw.applyRoute(); else cw.location.hash = hash; }catch(e){ cw.location.hash = hash; }
      ENG.mute = false;
    }
  }
  requestAnimationFrame(engineFit);
}
function hideEngine(){
  var host = document.getElementById('engHost');
  if (host) host.hidden = true;
  APP.hidden = false; document.body.classList.remove('eng-on');
}

/* ---------- 하나의 지도: 국회의원 지역구 + 시·군·구 세금 등급 ----------
   우리동네 지도(map.js) 위에 22대 선거구 254곳(local/distmap.json, 같은 좌표로 변환)을 겹친다.
   보기 전환: dist = 지역구를 정당색으로 칠하고 시·군·구 경계를 겹침 / tax = 시·군·구를 세금 등급으로 칠하고 지역구 경계를 겹침 */
var DISTMAP = null;
function loadDistMap(){
  if (DISTMAP) return Promise.resolve(DISTMAP);
  return fetch('local/distmap.json?v='+LOCAL_V).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){ DISTMAP=j; return j; });
}
function renderMap(mode, zoomSido){
  mode = mode==='tax' ? 'tax' : 'dist';
  document.title = '지도 · 정치인 도감';
  APP.innerHTML = '<div class="skel">지도를 그리는 중이에요…</div>';
  Promise.all([loadLocal(), loadDistMap(), loadMembers()]).then(function(a){
    if (!stillOn(/^#\/(지역구|tax)/)) return;
    var L = a[0], DM = a[1];
    var h = '<section style="margin-top:18px"><h1>지도</h1>';
    h += '<p class="muted" style="margin:6px 0 12px">국회의원 지역구 254곳과 시·군·구 226곳을 한 지도에 겹쳤어요. 누르면 옆에 그 지역의 국회의원, 구청장, 세금 등급, 동네 한 장이 나와요. 끌어서 옮기고, 두 손가락이나 휠로 확대해요.</p>';
    h += '<div class="umbar"><div class="seg2" id="umode" role="tablist" aria-label="지도 보기">'
       + '<button role="tab" data-m="dist" aria-selected="'+(mode==='dist')+'">국회의원 지역구</button>'
       + '<button role="tab" data-m="tax" aria-selected="'+(mode==='tax')+'">시·군·구 세금 등급</button></div>'
       + '<label class="umchk"><input type="checkbox" id="uover" checked> <span id="uoverT">'+(mode==='dist'?'시·군·구 경계 겹쳐 보기':'지역구 경계 겹쳐 보기')+'</span></label></div>';
    h += '<div class="map-jump" id="mjump"><button data-zm="in" aria-label="확대">+</button><button data-zm="out" aria-label="축소">−</button><button data-z="">전국</button>';
    ['서울','경기','인천','부산','대구','광주','대전','울산','세종','강원','충북','충남','전북','전남','경북','경남','제주'].forEach(function(s2){ h += '<button data-z="'+s2+'">'+s2+'</button>'; });
    h += '</div>';
    h += '<div class="umwrap"><div id="map-wrap"><svg id="map" role="img" aria-label="국회의원 지역구와 시·군·구 지도"></svg></div><aside id="upanel" class="rule-card" aria-live="polite"></aside></div>';
    h += '<div class="legend-g tn" id="ulegend" style="margin-top:10px"></div>';
    h += '<details class="metric" style="margin-top:12px"><summary>두 지도를 어떻게 겹쳤나요</summary><div class="body">시·군·구 지도는 통계청 2018 경계, 지역구 지도는 제22대 국회의원 선거구(2024년 4월 선거) 경계예요. 두 지도의 좌표를 시·군·구 상자로 맞춰 겹쳤고 평균 오차는 지도 폭의 '+(DM.meta.fitMedian/7).toFixed(3)+'% 수준이에요. 세금 등급은 같은 유형(구·시·군)끼리 매긴 등급이에요. '+esc(D.meta.notes.grade||'')+'</div></details>';
    h += '</section>';
    APP.innerHTML = h;
    unifiedMap(mode, zoomSido ? decodeURIComponent(zoomSido) : null, L, DM);
  }).catch(function(){ APP.innerHTML = '<div class="skel">지도 데이터를 불러오지 못했어요.</div>'; });
}

function unifiedMap(mode, zoomSido, L, DM){
  var M = window.__MAP__, idx = buildMapIdx();
  var svg = document.getElementById('map'), tip = document.getElementById('gtip'), panel = document.getElementById('upanel');
  var VB0 = M.vb.slice(), curVB = VB0.slice(), over = true, sel = null;
  var G2D = {};   /* 시군구 코드 → 지역구들 */
  Object.keys(L.index).forEach(function(cd){ L.index[cd].forEach(function(d){ (G2D[d.sg] = G2D[d.sg] || []).push({cd:cd, part: L.index[cd].length>1, n:d.n}); }); });
  function fitMap(){ var top = svg.getBoundingClientRect().top; svg.style.height = Math.max(380, window.innerHeight - top - 24)+'px'; }
  function draw(){
    var p = [];
    p.push('<g id="mFill">');
    idx.forEach(function(x, i){
      var g = x.b && x.b.report && x.b.report.grade;
      if (mode==='tax') p.push('<path class="mn" data-i="'+i+'" d="'+x.u.d+'" fill="'+(g?GRADE_FILL[g]:'#C4BFB8')+'" opacity="'+(g?0.92:0.5)+'" tabindex="0" role="button" aria-label="'+esc(x.u.s+' '+x.u.n+(g?' 세금 '+g+'등급':''))+'"></path>');
      else p.push('<path class="mb" d="'+x.u.d+'"></path>');
    });
    p.push('</g><g id="dFill">');
    DM.f.forEach(function(f, i){
      var r = L.reps[f.c] || {};
      if (mode==='dist') p.push('<path class="dn" data-k="'+i+'" d="'+f.d+'" fill="'+(r.vacant?'#C4BFB8':pcol(r.party))+'" fill-rule="evenodd" tabindex="0" role="button" aria-label="'+esc(f.n+' · '+(r.vacant?'공석':r.name+' · '+r.party))+'"></path>');
      else if (over) p.push('<path class="dl" d="'+f.d+'" fill-rule="evenodd"></path>');
    });
    p.push('</g>');
    if (mode==='dist' && over){ p.push('<g id="gLine">'); idx.forEach(function(x){ p.push('<path class="gl" d="'+x.u.d+'"></path>'); }); p.push('</g>'); }
    p.push('<g id="mLine">'); M.sido.forEach(function(s2){ p.push('<path class="sd" d="'+s2.d+'"></path>'); }); p.push('</g>');
    p.push('<g id="selL"></g><g id="mLbS">'); M.sido.forEach(function(s2){ p.push('<text x="'+s2.lb[0]+'" y="'+s2.lb[1]+'" text-anchor="middle">'+esc(s2.s)+'</text>'); }); p.push('</g><g id="mLbM"></g>');
    svg.innerHTML = p.join('');
    var lg = document.getElementById('ulegend');
    if (mode==='dist'){
      var cnt = {}; DM.f.forEach(function(f){ var r=L.reps[f.c]||{}; var k=r.vacant?'공석':r.party; cnt[k]=(cnt[k]||0)+1; });
      lg.innerHTML = Object.keys(cnt).sort(function(a,b){ return cnt[b]-cnt[a]; }).map(function(k){ return '<span><i style="background:'+(k==='공석'?'#C4BFB8':pcol(k))+'"></i>'+esc(k)+' '+cnt[k]+'</span>'; }).join('') + '<span class="muted">지역구 254곳 · 비례대표 46명은 지도에 없어요</span>';
    } else {
      lg.innerHTML = '<span><i style="background:'+GRADE_FILL.A+'"></i>A (75+)</span><span><i style="background:'+GRADE_FILL.B+'"></i>B (50+)</span><span><i style="background:'+GRADE_FILL.C+'"></i>C (25+)</span><span><i style="background:'+GRADE_FILL.D+'"></i>D</span>'+(over?'<span class="muted">점선은 국회의원 지역구 경계</span>':'');
    }
    if (sel) highlight(sel);
    setVB(curVB);
  }
  function setVB(vb){
    curVB = vb; svg.setAttribute('viewBox', vb.join(' '));
    var u = vb[2]/svg.clientWidth, k = vb[2]/VB0[2];
    svg.querySelectorAll('#mLbS text').forEach(function(t){ t.style.fontSize=(14.5*u).toFixed(4); t.style.strokeWidth=(3*u).toFixed(4); t.style.opacity = k<0.22?0:Math.min(1,(k-0.1)*1.8); });
    var frag = '', list = mode==='dist' ? DM.f.map(function(f){ return {lb:f.lb, w:f.bb[2], t:f.n.replace(/^\S+\s/,'')}; }) : idx.map(function(x){ return {lb:x.u.lb, w:x.u.bb[2], t:x.u.n}; });
    list.forEach(function(x){
      var wpx = x.w/u; if (wpx < 50) return;
      if (x.lb[0]<vb[0]||x.lb[0]>vb[0]+vb[2]||x.lb[1]<vb[1]||x.lb[1]>vb[1]+vb[3]) return;
      frag += '<text x="'+x.lb[0]+'" y="'+x.lb[1]+'" text-anchor="middle" style="font-size:'+(Math.min(12.5,10.5+(wpx-50)/60)*u).toFixed(4)+'; stroke-width:'+(2.2*u).toFixed(4)+'; font-weight:600">'+esc(x.t)+'</text>';
    });
    svg.querySelector('#mLbM').innerHTML = frag;
  }
  function zoomTo(bb, pad){
    pad = pad==null?0.12:pad; var px=bb[2]*pad, py=bb[3]*pad, vb=[bb[0]-px, bb[1]-py, bb[2]+px*2, bb[3]+py*2];
    var ar = svg.clientWidth/svg.clientHeight, vbar = vb[2]/vb[3];
    if (vbar < ar){ var w2=vb[3]*ar; vb[0]-=(w2-vb[2])/2; vb[2]=w2; } else { var h2=vb[2]/ar; vb[1]-=(h2-vb[3])/2; vb[3]=h2; }
    setVB(vb);
  }
  function sidoBBox(sd){
    var xs=[],ys=[],xe=[],ye=[];
    idx.forEach(function(x){ if (x.u.s!==sd) return; xs.push(x.u.bb[0]); ys.push(x.u.bb[1]); xe.push(x.u.bb[0]+x.u.bb[2]); ye.push(x.u.bb[1]+x.u.bb[3]); });
    if (!xs.length) return null; var x0=Math.min.apply(null,xs), y0=Math.min.apply(null,ys);
    return [x0, y0, Math.max.apply(null,xe)-x0, Math.max.apply(null,ye)-y0];
  }
  function highlight(s){
    var d = s.t==='d' ? DM.f[s.i].d : idx[s.i].u.d;
    var g = svg.querySelector('#selL'); if (g) g.innerHTML = '<path class="sel" d="'+d+'" fill-rule="evenodd"></path>';
  }
  /* 옆 칸: 지역구를 누르면 의원과 그 지역구의 동네, 시·군·구를 누르면 살림과 국회의원·구청장 */
  function showDist(i){
    var f = DM.f[i], r = L.reps[f.c] || {}, gs = G2D[f.c] || [];
    var h = '<div class="muted" style="font-size:12px; font-weight:700">국회의원 지역구</div><h3 style="margin:2px 0 10px">'+esc(f.n)+'</h3>';
    if (r.vacant) h += '<p class="muted">지금 공석이에요.'+(r.why?' '+esc(r.why):'')+'</p>';
    else {
      h += '<a class="upm" href="'+memHref(r)+'">'+(r.ph?'<img src="local/'+esc(r.ph)+'" alt="" width="44" height="56">':'')+'<span><b style="font-size:17px">'+esc(r.name)+'</b> <span class="muted" style="font-size:12.5px">'+esc(r.party)+' · '+esc(r.reele||'')+'</span><br><span class="muted tn" style="font-size:12.5px">표결 참여 '+pct(r.part)+' · 대표발의 '+(r.prop||0)+'건 · 쟁점 이탈 '+(r.cdef==null?'—':pct(r.cdef))+'</span></span></a>';
      h += '<a class="chip sm on2" href="'+memHref(r)+'" style="margin-top:10px">'+esc(r.name)+' 의원 기록 →</a>';
    }
    if (gs.length){
      h += '<div class="muted" style="font-size:12px; font-weight:700; margin-top:16px">이 지역구에 속한 동네</div><div class="chiprow" style="margin-top:6px">';
      gs.forEach(function(g){ h += '<a class="chip sm" href="'+myHref(g.cd)+'">'+esc(nameOfCd(g.cd))+(g.part?' 일부('+g.n+'개 동)':'')+' →</a>'; });
      h += '</div>';
    }
    panel.innerHTML = h;
  }
  function showGu(i){
    var x = idx[i], b = x.b, cd = x.cd;
    var h = '<div class="muted" style="font-size:12px; font-weight:700">시·군·구</div><h3 style="margin:2px 0 10px">'+esc(x.u.s+' '+x.u.n)+'</h3>';
    var g = b && b.report && b.report.grade;
    if (b) h += '<div class="grid g2" style="gap:8px"><div class="stat" style="padding:10px"><b style="font-size:22px; color:'+(GRADE_FILL[g]||'var(--ink)')+'">'+(g||'—')+'등급</b><span>세금 성적표'+(x.wide?' (광역 기준)':'')+'</span></div><div class="stat" style="padding:10px"><b style="font-size:22px">'+pct(b.jarip25)+'</b><span>재정자립도(2025)</span></div></div>';
    var key = cd || (x.u.s==='세종'?'#세종':x.u.s==='제주'?'#제주':null);
    var ds = key ? (L.index[key]||[]) : [];
    if (ds.length){
      h += '<div class="muted" style="font-size:12px; font-weight:700; margin-top:14px">국회의원 '+ds.length+'명</div>';
      ds.forEach(function(d){ var r = L.reps[d.sg]||{}; h += '<div style="padding:6px 0; border-bottom:1px dashed var(--rule2); font-size:14px">'+(r.vacant?esc(r.dn)+' <span class="muted">공석</span>':'<a class="lk" href="'+memHref(r)+'"><b>'+esc(r.name)+'</b></a> <span class="muted" style="font-size:12.5px">'+esc(r.party)+' · '+esc(r.dn)+'</span>')+'</div>'; });
    }
    var hd = cd ? (L.heads[cd]||[]) : [];
    if (hd.length) h += '<div class="muted" style="font-size:12px; font-weight:700; margin-top:14px">'+esc(hd[0].title)+'</div>'+hd.map(function(z){ return '<div style="padding:6px 0; font-size:14px"><b>'+esc(z.name)+'</b> <span class="muted" style="font-size:12.5px">'+esc(z.party)+(hd.length>1?' · '+esc(z.area):'')+'</span></div>'; }).join('');
    h += '<div class="chiprow" style="margin-top:12px">'+(key?'<a class="chip sm on2" href="'+myHref(key)+'">우리 동네 한 장 →</a>':'')+(cd?'<a class="chip sm" href="#/gu/'+cd+'">세금·가게 자세히 →</a>':'<a class="chip sm" href="#/sido/'+esc(x.govKey)+'">시·도 살림 →</a>')+'</div>';
    panel.innerHTML = h;
  }
  function emptyPanel(){ panel.innerHTML = '<div class="muted" style="font-size:14px; line-height:1.7">'+(mode==='dist'?'지역구를 누르면 국회의원과 그 지역구에 속한 동네가 여기 나와요.':'시·군·구를 누르면 세금 등급과 국회의원·구청장이 여기 나와요.')+'<br><br>시·도 바로가기로 확대하면 이름이 보여요.</div>'; }
  function pick(t){
    if (t.classList.contains('dn')){ var i=+t.dataset.k; sel={t:'d',i:i}; highlight(sel); showDist(i); }
    else if (t.classList.contains('mn')){ var j=+t.dataset.i; sel={t:'g',i:j}; highlight(sel); showGu(j); }
    if (window.innerWidth < 900) panel.scrollIntoView({behavior:'smooth', block:'nearest'});
  }
  draw(); emptyPanel(); fitMap();
  /* 밝기 전환 시 정당색(밝은/어두운 팔레트)을 다시 칠한다 */
  var mo = new MutationObserver(function(){ if (!svg.isConnected){ mo.disconnect(); return; } draw(); });
  mo.observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
  window.addEventListener('resize', function(){ if (!document.getElementById('map')) return; fitMap(); setVB(curVB); });
  requestAnimationFrame(function(){ if (zoomSido){ var bb=sidoBBox(zoomSido); if (bb){ zoomTo(bb); return; } } setVB(VB0.slice()); });
  document.getElementById('umode').addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b || b.dataset.m===mode) return;
    mode = b.dataset.m; sel = null;
    [].forEach.call(this.children, function(x){ x.setAttribute('aria-selected', x===b); });
    document.getElementById('uoverT').textContent = mode==='dist'?'시·군·구 경계 겹쳐 보기':'지역구 경계 겹쳐 보기';
    try{ history.replaceState(null,'', mode==='dist'?'#/지역구':'#/tax'); }catch(err){}
    document.querySelectorAll('nav.tabs a').forEach(function(a){ a.classList.toggle('on', a.dataset.tab==='map'); });
    draw(); emptyPanel();
  });
  document.getElementById('uover').addEventListener('change', function(){ over = this.checked; draw(); });
  svg.addEventListener('pointermove', function(e){
    var t = e.target.closest && e.target.closest('path.dn,path.mn');
    if (!t){ tip.style.display='none'; return; }
    var html;
    if (t.classList.contains('dn')){ var f=DM.f[+t.dataset.k], r=L.reps[f.c]||{}; html='<b>'+esc(f.n)+'</b> — '+(r.vacant?'공석':esc(r.name)+' · '+esc(r.party)); }
    else { var x=idx[+t.dataset.i], g=x.b&&x.b.report&&x.b.report.grade; html='<b>'+esc(x.u.s+' '+x.u.n)+'</b> — '+(g?'세금 '+g+'등급':'등급 없음'); }
    tip.innerHTML = html; tip.style.display='block';
    var tw=tip.offsetWidth, th=tip.offsetHeight, lx=e.clientX+14, ly=e.clientY+14;
    if (lx+tw>window.innerWidth-8) lx=e.clientX-tw-10; if (ly+th>window.innerHeight-8) ly=e.clientY-th-10;
    tip.style.left=lx+'px'; tip.style.top=ly+'px';
  });
  svg.addEventListener('pointerleave', function(){ tip.style.display='none'; });
  var PZ = mapPinch(svg, {get:function(){ return curVB; }, set:setVB, base:VB0, min:0.03, max:1.6});
  var drag = null;
  svg.addEventListener('pointerdown', function(e){ if (PZ.active){ drag=null; return; } drag={x:e.clientX, y:e.clientY, vb:curVB.slice(), target:e.target.closest&&e.target.closest('path.dn,path.mn'), moved:false, id:e.pointerId}; });
  svg.addEventListener('pointermove', function(e){
    if (PZ.active){ drag=null; tip.style.display='none'; return; } if (!drag) return;
    var dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if (!drag.moved && Math.hypot(dx,dy)>4){ drag.moved=true; try{ svg.setPointerCapture(drag.id); }catch(err){} svg.style.cursor='grabbing'; }
    if (drag.moved){ var u=drag.vb[2]/svg.clientWidth; setVB([drag.vb[0]-dx*u, drag.vb[1]-dy*u, drag.vb[2], drag.vb[3]]); }
  });
  svg.addEventListener('pointerup', function(){ if (PZ.active){ drag=null; svg.style.cursor='grab'; return; } if (drag && !drag.moved && drag.target){ tip.style.display='none'; pick(drag.target); } svg.style.cursor='grab'; drag=null; });
  svg.addEventListener('pointercancel', function(){ drag=null; svg.style.cursor='grab'; });
  svg.addEventListener('wheel', function(e){
    e.preventDefault(); var f = e.deltaY>0?1.18:1/1.18, nw=curVB[2]*f; if (nw<VB0[2]*0.03||nw>VB0[2]*1.6) return;
    var r=svg.getBoundingClientRect(), mx=curVB[0]+(e.clientX-r.left)/r.width*curVB[2], my=curVB[1]+(e.clientY-r.top)/r.height*curVB[3];
    setVB([mx-(mx-curVB[0])*f, my-(my-curVB[1])*f, nw, curVB[3]*f]);
  }, {passive:false});
  svg.addEventListener('keydown', function(e){ if (e.key!=='Enter'&&e.key!==' ') return; var t=e.target.closest&&e.target.closest('path.dn,path.mn'); if (!t) return; e.preventDefault(); pick(t); });
  document.getElementById('mjump').addEventListener('click', function(e){
    var b=e.target.closest('button'); if (!b) return;
    if (b.dataset.zm){ var f=b.dataset.zm==='in'?1/1.35:1.35, nw=curVB[2]*f; if (nw<VB0[2]*0.03||nw>VB0[2]*1.6) return; var cx=curVB[0]+curVB[2]/2, cy=curVB[1]+curVB[3]/2; setVB([cx-nw/2, cy-curVB[3]*f/2, nw, curVB[3]*f]); return; }
    if (b.dataset.z===''){ setVB(VB0.slice()); return; } var bb=sidoBBox(b.dataset.z); if (bb) zoomTo(bb);
  });
}

/* ---------- 표결 매칭: 실제 쟁점 법안에 투표하고 나와 같은 표결을 한 의원 찾기 ----------
   쟁점 법안 = 본회의 기명표결에서 반대가 10표 이상 나온 법안 (local/match.json)
   정밀도: ① 다음 문항은 지금 상위 후보 40명 사이에서 찬반이 가장 갈리는 법안 ② 팽팽했던 표결일수록 가중치↑
           ③ 같이 표결한 건수가 적은 의원은 0.5 쪽으로 당겨 과장 방지 */
var MATCH = null, MKEY = 'dg_match_v2';
function loadMatch(){
  if (MATCH) return Promise.resolve(MATCH);
  return fetch('local/match.json?v='+LOCAL_V).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){
    j.bills.forEach(function(b){ var p = b.yes/Math.max(1,b.yes+b.nay); b.w = Math.max(0.25, 4*p*(1-p)); });
    MATCH = j; return j;
  });
}
function mState(){ try{ var s = JSON.parse(localStorage.getItem(MKEY)||'null'); if (s && s.ans) return s; }catch(e){} return {ans:{}, order:[]}; }
function mSave(s){ try{ localStorage.setItem(MKEY, JSON.stringify(s)); }catch(e){} }
function easyHTML(t){ return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
function mScores(MT, M, st){
  var ALPHA = 4, byCd = {};   /* 가상의 50% 표결 4건만큼 보정: 겹친 표결이 적은 의원의 점수 과장 방지 */ M.list.forEach(function(m){ byCd[m.cd]=m; });
  var answered = MT.bills.filter(function(b){ var a = st.ans[b.id]; return a===1 || a===-1; });
  return MT.midx.map(function(cd, j){
    var num=0, den=0, n=0, k=0;
    answered.forEach(function(b){
      var c = b.v.charAt(j), a = st.ans[b.id], ag;
      if (c==='1') ag = a===1?1:0; else if (c==='2') ag = a===-1?1:0; else if (c==='3') ag = 0.5; else return;
      num += b.w*ag; den += b.w; n++; if (ag===1) k++;
    });
    return {m: byCd[cd], j:j, sim:(num+0.5*ALPHA)/(den+ALPHA), n:n, k:k};
  }).filter(function(x){ return x.m; });
}
function mNext(MT, sc, st){
  var left = MT.bills.filter(function(b){ return !(b.id in st.ans); });
  if (!left.length) return null;
  /* 쉬운 설명이 충분한 법안부터 (근거가 약한 7건은 마지막에) */
  var withEasy = left.filter(function(b){ return b.easy && b.enote!=='근거 부족'; }); if (withEasy.length) left = withEasy;
  var nAns = Object.keys(st.ans).length;
  if (!nAns){ var law = left.filter(function(b){ return /법률안/.test(b.name); }); return (law.length?law:left).slice().sort(function(a,b){ return b.w-a.w; })[0]; }   /* 첫 문항: 찬반이 가장 팽팽했던 법률안 */
  var top = sc.slice().sort(function(a,b){ return b.sim-a.sim; }).slice(0,40);
  var best=null, bestS=-1;
  left.forEach(function(b){
    var y=0, n=0; top.forEach(function(t){ var c=b.v.charAt(t.j); if (c==='1') y++; else if (c==='2') n++; });
    var tot=y+n; if (!tot) return;
    var split = 1 - Math.abs(y-n)/tot, cover = tot/top.length;
    var s2 = split*0.75*cover + b.w*0.25;
    if (s2 > bestS){ bestS=s2; best=b; }
  });
  return best || left[0];
}
function mConf(n){ return n<5?'시작 단계':n<10?'대략적인 결과':n<20?'꽤 정확한 결과':'정확한 결과'; }

function renderMatch(){
  document.title = '나와 같은 표결을 한 국회의원 · 정치인 도감';
  APP.innerHTML = '<div class="skel">쟁점 법안을 불러오는 중이에요…</div>';
  Promise.all([loadMatch(), loadMembers(), loadLocal().catch(function(){ return null; })]).then(function(a){
    if (!stillOn(/^#\/매칭/)) return;
    drawMatch(a[0], a[1], a[2]);
  }).catch(function(){ APP.innerHTML = '<div class="skel">표결 매칭 데이터를 불러오지 못했어요.</div>'; });
}
function drawMatch(MT, M, L){
  var st = mState();
  var sc = mScores(MT, M, st), q = mNext(MT, sc, st);
  var nAns = Object.keys(st.ans).filter(function(k){ return st.ans[k]===1||st.ans[k]===-1; }).length;
  var nAll = Object.keys(st.ans).length;
  var h = '<section class="mxhero"><h1>나와 같은 표결을 한 국회의원</h1>';
  h += '<p class="muted">국회에서 실제로 찬반이 갈렸던 쟁점 법안 '+MT.bills.length+'건이에요(회기 결정 같은 절차 안건은 뺐어요). 내가 국회의원이라면 어떻게 했을지 골라 주세요. 답할 때마다 299명의 실제 표결과 비교해 순위가 바뀌어요. 많이 답할수록 정확해져요.</p></section>';
  h += '<div class="mxgrid"><div>';
  if (q){
    h += '<div class="rule-card mxq" id="mxq"><div class="muted mxmeta">쟁점 법안 '+(nAll+1)+'번째 · '+esc(q.dt)+' 본회의 · '+esc(q.cmt||'')+'</div>';
    h += '<h2 class="mxt">'+esc(q.title || q.name.replace(/\(.*?\)\s*$/,''))+'</h2>';
    if (q.easy && q.easy.length) h += '<ul class="mxeasy">'+q.easy.map(function(t){ return '<li>'+easyHTML(t)+'</li>'; }).join('')+'</ul>';
    else h += '<p class="muted">이 법안은 쉬운 설명을 아직 준비하지 못했어요. 원문을 확인해 주세요.</p>';
    h += '<div class="fine">법안 이름: '+esc(q.name)+' · <a class="lk" href="'+esc(q.link)+'" target="_blank" rel="noopener">국회 의안 원문↗</a></div>';
    h += '<div class="mxbtns"><button class="mxb yes" data-a="1">찬성할래요</button><button class="mxb no" data-a="-1">반대할래요</button><button class="mxb skip" data-a="0">잘 모르겠어요</button></div>';
    if (nAll) h += '<div class="mxsub"><button class="footnote-btn" id="mxUndo">← 앞 문항 다시</button><button class="footnote-btn" id="mxReset">처음부터</button></div>';
    h += '</div>';
  } else {
    h += '<div class="rule-card mxq"><h2 class="mxt">쟁점 법안 '+MT.bills.length+'건에 모두 답했어요</h2><p class="muted">결과는 지금이 가장 정확해요.</p><div class="mxsub"><button class="footnote-btn" id="mxReset">처음부터</button></div></div>';
  }
  /* 방금 답한 법안의 실제 결과 (답한 뒤에만 보여 줘서 선택에 영향을 주지 않게) */
  var lastId = st.order[st.order.length-1], last = lastId && MT.bills.filter(function(b){ return b.id===lastId; })[0];
  if (last){
    var la = st.ans[last.id];
    h += '<div class="mxlast muted">방금 답한 「'+esc(last.title||last.name)+'」 실제 본회의 결과: 찬성 '+last.yes+' · 반대 '+last.nay+(la===1?' · 나는 찬성':la===-1?' · 나는 반대':' · 건너뜀')+'</div>';
  }
  h += '</div><aside class="mxres">';
  h += '<div class="mxconf"><b>'+nAns+'개 답함</b> · '+mConf(nAns)+'</div>';
  if (!nAns){
    h += '<p class="muted" style="font-size:13.5px; line-height:1.7">첫 문항에 답하면 나와 비슷한 의원이 여기 나와요. 5개쯤 답하면 대략, 20개쯤 답하면 꽤 정확해져요.</p>';
  } else {
    var ranked = sc.slice().sort(function(a,b){ return b.sim-a.sim || b.n-a.n; });
    h += '<div class="muted mxsec">나와 가장 비슷한 의원</div>';
    ranked.slice(0,10).forEach(function(x, i){ h += mRow(x, i+1, MT, st); });
    /* 정당별 */
    var P = {}; sc.forEach(function(x){ if (!x.n) return; var p=x.m.party; (P[p]=P[p]||{s:0,c:0}); P[p].s+=x.sim; P[p].c++; });
    var pl = Object.keys(P).map(function(p){ return {p:p, v:P[p].s/P[p].c, c:P[p].c}; }).sort(function(a,b){ return b.v-a.v; });
    h += '<div class="muted mxsec">정당별 평균 일치도</div>';
    pl.forEach(function(x){ h += '<div class="mxpb"><span class="mxpn"><i class="psw" style="background:'+pcol(x.p)+'"></i>'+esc(x.p)+' <span class="muted">'+x.c+'명</span></span><span class="mxbar"><i style="width:'+(x.v*100).toFixed(1)+'%; background:'+pcol(x.p)+'"></i></span><b class="tn">'+Math.round(x.v*100)+'%</b></div>'; });
    /* 우리 동네 의원 */
    var mySg = null; try{ mySg = localStorage.getItem('dg_my_sg'); }catch(e){}
    var mine = mySg && L && L.reps[mySg] && !L.reps[mySg].vacant ? sc.filter(function(x){ return x.m.cd===L.reps[mySg].cd; })[0] : null;
    h += '<div class="muted mxsec">우리 동네 국회의원과 나</div>';
    if (mine){ var rk = ranked.indexOf(mine)+1; h += mRow(mine, rk, MT, st); }
    else h += '<p class="muted" style="font-size:13px">「우리 동네」에서 사는 동을 고르면, 내 지역구 의원과의 일치도가 여기 나와요. <a class="lk" href="#/my">동 고르기 →</a></p>';
    h += '<p class="fine">일치도는 내가 답한 법안에서 같은 선택을 한 비율이에요. 찬반이 팽팽했던 표결일수록 크게 셈하고, 기권은 절반으로, 불참은 빼고 셌어요. 같이 표결한 건수가 적은 의원은 50% 쪽으로 보정했어요.</p>';
  }
  h += '</aside></div>';
  APP.innerHTML = h;
  APP.querySelectorAll('.mxb').forEach(function(b){ b.addEventListener('click', function(){
    if (!q) return; st.ans[q.id] = +b.dataset.a; st.order.push(q.id); mSave(st);
    try{ if (window.dgTrack) dgTrack('match_answered', {n: Object.keys(st.ans).length, a: +b.dataset.a}); }catch(e){}
    drawMatch(MT, M, L); var el = document.getElementById('mxq'); if (el && window.innerWidth<900) el.scrollIntoView({block:'start', behavior:'smooth'});
  }); });
  var u = document.getElementById('mxUndo'); if (u) u.addEventListener('click', function(){ var id = st.order.pop(); if (id) delete st.ans[id]; mSave(st); drawMatch(MT, M, L); });
  var rs = document.getElementById('mxReset'); if (rs) rs.addEventListener('click', function(){ st = {ans:{}, order:[]}; mSave(st); drawMatch(MT, M, L); });
}
function mRow(x, rank, MT, st){
  var m = x.m, pctv = Math.round(x.sim*100);
  var h = '<details class="mxr"><summary><span class="mxrk tn">'+rank+'</span>'+(m.ph?'<img src="local/'+esc(m.ph)+'" alt="" width="30" height="38" loading="lazy">':'')+'<span class="mxnm"><b>'+esc(m.name)+'</b> <span class="muted">'+esc(m.party)+'</span><br><span class="muted mxd">'+esc(m.prop?'비례대표':m.dist)+' · '+x.n+'건 중 '+x.k+'건 같은 선택</span></span><b class="mxp tn">'+pctv+'%</b></summary>';
  h += '<div class="mxdet">';
  MT.bills.forEach(function(b){
    var a = st.ans[b.id]; if (a!==1 && a!==-1) return;
    var c = b.v.charAt(x.j), mv = c==='1'?'찬성':c==='2'?'반대':c==='3'?'기권':'불참', mine = a===1?'찬성':'반대';
    var same = (c==='1'&&a===1)||(c==='2'&&a===-1);
    h += '<div class="mxline"><span class="'+(same?'pos':(c==='1'||c==='2')?'neg':'muted')+'">'+(same?'✓':(c==='1'||c==='2')?'✕':'·')+'</span> '+esc(b.title||b.name)+' <span class="muted">나 '+mine+' · 의원 '+mv+'</span></div>';
  });
  h += '<a class="chip sm" href="'+memHref(m)+'" style="margin-top:8px">'+esc(m.name)+' 의원 기록 →</a></div></details>';
  return h;
}
