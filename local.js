/* 정치인 도감 — 우리 동네 한 장 · 국회의원 화면 (local.js)
   시·군·구 ↔ 제22대 국회의원 지역구 연결표(local/index.json)와
   정치인 도감 지역구 의원 요약(local/reps.json)을 기존 세금·공약·상권 데이터와 한 화면에 엮는다.
   app.js의 공용 함수(esc, fmtWon, pct, partyTag, avatar, loadNation, GRADE_FILL, D, APP)를 쓴다. */
var LOCAL = null;
var FULL_URL = 'full/';   /* 발언·법안·매칭 등 2차 이전 전 화면 (옛 정치인 도감 앱) */
var LOCAL_V = 5;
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
  h += '<div style="margin-top:14px; display:flex; gap:8px; flex-wrap:wrap"><a class="chip sm on2" href="'+memHref(r)+'">'+esc(r.name)+' 의원 기록 보기 →</a><a class="chip sm" href="'+FULL_URL+'#/의원/'+encodeURIComponent(r.name)+'/발언">국정감사 발언·뉴스</a></div>';
  h += '<p class="fine">표결 참여율은 본회의 출석률이 아니에요(국회가 출석률을 공개하지 않아요). 쟁점 표결은 반대가 10표 이상 나온 기명표결만 셌어요. 정치인 도감 '+esc(L.meta.dogamGen)+' 데이터 기준.</p>';
  h += '</div>';
  return h;
}

/* ---------- 내 동네 한 장 ---------- */
function renderMy(cd, dong){
  if (!cd){ renderMyPick(); return; }
  APP.innerHTML = '<div class="skel">우리 동네 한 장을 만드는 중이에요…</div>';
  loadLocal().then(function(L){ drawMy(L, cd, dong||null); })
    .catch(function(){ APP.innerHTML = '<div class="skel">국회의원 데이터를 불러오지 못했어요. 로컬 서버나 호스팅 환경에서 열어 주세요.</div>'; });
}

function drawMy(L, cd, dong){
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
    h += '<div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap"><a class="chip sm" href="#/gu/'+cd+'">세금 이야기 전체 보기 →</a><a class="chip sm" href="https://policy.nec.go.kr/" target="_blank" rel="noopener">'+esc(b.name.slice(-1)==='구'?'구청장':(b.name.slice(-1)==='군'?'군수':'시장'))+' 공약은 선관위 정책·공약마당에서 ↗</a></div>';
    if (heads.length) h += '<p class="fine">'+heads.map(function(x){ return esc(x.area)+' '+esc(x.title)+' '+esc(x.name)+' ('+esc(x.party)+')'; }).join(' / ')+'. 제9회 지방선거 당선인 기준(<a class="lk" href="'+esc(L.headsMeta.u)+'" target="_blank" rel="noopener">선관위 당선인명부</a>). 기초단체장 공약은 아직 이 서비스에 모으지 못해서 선관위 원문으로 연결해 드려요.</p>';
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
function memHref(m){ return '#/의원/'+encodeURIComponent((m.same||m.sameName) ? m.cd : m.name); }
function loadMember(cd){
  if (MEMBER_CACHE[cd]) return Promise.resolve(MEMBER_CACHE[cd]);
  return fetch('local/m/'+encodeURIComponent(cd)+'.json?v='+LOCAL_V).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){ MEMBER_CACHE[cd]=j; return j; });
}
function photoImg(ph, name, sz){
  return ph ? '<img class="ava" src="local/'+esc(ph)+'" alt="'+esc(name)+' 의원 사진" width="'+sz+'" height="'+sz+'" loading="lazy" style="width:'+sz+'px;height:'+sz+'px;border-radius:4px">' : '<span class="ava noimg" style="width:'+sz+'px;height:'+sz+'px;border-radius:4px">'+esc(name.charAt(0))+'</span>';
}

function renderMembers(){
  document.title = '국회의원 299명 · 정치인 도감';
  APP.innerHTML = '<div class="skel">국회의원 명단을 불러오는 중이에요…</div>';
  loadMembers().then(function(M){
    var parties = {}; M.list.forEach(function(m){ parties[m.party]=(parties[m.party]||0)+1; });
    var plist = Object.keys(parties).sort(function(a,b){ return parties[b]-parties[a]; });
    var h = '<div class="crumb"><a href="#">홈</a> › 국회의원</div>';
    h += '<section style="margin-top:8px"><h1>제22대 국회의원 '+M.list.length+'명</h1><p class="muted">이름·정당·지역구로 찾아보세요. 지역구 의원은 우리 동네 한 장과 이어져 있어요. 기준 '+esc(M.meta.gen||'')+'.</p></section>';
    h += '<div class="searchbox" style="margin-bottom:12px"><span class="ico"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5 18 18"/></svg></span><input id="mf" placeholder="이름, 정당, 지역 (예: 박성준, 성동, 비례)" autocomplete="off" aria-label="의원 찾기"></div>';
    h += '<div class="chiprow" id="mp" style="margin-bottom:14px"><button class="chip sm on" data-p="">전체 '+M.list.length+'</button>'+plist.map(function(p){ return '<button class="chip sm" data-p="'+esc(p)+'">'+esc(p)+' '+parties[p]+'</button>'; }).join('')+'</div>';
    h += '<div id="ml" class="grid g3"></div>';
    APP.innerHTML = h;
    var q = document.getElementById('mf'), party = '';
    function draw(){
      var v = q.value.trim();
      var rows = M.list.filter(function(m){ return (!party||m.party===party) && (!v || (m.name+' '+m.party+' '+m.dist+(m.prop?' 비례대표':'')).indexOf(v)>=0); });
      rows.sort(function(a,b){ return a.name.localeCompare(b.name,'ko'); });
      document.getElementById('ml').innerHTML = rows.map(function(m){
        return '<a class="rule-card" href="'+memHref(m)+'" style="display:flex; gap:12px; align-items:center; padding:12px 14px">'+photoImg(m.ph, m.name, 40)+'<span style="min-width:0"><b style="font-size:15.5px">'+esc(m.name)+'</b> <span class="muted" style="font-size:12.5px">'+esc(m.party)+'</span><br><span class="muted" style="font-size:12.5px">'+esc(m.dist)+'</span></span></a>';
      }).join('') || '<p class="muted">찾는 의원이 없어요.</p>';
    }
    q.addEventListener('input', draw);
    document.getElementById('mp').addEventListener('click', function(e){
      var b = e.target.closest('button'); if (!b) return;
      party = b.dataset.p; [].forEach.call(this.children, function(x){ x.classList.toggle('on', x===b); }); draw();
    });
    draw();
  }).catch(function(){ APP.innerHTML = '<div class="skel">국회의원 명단을 불러오지 못했어요.</div>'; });
}

function renderMember(key){
  APP.innerHTML = '<div class="skel">의원 기록을 불러오는 중이에요…</div>';
  loadMembers().then(function(M){
    var hits = M.list.filter(function(m){ return m.cd===key; });
    if (!hits.length) hits = M.list.filter(function(m){ return m.name===key; });
    if (!hits.length){ APP.innerHTML = '<div class="skel">"'+esc(key)+'" 의원을 찾지 못했어요. <a class="lk" href="#/의원">명단에서 찾기</a></div>'; return; }
    if (hits.length>1){
      APP.innerHTML = '<div class="crumb"><a href="#">홈</a> › <a href="#/의원">국회의원</a> › '+esc(key)+'</div><section><h1>'+esc(key)+' 의원은 '+hits.length+'명이에요</h1><div class="grid g2" style="margin-top:12px">'+hits.map(function(m){ return '<a class="rule-card" href="#/의원/'+encodeURIComponent(m.cd)+'" style="display:flex; gap:12px; align-items:center">'+photoImg(m.ph,m.name,44)+'<span><b>'+esc(m.name)+'</b> <span class="muted">'+esc(m.party)+'</span><br><span class="muted">'+esc(m.dist)+'</span></span></a>'; }).join('')+'</div></section>';
      return;
    }
    return Promise.all([loadMember(hits[0].cd), loadLocal().catch(function(){ return null; })]).then(function(a){ drawMember(a[0], M, a[1]); });
  }).catch(function(){ APP.innerHTML = '<div class="skel">의원 기록을 불러오지 못했어요.</div>'; });
}

function drawMember(x, M, L){
  var S = M.meta.stats || {};
  document.title = x.name+' 의원 · 정치인 도감';
  var full = FULL_URL+'#/의원/'+encodeURIComponent(x.name);
  var h = '<div class="crumb"><a href="#">홈</a> › <a href="#/의원">국회의원</a> › '+esc(x.name)+'</div>';
  h += '<section style="margin-top:8px"><div style="display:flex; gap:18px; align-items:center; flex-wrap:wrap">'+photoImg(x.ph, x.name, 84);
  h += '<div><h1 style="font-size:clamp(28px,4vw,40px)">'+esc(x.name)+' <span style="font-size:15px; vertical-align:middle">'+partyTag(x.party)+'</span></h1>';
  h += '<p class="muted" style="margin-top:6px">'+esc(x.dist)+' · '+esc(x.reele||'')+(x.cmt?' · '+esc(x.cmt):'')+'</p></div></div>';
  if (x.cds && x.cds.length){
    h += '<div class="chiprow" style="margin-top:14px"><span class="muted" style="font-size:13px; align-self:center">이 의원의 지역구 동네</span>'+x.cds.map(function(cd){ return '<a class="chip sm" href="'+myHref(cd)+'">'+esc(nameOfCd(cd))+' 한 장 →</a>'; }).join('')+'</div>';
  }
  h += '</section>';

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
  h += '<section><h2>더 자세한 기록</h2><div class="chiprow">';
  [['발언','국정감사 발언'],['뉴스','언론 보도'],['재산','재산 항목별'],['일정','일정'],['의정활동','위원회·청원·겸직']].forEach(function(t){ h += '<a class="chip sm" href="'+full+'/'+encodeURIComponent(t[0])+'">'+esc(t[1])+' →</a>'; });
  h += '</div><p class="fine">이 기록들은 아직 예전 화면에서 열려요. 처음 열 때 전체 데이터를 한 번 받아서 조금 기다릴 수 있어요.</p></section>';
  if (x.bio && x.bio.length){
    h += '<section><details class="metric"><summary>약력</summary><div class="body">'+x.bio.map(esc).join('<br>')+'</div></details></section>';
  }
  APP.innerHTML = h;
}
