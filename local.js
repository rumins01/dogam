/* 정치인 도감 — 우리 동네 한 장 · 국회의원 화면 (local.js)
   시·군·구 ↔ 제22대 국회의원 지역구 연결표(local/index.json)와
   정치인 도감 지역구 의원 요약(local/reps.json)을 기존 세금·공약·상권 데이터와 한 화면에 엮는다.
   app.js의 공용 함수(esc, fmtWon, pct, partyTag, avatar, loadNation, GRADE_FILL, D, APP)를 쓴다. */
var LOCAL = null;
var ENGINE_URL = 'full/?embed=1';   /* 발언·법안·매칭·지역구 지도 엔진 (옛 도감 앱을 머리말 없이 이 페이지 안에 띄운다) */
var LOCAL_V = 122;
var LOCAL_P = null;
function loadLocalFile(name){
  return fetch('local/'+name+'?v='+LOCAL_V).then(response=>{
    if(!response.ok)throw new Error(String(response.status));
    return response.json();
  });
}
function loadLocal(){
  if (LOCAL) return Promise.resolve(LOCAL);
  if (LOCAL_P) return LOCAL_P;
  return LOCAL_P = Promise.all([loadLocalFile('index.json'), loadLocalFile('reps.json')]).then(function(a){
    LOCAL = {index:a[0].index, rec:(a[0].meta||{}).rec||null, reps:a[1].reps, meta:a[1].meta, heads:a[1].heads||{}, headsMeta:a[1].headsMeta||{}, govp:a[1].govp||{}, govPhoto:a[1].govPhoto||{}, govNamu:a[1].govNamu||{}};
    /* 단체장 사진은 선관위 당선인 명부 사진으로 통일한다 (시·도지사도 같은 출처, 같은 비율) */
    (D.govs||[]).forEach(function(g){ if (LOCAL.govPhoto[g.name]) g.photo = LOCAL.govPhoto[g.name]; });
    if (D.meta && D.meta.notes && a[1].photoSrc) D.meta.notes.photo = '단체장 사진은 '+a[1].photoSrc+'에서 가져왔어요. 국회의원 사진은 열린국회정보예요.'; (D.meta.sources||[]).forEach(function(x){ if (/^단체장 사진/.test(x.name||'')){ x.name = '단체장 사진 — 중앙선거관리위원회 선거통계시스템'; x.detail = '제9회 전국동시지방선거 당선인 명부 사진 · 시·도지사 16명, 시장·군수·구청장 227명 전원'; x.url = 'https://info.nec.go.kr/'; } }); if (typeof renderFoot==='function' && document.getElementById('foot')) try{ renderFoot(); }catch(e){}
    /* 일반구가 있는 시(수원·성남·고양 등 13곳)는 당선인명부의 지역이 구 단위라 '구청장'으로 들어온다. 실제로는 시장이다 */
    Object.keys(LOCAL.heads).forEach(function(cd){ var b = D.basic && D.basic[cd]; if (!b || !/시$/.test(b.name)) return; LOCAL.heads[cd].forEach(function(x){ if (x.title==='구청장' && x.area && x.area.indexOf(b.name)===0){ x.title = '시장'; x.area = b.name; } }); });
    return LOCAL;
  }).catch(function(err){ LOCAL_P = null; throw err; });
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
  return '<div class="rule-card fact-caution" style=" margin:0 0 16px; font-size:13.5px; line-height:1.6"><b>2026년 7월 1일 인천 행정구역 개편</b> · 이 지역은 지금 '+hit.map(esc).join('·')+'에 속해요. 세금·가게 숫자는 개편 전 '+esc(b.name)+' 기준이고, 국회의원 지역구는 2024년 선거 때 그대로예요.</div>';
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
        d.dongs.forEach(function(dn){ var al = dn.replace(/^(.+?)제?\d+(?:\.\d+)?(?:가)?동$/, '$1동'); items.push({t:base+' '+dn, s:'우리 동네 한 장', k:base+' '+dn+(al!==dn?' '+al:''), href:myHref(cd, dn)}); });
      });
    });
    Object.keys(INCHEON_NEW).forEach(function(k){
      INCHEON_NEW[k].old.forEach(function(o){ var cd = cdOfName('인천', o); if (cd) items.push({t:'인천 '+k+' (옛 '+o+')', s:'2026-07 개편 · 우리 동네 한 장', href:myHref(cd)}); });
    });
    headUniq(L).forEach(function(z){ var x = z.x; items.push({t:x.name+' '+x.title, s:(z.sido||'')+' '+x.area+' · '+x.party, k:x.name+' '+x.title+' '+(z.sido||'')+' '+x.area+' '+nameOfCd(z.cd), href:headHref(z.cd, z.i), person:1, photo:x.photo}); });
    (D.govs||[]).forEach(function(g){ items.push({t:g.name+' 시·도지사', s:g.region+' · '+g.party, k:g.name+' 시·도지사 '+g.region+' '+g.key, href:govHref(g.key), person:1, photo:g.photo}); });
    loadMembers().then(function(M){
      add(items.concat(M.list.map(function(m){ return {t:m.name+' 의원', s:m.party+' · '+(m.prop?'비례대표':m.dist), k:m.name+' 의원 '+m.party+' '+m.dist+' '+(m.cmt||''), href:memHref(m), person:1, photo:m.ph?'local/'+m.ph:null}; })));
    }, function(){ add(items, 'members'); });
  }, function(){ add([], 'local'); });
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
  h += '<div class="stat"><b>'+pct(r.part)+'</b><span>본회의 표결 참여율<br>전체 중앙값 '+pct(S.medPart)+'</span></div>';
  h += '<div class="stat"><b>'+(r.cdef==null?'—':pct(r.cdef))+'</b><span>쟁점 표결에서 같은 당 다수와 다르게 투표한 비율 · '+(r.cdefN||0)+'건 중 '+(r.cdefD||0)+'건<br>전체 중앙값 '+pct(S.medCdef)+'</span></div>';
  h += '<div class="stat"><b>'+(r.prop==null?'—':r.prop.toLocaleString()+'건')+'</b><span>대표발의 법안 · 그중 통과·반영 '+(r.pass||0)+'건<br>'+S.n+'명 중앙값 '+S.medProp+'건</span></div>';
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
  h += '<div style="margin-top:14px; display:flex; gap:8px; flex-wrap:wrap"><a class="chip sm on2" href="'+memHref(r)+'">'+esc(r.name)+' 의원 기록 보기</a><a class="chip sm" href="'+memHref(r)+'/'+encodeURIComponent('발언')+'">국정감사·언론 발언</a></div>';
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
var MEMBERS_P = null;
function loadMembers(){
  if (MEMBERS) return Promise.resolve(MEMBERS);
  if (MEMBERS_P) return MEMBERS_P;
  return (MEMBERS_P = fetch('local/members.json?v='+LOCAL_V).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){ MEMBERS=memFix(j); return MEMBERS; }).catch(function(err){ MEMBERS_P = null; throw err; }));
}
/* ---------- 2차 개편: 그림에 쓰는 자료 (공용 선택자) ---------- */
/* 동명이인 재산: 이름으로 붙은 같은 재산 값이 두 사람에게 들어가 있으면, 재보궐로 들어온 쪽(기록이 짧은 쪽)은 비운다 */
function memFix(j){
  var by = {}; (j.list||[]).forEach(function(m){ (by[m.name] = by[m.name] || []).push(m); });
  var mx = Math.max.apply(null, (j.list||[]).map(function(m){ return m.tot||0; })) || 1;
  Object.keys(by).forEach(function(k){ var a = by[k]; if (a.length < 2) return;
    a.forEach(function(m){ var same = a.filter(function(z){ return z!==m && z.at!=null && z.at===m.at && z.ap===m.ap; }); if (!same.length) return;
      if ((m.tot||0) < mx*0.5 && same.some(function(z){ return (z.tot||0) >= (m.tot||0); })){ m.at = null; m.ap = null; m.ark = null; m.are = null; m.afi = null; m.aet = null; m.assetNote = '같은 이름 의원의 재산이 잘못 붙어 있어서 비웠어요(재보궐 당선, 재산 공개 전)'; } }); });
  (j.list||[]).forEach(function(m){ m.partRank = null; m.ark = null; if (by[m.name] && by[m.name].length > 1){ m.same = by[m.name].length; m.spNA = true; m.nwNA = true; } });   /* 등수는 쓰지 않아요. 같은 이름 의원은 이름으로 모은 발언·보도를 나눌 수 없어요 */
  return j;
}
var RPJ = null, RPJ_P = null;
function loadReportJ(){
  if (RPJ) return Promise.resolve(RPJ); if (RPJ_P) return RPJ_P;
  return RPJ_P = fetch('local/report.json?v='+LOCAL_V).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){
    j.by = {}; j.m.forEach(function(m){ j.by[m.cd] = m; });
    j.pool = j.m.filter(function(x){ return !x.gap; }); j.gapN = j.m.length - j.pool.length;   /* fx_report와 같은 모집단 */
    j.sessIdx = []; j.meta.sess.forEach(function(s, i){ if (s.n >= 10) j.sessIdx.push(i); });
    RPJ = j; return j; }).catch(function(e){ RPJ_P = null; throw e; });
}
// 명부에서 표시하는 소수점 한 자리로 구간을 정한다. 79.95%와 표시값 80%의 경계가 달라지지 않게 한다.
function rpPart(x){ return x && x.vt ? Math.round(x.vp/x.vt*1000)/10 : null; }
var BUDJ = null, BUDJ_P = null;
function loadBudgetJ(){
  if (BUDJ) return Promise.resolve(BUDJ); if (BUDJ_P) return BUDJ_P;
  return BUDJ_P = fetch('local/budget.json?v='+LOCAL_V).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){ BUDJ = j; return j; }).catch(function(e){ BUDJ_P = null; throw e; });
}
function budKey(cd){ return cd && cd.charAt(0)==='#' ? cd.slice(1) : cd; }
var BUD_FIX = ['080','120','070'];   /* 사회복지 · 교통·물류 · 환경 (고정 3개, 나머지는 그 밖) */
/* 구·시·도 예산 카드: 2026 본예산 총액 + 분야 띠 */
/* The host's home adopts a different caption and legend layout without recalculating figure values. */
function homeFigure(html){
  var t=document.createElement('template');t.innerHTML=html;
  var title=t.content.querySelector('.vz-cap .vz-tt');
  if (title){
    var heading=document.createElement('h2');heading.className='h-section vz-tt';heading.append(...title.childNodes);title.replaceWith(heading);
  }
  var addBreaks=function(el){
    var pieces=el.textContent.split(/(?<=\d)(?=[조억만천원])/); if(pieces.length<2)return;
    el.replaceChildren(pieces[0]);pieces.slice(1).forEach(function(piece){el.append(document.createElement('wbr'),piece);});
  };
  t.content.querySelectorAll('.vz-bignum').forEach(addBreaks);
  t.content.querySelectorAll('.vz-stkleg > span').forEach(function(row){
    var money=row.querySelector('b'), percent=row.querySelector('em');if(!money||!percent)return;
    var key=document.createElement('span');key.className='h-key';
    Array.from(row.childNodes).filter(function(n){return n!==money&&n!==percent;}).forEach(function(n){key.append(n);});
    row.classList.add('h-legend-row');money.className='h-money';percent.className='h-pct';addBreaks(money);
    row.replaceChildren(key,money,percent);
  });
  return t.innerHTML;
}
function budCard(B, key, place, href, o){
  o = o||{}; var R = B && B.R[key];
  var card=o.layout==='home' ? function(opts){return homeFigure(vzCard(opts));} : vzCard;
  if (!R) return card({title:esc(place)+' 예산', body:'<p class="vz-na">이 지역은 예산 자료가 아직 없어요</p>'});
  var yi = B.years.indexOf(B.base), T = R.T && R.T[yi];
  var parts = BUD_FIX.map(function(c){ var i = B.F.map(function(f){ return f[0]; }).indexOf(c); return {k:B.F[i][1], v:R.F[i]||0, c:B.F[i][3]}; });
  var tot = (R.F||[]).reduce(function(a,v){ return a+(v||0); }, 0), fixed = parts.reduce(function(a,p){ return a+p.v; }, 0);
  parts.push({k:'그 밖 분야', v:Math.max(0, tot - fixed)});
  var W = fmtWon, sz = UI.vizSize(o.big ? 'stackBig' : 'stack');
  var body = vzStackMini(parts, {top:4, h:sz.h, fmt:function(v){ return W(v*1e6); }, total:tot, label:place+' '+B.base+'년 본예산 분야: '+parts.map(function(p){ return p.k+' '+Math.round(p.v/tot*100)+'%'; }).join(', ')});
  var rows = B.F.map(function(f, i){ return [f[1], W((R.F[i]||0)*1e6), (tot ? Math.round((R.F[i]||0)/tot*1000)/10 : 0)+'%']; }).filter(function(r, i){ return R.F[i]; });
  UI.note('bud26', '본예산', {basis:['일반·특별회계 세출 총계(기금 제외)예요. 해마다 처음 세운 본예산이에요.'], caution:[B.base+'년 본예산은 '+(B.base-1)+'년 말, 민선 9기 취임(2026-07-01) 전에 민선 8기 집행부가 짰어요. 연임한 단체장이 아니라면 지금 단체장이 늘리거나 줄인 예산이 아니에요.']});
  return card({title:esc(place)+' '+B.base+'년 예산', href:href, big:T ? esc(W(T*1e6)) : '', body:body, tag:'취임 전 편성', info:'bud26', meta:R.x ? '광주+전남 합산 자료' : '',
    table:vzTable(place+' '+B.base+'년 본예산 분야별', ['분야','금액','비중'], rows), attrs:' data-viz="budget"'});
}
/* 인천 개편 구: 동 이름으로 새 구청장 고르기 */
function headForDong(cd, dong, heads){
  if (!heads || heads.length < 2 || !dong) return null;
  var pick = null;
  if (cd==='2811000') pick = /^(영종|운서|용유)/.test(dong) ? '영종구' : '제물포구';
  else if (cd==='2818000') pick = /^(검단|불로대곡|원당|당하|오류왕길|마전|아라)/.test(dong) ? '검단구' : '서구';
  var i = heads.map(function(x){ return x.area; }).indexOf(pick);
  return i >= 0 ? i : null;
}
/* 개편 구: 살림 숫자는 개편 전 옛 구 기준 */
function oldGuNote(cd){ var b = D.basic[cd]; var hs = (LOCAL && LOCAL.heads[cd]) || []; return b && hs.some(function(x){ return x.area && x.area!==b.name; }) ? '개편 전 옛 '+b.name+' 기준' : ''; }
/* 공약 제목 앞의 "(경제)" 같은 분야 머리말: 분야 라벨과 겹치면 화면에서만 뺀다(원문은 시트에 그대로) */
function plTitleShort(t){ return String(t||'').replace(/^\s*[\(\[]\s*[^\)\]]{1,10}[\)\]]\s*/, ''); }

/* 동명이인(박지원 2명)은 이름 대신 의원 코드로 연다 */
function memKey(m){ var L = MEMBERS && MEMBERS.list; if (L && L.filter(function(x){ return x.name===m.name; }).length>1) return m.cd; return m.name; }
function memFind(key){ var L = (MEMBERS && MEMBERS.list) || []; return L.filter(function(x){ return x.cd===key; })[0] || L.filter(function(x){ return x.name===key; })[0] || null; }
function memHref(m){ return '#/의원/'+encodeURIComponent(memKey(m)); }
function dgToast(msg){ var t = document.getElementById('dgToast'); if (!t){ t = document.createElement('div'); t.id = 'dgToast'; t.setAttribute('role','status'); document.body.appendChild(t); } t.textContent = msg; t.classList.add('on'); clearTimeout(t.__t); t.__t = setTimeout(function(){ t.classList.remove('on'); }, 2600); }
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
  var h = '<a class="mcard" href="'+memHref(m)+'" style="--pc:var(--ink3)" aria-label="'+esc(m.name)+' · '+esc(m.party)+' · '+esc(m.dist)+' 상세 보기">';
  h += '<div class="mhd">'+(m.ph?'<span class="mph"><img src="local/'+esc(m.ph)+'" alt="" loading="lazy" width="44" height="56"></span>':'<span class="mph nb">'+esc(m.name.charAt(0))+'</span>');
  h += '<div class="mtx"><div class="mnm">'+esc(m.name)+(MS.sort==='rec' ? memberOfficeLabel(m) : '')+'</div><div class="mpt">'+esc(m.party)+'</div><div class="mdg">'+esc(m.prop?m.party+' 비례대표':m.dist)+'</div></div></div>';
  if (m.tot){
    var cast = m.tot-m.absent, sum = Math.max(1, m.yes+m.no+m.abs);
    h += '<div class="macard"><div class="marow"><span class="mal">표결 참여</span><b>'+(m.part!=null?m.part:'–')+'%</b><em>'+cast.toLocaleString()+'/'+m.tot.toLocaleString()+'</em>'+'</div>';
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
    h += '<div class="mctl"><div class="chiprow" id="mp"><button class="chip sm on" data-p="">전체 '+M.list.length+'</button>'+plist.map(function(p){ return '<button class="chip sm" data-p="'+esc(p)+'">'+esc(p)+' '+parties[p]+'</button>'; }).join('')+'</div>';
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
    h += '<div class="chiprow" style="margin-top:14px"><span class="muted" style="font-size:13px; align-self:center">이 의원의 지역구 동네</span>'+x.cds.map(function(cd){ return '<a class="chip sm" href="'+myHref(cd)+'">'+esc(nameOfCd(cd))+' 한 장</a>'; }).join('')+'</div>';
  }
  h += '</section>';
  h += '<nav class="mtabs" aria-label="의원 기록">'+TABS.map(function(t){ return '<a href="'+base+(t[0]?'/'+encodeURIComponent(t[0]):'')+'"'+(t[0]===tab?' class="on" aria-current="page"':'')+'>'+esc(t[1])+'</a>'; }).join('')+'</nav>';
  if (tab){ h += memberTab(x, tab, M); APP.innerHTML = h; return; }

  var V = x.vote||{}, C = x.cvote||{}, CD = x.cdefect||{}, P = x.prop||{};
  h += '<section><h2>국회에서 한 일 <small>정치인 도감 '+esc(M.meta.gen||'')+' 기준</small></h2><div class="grid g3">';
  h += '<div class="stat"><b>'+pct(V.part)+'</b><span>본회의 표결 참여율 · 중앙값 '+pct(S.medPart)+'<br>기명표결 '+(V.tot||0).toLocaleString()+'건 중 불참 '+(V.absent||0).toLocaleString()+'건</span></div>';
  h += '<div class="stat"><b>'+(CD.rate==null?'—':pct(CD.rate))+'</b><span>쟁점 표결에서 같은 당 다수와 다르게 투표한 비율 · '+(CD.n||0)+'건 중 '+(CD.d||0)+'건 · 중앙값 '+pct(S.medCdef)+'</span></div>';
  h += '<div class="stat"><b>'+(P.n==null?'—':P.n.toLocaleString()+'건')+'</b><span>대표발의 법안 · 통과·반영 '+(P.pass||0)+'건('+pct(P.rate)+') · '+S.n+'명 중앙값 '+S.medProp+'건</span></div>';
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
    h += '<p class="fine">국정감사 발언은 의원당 최대 40건까지 모았어요. 언론 발언은 인용문에서 가장 가까운 이름이 이 의원일 때만 넣었어요. 전체 발언을 주제별로 보려면 <a class="lk" href="#/국회의원발언?q='+encodeURIComponent(x.name)+'">발언 화면에서 이 의원 찾기</a>.</p></section>';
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
/* 엔진 안의 발언 주소(#/발언)는 바깥에서 #/국회의원발언이다. 바깥 #/발언은 네 직책을 모은 화면(speech.js) */
var engineInner = function(h){ return decodeHash(h).replace(/^#\/국회의원발언(?=\/|\?|$)/, '#/발언'); };
var engineOuter = function(h){ return decodeHash(h).replace(/^#\/발언(?=\/|\?|$)/, '#/국회의원발언'); };
function decodeHash(h){ var at = String(h||'').indexOf('?'), p = at<0 ? String(h||'') : h.slice(0,at); try{ p = decodeURIComponent(p); }catch(e){} return p+(at<0 ? '' : h.slice(at)); }
var ENGINE_RE = /^#\/(의원|국회의원발언|법안|내의원)(\/|\?|$)/;   /* 표결 매칭은 새 화면(renderMatch) */   /* 의원 카드·의원 상세·발언·법안·매칭은 정치인 도감 엔진 그대로. 지역구 지도는 합친 지도(renderMap) */
function engineHost(){
  var host = document.getElementById('engHost');
  if (!host){
    host = document.createElement('div'); host.id = 'engHost'; host.hidden = true;
    host.innerHTML = '<div id="engBar" class="wrap" hidden><div class="searchbox engsb"><span class="ico"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5 18 18"/></svg></span><input id="engQ" placeholder="우리 동네 국회의원 찾기: 동 이름이나 시·군·구 (예: 옥수동, 수원시)" autocomplete="off" aria-label="우리 동네 찾기"><div class="suggest" id="engSg" hidden role="listbox"></div></div><a class="engcta" href="#/매칭">실제 쟁점 법안에 투표하고 나와 같은 표결을 한 국회의원 찾기</a></div>'
      + '<header id="engRecord" hidden></header><div id="engLoad" class="skel" style="padding:40px 0">국회 기록을 불러오는 중이에요. 처음 한 번은 조금 걸려요…</div>';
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
  if (!ENG.frame || ENG.sheet || document.getElementById('engHost').hidden) return;
  /* 스크롤 위치와 상관없이: 문서에서 iframe이 시작하는 자리 기준 */
  var top = ENG.frame.getBoundingClientRect().top + window.scrollY;
  var tbH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tabbarH')) || 0;
  var height = Math.max(1, Math.floor(window.innerHeight - Math.max(0, top) - tbH))+'px';
  if (ENG.frame.style.height !== height) ENG.frame.style.height = height;
}
function engineTheme(){
  if (!ENG.ready) return;
  try{
    var doc = ENG.frame.contentDocument, r = doc.documentElement;
    var t = document.documentElement.getAttribute('data-theme');
    if (t) r.setAttribute('data-theme', t); else r.removeAttribute('data-theme');
    var route = decodeURIComponent(location.hash || '');
    var record = !ENG.sheet && /^#\/(법안|국회의원발언)(\/|\?|$)/.test(route);
    r.classList.toggle('dg-record-shell', record);
    r.dataset.recordKind = /^#\/법안/.test(route) ? 'bills' : 'speech';
    r.dataset.shellUi = document.documentElement.dataset.ui || 'app';
    if (!record) return;
    var shell = getComputedStyle(document.documentElement);
    ['bg','panel','ink','ink2','ink3','accent'].forEach(function(k){ r.style.setProperty('--shell-'+k, shell.getPropertyValue('--'+k)); });
    r.style.setProperty('--shell-line', shell.getPropertyValue('--rule'));
    r.style.setProperty('--shell-line2', shell.getPropertyValue('--rule2'));
    r.style.setProperty('--shell-font', getComputedStyle(document.body).fontFamily);
    r.style.setProperty('--shell-width', shell.getPropertyValue('--web-width') || '1280px');
    if (!doc.getElementById('dgRecordShell')){
      var st = doc.createElement('style'); st.id = 'dgRecordShell';
      st.textContent = [
        'html.dg-record-shell:not(.sheetmode){scrollbar-width:none;--bg:var(--shell-bg);--panel:var(--shell-panel);--ink:var(--shell-ink);--ink2:var(--shell-ink2);--ink3:var(--shell-ink3);--accent:var(--shell-accent);--line:var(--shell-line);--line2:var(--shell-line2)}',
        'html.dg-record-shell:not(.sheetmode) body{font-family:var(--shell-font);background:var(--bg)}',
        'html.dg-record-shell:not(.sheetmode) body>.toolbar{padding:20px 20px 0;margin:0 auto 12px;max-width:1280px;box-sizing:border-box;box-shadow:none;background:var(--bg);position:static}',
        'html.dg-record-shell:not(.sheetmode)[data-record-kind="bills"] :is(#qtCtl,#qtMeta):empty{display:none!important}',
        'html.dg-record-shell:not(.sheetmode) #alphaNav:empty{display:none}',
        'html.dg-record-shell:not(.sheetmode) main.wrap{padding:0 20px 32px}',
        'html.dg-record-shell:not(.sheetmode) :is(.seslist,.sesmain,.qthead,.qtc){box-shadow:none;border-radius:8px}',
        'html.dg-record-shell:not(.sheetmode) .sesmain{max-height:none;overflow:visible}',
        'html.dg-record-shell:not(.sheetmode) .seswrap{margin-top:0}',
        'html.dg-record-shell:not(.sheetmode)[data-shell-ui="web"] :is(body>.toolbar,main.wrap){width:var(--shell-width);max-width:none;padding-inline:0}',
        'html.dg-record-shell:not(.sheetmode)[data-shell-ui="web"] .idx{padding-inline:max(0px,calc((100% - var(--shell-width))/2))}',
        'html.dg-record-shell:not(.sheetmode)[data-shell-ui="app"] .seslist{max-height:180px}',
        '@media(min-width:600px) and (max-width:839px){html.dg-record-shell:not(.sheetmode)[data-shell-ui="app"] :is(body>.toolbar,main.wrap){max-width:600px}}',
        '@media(max-width:520px){html.dg-record-shell:not(.sheetmode)[data-record-kind="speech"] #toolbar{',
        '  --ch:44px;flex-wrap:wrap;gap:8px;reading-flow:flex-visual;',
        '  #q{order:1;flex:1 0 100%;min-width:0}',
        '  #qtCtl:not([hidden]){display:contents}',
        '  #srcbar{order:2;flex:1 0 100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));height:44px;border:0}',
        '  #srcbar button{min-width:0;height:44px;padding:0 3px;border-block:1px solid var(--line)}',
        '  #srcbar button:first-child{border-inline-start:1px solid var(--line);border-radius:8px 0 0 8px}',
        '  #srcbar button:last-child{border-inline-end:1px solid var(--line);border-radius:0 8px 8px 0}',
        '  #srcbar button:focus-visible{outline:2px solid var(--accent);outline-offset:-3px}',
        '  #srcbar em{margin-left:1px}',
        '  #qtSortSel{order:3;flex:1 1 0;min-width:0;height:44px}',
        '  #qtMeta{order:3;flex:0 0 auto;width:auto;margin-left:0}',
        '}}'
      ].join('\n');
      doc.head.appendChild(st);
    }
  }catch(e){}
}
function engineHook(){
  var cw = ENG.frame.contentWindow;
  ENG.ready = true;
  ENG.stamp = localStorage.getItem(STAR_K)+'|'+localStorage.getItem(CMP_K);
  if (ENG.sheet){ try{ cw.document.documentElement.classList.add('sheetmode'); }catch(e){} }
  var ld = document.getElementById('engLoad'); if (ld) ld.remove();
  /* 엔진 안 검색칸에서 글자를 넣는 동안에도 아래 탭바를 숨긴다 */
  try{ if (!cw.__kbdHook){ cw.__kbdHook = 1; var isT = function(el){ return el && (el.tagName==='TEXTAREA' || (el.tagName==='INPUT' && !/^(checkbox|radio|button|submit|range|color|file|image|reset)$/i.test(el.type||''))); };
    cw.document.addEventListener('focusin', function(e){ if (isT(e.target) && window.tabbarKbd) window.tabbarKbd(true); });
    cw.document.addEventListener('focusout', function(){ setTimeout(function(){ if (!isT(cw.document.activeElement) && window.tabbarKbd) window.tabbarKbd(false); }, 60); }); } }catch(e){}
  engineTheme();
  /* 엔진 안에서 의원을 누르면 이 페이지의 의원 화면으로.
     옛 앱은 데이터를 다 받은 뒤 open()을 여러 번 다시 정의하므로, 바뀔 때마다 다시 끼운다. */
  /* 엔진 주소 → 바깥 주소 (기록만 바꾸고 다시 그리지 않음) */
  function up(){
    if (ENG.mute || ENG.retSum?.wrap && (ENG.retSum.closing || !cw.document.getElementById('sheet')?.classList.contains('on'))) return;
    var hh = document.getElementById('engHost'); if (!hh || hh.hidden) return;
    if (ENG.sheet && (ENG.mode==='cmp' || ENG.mode==='bill')) return;
    var h = cw.location.hash || '';
    if (/^#\/발언(\/|\?|$)/.test(decodeHash(h))) h = encodeURI(decodeHash(engineOuter(h)).split('?')[0])+(h.indexOf('?')<0 ? '' : h.slice(h.indexOf('?')));
    var dh = h; try{ dh = decodeURIComponent(h); }catch(e){}
    if (/^#\/매칭/.test(dh)){ location.hash = '#/매칭'; return; }
    /* 동명이인은 바깥 주소에 의원 코드를 남긴다 */
    if (ENG.sheet && ENG.focusCd){ var mk0 = memFind(ENG.focusCd); if (mk0 && memKey(mk0)!==mk0.name && dh.indexOf('#/의원/'+mk0.name)===0){ dh = '#/의원/'+mk0.cd+dh.slice(('#/의원/'+mk0.name).length); h = encodeURI(dh); } }
    /* #/법안은 셸의 개요 주소라서, 엔진이 회기를 고르기 전의 짧은 주소는 표결 목록 주소로 바꿔 적는다 */
    if (/^#\/법안\/?$/.test(dh)) { dh = VOTES_ROUTE; h = encodeURI(dh); }
    if (ENGINE_RE.test(dh) && h !== location.hash){ try{ history.replaceState(null, '', h); }catch(e){} syncTabs(dh); }
  }
  /* 방문 기록은 사용자가 엔진 안에서 직접 누른 이동만 쌓는다. 의안 주소를 열거나 뒤로 가면 엔진이 회기를 찾아 주소를 스스로 고치는데,
     그것까지 새 기록으로 쌓이면 뒤로 가기가 그 자리에서 되풀이된다. 그때는 지금 기록을 바꿔 쓴다 */
  ENG.act = 0;
  ['pointerdown','click','keydown'].forEach(function(t){ cw.addEventListener(t, function(e){ if (e.isTrusted) ENG.act = Date.now(); }, true); });
  cw.addEventListener('popstate', function(){ ENG.act = 0; }, true);
  var oRep = cw.history.replaceState;
  ['pushState','replaceState'].forEach(function(k){ var o = cw.history[k]; cw.history[k] = function(){ var r = (ENG.sheet || Date.now()-ENG.act > 1500 ? oRep : o).apply(cw.history, arguments); setTimeout(up, 0); return r; }; });
  cw.addEventListener('hashchange', up); cw.addEventListener('popstate', up);
  engineFit(); engineFind();
  if (ENG.sheet && ENG.afterReady){ var f = ENG.afterReady; ENG.afterReady = null; f(); }
}
function engineRecordSwitch(route){
  const header=document.getElementById('engRecord');
  if(!header)return;
  const entry=UI.NAV.resolve(route), show=!ENG.sheet && ['memberSpeech','bills'].includes(entry.id);
  const kind=!show?'':entry.id==='bills'?'bills':'speech';
  if(header.dataset.kind===kind)return;
  header.dataset.kind=kind;
  header.hidden=!show;
  header.innerHTML=show?'<h1 class="rec-title">'+UI.e(kind==='bills'?'본회의 표결':entry.title)+'</h1>'+UI.recordSwitch(kind,kind==='bills'?'votes':'asm'):'';
}
function syncTabs(dh){
  var bar = document.getElementById('engBar'); if (bar){ var was = bar.hidden; bar.hidden = !/^#\/의원(\?|$)/.test(dh); if (was !== bar.hidden) requestAnimationFrame(engineFit); }
  engineRecordSwitch(dh);
  if (typeof setTabs==='function') setTabs(dh);
}
/* 엔진을 다시 받을 때 방문 기록을 늘리지 않는다 (src를 바꾸면 기록이 하나 더 쌓여 뒤로 가기가 옛 엔진으로 간다) */
function engineReload(hash){ var u = new URL(ENGINE_URL + '&v=' + LOCAL_V + '&s=' + Date.now() + hash, document.baseURI).href; ENG.ready = false; try{ ENG.frame.contentWindow.location.replace(u); }catch(e){ ENG.frame.src = u; } }
function engineFullIfSliced(hash){ if (ENG.frame && frameM()){ ENG.fm = null; engineReload(hash||'#/의원'); return true; } return false; }
/* ---- 본회의 표결 목록(#/법안/표결): 언제나 최신 회기에서 시작한다 ---- */
var VOTES_ROUTE = '#/법안/표결';
function engineVotesHash(){
  var items = ENG.frame.contentDocument.querySelectorAll('#seslist .sesitem');
  var latest = Array.from(items).find(function(x){ return !/처리 0건/.test(x.textContent); });
  return latest ? encodeURI('#/법안/회기/'+latest.dataset.s) : encodeURI(VOTES_ROUTE);
}
/* 개요의 검색어를 엔진 검색칸으로 넘긴다. 주소에는 남기지 않는다 */
function engineSearch(text){ ENG.find = text; location.hash = VOTES_ROUTE; }
function engineFind(tries){
  if (ENG.find==null || ENG.sheet) return;
  var doc = ENG.ready && ENG.frame.contentDocument, q = doc && doc.getElementById('q');
  if (!q || !doc.querySelector('#sesmain>*')){ if ((tries||0) < 200) setTimeout(function(){ engineFind((tries||0)+1); }, 150); return; }
  ENG.frame.contentWindow.CURBILL = null;   /* 앞서 펼친 의안이 검색 결과 주소에 따라붙지 않게 */
  q.value = ENG.find; ENG.found = !!ENG.find; ENG.find = null;
  q.dispatchEvent(new (ENG.frame.contentWindow.Event)('input'));
}
function renderEngine(hash){
  engineFullIfSliced(hash);
  if (!hash || hash==='#' || hash==='#/') hash = '#/의원';
  var outer = hash; hash = /^#\/국회의원발언/.test(decodeHash(hash)) ? engineInner(hash) : hash;
  var host = engineHost();
  ENG.sheet = false; host.classList.remove('eng-sheet'); document.body.classList.remove('sheet-on');
  try{ ENG.frame && ENG.frame.contentDocument.documentElement.classList.remove('sheetmode'); }catch(e){}
  APP.hidden = true; host.hidden = false; document.body.classList.add('eng-on');
  if (ENG.frame && ENG.ready && ENG.stamp !== localStorage.getItem(STAR_K)+'|'+localStorage.getItem(CMP_K)) engineReload(hash);
  var titles = {'국회의원발언':'국회의원 발언','법안':'본회의 표결','매칭':'표결 매칭','지역구':'지역구 지도','내의원':'내 의원'};
  var dh = outer; try{ dh = decodeURIComponent(outer); }catch(e){}
  var votesTop = dh.replace(/\/$/,'')===VOTES_ROUTE;
  /* 개요에서 넘긴 검색어는 표결 목록, 회기, 의안을 새로 열거나 발언으로 옮길 때 지운다(남으면 고른 의안이 펼쳐지지 않는다). 뒤로 가기에서는 남긴다 */
  if (ENG.find==null && ENG.ready && (POP_NAV ? ENG.found && !/^#\/법안\//.test(dh) : ENG.found || /^#\/법안\/.*의안\//.test(dh))){ ENG.found = false; ENG.frame.contentDocument.getElementById('q').value = ''; }
  var slug = (dh.match(ENGINE_RE)||[])[1];
  document.title = slug==='의원' ? '정치인 도감 · 국회부터 우리 동네까지' : (titles[slug]||'국회 기록')+' · 정치인 도감';
  document.getElementById('engBar').hidden = !/^#\/의원(\?|$)/.test(dh);
  engineRecordSwitch(dh);
  if (!ENG.frame){
    ENG.frame = document.createElement('iframe');
    ENG.frame.title = '국회 기록'; ENG.frame.setAttribute('loading','eager');
    ENG.frame.style.cssText = 'display:block; width:100%; border:0; background:transparent';
    ENG.frame.src = ENGINE_URL + '&v=' + LOCAL_V + hash;   /* 화면 코드가 바뀌면 엔진 파일도 새로 받게 */
    loadMembers();   /* 엔진 안에서 의원을 누르는 즉시 이동하도록 미리 받아 둔다 */
    ENG.frame.addEventListener('load', engineHook);
    host.appendChild(ENG.frame);
    window.addEventListener('resize', engineFit);
    new MutationObserver(engineTheme).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme','data-ui']});
  } else if (ENG.ready){
    var cw = ENG.frame.contentWindow;
    if (votesTop){ hash = engineVotesHash(); cw.CURBILL = null; }
    if (cw.location.hash !== hash){
      ENG.mute = true; ENG.act = 0;
      try{ cw.history.replaceState(null, '', hash); if (typeof cw.applyRoute==='function') cw.applyRoute(); else cw.location.hash = hash; }catch(e){ cw.location.hash = hash; }
      ENG.mute = false;
    }
  }
  engineTheme(); engineFind();
  requestAnimationFrame(engineFit);
}
function hideEngine(){
  var host = document.getElementById('engHost');
  if (ENG.sheet){ try{ var cw0 = ENG.frame.contentWindow; cw0.location.replace(cw0.location.href.split('#')[0] + '#/의원'); }catch(e){} closeSheetOverlay(true); }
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
  var here=location.hash, request={}; APP.mapRequest=request;
  APP.innerHTML = '<div class="skel">지도를 그리는 중이에요…</div>';
  Promise.all([loadLocal(), MapRenderer.loadAtlas('index'), MapRenderer.loadAtlas(mode==='dist'?'district':'tax')]).then(function(a){
    if (APP.mapRequest!==request || location.hash!==here) return;
    var L=a[0], index=a[1], topic=a[2];
    /* 들어오자마자 전국 지도가 한 화면에 보이게: 제목·설명은 한 줄로 줄이고 설명은 지도 아래로 (2026-12-05) */
    var h = '<section class="umsec geo-explorer">';
    h += '<div class="umbar"><h1 class="umh1">지도</h1><div class="seg2" id="umode" role="tablist" aria-label="지도 보기">'
       + '<button role="tab" data-m="dist" aria-selected="'+(mode==='dist')+'"><span class="umL">국회의원 지역구</span><span class="umS">의원 지역구</span></button>'
       + '<button role="tab" data-m="tax" aria-selected="'+(mode==='tax')+'"><span class="umL">시·군·구 세금 등급</span><span class="umS">세금 등급</span></button></div>'+UI.infoBtn('mapHow', '지도')
       + '</div>';
    h += '<div class="geo-controls"><label for="geoSearch" class="sr-only">지역 또는 의원 이름 검색</label><input id="geoSearch" type="search" placeholder="지역 또는 의원 이름" autocomplete="off" aria-controls="geoResults"><div id="geoResults" hidden></div><div class="geo-tools"><label>시·도 <select id="geoProvince"><option value="">전국</option>';
    const provinces=['서울','경기','인천','부산','대구','광주','대전','울산','세종','충북','충남','전북','전남','경북','경남','강원','제주'];
    h += provinces.map(s=>'<option>'+s+'</option>').join('')+'</select></label><label class="umchk"><input type="checkbox" id="uover"> <span id="uoverT">'+(mode==='dist'?'시·군·구 경계 비교':'지역구 경계 비교')+'</span></label></div></div>';
    h += '<div class="map-jump" id="mjump"><button data-zm="in" aria-label="확대">+</button><button data-zm="out" aria-label="축소">−</button><button data-z="">전국</button><button type="button" id="geoInfo">선택 정보</button>';
    h += '</div>';
    h += '<div class="umwrap"><div><div id="map-wrap"><svg id="map" role="group" tabindex="0" aria-label="지도: 방향키 이동, 플러스와 마이너스 확대·축소, Home 전국, Escape 선택 해제" aria-describedby="geoHelp"></svg><div class="umleg tn" id="ulegend" role="note" aria-label="범례"></div></div><p class="fine" id="unote" style="margin-top:8px"></p></div><aside id="upanel" aria-label="선택한 지역" tabindex="-1"></aside></div><p id="geoHelp" class="ui-fine">지역을 누르거나 이름으로 선택하세요. 끌어서 옮기고, 두 손가락이나 휠로 확대해요.</p><p id="geoStatus" class="sr-only" role="status"></p>';
    UI.note('mapHow', '지도 쓰는 법', {how:['기본 화면은 한 가지 경계만 표시합니다. 비교를 켜면 다른 기준의 경계를 점선으로 겹칩니다.', '지역구는 정당색, 공석은 사선 무늬, 세금은 기존 등급색으로 구분해요.', '지역을 누르면 그곳의 국회의원, 구청장, 세금 등급, 동네 한 장이 나와요.', '끌어서 옮기고, 두 손가락이나 휠로 확대해요.']});
    UI.note('taxGrade', '세금 성적표 등급', {basis:['시·군·구 226곳을 세금 성적표 등급으로 칠했어요.', '점수는 같은 유형끼리 비교한 백분위 평균이에요.']});
    h += UI.src('<p class="ui-fine"><b>두 지도를 어떻게 겹쳤나요</b><br>시·군·구는 통계청 SGIS·vuski의 2024-04-01 행정동 경계를 합친 그림이며, 제22대 지역구는 오마이뉴스의 2024년 선거구 경계예요. 두 경계를 같은 한국 통합좌표계로 투영했습니다. 인천과 광주·전남은 이후 개편 전 경계예요. 세금 등급은 같은 유형(구·시·군)끼리 매긴 등급이에요. '+esc(D.meta.notes.grade||'')+'</p>', '지도 경계 · 겹친 방법');
    h += '</section>';
    APP.innerHTML = '<section class="pg" data-pg="map"><div class="pg-viz">'+h+'</div><aside class="pg-side"></aside><div class="pg-detail" data-empty="1"></div></section>';
    unifiedMap(mode, zoomSido ? decodeURIComponent(zoomSido) : null,L,index,topic);
  }).catch(function(){ if(APP.mapRequest!==request||location.hash!==here)return;APP.innerHTML='<p>지도 데이터를 불러오지 못했어요.</p><button type="button" class="ui-btn" id="geoRetry">다시 시도</button>';document.getElementById('geoRetry').onclick=()=>renderMap(mode,zoomSido); });
}

function unifiedMap(mode, zoomSido, L, M, topic){
  var DM=topic.f?topic:{f:[]}, idx=topic.mun?buildMapIdx(topic):[];
  async function ensureLayers(which,compare){
    if((which==='dist'||compare)&&!DM.f.length)DM=await MapRenderer.loadAtlas('district');
    if((which==='tax'||compare)&&!idx.length)idx=buildMapIdx(await MapRenderer.loadAtlas('tax'));
  }
  var svg = document.getElementById('map'), tip = document.getElementById('gtip'), panel = document.getElementById('upanel');
  var VB0 = M.vb.slice(), curVB = VB0.slice(), over = false, sel = null;
  var posWrite=0, stateTimer=0, pendingView;
  var panes=document.querySelector(".geo-explorer"), search=document.getElementById("geoSearch"), results=document.getElementById("geoResults"), province=document.getElementById("geoProvince"), status=document.getElementById("geoStatus");
  var G2D = {};   /* 시군구 코드 → 지역구들 */
  Object.keys(L.index).forEach(function(cd){ L.index[cd].forEach(function(d){ (G2D[d.sg] = G2D[d.sg] || []).push({cd:cd, part: L.index[cd].length>1, n:d.n}); }); });
  function draw(){
    var p = [];
    p.push('<defs><pattern id="dg-vacant" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--bg2)"/><path d="M0 0v5" stroke="var(--ink3)" stroke-width="1.5"/></pattern><pattern id="geo-unknown" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="var(--bg2)"/><circle cx="1" cy="1" r=".6" fill="var(--ink3)"/></pattern></defs><g id="mFill">');
    idx.forEach(function(x, i){
      var g = x.b && x.b.report && x.b.report.grade;
      if (mode==='tax') p.push('<path class="mn" data-i="'+i+'" d="'+x.u.d+'" fill="'+(g?GRADE_FILL[g]:'url(#geo-unknown)')+'" opacity="'+(g?0.92:0.5)+'" aria-hidden="true" aria-label="'+esc(x.u.s+' '+x.u.n+(g?' 세금 '+g+'등급':''))+'"></path>');
      else if(!over) return;
    });
    p.push('</g><g id="dFill">');
    DM.f.forEach(function(f, i){
      var r = L.reps[f.c] || {};
      if (mode==='dist') p.push('<path class="dn'+(r.vacant?' is-vacant':'')+'" data-k="'+i+'" style="--geo-party:'+pcol(r.party)+'" d="'+f.d+'" fill-rule="evenodd" aria-hidden="true" aria-label="'+esc(f.n+' · '+(r.vacant?'공석':r.name+' · '+r.party))+'"></path>');
      else if (over) p.push('<path class="dl" d="'+f.d+'" fill-rule="evenodd"></path>');
    });
    p.push('</g>');
    if (mode==='dist' && over){ p.push('<g id="gLine" aria-hidden="true">'); idx.forEach(function(x){ p.push('<path class="gl" d="'+x.u.d+'"></path>'); }); p.push('</g>'); }
    p.push('<g id="mLine">'); M.sido.forEach(function(s2){ p.push('<path class="sd" d="'+s2.d+'"></path>'); }); p.push('</g>');
    p.push('<g id="selL"></g><g id="mLbS">'); M.sido.forEach(function(s2){ p.push('<text x="'+s2.lb[0]+'" y="'+s2.lb[1]+'" text-anchor="middle">'+esc(s2.s)+'</text>'); }); p.push('</g><g id="mLbM"></g>');
    svg.innerHTML = p.join('');
    var lg = document.getElementById('ulegend');
    if (mode==='dist'){
      var cnt = {}; DM.f.forEach(function(f){ var r=L.reps[f.c]||{}; var k=r.vacant?'공석':r.party||'자료 없음'; cnt[k]=(cnt[k]||0)+1; });
      lg.innerHTML = '<b class="umlh">전국 지역구 254곳</b>' + Object.keys(cnt).sort(function(a,b){ return cnt[b]-cnt[a]; }).map(function(k){ return '<span><i class="'+(k==='공석'?'vacancy':'')+'" style="--geo-party:'+pcol(k)+'"></i>'+esc(k)+' '+cnt[k]+'</span>'; }).join('');
      document.getElementById('unote').innerHTML = '<span class="vz-meta" style="margin:0">지역구 254곳 · 비례대표 46명은 지도에 없음</span>';
    } else {
      var gc = {A:0,B:0,C:0,D:0}; Object.keys(D.basic).forEach(function(cd){ var g = D.basic[cd].report && D.basic[cd].report.grade; if (g) gc[g]++; });
      lg.innerHTML = '<b class="umlh">세금 성적표 등급 (전국)</b><span><i style="background:'+GRADE_FILL.A+'"></i>A (75+) '+gc.A+'곳</span><span><i style="background:'+GRADE_FILL.B+'"></i>B (50+) '+gc.B+'곳</span><span><i style="background:'+GRADE_FILL.C+'"></i>C (25+) '+gc.C+'곳</span><span><i style="background:'+GRADE_FILL.D+'"></i>D (25 미만) '+gc.D+'곳</span>'+(over?'<span class="umsep"><i class="dash"></i>지역구 경계</span>':'');
      document.getElementById('unote').innerHTML = '<span class="vz-meta" style="margin:0">시·군·구 226곳 · 같은 유형끼리 견준 등급</span>'+UI.infoBtn('taxGrade', '세금 성적표 등급');
    }
    if (sel) highlight(sel);
    setVB(curVB);
  }
  function setVB(vb){
    curVB = vb; svg.setAttribute('viewBox', vb.join(' '));
    clearTimeout(stateTimer);stateTimer=setTimeout(store,200);
    /* 지도는 상자 안에 가로·세로 중 좁은 쪽에 맞춰 들어가므로, 실제 화면 배율(getScreenCTM)로 글자 크기를 정한다 */
    var ctm = svg.getScreenCTM(), u = ctm && ctm.a ? 1/ctm.a : vb[2]/svg.clientWidth, k = vb[2]/VB0[2];
    var occupied=[];
    function reserve(x,y,hw,hh){
      var box=[x-hw,y-hh,x+hw,y+hh];
      if(box[0]<vb[0]||box[1]<vb[1]||box[2]>vb[0]+vb[2]||box[3]>vb[1]+vb[3])return false;
      if(occupied.some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1]))return false;
      occupied.push(box);return true;
    }
    var focus=sel&&(sel.t==='d'?DM.f[sel.i]:idx[sel.i]?.u);
    var label=focus?.n?.replace(/^\S+\s/,'')||'';
    var focusLabel='';
    if(focus?.lb&&label&&reserve(focus.lb[0],focus.lb[1],(label.length*7+6)*u,10*u))focusLabel='<text class="rl geo-current-name" x="'+focus.lb[0]+'" y="'+focus.lb[1]+'" dominant-baseline="central" text-anchor="middle" style="font-size:'+(14*u)+'px;stroke-width:'+(4*u)+'px">'+esc(label)+'</text>';
    svg.querySelectorAll('#mLbS text').forEach(function(t){
      var shown=k>.62&&reserve(+t.getAttribute('x'),+t.getAttribute('y'),(t.textContent.length*6+3)*u,8*u);
      t.style.fontSize=(12*u).toFixed(4)+'px';t.style.strokeWidth=(3*u).toFixed(4)+'px';t.style.opacity=shown?'1':'0';
    });
    var legEl = document.getElementById('ulegend'), legR = legEl && legEl.offsetParent ? legEl.getBoundingClientRect() : null;
    var frag = focusLabel, list = mode==='dist' ? DM.f.map(function(f){ return {lb:f.lb, w:f.bb[2], t:f.n.replace(/^\S+\s/,'')}; }) : idx.map(function(x){ return {lb:x.u.lb, w:x.u.bb[2], t:x.u.n}; });
    list.forEach(function(x){
      var wpx = x.w/u, fs = Math.min(14, 12 + (wpx-60)/80); if (wpx < 56 || k > 0.6) return;
      /* 글자가 그 구역 폭 안에 들어갈 때만 이름을 단다 (넘치면 이웃 구역과 겹친다) */
      if (x.t.length*fs*0.95 + 8 > wpx) return;
      var hw = (x.t.length*fs*0.95/2 + 4)*u, hh = (fs/2 + 3)*u;
      if (x.lb[0]-hw<vb[0]||x.lb[0]+hw>vb[0]+vb[2]||x.lb[1]-hh<vb[1]||x.lb[1]+hh>vb[1]+vb[3]) return;
      if (legR && ctm){ var sx = ctm.a*x.lb[0]+ctm.e, sy = ctm.d*x.lb[1]+ctm.f, hwp = hw/u, hhp = hh/u; if (sx+hwp > legR.left-4 && sx-hwp < legR.right+4 && sy+hhp > legR.top-4 && sy-hhp < legR.bottom+4) return; }
      if(!reserve(x.lb[0],x.lb[1],hw,hh))return;
      frag += '<text class="rl" x="'+x.lb[0]+'" y="'+x.lb[1]+'" text-anchor="middle" dominant-baseline="central" style="font-size:'+(fs*u).toFixed(4)+'px; stroke-width:'+(3*u).toFixed(4)+'px">'+esc(x.t)+'</text>';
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
    return M.sido.find(s=>s.s===sd)?.bb || null;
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
      h += '<a class="upm rc" data-r="compact" href="'+memHref(r)+'">'+(r.ph?'<img src="local/'+esc(r.ph)+'" alt="" width="44" height="56">':'')+'<span><b style="font-size:17px">'+esc(r.name)+'</b> <span class="muted" style="font-size:12.5px">'+esc(r.party)+' · '+esc(r.reele||'')+'</span><br><span class="muted tn" style="font-size:12.5px">표결 참여 '+pct(r.part)+' · 대표발의 '+(r.prop||0)+'건 · 쟁점 이탈 '+(r.cdef==null?'—':pct(r.cdef))+'</span></span></a>';
      h += '<a class="rc" data-r="compact" href="'+memHref(r)+'" style="margin-top:10px">'+esc(r.name)+' 의원 기록</a>';
    }
    if (gs.length){
      h += '<div class="muted" style="font-size:12px; font-weight:700; margin-top:16px">이 지역구에 속한 동네</div><div class="rowset" style="margin-top:6px">';
      gs.forEach(function(g){ h += '<a class="rc" data-r="compact" href="'+myHref(g.cd)+'">'+esc(nameOfCd(g.cd))+(g.part?' 일부('+g.n+'개 동)':'')+UI.CHEV+'</a>'; });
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
      ds.forEach(function(d){ var r = L.reps[d.sg]||{}; h += '<div style="padding:6px 0; border-bottom:1px dashed var(--rule2); font-size:14px">'+(r.vacant?esc(r.dn)+' <span class="muted">공석</span>':UI.row({href:memHref(r),variant:'compact',t:esc(r.name),s:UI.psq(r.party)+esc(r.party)+' · '+esc(r.dn)}))+'</div>'; });
    }
    var hd = cd ? (L.heads[cd]||[]) : [];
    if (hd.length) h += '<div class="muted" style="font-size:12px; font-weight:700; margin-top:14px">'+esc(hd[0].title)+'</div>'+hd.map(function(z){ return '<div style="padding:6px 0; font-size:14px"><b>'+esc(z.name)+'</b> <span class="muted" style="font-size:12.5px">'+esc(z.party)+(hd.length>1?' · '+esc(z.area):'')+'</span></div>'; }).join('');
    h += '<div class="rowset" style="margin-top:12px">'+(key?'<a class="rc" data-r="compact" href="'+myHref(key)+'">우리 동네 한 장</a>':'')+(cd?'<a class="rc" data-r="compact" href="#/gu/'+cd+'">세금·가게 자세히</a>':'<a class="rc" data-r="compact" href="#/sido/'+esc(x.govKey)+'">시·도 살림</a>')+'</div>';
    panel.innerHTML = h;
  }
  const keyOf=()=>mode==='dist'?'district':'tax';
  const getState=()=>history.state?.mapExplore?.[keyOf()];
  function store(){if(!svg.isConnected)return;const old=history.state||{};history.replaceState({...old,mapExplore:{...old.mapExplore,[keyOf()]:{view:curVB,sel,q:search.value,province:province.value,over}}},'');}
  function clear(){sel=null;svg.querySelector('#selL')?.replaceChildren();status.textContent='선택 해제';emptyPanel();setVB(curVB);store();}
  panel.addEventListener('click',function(e){if(e.target.closest('.ump-x'))clear();if(e.target.closest('#geoList')){search.focus();searchItems(true);}});
  function emptyPanel(){panel.innerHTML='<h2>선택 정보</h2><p class="muted">지도에서 지역을 누르거나 목록에서 선택하세요.</p><button type="button" class="ui-tbtn" id="geoList">목록에서 선택</button>';}
  function select(s){
    if(s.t==='d'&&!DM.f[s.i] || s.t==='g'&&!idx[s.i])return;
    sel=s;highlight(s);if(s.t==='d')showDist(s.i);else showGu(s.i);
    panel.insertAdjacentHTML('afterbegin','<button class="ump-x" type="button" aria-label="선택 해제">×</button>');
    status.textContent=panel.querySelector('h3')?.textContent||'';setVB(curVB);store();
  }
  function pick(t){if(t?.classList.contains('dn'))select({t:'d',i:+t.dataset.k});else if(t?.classList.contains('mn'))select({t:'g',i:+t.dataset.i});}
  function normalize(q){return q.normalize('NFC').trim().toLocaleLowerCase('ko');}
  const districtDongs=new Map();Object.values(L.index).flat().forEach(d=>districtDongs.set(d.sg,(districtDongs.get(d.sg)||[]).concat(d.dongs)));
  function inventory(){
    return mode==='dist'?DM.f.map((f,i)=>{const r=L.reps[f.c]||{};return {t:'d',i,s:f.s,title:f.n,sub:r.vacant?'공석':[r.name,r.party].filter(Boolean).join(' · '),keys:(districtDongs.get(f.c)||[]).join(' '),bb:f.bb};}):idx.map((x,i)=>({t:'g',i,s:x.u.s,title:x.u.s+' '+x.u.n,sub:x.b?.report?.grade?'세금 '+x.b.report.grade+'등급':'자료 없음',keys:(L.index[x.cd]||[]).flatMap(d=>d.dongs).join(' '),bb:x.u.bb}));
  }
  function searchItems(all){
    const terms=normalize(search.value).split(/\s+/).filter(Boolean);
    results.hidden=!all&&!terms.length;if(results.hidden)return;
    const entries=inventory().filter(x=>(terms.length||!province.value||province.value===x.s)&&terms.every(t=>normalize(x.title+' '+x.sub+' '+x.keys).includes(t))).sort((a,b)=>a.title.localeCompare(b.title,'ko'));
    results.innerHTML=entries.length?'<p class="ui-fine">'+entries.length+'개 지역</p>'+entries.map(x=>'<button type="button" data-i="'+x.i+'" data-t="'+x.t+'"><b>'+esc(x.title)+'</b><span>'+esc(x.sub)+'</span></button>').join(''):'<p>찾는 지역이 없어요. 시·도 목록에서 골라 보세요.</p>';
  }
  search.addEventListener('input',()=>{searchItems(false);store();});
  search.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='Enter'){const first=results.querySelector('button');if(first){e.preventDefault();e.key==='Enter'?first.click():first.focus();}}if(e.key==='Escape')results.hidden=true;});
  results.addEventListener('keydown',e=>{if(e.key==='Escape'){results.hidden=true;search.focus();return;}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const sibling=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling;if(sibling?.matches('button'))sibling.focus();else search.focus();}});
  results.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,t=b.dataset.t;const x=t==='d'?DM.f[i]:idx[i].u;results.hidden=true;province.value=x.s;zoomTo(x.bb,.28);select({t,i});svg.focus({preventScroll:true});});
  province.addEventListener('change',()=>{results.hidden=true;const bb=sidoBBox(province.value);bb?zoomTo(bb):setVB(VB0.slice());store();});
  document.getElementById('geoInfo').onclick=function(){panel.scrollIntoView({block:'nearest'});panel.focus({preventScroll:true});};
  const restore=getState();if(restore){curVB=restore.view;sel=restore.sel;search.value=restore.q;province.value=restore.province;over=restore.over;document.getElementById('uover').checked=over;}
  draw();emptyPanel();if(sel)select(sel);if(over)ensureLayers(mode,true).then(()=>{if(svg.isConnected)draw();}).catch(()=>{if(svg.isConnected){over=false;document.getElementById('uover').checked=false;}});
  const mo=new MutationObserver(()=>svg.querySelectorAll('#dFill .dn').forEach(p=>p.style.setProperty('--geo-party',pcol(L.reps[DM.f[+p.dataset.k].c]?.party))));
  mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const ro=new ResizeObserver(()=>{if(svg.isConnected)setVB(curVB);});ro.observe(svg);
  requestAnimationFrame(function(){if(!svg.isConnected)return;if(!restore&&zoomSido){province.value=zoomSido;const bb=sidoBBox(zoomSido);if(bb){zoomTo(bb);return;}}setVB(curVB);});
  document.getElementById('umode').addEventListener('click', async function(e){
    var b = e.target.closest('button'); if (!b || b.dataset.m===mode) return;
    try{await ensureLayers(b.dataset.m,over);}catch(_){status.textContent='지도 자료를 불러오지 못했어요.';return;}
    if(!svg.isConnected)return;
    store();mode = b.dataset.m;sel = null;results.hidden=true;
    [].forEach.call(this.children, function(x){ x.setAttribute('aria-selected', x===b); });
    document.getElementById('uoverT').textContent = mode==='dist'?'시·군·구 경계 비교':'지역구 경계 비교';
    try{ history.replaceState(history.state,'', (mode==='dist'?'#/지역구':'#/tax')+(province.value?'/'+encodeURIComponent(province.value):'')); }catch(err){}
    setTabs(location.hash);
    draw();emptyPanel();store();
  });
  document.getElementById('uover').addEventListener('change', async function(){
    if(this.checked)try{await ensureLayers(mode,true);}catch(_){this.checked=false;status.textContent='비교 경계를 불러오지 못했어요.';return;}
    if(!svg.isConnected)return;
    over=this.checked;draw();
  });
  svg.addEventListener('pointermove', function(e){
    if(e.pointerType!=='mouse')return;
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
  function schedule(vb){pendingView=vb;if(!posWrite)posWrite=requestAnimationFrame(()=>{posWrite=0;setVB(pendingView);});}
  var PZ = mapPinch(svg,{get:()=>curVB,set:schedule,base:VB0,min:.03,max:1.6});
  const out=new MutationObserver(()=>{if(svg.isConnected)return;out.disconnect();ro.disconnect();mo.disconnect();PZ.dispose();cancelAnimationFrame(posWrite);clearTimeout(stateTimer);});out.observe(APP,{childList:true});
  function scaleBy(f,x,y){const v=curVB,n=v[2]*f;if(n<VB0[2]*.03||n>VB0[2]*1.6)return;const pt=Number.isFinite(x)?MapRenderer.screen(svg,x,y):null;const cx=pt?.x??v[0]+v[2]/2,cy=pt?.y??v[1]+v[3]/2;setVB([cx-(cx-v[0])*f,cy-(cy-v[1])*f,n,v[3]*f]);}
  /* 2026-12-28 소유자 지시: 지도에 잠금·해제 단계를 두지 않는다. 끌기, 두 손가락, 휠이 언제나 바로 된다.
     지도 가운데가 전국 범위를 벗어나지 않게 해 끌다가 지도를 잃어버리지 않게 한다 */
  const keepIn=v=>[Math.min(VB0[0]+VB0[2],Math.max(VB0[0],v[0]+v[2]/2))-v[2]/2,Math.min(VB0[1]+VB0[3],Math.max(VB0[1],v[1]+v[3]/2))-v[3]/2,v[2],v[3]];
  let drag=null,lastTap=null;
  svg.addEventListener('pointerdown',e=>{if(PZ.active||!e.isPrimary){drag=null;return;}drag={x:e.clientX,y:e.clientY,view:curVB.slice(),target:e.target.closest?.('path.dn,path.mn'),id:e.pointerId,moved:false,unit:1/(svg.getScreenCTM()?.a||1)};});
  svg.addEventListener('pointermove',e=>{if(PZ.active){drag=null;return;}if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)>6){drag.moved=true;svg.classList.add('is-dragging');try{svg.setPointerCapture(e.pointerId);}catch(_){}}if(drag.moved){const v=drag.view,u=drag.unit;schedule(keepIn([v[0]-dx*u,v[1]-dy*u,v[2],v[3]]));}});
  svg.addEventListener('pointerup',e=>{const d=drag;drag=null;svg.classList.remove('is-dragging');if(PZ.active||!d||d.moved||e.pointerId!==d.id)return;if(e.pointerType==='mouse'){pick(d.target);return;}
    const now=performance.now();if(lastTap&&now-lastTap.time<280&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<24){lastTap=null;scaleBy(.5,e.clientX,e.clientY);return;}
    lastTap={time:now,x:e.clientX,y:e.clientY};pick(d.target);
  });
  svg.addEventListener('pointercancel',()=>{drag=null;svg.classList.remove('is-dragging');});
  svg.addEventListener('wheel',e=>{e.preventDefault();scaleBy(e.deltaY>0?1.18:1/1.18,e.clientX,e.clientY);},{passive:false});
  svg.addEventListener('keydown',e=>{const dy=curVB[3]*.1,dx=curVB[2]*.1,v=curVB.slice(), moves={ArrowDown:[0,dy],ArrowUp:[0,-dy],ArrowLeft:[-dx,0],ArrowRight:[dx,0]};
    if(moves[e.key]){e.preventDefault();setVB([v[0]+moves[e.key][0],v[1]+moves[e.key][1],v[2],v[3]]);}else if(['+','=','-','Home','Escape'].includes(e.key)){e.preventDefault();if(e.key==='Home'){province.value='';setVB(VB0.slice());}else if(e.key==='Escape')clear();else scaleBy(e.key==='-'?1.5:1/1.5);}
  });
  document.getElementById('mjump').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.zm)scaleBy(b.dataset.zm==='in'?1/1.5:1.5);else if(b.dataset.z===''){province.value='';setVB(VB0.slice());}});
}

/* ---------- 표결 매칭: 실제 쟁점 법안에 투표하고 내 표결과 비교 찾기 ----------
   쟁점 법안 = 본회의 기명표결에서 반대가 10표 이상 나온 법안 (local/match.json)
   정밀도: ① 다음 문항은 지금 상위 후보 40명 사이에서 찬반이 가장 갈리는 법안 ② 팽팽했던 표결일수록 가중치↑
           ③ 같이 표결한 건수가 적은 의원은 0.5 쪽으로 당겨 과장 방지 */
var MATCH = null, MKEY = 'dg_match_v3';
function loadMatch(){
  if (MATCH) return Promise.resolve(MATCH);
  if (window.MATCH_P) return window.MATCH_P;
  return window.MATCH_P = fetch('local/match.json?v='+LOCAL_V).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){
    j.bills.forEach(function(b){ var p = b.yes/Math.max(1,b.yes+b.nay); b.w = Math.max(0.25, 4*p*(1-p)); });
    MATCH = j; return j;
  }).catch(function(error){
    window.MATCH_P = null;
    throw error;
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
function mNext(MT, sc, st, friend){
  var left = MT.bills.filter(function(b){ return !(b.id in st.ans); });
  if (!left.length) return null;
  const opening = left.find(bill => bill.opening);
  if (opening) return opening;
  if (friend){
    const byId = new Map(left.map(bill => [bill.id,bill]));
    for (const id of friend.keys()) if (byId.has(id)) return byId.get(id);
  }
  const usedTopics = new Set(MT.bills.filter(bill => Object.hasOwn(st.ans, bill.id)).map(bill => bill.topic));
  const newTopics = left.filter(bill => !usedTopics.has(bill.topic));
  if (newTopics.length) left = newTopics;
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

function renderMatch(){
  document.title = '나와 같은 표결을 한 국회의원 · 정치인 도감';
  APP.innerHTML = '<div class="skel">쟁점 법안을 불러오는 중이에요…</div>';
  Promise.all([loadMatch(), loadMembers(), loadLocal().catch(function(){ return null; })]).then(function(a){
    if (!stillOn(/^#\/매칭/)) return;
    const quiz = MatchQuestions.from(a[0]);
    if (quiz.bills.length < MX_PER * MX_ROUNDS) throw new Error('쟁점 표결 기록 부족');
    drawMatch(quiz, a[1], a[2]);
  }).catch(function(){
    if (!stillOn(/^#\/매칭/)) return;
    APP.innerHTML = UI.empty('쟁점 법안을 불러오지 못했어요', '연결을 확인하고 다시 열어 주세요.',
      '<button type="button" class="ui-btn" id="mxRetry">다시 불러오기</button>');
    document.getElementById('mxRetry').onclick = renderMatch;
  });
}
/* ---------- 나와 같은 표결: 3문항씩 3단계 (최대 9문항) ----------
   단계마다 결과를 보여 주고 "3문항 더 답하면 더 좁혀져요"로 다음 단계를 권한다.
   마지막 단계 뒤에는 내가 한 표결 목록(토글: 정당별·비슷한 의원의 실제 선택)을 보여 주고,
   법안을 누르면 법안 탭의 표결 내용(옛 앱 toggleVotes)을 바텀 시트(웹은 팝업)로 띄운다. */
var MX_PER = 3, MX_ROUNDS = 3;
function mTie(sc){ var r = sc.slice().sort(function(a,b){ return b.sim-a.sim; }); if (!r.length || !r[0].n) return 0; var top = r[0].sim; return r.filter(function(x){ return x.n && x.sim >= top-0.03; }).length; }
/* 답한 뒤: 질문 카드가 화면 위로 올라가 있을 때만, 고정 메뉴 바로 아래로 맞춘다 (화면 맨 위에 있으면 그대로) */
function mxScroll(){
  var el = document.querySelector('.mxwrap'); if (!el) return;
  var t = document.querySelector('.mxreshd h1') || el.querySelector('.mxt, .mx-list-head h2');
  if (t){ t.setAttribute('tabindex','-1'); try{ t.focus({preventScroll:true}); }catch(e){} }
  var navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--navH')) || 105, top = el.getBoundingClientRect().top;
  if (t?.closest('.mxreshd')) { window.scrollTo({top:0,behavior:'instant'}); return; }
  if (top >= navH + 4) return;
  window.scrollTo({top: Math.max(0, top + window.scrollY - navH - 12), behavior: 'smooth'});
}
function drawMatch(MT, M, L, justAnswered = false){
  const friend = MatchShare.friend(MT.bills);
  const save = friend ? value => MatchShare.saveFriend(value) : mSave;
  let st = friend ? MatchShare.friendState() || {ans:{},order:[]} : mState();
  st.ties = st.ties || [];
  /* 예전 저장값 정리: 순서에 없는 답은 버리고, 새 흐름의 최대 9문항까지만 남긴다 */
  var valid = {}; MT.bills.forEach(function(b){ valid[b.id] = 1; });
  st.order = (st.order||[]).filter(function(id, i, arr){ return (id in st.ans) && valid[id] && arr.indexOf(id)===i; }).slice(0, MX_PER*MX_ROUNDS);
  var keep = {}; st.order.forEach(function(id){ keep[id] = st.ans[id]; });
  if (Object.keys(keep).length !== Object.keys(st.ans).length){ st.ans = keep; save(st); } else st.ans = keep;
  var sc = mScores(MT, M, st);
  var n = st.order.length, nAns = Object.keys(st.ans).filter(function(k){ return st.ans[k]===1||st.ans[k]===-1; }).length;
  var q = n < MX_PER*MX_ROUNDS ? mNext(MT, sc, st, friend) : null;
  var phase = (!q && n) ? 'final' : (n && n%MX_PER===0 && !st.cont) ? 'result' : 'q';
  var round = phase==='q' ? Math.floor(n/MX_PER)+1 : Math.min(MX_ROUNDS, Math.ceil(n/MX_PER));
  var stepsHtml = '<p class="ui-fine">국민연금, 학교, 주거처럼 실제 본회의에서 찬반이 갈린 안건을 골랐어요. 3문항마다 내 답을 의원들의 표결과 비교해요. 공유하지 않으면 답은 이 기기에만 남아요.</p><ol class="mxsteps" aria-label="진행 단계">'+[1,2,3].map(function(r){ var done = n >= r*MX_PER || (phase==='final' && r<=round); var cur = r===round && !done; return '<li class="'+(done?'done':cur?'cur':'')+'"><b>'+r+'단계</b><span>'+(done?'완료':cur?'진행 중':'3문항')+'</span></li>'; }).join('')+'</ol>';
  const stepLabel = phase==='final' ? '최종 결과' : round+'/3단계';
  var h = phase==='q'
    ? '<section class="mxhero pg-hd"><h1 class="ui-h1" style="margin-bottom:2px">나와 같은 표결을 한 의원 찾기</h1><p class="ui-fine" style="margin-top:0">쟁점 법안 3개에 답하고 내 선택을 의원들의 표결과 비교해요 · '+stepLabel+'</p></section>'
    : `<header class="mxreshd pg-hd"><h1>${n}건에 답했어요 <span>· ${stepLabel}</span></h1></header>`;
  var howHtml = '';
  let shareResult = null, comparison = null, cohort;
  h += '<div class="mxwrap">';
  if (phase==='q'){
    var inR = n % MX_PER;
    if (friend) h += '<p class="mx-friend-banner">친구가 보낸 퀴즈예요 · 3문항 답하면 친구와 몇 건 같은지 알려줘요</p>';
    h += '<div class="rule-card mxq" id="mxq"><div class="mxqhd"><span class="mxqst">'+round+'단계 · 3문항 중 '+(inR+1)+'번째</span><span class="mxdots">'+[0,1,2].map(function(i){ return '<i class="'+(i<inR?'on':i===inR?'cur':'')+'"></i>'; }).join('')+'</span></div>';
    h += '<div class="muted mxmeta">'+(q.topic ? esc(q.topic)+' · ' : '')+esc(q.dt)+' 본회의</div>';
    h += '<h2 class="mxt">'+esc(q.question || q.title || q.name)+'</h2>';
    if (q.easy && q.easy.length) h += '<ul class="mxeasy">'+q.easy.map(function(t){ return '<li>'+easyHTML(t)+'</li>'; }).join('')+'</ul>';
    else h += '<p class="muted">이 법안은 쉬운 설명을 아직 준비하지 못했어요. 원문을 확인해 주세요.</p>';
    h += '<div class="fine">'+esc(q.name)+' · <a class="lk" href="'+esc(q.link)+'" target="_blank" rel="noopener">국회 의안 원문↗</a></div>';
    h += '<div class="mxbtns"><button class="mxb yes" data-a="1">찬성할래요</button><button class="mxb no" data-a="-1">반대할래요</button><button class="mxb skip" data-a="0">잘 모르겠어요</button></div>';
    if (n) h += '<div class="mxsub"><button class="footnote-btn" id="mxUndo">앞 문항 다시</button><button class="footnote-btn" id="mxReset">처음부터</button></div>';
    h += '</div>';
    var lastId = st.order[n-1], last = lastId && MT.bills.filter(function(b){ return b.id===lastId; })[0];
    h += '<div class="ui-accs" style="margin-top:14px">'+UI.acc('어떻게 진행되나요', '3문항씩 3단계', stepsHtml)+'</div>';
    if (last && inR){ var la = st.ans[last.id]; h += '<div class="mxlast muted">방금 답한 「'+esc(last.title||last.name)+'」 실제 결과: 찬성 '+last.yes+' · 반대 '+last.nay+(la===1?' · 나는 찬성':la===-1?' · 나는 반대':' · 나는 모르겠어요')+'</div>'; }
  } else {
    var ranked = sc.slice().sort(function(a,b){ return b.sim-a.sim || b.n-a.n || a.m.name.localeCompare(b.m.name,'ko'); });
    var tie = mTie(sc); if (st.ties[round-1] !== tie){ st.ties[round-1] = tie; st.ties.length = round; save(st); }
    var fin = phase==='final';
    var answered = st.order.flatMap((id, index) => {
      const bill = MT.bills.find(bill => bill.id === id);
      return bill && Math.abs(st.ans[id]) === 1 ? [{...bill, position:index + 1}] : [];
    });
    var results = ranked.filter(row => row.n > 0);
    var rAns = st.order.slice((round-1)*MX_PER, round*MX_PER).filter(function(id){ return st.ans[id]===1||st.ans[id]===-1; }).length;
    cohort = matchCohort(results, answered.length, false);
    const rows = cohort.eligible.slice().sort(matchCountOrder).slice(0,10), first = rows[0];
    const firstCount = cohort.bins[cohort.highest] || 0;
    comparison = MatchShare.compare(friend, st.ans);
    shareResult = nAns ? {name:first?.m.name, total:nAns, same:first?.k||0, count:firstCount, comparison, final:fin,
      profile:first ? {rows, answered, answers:st.ans, members:M.list, meta:M.meta} : null} : null;
    h += '<div class="mx-result-top">';
    if (comparison) h += MatchShare.compareLine(comparison);
    if (nAns && nAns<n) h += `<p class="mx-result-excluded">모르겠어요 ${n-nAns}건은 빼고 비교했어요.</p>`;
    h += MatchRank.rankCard(rows,cohort,fin);
    if (!fin) h += MatchRank.next(round,firstCount);
    if (shareResult) h += MatchShare.card(shareResult);
    if (!nAns) h += '<h2 class="mxt">아직 찬성·반대로 고른 법안이 없어요</h2><p class="muted">'+(fin?'모르겠어요만 고르면 비교할 수 없어요. 마지막 문항을 다시 답하거나 처음부터 다시 해 주세요.':'모르겠어요만 고르면 비교할 수 없어요. 다음 3문항에서 하나라도 찬성이나 반대를 골라 주세요.')+'</p>';
    h += '</div>';
    if (nAns) {
      h += '<div class="pg-viz mx-overview" data-notrack></div><section class="mxres2 pg-list" aria-label="의원별 표결 비교"></section>';
      var tl = st.ties.slice(0, round).filter(function(x){ return x; });
      howHtml += '<p class="mxtie">일치 점수가 가장 높은 의원과 3점 안쪽인 의원이 <b>'+tie+'명</b>이에요'+(tl.length>1?' <span class="muted">('+tl.map(function(x){ return x+'명'; }).join(' → ')+(tl[tl.length-1]<tl[tl.length-2]?', 좁혀졌어요':tl[tl.length-1]>tl[tl.length-2]?', 새 답으로 비슷한 의원이 늘었어요':'')+')</span>':'')+(round>1&&!rAns?' <span class="muted">이번 단계는 모두 모르겠어요라서 결과가 그대로예요.</span>':'')+'.</p>';
    }
    howHtml += stepsHtml;
    if (nAns){
      var P = {}; sc.forEach(function(x){ if (!x.n) return; var p=x.m.party; (P[p]=P[p]||{s:0,c:0}); P[p].s+=x.sim; P[p].c++; });
      var pl = Object.keys(P).map(function(p){ return {p:p, v:P[p].s/P[p].c, c:P[p].c}; }).sort(function(a,b){ return b.v-a.v; });
      howHtml += '<div class="mxcols"><div class="rule-card"><div class="muted mxsec" style="margin-top:0">정당별 평균 일치도</div>';
      pl.forEach(function(x){ howHtml += '<div class="mxpb"><span class="mxpn">'+esc(x.p)+' <span class="muted">'+x.c+'명</span></span><span class="mxbar"><i style="width:'+(x.v*100).toFixed(1)+'%; background:var(--ink2)"></i></span><b class="tn">'+Math.round(x.v*100)+'%</b></div>'; });
      howHtml += '</div></div>';
      h += '<div class="rule-card" data-mx-local style="margin-top:14px"><div class="muted mxsec" style="margin-top:0">우리 동네 국회의원과 나</div>';
      var mySg = null; try{ mySg = localStorage.getItem('dg_my_sg'); }catch(e){}
      var mine = mySg && L && L.reps[mySg] && !L.reps[mySg].vacant ? sc.filter(function(x){ return x.m.cd===L.reps[mySg].cd; })[0] : null;
      if (mine) h += mRow(mine, answered, st);
      else h += '<div class="ui-list rowset">'+UI.row({href:'#/my', t:'내 지역구 의원과 견주기', s:'동을 고르면 나와요', cls:'sm'})+'</div>';
      h += '</div>';
    }
    if (fin){
      var byCd = {}; M.list.forEach(function(m){ byCd[m.cd] = m; });
      var top5 = results.slice(0,5);
      h += '<details class="ui-acc mxmine" style="border-top:1px solid var(--rule2);margin-top:18px"><summary><span class="ui-tx"><span class="ui-t">내가 답한 법안 '+n+'건</span><span class="ui-s">정당별·비슷한 의원 5명의 실제 선택</span></span>'+UI.CHEV+'</summary><div class="ui-accb"><p class="muted" style="font-size:14px">오른쪽 화살표를 누르면 정당별로, 그리고 나와 가장 비슷한 의원 5명이 실제로 어떻게 투표했는지 펼쳐져요. 법안 이름을 누르면 법안 탭의 표결 내용이 열려요. 정당은 지금 소속 기준이고, 기록 없음은 그 표결 때 의원이 아니었던 경우예요.</p>';
      st.order.forEach(function(id, i){
        var b = MT.bills.filter(function(z){ return z.id===id; })[0]; if (!b) return;
        var a = st.ans[id], my = a===1?'찬성':a===-1?'반대':'모르겠어요';
        var Pp = {}; MT.midx.forEach(function(cd, j){ var m = byCd[cd]; if (!m) return; var c = b.v.charAt(j); var o = Pp[m.party] = Pp[m.party] || {y:0, n:0, a:0, x:0, u:0, t:0}; if (c==='1') o.y++; else if (c==='2') o.n++; else if (c==='3') o.a++; else if (c==='0') o.x++; else o.u++; o.t++; });
        var pk = Object.keys(Pp).sort(function(p1,p2){ return Pp[p2].t-Pp[p1].t; });
        h += '<details class="mxv rc-acc"><summary class="rc" data-r="inset"><span class="mxvn tn">'+(i+1)+'</span><span class="mxvmy '+(a===1?'y':a===-1?'n':'s')+'">나 '+my+'</span><span class="mxvt"><span>'+esc(b.title||b.name)+'</span><span class="muted mxvr">'+esc(b.dt)+' · 실제 결과 찬성 '+b.yes+' · 반대 '+b.nay+'</span></span><span class="mxvchev" aria-hidden="true"></span></summary><div class="mxvdet"><button class="mxbill rc" data-r="link" data-bill="'+esc(id)+'">'+esc(b.title||b.name)+'</button>';
        h += '<div class="mxvsec">정당별 실제 선택</div>';
        pk.forEach(function(p){ var o = Pp[p], t = o.t||1; h += '<div class="mxvp"><span class="mxpn">'+esc(p)+'</span><span class="mxvbar"><i class="y" style="width:'+(o.y/t*100).toFixed(1)+'%"></i><i class="n" style="width:'+(o.n/t*100).toFixed(1)+'%"></i><i class="a" style="width:'+(o.a/t*100).toFixed(1)+'%"></i></span><span class="tn mxvc">찬 '+o.y+' · 반 '+o.n+(o.a?' · 기권 '+o.a:'')+(o.x?' · 불참 '+o.x:'')+(o.u?' · 기록 없음 '+o.u:'')+'</span></div>'; });
        if (nAns){
          h += '<div class="mxvsec">나와 비슷한 의원 5명의 선택</div><div class="mxvm">';
          top5.forEach(function(x,rank){ var c = b.v.charAt(x.j), mv = c==='1'?'찬성':c==='2'?'반대':c==='3'?'기권':c==='0'?'불참':'기록 없음'; var same = (c==='1'&&a===1)||(c==='2'&&a===-1); h += '<a href="'+memHref(x.m)+'" data-mx-result-rank="'+(rank+1)+'" data-r="inset" class="rc mxvmc '+(c==='1'?'y':c==='2'?'n':'s')+(same?' same':'')+'"><b>'+esc(x.m.name)+'</b> '+mv+'</a>'; });
          h += '</div>';
        }
        h += '<button class="footnote-btn mxbill mxbill2 rc" data-r="link" data-bill="'+esc(id)+'">이 법안 표결 자세히 보기</button></div></details>';
      });
      h += '</div></details>';
    }
    h += '<div class="ui-accs" style="margin-top:'+(fin?'0':'18px')+'">'+UI.acc('어떻게 좁혀졌나요', '단계, 정당별 평균, 비슷한 의원 수', howHtml)+UI.acc('같은 선택은 어떻게 세나요', '점수와 계산 방법', '<p class="fine">점수는 내가 찬성·반대로 답한 법안에서 의원과 같은 선택을 한 정도예요(100점 만점). 찬반이 팽팽했던 표결일수록 크게 셈하고, 기권은 절반으로, 불참·기록 없음은 빼고 셌어요. 같이 표결한 건수가 적은 의원은 50점 쪽으로 보정해서, 3건 중 3건이 같아도 100점이 아니에요. 목록은 같은 선택이 많은 순으로 보여요. 일치 점수 순으로도 볼 수 있어요. 각 의원을 누르면 그 의원의 점수가 나와요.</p>')+'</div>';
    h += '<div class="mxsub" style="margin:18px 0 0">'+(n?'<button class="footnote-btn" id="mxUndo">마지막 문항 다시</button>':'')+'<button class="footnote-btn" id="mxReset">처음부터 다시</button></div>';
  }
  h += '</div>';
  APP.innerHTML = '<section class="pg" data-pg="match" data-notrack>'+h+'<div class="pg-detail" data-empty="1"></div></section>';
  const matchPage = APP.querySelector('[data-pg="match"]');
  if (phase==='q' && n===0) window.dgTrack?.('quiz_started');
  if (phase!=='q') {
    if (justAnswered) window.dgTrack?.('quiz_round_completed', {round,decided_n:nAns,tie_n:tie,top_same:shareResult?.same||0});
    window.dgTrack?.('quiz_result_viewed', {round,final:phase==='final'});
    if (comparison) window.dgTrack?.('friend_compare_viewed',{both_n:comparison.both,same_n:comparison.same});
    if (shareResult) MatchShare.bind(matchPage.querySelector('.mx-share'),MT.bills,st,shareResult,phase,round,matchPage.querySelector('.mx-rank'));
    MatchRank.bind(matchPage,APP,placement => {
      window.dgTrack?.('quiz_more_clicked',{from_round:round,placement});
      st.cont=true; save(st); drawMatch(MT,M,L); mxScroll();
    });
  }
  APP.querySelectorAll('.mxb').forEach(function(b){ b.addEventListener('click', function(){
    if (!q || st.order.includes(q.id)) return;
    const answer=Number(b.dataset.a); st.ans[q.id]=answer; st.order.push(q.id); st.cont=false; save(st);
    window.dgTrack?.('quiz_answered',{q_no:st.order.length,round,kind:answer===0?'unsure':'decided'});
    drawMatch(MT,M,L,true); mxScroll();
  }); });
  if (phase!=='q' && nAns) bindMatchResults(results,answered,st,cohort);
  APP.querySelector('#mxUndo')?.addEventListener('click',function(){
    window.dgTrack?.('quiz_undo',{q_no:st.order.length}); const id=st.order.pop(); if(id)delete st.ans[id];
    st.cont=false; save(st); drawMatch(MT,M,L); mxScroll();
  });
  APP.querySelector('#mxReset')?.addEventListener('click',function(){
    window.dgTrack?.('quiz_reset',{q_no:st.order.length}); st={ans:{},order:[],ties:[]}; save(st); drawMatch(MT,M,L); window.scrollTo({top:0});
  });
  APP.querySelector('[data-pg="match"]').addEventListener('click',function(event){
    const link=event.target.closest('a'); if(!link)return;
    if(link.closest('[data-mx-local]'))window.dgTrack?.('result_local_rep_clicked');
    else if(link.dataset.mxResultRank)window.dgTrack?.('result_member_clicked',{rank:Number(link.dataset.mxResultRank)});
  });
  APP.querySelectorAll('.mxbill').forEach(function(b){ b.addEventListener('click', function(e){
    e.preventDefault(); e.stopPropagation(); const bill=MT.bills.find(z=>z.id===b.dataset.bill);
    window.dgTrack?.('quiz_bill_opened'); openBillOverlay(b.dataset.bill,bill);
  }); });
}
function matchCountOrder(a,b){return b.k-a.k||b.sim-a.sim||b.n-a.n||a.m.name.localeCompare(b.m.name,'ko');}

const matchMarks = {
  same: ['✓', '같은 선택'], diff: ['×', '다른 선택'],
  abstain: ['○', '기권'], absent: ['–', '불참'], none: ['·', '기록 없음']
};

function matchVote(code, answer) {
  const vote = {'1':'찬성', '2':'반대', '3':'기권', '0':'불참'}[code] || '기록 없음';
  const mark = code === '3' ? 'abstain' : code === '0' ? 'absent' : code !== '1' && code !== '2' ? 'none'
    : (code === '1') === (answer === 1) ? 'same' : 'diff';
  return {vote, mark};
}

function matchCohort(rows, count, complete) {
  const eligible = rows.filter(row => row.n && (!complete || row.n === count));
  const bins = Array(count + 1).fill(0);
  for (const row of eligible) bins[row.k]++;
  return {eligible, bins, highest:bins.findLastIndex(Boolean)};
}

function matchComparison(rows, answered, state) {
  const members = rows.slice(0,3);
  const bills = answered.map(bill => {
    const answer = state.ans[bill.id];
    const votes = members.map(({j,m}) => ({code:m.cd, ...matchVote(bill.v.charAt(j), answer)}));
    const differences = votes.filter(({mark}) => mark === 'diff').map(({code}) => code);
    return {bill, answer, votes, differences};
  });
  const differentCount = bills.filter(({differences}) => differences.length).length;
  const colspan = members.length + 1;
  return `<table class="mx-compare" aria-label="법안별 상위 의원 표결">
    <thead><tr><th scope="col">법안 <small>내 선택</small></th>
      ${members.map(({m,k,n}) => `<th scope="col">
        <button class="mx-compare-person" type="button" data-mx-vote-filter="${esc(m.cd)}" data-mx-member-name="${esc(m.name)}" aria-pressed="false" aria-label="${esc(m.name)} 의원과 다른 선택 보기, ${answered.length}건 중 ${k}건 일치">
          ${m.ph ? `<img src="local/${esc(m.ph)}" alt="" width="42" height="52">` : '<span class="mx-portrait" aria-hidden="true"></span>'}
          <span class="mx-compare-name">${esc(m.name)}</span>
          <span class="mx-agree"><b aria-hidden="true">${k}<small>/ ${answered.length}</small></b><span>${n}건 비교</span></span>
        </button>
      </th>`).join('')}
    </tr><tr class="mx-compare-controls"><td colspan="${colspan}">
      <div class="mx-compare-filter" role="group" aria-label="비교할 법안">
        <button type="button" data-mx-vote-filter="all" aria-pressed="true">전체 <b>${bills.length}건</b></button>
        <button type="button" data-mx-vote-filter="different" aria-pressed="false">다른 선택만 <b>${differentCount}건</b></button>
      </div>
      <p class="mx-compare-selection" data-mx-vote-selection hidden aria-hidden="true"></p>
      <span class="mx-sr" data-mx-vote-status aria-live="polite"></span>
    </td></tr></thead>
    <tbody>${bills.map(({bill,answer,votes,differences}) => {
      const name = bill.shortTitle || bill.title || bill.name;
      return `<tr data-mx-differences="${esc(differences.join(' '))}">
        <th scope="row" title="${esc(bill.title || bill.name)}">${esc(name)}<small>나 ${answer === 1 ? '찬성' : '반대'}</small></th>
        ${votes.map(({vote,mark,code}) => {
          const [symbol,label] = matchMarks[mark];
          const status = mark === 'same' || mark === 'diff' ? `<span class="mx-sr">, ${label}</span>` : '';
          return `<td data-mx-vote-member="${esc(code)}"><span class="mx-compare-vote mx-mark--${mark}"><i aria-hidden="true">${symbol}</i><span>${vote}${status}</span></span></td>`;
        }).join('')}
      </tr>`;
    }).join('')}<tr data-mx-vote-empty hidden><td colspan="${colspan}">다른 선택을 한 법안이 없어요.</td></tr></tbody>
  </table><p class="mx-compare-key">✓ 같은 선택 <span>× 다른 선택</span></p>`;
}

function matchesVoteScope(scope, differences) {
  return scope === 'all' || (scope === 'different' ? Boolean(differences) : differences.split(' ').includes(scope));
}

function applyMatchVoteScope(table, scope, announce = false) {
  const buttons = [...table.querySelectorAll('[data-mx-vote-filter]')];
  const selected = buttons.find(button => button.dataset.mxVoteFilter === scope);
  const name = selected?.dataset.mxMemberName;
  if (!selected) scope = 'all';

  let shown = 0;
  table.querySelectorAll('[data-mx-differences]').forEach(row => {
    row.hidden = !matchesVoteScope(scope, row.dataset.mxDifferences);
    if (!row.hidden) shown++;
  });
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mxVoteFilter === scope)));
  table.querySelectorAll('[data-mx-vote-member]').forEach(cell =>
    cell.toggleAttribute('data-mx-selected', Boolean(name) && cell.dataset.mxVoteMember === scope));

  const empty = table.querySelector('[data-mx-vote-empty]');
  empty.hidden = shown !== 0;
  if (!shown) empty.cells[0].textContent = name
    ? `${name} 의원과 다르게 표결한 법안이 없어요.` : '다른 선택을 한 법안이 없어요.';

  const selection = table.querySelector('[data-mx-vote-selection]');
  selection.hidden = !name;
  selection.textContent = name ? `${name} 의원과 다른 선택 ${shown}건` : '';
  if (announce) {
    table.querySelector('[data-mx-vote-status]').textContent = name ? selection.textContent
      : (scope === 'all' ? '전체 법안 ' : '다른 선택이 있는 법안 ') + shown + '건';
  }
  return scope;
}

function mRow(row, answered, state, {eager = false, rank = 0} = {}) {
  const m = row.m;
  const votes = answered.map(bill => {
    const answer = state.ans[bill.id];
    return {bill, answer, ...matchVote(bill.v.charAt(row.j), answer)};
  });
  const detail = votes.map(({bill, answer, vote, mark}) => `<li>
    <span class="mx-index">${bill.position}</span>
    <span class="mx-vote-title">${esc(bill.title || bill.name)}<small>나 ${answer === 1 ? '찬성' : '반대'} · 의원 ${vote}</small></span>
    <span class="mx-mark mx-mark--${mark}" aria-hidden="true">${matchMarks[mark][0]}</span>
  </li>`).join('');
  return `<details class="mxr">
    <summary class="mx-person">
      <span class="mx-person-id">
        ${m.ph ? `<img src="local/${esc(m.ph)}" alt="" width="42" height="52" loading="${eager ? 'eager' : 'lazy'}">` : '<span class="mx-portrait" aria-hidden="true"></span>'}
        <span><b>${esc(m.name)}</b><small>${esc(m.party)} · ${esc(m.prop ? '비례대표' : m.dist)}</small></span>
      </span>
      <span class="mx-marks" style="--mx-columns:${answered.length}">
        ${votes.map(({bill, vote, mark}) => `<span class="mx-mark mx-mark--${mark}" title="${esc(bill.title || bill.name)} · ${vote}"><span aria-hidden="true">${matchMarks[mark][0]}</span><span class="mx-sr">${bill.position}번 ${esc(bill.title || bill.name)} ${vote}, ${matchMarks[mark][1]}</span></span>`).join('')}
      </span>
      <span class="mx-agree"><b aria-hidden="true">${row.k}<small>/ ${answered.length}</small></b><span class="mx-sr">답한 ${answered.length}건 중 같은 선택 ${row.k}건</span><span>${row.n}건 비교</span></span>
      <span class="mx-chevron" aria-hidden="true"></span>
    </summary>
    <div class="mxdet">
      <p>비교한 ${row.n}건 중 ${row.k}건이 같아요. 일치 점수 ${Math.round(row.sim * 100)}점</p>
      <ol class="mx-votes">${detail}</ol>
      <a class="chip sm" href="${memHref(m)}"${rank ? ` data-mx-result-rank="${rank}"` : ''}>${esc(m.name)} 의원 기록 ↗</a>
    </div>
  </details>`;
}

function bindMatchResults(rows, answered, state, all) {
  const count = answered.length;
  const overview = APP.querySelector('.mx-overview');
  const list = APP.querySelector('.mxres2');
  const narrow = matchMedia('(max-width:720px)');
  const compact = () => narrow.matches;
  const initialLimit = () => compact() ? 3 : 10;
  let complete = false, filter = null, weighted = false, memberDetails = false, limit = initialLimit();
  let voteScope = 'all';
  const full = matchCohort(rows, count, true);

  function drawOverview() {
    const {eligible, bins, highest} = complete ? full : all;
    const max = Math.max(1, ...bins);
    const lead = highest < 0 ? '비교할 의원이 없어요' : highest === 0 ? '같은 선택을 한 의원이 없어요'
      : `최다 <strong>${highest}<small> / ${count}</small></strong>건 일치`;
    overview.innerHTML = `<div class="mx-overview-head">
      <div><h2>${lead}</h2><p>${highest > 0 ? `같은 선택을 가장 많이 한 의원 ${bins[highest]}명` : `비교할 수 있는 의원 ${eligible.length}명`}</p></div>
      <div class="mx-scope" role="group" aria-label="비교 범위">
        <button type="button" data-scope="all" aria-pressed="${!complete}">전체 <b>${all.eligible.length}명</b></button>
        <button type="button" data-scope="full" aria-pressed="${complete}">${count}건 모두 비교 <b>${full.eligible.length}명</b></button>
      </div>
    </div>
    <div class="mx-distribution" style="--mx-bins:${bins.length};--mx-bins-mobile:${bins.length > 7 ? Math.ceil(bins.length / 2) : bins.length}" role="group" aria-label="같은 선택 건수로 의원 찾아보기">
      ${bins.map((n, k) => `<button type="button" data-match-count="${k}" aria-pressed="${filter === k}" ${n ? '' : 'disabled'}
        class="${k === highest && n ? 'mx-peak' : ''}" aria-label="같은 선택 ${k}건인 의원 ${n}명">
        <b>${n}<small>명</small></b><span class="mx-bin-track" aria-hidden="true"><i style="width:${n / max * 100}%"></i></span><span>${k}건</span>
      </button>`).join('')}
    </div>
    <p class="mx-chart-note">찬성·반대·기권 기록이 하나 이상 있는 의원을 셌어요. 건수를 누르면 목록이 바뀝니다.</p>`;
  }

  function drawList() {
    let visible = (complete ? full : all).eligible.filter(row => filter === null || row.k === filter);
    if (!weighted) visible.sort(matchCountOrder);
    const {highest, bins} = complete ? full : all;
    const mostMatched = !weighted && filter === null && highest > 0
      ? `<p class="mx-result-lead">최다 ${highest}건 일치 · ${bins[highest]}명</p>` : '';
    list.innerHTML = `<div class="mx-list-head">
      <div><h2 tabindex="-1">${filter === null ? '의원별 선택' : `같은 선택 ${filter}건`} <small>${visible.length}명</small></h2>
      ${mostMatched}
      ${filter === null ? '' : '<button class="mx-clear" type="button" data-mx-clear>건수 선택 해제</button>'}</div>
      <label><span class="mx-sr">의원 정렬</span><select data-mx-sort>
        <option value="count" ${weighted ? '' : 'selected'}>같은 선택 많은 순</option>
        <option value="weighted" ${weighted ? 'selected' : ''}>일치 점수 순</option>
      </select></label>
    </div>
    <div class="mx-legend">${[...Object.entries(matchMarks)].map(([key, [icon, label]]) => `<span><i class="mx-mark mx-mark--${key}" aria-hidden="true">${icon}</i>${label}</span>`).join('')}</div>
    ${visible.length ? matchComparison(visible, answered, state) : '<p class="mx-empty">이 조건에 맞는 의원이 없어요.</p>'}
    ${visible.length ? `<div class="mx-matrix-head" aria-hidden="true"><span>의원</span><span class="mx-marks" style="--mx-columns:${count}">${answered.map(bill => `<span title="${esc(bill.title || bill.name)}">${bill.position}<small>${esc(bill.topic || '')}</small></span>`).join('')}</span><span>같은 선택</span></div>
      <button type="button" class="mx-member-details" data-mx-members aria-controls="mx-person-records" aria-expanded="${memberDetails}">${memberDetails ? '상위 의원 기록 접기' : '상위 의원 기록 펼치기'}</button>
      <div class="mx-matrix" id="mx-person-records"${memberDetails ? ' data-expanded' : ''}>${visible.slice(0,limit).map((row, i) => mRow(row, answered, state, {eager:i < 3,rank:i+1})).join('')}</div>`
      : ''}
    ${visible.length > limit ? `<button type="button" class="ui-btn full mx-load" data-mx-load>의원 더 보기 <small>${limit} / ${visible.length}명</small></button>` : ''}`;
    const table = list.querySelector('.mx-compare');
    voteScope = table ? applyMatchVoteScope(table, voteScope) : 'all';
  }

  function announce() {
    overview.querySelectorAll('[data-match-count]').forEach(button =>
      button.setAttribute('aria-pressed', String(Number(button.dataset.matchCount) === filter)));
  }
  overview.addEventListener('click', event => {
    const scope = event.target.closest('[data-scope]');
    const bin = event.target.closest('[data-match-count]');
    if (scope) {
      complete = scope.dataset.scope === 'full'; filter = null; limit = initialLimit();
      drawOverview(); drawList();
      if (compact()) list.querySelector('.mx-list-head h2').focus();
      else overview.querySelector(`[data-scope="${scope.dataset.scope}"]`).focus({preventScroll:true});
    } else if (bin) {
      const value = Number(bin.dataset.matchCount);
      filter = filter === value ? null : value; limit = initialLimit();
      announce(); drawList();
      if (compact()) list.querySelector('.mx-list-head h2').focus();
    }
  });
  list.addEventListener('click', event => {
    const voteFilter = event.target.closest('[data-mx-vote-filter]');
    const details = event.target.closest('[data-mx-members]');
    if (voteFilter) {
      const tapped = voteFilter.dataset.mxVoteFilter;
      const nextScope = tapped === voteScope && voteFilter.hasAttribute('data-mx-member-name') ? 'all' : tapped;
      if (nextScope === voteScope) return;
      const table = voteFilter.closest('.mx-compare');
      const stickyTop = parseFloat(getComputedStyle(table.tHead).top);
      if (table.getBoundingClientRect().top < stickyTop) {
        table.scrollIntoView({block:'start',behavior:'instant'});
      }
      voteScope = applyMatchVoteScope(table, nextScope, true);
    } else if (details) {
      memberDetails = !memberDetails;
      details.setAttribute('aria-expanded', String(memberDetails));
      details.textContent = memberDetails ? '상위 의원 기록 접기' : '상위 의원 기록 펼치기';
      list.querySelector('.mx-matrix').toggleAttribute('data-expanded', memberDetails);
    } else if (event.target.closest('[data-mx-clear]')) {
      const previous = filter;
      filter = null; limit = initialLimit(); announce(); drawList();
      if (compact()) list.querySelector('.mx-list-head h2').focus();
      else overview.querySelector(`[data-match-count="${previous}"]`)?.focus();
    } else if (event.target.closest('[data-mx-load]')) {
      const first = limit;
      limit += 20; drawList();
      list.querySelectorAll('.mx-person')[first]?.focus();
    }
  });
  list.addEventListener('change', event => {
    if (!event.target.matches('[data-mx-sort]')) return;
    weighted = event.target.value === 'weighted'; limit = initialLimit();
    drawList();
    list.querySelector('[data-mx-sort]').focus({preventScroll:true});
  });
  drawOverview();
  drawList();
  let previousDefault = initialLimit();
  const resize = new ResizeObserver(() => {
    if (!list.isConnected) { resize.disconnect(); return; }
    const nextDefault = initialLimit();
    if (previousDefault === nextDefault) return;
    if (limit === previousDefault) {
      limit = nextDefault;
      drawList();
    }
    previousDefault = nextDefault;
  });
  resize.observe(list);
}

/* ---------- 홈(우리 동네) 안의 국회의원 299명: 정치인 도감 카드 기능 전부 ----------
   별표·비교는 원본과 같은 저장소(dogam.star.v1 / dogam.cmp.v1)를 써서 상세 창과 맞춘다.
   카드를 누르면 원본 상세 창을 이 페이지 위에 겹쳐 띄운다(openSheet). */
var STAR_K = 'dogam.star.v1', CMP_K = 'dogam.cmp.v1';
function lsArr(k){
  try{
    const a = JSON.parse(localStorage.getItem(k)||'[]');
    if (!Array.isArray(a)) return [];
    if (k!==CMP_K) return a;
    return [...new Set(a)].filter(cd=>typeof cd==='string' && (!MEMBERS || MEMBERS.list.some(m=>m.cd===cd))).slice(0,3);
  }catch(e){ return []; }
}
function lsSet(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
/* 재산(천원) → 원 표기. 1억~100억은 소수 한 자리(엔진 상세의 4.5억과 맞춤) */
function amanW(v){ var w = (v||0)*1000, a = Math.abs(w); if (a >= 1e8 && a < 1e10) return (w<0?"-":"")+(Math.round(a/1e7)/10).toString()+"억원"; return fmtWon(w); }
var CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
var CHO_BASE = {'ㄲ':'ㄱ','ㄸ':'ㄷ','ㅃ':'ㅂ','ㅆ':'ㅅ','ㅉ':'ㅈ'};
function choOf(s){ var c = s.charCodeAt(0)-0xAC00; if (c<0||c>11171) return '#'; var k = CHO[Math.floor(c/588)]; return CHO_BASE[k]||k; }
/* 추천순은 주요 당직을 먼저 보고, 그 안에서 지역구·관심 의원과 최근 활동 순으로 정렬한다. */
var REC_P = {};
function recPri(){ var p = {}, me = myPlace(), L = window.LOCAL || (typeof LOCAL!=='undefined' ? LOCAL : null); if (me && L && L.reps){ var sg = null; try{ sg = localStorage.getItem('dg_my_sg'); }catch(e){} var sgs = sg ? [sg] : ((L.index||{})[me.cd]||[]).map(function(d){ return d.sg; }); sgs.forEach(function(s){ var r = L.reps[s]; if (r && r.cd) p[r.cd] = 2; }); } lsArr(STAR_K).forEach(function(cd){ if (!p[cd]) p[cd] = 1; }); return p; }
function measurementOrder(read, ascending=false){
  return (a,b)=>{
    const av=read(a), bv=read(b);
    if (av==null || bv==null) return Number(av==null)-Number(bv==null);
    return ascending ? av-bv : bv-av;
  };
}
var MS_SORT = [
  ['rec','추천순', (a,b) => MemberLeadership.compare(a,b,REC_P)],
  ['name','가나다 순', function(a,b){ return a.name.localeCompare(b.name,'ko'); }],
  ['reele','다선 순', function(a,b){ return reN(b.reele)-reN(a.reele); }],
  ['age','나이 많은 순', function(a,b){ return String(a.bd||a.by||'9999').localeCompare(String(b.bd||b.by||'9999')); }],
  ['age_a','나이 적은 순', function(a,b){ return String(b.bd||b.by||'0').localeCompare(String(a.bd||a.by||'0')); }],
  ['part','표결 참여율 높은 순', measurementOrder(m=>m.tot ? m.part : null)],
  ['part_a','표결 참여율 낮은 순', measurementOrder(m=>m.tot ? m.part : null,true)],
  ['prop','대표발의 많은 순', function(a,b){ return b.pn-a.pn; }],
  ['rate','발의 성사율 높은 순', measurementOrder(m=>m.pn ? m.pr : null)],
  ['speech','회의 발언 구간 많은 순', measurementOrder(m=>m.spNA ? null : m.sp)],
  ['ptt','청원 소개 많은 순', function(a,b){ return b.pt-a.pt; }],
  ['defect','당과 다른 표 비율 높은 순', measurementOrder(m=>m.cdn ? m.cdef : null)],
  ['defect_a','당과 다른 표 비율 낮은 순', measurementOrder(m=>m.cdn ? m.cdef : null,true)],
  ['asset','재산 많은 순', function(a,b){ return (b.at==null?-1e15:b.at)-(a.at==null?-1e15:a.at); }],
  ['asset_a','재산 적은 순', function(a,b){ return (a.at==null?1e15:a.at)-(b.at==null?1e15:b.at); }],
  ['again','1년 새 많이 는 순', function(a,b){ return (b.at==null?-1e15:b.at-b.ap)-(a.at==null?-1e15:a.at-a.ap); }],
  ['news','5년 보도 많은 순', measurementOrder(m=>m.nwNA ? null : m.nw)]
];
const memberDefaults = {sort:'rec', party:'', sido:'', q:'', star:false, big:false, lim:20};
var MS = {...memberDefaults};

function memberInBin(value, max, bins, selected){
  return Number.isFinite(value) && Math.min(bins-1, Math.floor(value*bins/max))===selected;
}
function reN(s){ return s==='초선'?1 : s==='재선'?2 : (parseInt(s)||1); }
var CHO19 = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
function choStr(s){ var o=''; for (var i=0;i<(s||'').length;i++){ var c=s.charCodeAt(i); o += (c>=0xAC00&&c<=0xD7A3) ? CHO19[Math.floor((c-0xAC00)/588)] : s[i]; } return o; }
function stickyTop(){ var n = document.querySelector('nav.tabs'), hd = document.querySelector('header'); var b = 0; [hd, n].forEach(function(el){ if (!el) return; var cs = getComputedStyle(el); if (cs.position==='sticky'||cs.position==='fixed') b = Math.max(b, el.getBoundingClientRect().bottom); }); return Math.max(0, Math.round(b)); }
function msBadge(m, k){
  var A = m.at!=null ? m.at-m.ap : null;
  var map = {reele:['선수', m.reele||'–'], age:['생년', m.by?m.by+'년':'–'], age_a:['생년', m.by?m.by+'년':'–'], prop:['대표발의', m.pn+'건'], rate:['발의 성사율', m.pn && m.pr!=null ? m.pr+'%' : '산출 불가'],
    speech:['회의 발언 수', m.spNA ? '자료 없음' : m.sp+'구간'], ptt:['청원 소개', m.pt+'건'], defect:['당과 다른 표', m.cdn && m.cdef!=null ? m.cdef+'%' : '기록 없음'], defect_a:['당과 다른 표', m.cdn && m.cdef!=null ? m.cdef+'%' : '기록 없음'], again:['1년 새 변동', A==null?'–':(A>=0?'+':'')+amanW(A)], news:['5년 보도', m.nwNA ? '자료 없음' : m.nw+'건']};
  var v = map[k]; return v ? '<div class="msb"><span>'+v[0]+'</span><b>'+esc(String(v[1]))+'</b></div>' : '';
}
function memberOfficeLabel(m) {
  const entry = MemberLeadership.role(m);
  return entry ? ' <small class="ms-office" title="당직 확인 '+MemberLeadership.confirmedOn+'">'+esc(entry.office)+'</small>' : '';
}
function msCard(m, stars, cmps, metric){
  var on = stars.indexOf(m.cd)>=0, cm = cmps.indexOf(m.cd)>=0;
  var h = '<div class="mcard" role="button" tabindex="0" data-cd="'+m.cd+'" style="--pc:var(--ink3)" aria-label="'+esc(m.name+' · '+m.party+' · '+(m.prop?'비례대표':m.dist))+' 상세 보기">';
  h += '<button class="mstar'+(on?' on':'')+'" data-star="'+m.cd+'" aria-pressed="'+on+'" aria-label="'+esc(m.name)+' 관심 의원 '+(on?'해제':'추가')+'"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m10 2.8 2.3 4.7 5.2.8-3.8 3.6.9 5.1L10 14.6l-4.6 2.4.9-5.1L2.5 8.3l5.2-.8z"/></svg></button>';
  h += '<button class="mcmp'+(cm?' on':'')+'" aria-label="'+esc(m.name+' '+m.dist)+' 의원 비교" data-cmp="'+m.cd+'" aria-pressed="'+cm+'">'+(cm?'비교 담김':'비교')+'</button>';
  h += '<div class="mhd">'+(m.ph?'<span class="mph"><img src="local/'+esc(m.ph)+'" alt="" loading="lazy" width="44" height="56"></span>':'<span class="mph nb">'+esc(m.name.charAt(0))+'</span>');
  h += '<div class="mtx"><div class="mnm">'+esc(m.name)+'</div><div class="mpt">'+esc(m.party)+(m.reele?' · '+esc(m.reele):'')+'</div><div class="mdg">'+esc(m.prop?m.party+' 비례대표':m.dist)+'</div></div></div>';
  if (m.tot){
    var cast = m.tot-m.absent, sum = Math.max(1, m.yes+m.no+m.abs);
    var sg = function(v,c,nm){ return v>0?'<i class="'+c+'" style="width:'+(v/sum*100).toFixed(1)+'%" data-tip="'+nm+' '+v.toLocaleString()+'건 · 던진 표의 '+Math.round(v/sum*100)+'%"></i>':''; };
    h += '<div class="macard" data-tip="표결 참여율 '+m.part+'% · 전체 '+m.tot.toLocaleString()+'건 중 '+cast.toLocaleString()+'건 참여 · 찬성 '+m.yes.toLocaleString()+' 반대 '+m.no+' 기권 '+m.abs+'"><div class="marow"><span class="mal">표결 참여</span><b>'+m.part+'%</b><em>'+cast.toLocaleString()+'/'+m.tot.toLocaleString()+'</em>'+(m.partRank?'<span class="mark">'+m.partRank+'<i>위</i></span>':'')+'</div>';
    h += '<div class="mmix">'+sg(m.yes,'vy','찬성')+sg(m.no,'vn','반대')+sg(m.abs,'va','기권')+'</div>';
    h += '<div class="mleg"><span><i class="vy"></i>찬성 '+Math.round(m.yes/sum*100)+'%</span><span><i class="vn"></i>반대 '+Math.round(m.no/sum*100)+'%</span><span><i class="va"></i>기권 '+Math.round(m.abs/sum*100)+'%</span></div></div>';
  } else h += '<div class="macard none" data-tip="재보궐·승계로 새로 합류한 의원이에요. 첫 표결부터 자동으로 쌓여요.">표결 · 이제 막 등원했어요</div>';
  if (m.at!=null){
    var d = m.at-m.ap, s2 = Math.max(1,(m.are||0)+(m.afi||0)+(m.aet||0));
    var ag = function(v,c,nm){ return v>0?'<i class="'+c+'" style="width:'+(v/s2*100).toFixed(1)+'%" data-tip="'+nm+' '+amanW(v)+' · 자산의 '+Math.round(v/s2*100)+'%"></i>':''; };
    h += '<div class="macard" data-tip="신고 재산 '+amanW(m.at)+' · 종전 '+amanW(m.ap)+' · 1년 새 '+(d>=0?'+':'')+amanW(d)+'"><div class="marow"><span class="mal">재산</span><b>'+amanW(m.at)+'</b><em class="'+(d>=0?'pos':'neg')+'">'+(d>=0?'▲':'▼')+amanW(Math.abs(d))+'</em>'+'</div>';
    h += '<div class="mmix">'+ag(m.are,'are','부동산')+ag(m.afi,'afi','금융')+ag(m.aet,'aet','기타')+'</div>';
    h += '<div class="mleg"><span><i class="are"></i>부동산 '+Math.round((m.are||0)/s2*100)+'%</span><span><i class="afi"></i>금융 '+Math.round((m.afi||0)/s2*100)+'%</span><span><i class="aet"></i>기타 '+Math.round((m.aet||0)/s2*100)+'%</span></div></div>';
  } else h += '<div class="macard none" data-tip="재산 신고 자료가 없어요 (장관 겸직 등은 정부공직자윤리위원회 공개)">재산 · –</div>';
  h += msBadge(m, metric || MS.sort);
  h += '</div>';
  return h;
}
function msRow(m, stars, cmps){
  var on = stars.indexOf(m.cd)>=0, cm = cmps.indexOf(m.cd)>=0;
  return '<div class="mrow" role="button" tabindex="0" data-cd="'+m.cd+'" style="--pc:var(--ink3)"><button class="mstar'+(on?' on':'')+'" data-star="'+m.cd+'" aria-label="관심 의원"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m10 2.8 2.3 4.7 5.2.8-3.8 3.6.9 5.1L10 14.6l-4.6 2.4.9-5.1L2.5 8.3l5.2-.8z"/></svg></button>'
    + '<span class="mrn"><b>'+esc(m.name)+'</b> <span class="muted">'+esc(m.party)+'</span></span><span class="mrd muted">'+esc(m.prop?'비례대표':m.dist)+'</span>'
    + '<span class="tn">참여 '+(m.tot?m.part+'%':'–')+'</span><span class="tn">발의 '+m.pn+'</span><span class="tn">이탈 '+(m.cdef||0)+'%</span><span class="tn">'+(m.at!=null?amanW(m.at):'–')+'</span>'
    + '<button class="mcmp'+(cm?' on':'')+'" aria-label="'+esc(m.name+' '+m.dist)+' 의원 비교" data-cmp="'+m.cd+'">'+(cm?'담김':'비교')+'</button></div>';
}
/* ---- IA 개편(2026-12-06): 허브 입구는 UI.NAV(셸 구성표)에서 이름과 주소를 읽어요 ---- */
function navItem(id){ var N = window.UI && UI.NAV; return N && N.get ? N.get(id) : null; }
function navHref(id, ctx, fb){ var N = window.UI && UI.NAV, x = navItem(id); return x ? N.link(x, ctx) : (fb||'#'); }
function navLabel(id, fb){ var x = navItem(id); return x ? (x.label||x.title) : (fb||''); }
const recordCardEntries = {
  home:[['speech','speech','발언'],['bills','bills','법안'],['president','gov','정부']],
  asm:[['speech','memberSpeech','발언'],['bills','bills','법안']],
  head:[['speech','leaderQuotes','발언'],['pledges','pledges','공약']]
};
function hubEntries(owner){
  const links=recordCardEntries[owner].map(([kind,id,title])=>UI.recordCard({kind,place:owner,id,title}));
  const shortcuts=owner==='asm'?'<div class="rec-shortcuts"><a href="'+navHref('matching')+'" data-nav="matching">나와 같은 표결을 한 의원 찾기'+UI.CHEV+'</a><a href="'+navHref('favorites')+'" data-nav="favorites">관심 의원'+UI.CHEV+'</a></div>'
    :owner==='home'?'<div class="rec-shortcuts gov-shortcuts"><a href="'+navHref('presSpeech')+'" data-nav="presSpeech">대통령 연설 <b data-gov-count="speech"></b>'+UI.CHEV+'</a><a href="'+navHref('presBills')+'" data-nav="presBills">정부 제출 법안 <b data-gov-count="gov"></b>'+UI.CHEV+'</a></div>':'';
  // Directory.mount moves the old mast slot; keep it empty so records stay below search.
  const mast=owner==='home'?'':'<span class="hub-rec" hidden></span>';
  return mast+'<div class="rec-grid" aria-label="기록 찾기" role="group">'+links.join('')+'</div>'+shortcuts;
}
const recCount=n=>Number.isSafeInteger(n)&&n>=0?n.toLocaleString('ko-KR')+'건':'';
const recDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)?'최신 '+Number(d.slice(5,7))+'.'+Number(d.slice(8)):'';
function fillRecordCards(root,owner,L){
  const labeled=(label,value)=>value?label+' '+value:'';
  const set=(kind,...values)=>{
    if(!root.isConnected)return;
    const node=root.querySelector('[data-rec-kind="'+kind+'"] [data-rec-value]');
    if(!node)return;
    const items=document.createDocumentFragment();
    for(const value of values.filter(Boolean)){
      if(items.childNodes.length)items.append(' ');
      const part=document.createElement('span');
      part.className='rec-value-part'; part.textContent=value;
      items.append(part);
    }
    node.replaceChildren(items);
  };
  if(owner==='head'){
    if(L){
      const n=[...(D.govs||[]),...headUniq(L).map(z=>z.x)].reduce((sum,x)=>sum+(x.pledges||[]).length,0);
      set('pledges',recCount(n));
    }
    loadHQ().then(H=>{
      if(!H.available)return;
      const latest=H.Q.reduce((date,q)=>q.d>date?q.d:date,'');
      set('speech',recCount(H.Q.length),recDate(latest));
    }).catch(()=>{});
    return;
  }
  loadLocal().then(L=>{
    const R=L.rec||{};
    owner==='home' ? set('speech','국회의원','단체장','대통령','장관') : set('speech',recCount(R.speech?.[0]),recDate(R.speech?.[1]));
    set('bills',labeled('의원 발의',recCount(R.bill?.[0])),labeled('본회의 표결',recCount(R.vote?.[0])));
  }).catch(()=>{});
  if(owner==='home'){
    set('president','대통령','국무총리','장관');
    loadLocalFile('pres-num.json').then(P=>root.querySelectorAll('[data-gov-count]').forEach(b=>{b.textContent=recCount(P[b.dataset.govCount]);})).catch(()=>{});
  }
}
function myMapLink(){
  return '<div class="rec-map-row rowset">'+UI.row({href:navHref('district'),t:'지도에서 고르기',variant:'inset'})+'</div>';
}
function membersSection(boxId){
  var box = document.getElementById(boxId); if (!box) return;
  loadMembers().then(function(M){
    if (!box.isConnected) return;
    var parties = {}, sidos = {}; M.list.forEach(function(m){ parties[m.party]=(parties[m.party]||0)+1; if (m.sido) sidos[m.sido]=(sidos[m.sido]||0)+1; });
    var plist = Object.keys(parties).sort(function(a,b){ return parties[b]-parties[a]; });
    var SO = ['서울','부산','대구','인천','광주','대전','울산','세종','경기','강원','충북','충남','전북','전남','경북','경남','제주'];
    var sidoLab = function(s){ return s==='__prop' ? '비례대표' : (s==='전남'&&!sidos['광주']?'전남광주':s); };
    var sortLab = function(k){ return ((MS_SORT.filter(function(x){ return x[0]===k; })[0])||MS_SORT[0])[1]; };
    document.title = '국회의원 '+M.list.length+'명 · 정치인 도감';
    var h = '<header class="pg-hd"><h1 class="ui-h1" id="mcardsH">국회의원 '+M.list.length+'명</h1>';
    h += '<div class="searchbox mssb"><span class="ico"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5 18 18"/></svg></span><input id="msq" type="search" placeholder="이름, 지역구, 위원회 검색" autocomplete="off" aria-label="의원 찾기 (이름, 지역구, 위원회, 초성)"></div>';
    h += hubEntries('asm');
    h += '<div class="ui-fchips" id="msChips"></div>';
    const mainMetrics = {part:'표결 참여율', prop:'대표발의', speech:'회의 발언 수'};
    h += '<div id="msMetric" role="group" aria-label="명단과 분포에 표시할 기록">'+Object.entries(mainMetrics).map(([key,label])=>
      '<button type="button" data-ms-metric="'+key+'" aria-pressed="false" aria-controls="msList msViz">'+label+'</button>').join('')+'</div>';
    h += '<div id="dgCmpBar" role="group" aria-label="비교할 의원"></div></header>';
    h += '<div class="pg-viz" id="msViz" style="min-height:150px"></div><div class="pg-list"><div class="ms-results"><p id="msCnt" class="ui-cnt" aria-live="polite"></p><span class="ms-band-key"><span>의원</span><span>전체 중앙값</span></span><button type="button" id="msResetAll" hidden>조건 초기화</button></div><button type="button" id="msClearBin" class="ui-tbtn" hidden></button><div id="msIdx" class="msidx"></div><div id="msList"></div><div id="msMore"></div></div>';
    box.innerHTML = h;
    fillRecordCards(box,'asm');
    var q = document.getElementById('msq'), list = document.getElementById('msList');
    q.value = MS.q;
    var reset = document.getElementById('msResetAll');
    function clearFilters(){
      clearTimeout(t0);
      Object.assign(MS, memberDefaults, {metric:'part'});
      q.value = ''; selectedBin = null;
      syncSort();
      draw(); q.focus();
    }
    reset.onclick = clearFilters;
    const metricMenu = document.getElementById('msMetric');
    const independentOrder = () => MS.sort==='rec' || MS.sort==='name';
    const rowKey = () => independentOrder() ? MS.metric || 'part' : MS.sort;
    function syncSort(){
      const [route,query] = location.hash.split('?'), params = new URLSearchParams(query);
      if (decodeURIComponent(route)!=='#/의원' || !params.has('sort')) return;
      if (MS.sort==='rec') params.delete('sort'); else params.set('sort',MS.sort);
      history.replaceState(history.state,'',route+(params.size?'?'+params:''));
    }
    function setOrder(key){
      MS.sort=key;
      const metric=key.replace(/_a$/,'');
      if (Object.hasOwn(mainMetrics,metric)) MS.metric=metric;
      MS.lim=20;
    }
    metricMenu.addEventListener('click',ev=>{
      const key=ev.target.closest('[data-ms-metric]')?.dataset.msMetric;
      if (!Object.hasOwn(mainMetrics,key) || key===rowKey().replace(/_a$/,'')) return;
      clearTimeout(t0);
      MS.q=q.value;
      MS.metric=key;
      if (!independentOrder()) setOrder(key);
      MS.lim=20;
      syncSort();
      draw();
    });
    const measures = {
      part:['표결 참여율', m=>m.tot ? m.part : null, '%'],
      prop:['대표발의 건수', m=>m.pn, '건'],
      rate:['발의 성사율', m=>m.pn ? m.pr : null, '%'],
      speech:['회의 발언 수', m=>m.spNA ? null : m.sp, '구간'],
      ptt:['청원 소개', m=>m.pt, '건'],
      defect:['당과 다르게 투표한 비율', m=>m.cdn>=20 ? m.cdef : null, '%'],
      news:['5년 보도 건수', m=>m.nwNA ? null : m.nw, '건']
    };
    const chart = document.getElementById('msViz'), clearBin = document.getElementById('msClearBin');
    let selectedBin = null, currentRows = [], lastChart, bandScale;
    let inRange = () => true;
    const byRange = rows => selectedBin==null ? rows : rows.filter(inRange);
    function pickBin(key){
      const was = selectedBin;
      selectedBin = key===was ? null : key;
      MS.lim = 20;
      draw();
      chart.querySelector('[data-bin="'+(key ?? was)+'"]')?.focus({preventScroll:true});
    }
    chart.addEventListener('click',ev=>{
      const btn = ev.target.closest('[data-bin]');
      if (btn) pickBin(+btn.dataset.bin);
    });
    clearBin.onclick = ()=>{
      pickBin(null);
      document.getElementById('msCnt').focus({preventScroll:true});
    };
    function drawViz(rows){
      const sort = rowKey().replace(/_a$/,'');
      metricMenu.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.msMetric===sort)));
      const metric = Object.hasOwn(measures,sort) ? sort : 'part';
      const [title,get,suffix] = measures[metric];
      const dotMetric = {part:'part',prop:'pn',speech:'sp',defect:'cdef'}[metric];
      const all = M.list.map(get).filter(Number.isFinite);
      const sub = rows.length===M.list.length ? null : rows.map(get).filter(Number.isFinite);
      const sz = UI.vizSize('hist'), pct = suffix==='%', max = pct ? 100 : Math.max(1,...all);
      const md = vzMedian(all), fmt = v=>v.toLocaleString('ko-KR')+suffix;
      const subsetMedian = sub && vzMedian(sub);
      bandScale = Object.hasOwn(mainMetrics,sort) && md!=null ? {get,max,md,fmt,title} : null;
      const opts = {w:sz.w,h:sz.h,unit:pct?'pct':null,suf:suffix,min:0,max,median:md,sub,
        label:title+' 분포, 기록 있는 의원 '+all.length+'명'+(sub?', 조건에 맞는 '+sub.length+'명':'')+(md==null?'':', 중앙값 '+fmt(md))};
      const ranges = vzHistRows(all,opts);
      const counts = sub ? vzHistRows(sub,opts) : null;
      const note = sub ? '진한 막대는 검색 조건에 맞는 의원 수예요. 세로선은 전체 중앙값입니다.' : '막대를 누르면 그 구간의 의원만 볼 수 있어요.';
      const basis = metric==='defect' ? ' 쟁점 표결 20건 이상만 집계합니다.' : metric==='speech' && M.list.some(m=>m.spNA) ? ' 동명이인의 발언은 구분할 수 없어 뺐어요.' : '';
      // 구간 선택과 더 보기에서는 현재 막대의 초점과 표를 그대로 둔다.
      const chartKey = JSON.stringify([title,all,sub,sz.w,sz.h,basis,rows.length]);
      if (lastChart!==chartKey) {
        lastChart = chartKey;
        const summary = (label,count,median) => '<div><span>'+label+' '+count+'명 중앙값</span><strong>'+
          (median==null?'기록 없음':fmt(median))+'</strong></div>';
        const stats = sub ? '<div class="ms-medians" role="group" aria-label="기록이 있는 의원의 중앙값">'+
          summary('전체',all.length,md)+summary('검색 결과',sub.length,subsetMedian)+'</div>' : '';
        const available = (sub || all).length;
        const recordCount = available===rows.length ? (sub?'':'기록이 있는 의원 '+available+'명') :
          (sub?'검색 결과 ':'전체 ')+rows.length+'명 중 기록이 있는 의원 '+available+'명';
        chart.innerHTML = vzCard({title:title+' 분포',href:dotMetric?'#/홈/dots':null,act:'open-dist',big:sub || md==null?'':'중앙값 '+fmt(md),
          body:stats+vzHist(all,opts)+'<p class="vz-meta">'+recordCount+'</p>', note:note+basis,
          table:vzTable(title+' 구간별 의원 수',sub?['구간','전체','선택']:['구간','전체'],counts ? ranges.map((r,i)=>[...r,counts[i][1]]) : ranges)});
        const titleLink=chart.querySelector('[data-act="open-dist"]');
        if (titleLink) titleLink.onclick=()=>{ HD.metric=dotMetric; HD.party=MS.party||''; };
        const periodKey = {part:'vote',prop:'bill',rate:'bill',speech:'sp',defect:'vote'}[metric];
        const metadata = chart.querySelector('.vz-meta');
        if(periodKey) loadReportJ().then(report=>{
          const period = report.meta.per?.[periodKey];
          if(!metadata?.isConnected || !period?.from || !period?.to || report.meta.gen!==M.meta.gen) return;
          metadata.textContent=(recordCount?recordCount+' · ':'')+period.from.replaceAll('-','.')+' ~ '+period.to.replaceAll('-','.');
        }).catch(()=>{});
      }
      chart.querySelectorAll('[data-bin]').forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.bin===selectedBin)));
      clearBin.hidden = selectedBin==null;
      if (selectedBin==null) return rows;
      clearBin.textContent = ranges[selectedBin][0]+' 구간 해제';
      inRange = m=>memberInBin(get(m),max,ranges.length,selectedBin);
      return byRange(rows);
    }
    const searchIndex = new Map(M.list.map(m=>[m, {
      text:[m.name,m.party,m.dist,m.cmt,m.prop?'비례대표':''].filter(Boolean).map(v=>v.replace(/[\s·_-]+/g,'')).join(' '),
      initials:choStr(m.name)
    }]));
    function filt(o, stars){
      const words=(o.q||'').normalize('NFC').replace(/[·_-]+/g,'').trim().split(/\s+/).filter(Boolean);
      const joined=words.join('');
      const nameOnly=words.length>1 && words.every(w=>w.length===1);
      return M.list.filter(m=>{
        if (o.party && m.party!==o.party) return false;
        if (o.sido==='__prop' ? !m.prop : (o.sido && m.sido!==o.sido)) return false;
        if (o.star && !stars.includes(m.cd)) return false;
        const {text,initials}=searchIndex.get(m);
        if(nameOnly) return m.name.includes(joined) || initials.includes(joined);
        return words.every(t=>text.includes(t) || (/^[ㄱ-ㅎ]+$/.test(t) && initials.includes(t)));
      });
    }
    function rowVal(m){
      var A = m.at!=null ? m.at-m.ap : null;
      switch(rowKey()){
        case 'reele': return esc(m.reele||'');
        case 'age': case 'age_a': return m.by ? m.by+'년생' : '';
        case 'rate': return m.pn && m.pr!=null ? '성사 '+m.pr+'%' : '산출 불가';
        case 'ptt': return '청원 '+m.pt+'건';
        case 'defect': case 'defect_a': return m.cdn && m.cdef!=null ? '다른 표 '+m.cdef+'%' : '기록 없음';
        case 'asset': case 'asset_a': return m.at!=null ? amanW(m.at) : '기록 없음';
        case 'again': return A==null ? '기록 없음' : (A>=0?'+':'−')+amanW(Math.abs(A));
        case 'news': return m.nwNA ? '자료 없음' : '보도 '+m.nw+'건';
      }
      return '';
    }
    function mRowUI(m, cmps){
      const selected = cmps.includes(m.cd);
      const district = m.prop ? '비례대표' : m.dist;
      let measure=rowVal(m);
      const key=rowKey().replace(/_a$/,'');
      if (Object.hasOwn(mainMetrics,key)){
        const v=bandScale?.get(m);
        if (Number.isFinite(v)){
          const {max,md,title,fmt}=bandScale;
          const band=vzBand(v/max*100,md/max*100,{label:title+' '+fmt(v)+', 전체 중앙값 '+fmt(md)});
          measure='<span class="ms-value" aria-hidden="true">'+fmt(v)+'</span>'+band;
        } else measure='<span class="ms-missing">'+(key==='speech' && m.spNA?'동명이인':'기록 없음')+'</span>';
      }
      const link = UI.row({
        href:memHref(m), noChev:true,
        ph:UI.ph(m.ph?'local/'+m.ph:null, m.name, m.party),
        t:esc(m.name)+(MS.sort==='rec' ? memberOfficeLabel(m) : '')+(m.reele && MS.sort!=='reele'?' <small class="muted">'+esc(m.reele)+'</small>':''),
        s:UI.psq(m.party)+esc(m.party)+' · '+esc(district),
        v:'<span class="ui-rv">'+measure+'</span>',
        attrs:' data-mcd="'+esc(m.cd)+'" data-act="open-member" data-cho="'+choOf(m.name)+'"'
      });
      return '<div class="ms-member">'+link+
        '<button class="ms-pick" type="button" data-cmp="'+esc(m.cd)+'" aria-pressed="'+selected+'" aria-label="'+esc(m.name+' '+district)+' 의원 비교"><span>'+(selected?'선택':'비교')+'</span></button></div>';
    }
    function chips(){
      var c = document.getElementById('msChips');
      const orderLabel = {part:'높은 순',part_a:'낮은 순',prop:'많은 순',speech:'많은 순'}[MS.sort] || sortLab(MS.sort);
      c.innerHTML = UI.chip('msChR', MS.sido ? esc(sidoLab(MS.sido)) : '지역 전체', !!MS.sido) + UI.chip('msChP', MS.party ? esc(MS.party) : '정당 전체', !!MS.party) + UI.chip('msChS', !MS.star && !MS.big ? orderLabel : '정렬·보기', MS.sort!=='rec' || MS.star || MS.big);
      document.getElementById('msChR').onclick = function(){ optSheet('sido'); };
      document.getElementById('msChP').onclick = function(){ optSheet('party'); };
      document.getElementById('msChS').onclick = sortSheet;
    }
    // 고르는 항목만 잠시 풀어 다른 조건에 맞는 후보 수를 센다.
    function optSheet(kind){
      const region=kind==='sido', stars=lsArr(STAR_K);
      const label=region?'지역':'정당';
      const keys=region?['__prop',...SO.filter(s=>sidos[s])]:plist;
      const choices=['',...keys].map(k=>{
        const count=byRange(filt({...MS,[kind]:k},stars)).length;
        const name=k?(region?sidoLab(k):k):label+' 전체';
        return '<button class="ui-opt rc" data-r="inset" type="button" role="radio" data-o="'+esc(k)+'" aria-checked="'+
          (MS[kind]===k)+'"'+(k && !count?' disabled':'')+'><span>'+(!region && k?UI.psq(k):'')+esc(name)+
          '</span><span class="c">'+count+'명</span></button>';
      });
      const sheet=UI.sheet({title:'국회의원 '+label,body:'<div class="rowset" data-density="inset" role="radiogroup" aria-label="'+
        label+'">'+choices.join('')+'</div>'});
      sheet.addEventListener('click',ev=>{
        const b=ev.target.closest('[data-o]');
        if (!b || b.disabled) return;
        MS[kind]=b.dataset.o;
        MS.lim=20;
        UI.close(); draw();
        document.getElementById(region?'msChR':'msChP').focus({preventScroll:true});
      });
    }
    function sortSheet(){
      var stars = lsArr(STAR_K);
      var body = '<p class="ui-fine">당대표, 원내대표, 정책위의장, 사무총장 순으로 먼저 보여줘요. 같은 기준에서는 우리 동네 의원, 관심 의원, 최근 7일 활동 순이에요. 당직 확인일 '+MemberLeadership.confirmedOn+'</p><div class="rowset" data-density="inset" role="radiogroup" aria-label="정렬">'+MS_SORT.map(function(x){ return '<button class="ui-opt rc" data-r="inset" type="button" role="radio" data-s="'+x[0]+'" aria-checked="'+(MS.sort===x[0])+'"><span>'+esc(x[1])+'</span></button>'; }).join('')+'</div>';
      body += '<div class="ui-optgrp">보기</div><label class="ui-sw rc" data-r="inset"><span>카드로 크게 보기</span><input type="checkbox" id="msBig"'+(MS.big?' checked':'')+'></label><label class="ui-sw rc" data-r="inset"><span>관심 의원만 ('+stars.length+'명)</span><input type="checkbox" id="msStarOnly"'+(MS.star?' checked':'')+'></label>';
      body += '<div class="ui-list rowset" style="margin-top:12px">'+UI.row({href:'#/내의원', t:'관심 의원 소식', s:'별표한 의원의 최근 기록', cls:'sm'})+'</div>';
      UI.sheet({title:'정렬·보기', body:body, onOpen:function(bd){
        bd.addEventListener('click', function(e){
          const b=e.target.closest('[data-s]');
          if (!b) return;
          setOrder(b.dataset.s);
          if(history.state?.uiSheet) addEventListener('popstate',syncSort,{once:true}); else syncSort();
          UI.close(); draw();
          document.getElementById('msChS').focus({preventScroll:true});
        });
        bd.querySelector('#msBig').onchange = function(){ MS.big = this.checked; draw(); };
        bd.querySelector('#msStarOnly').onchange = function(){ MS.star = this.checked; MS.lim = 20; draw(); };
        bd.addEventListener('click', function(e){ if (e.target.closest('a[href]')) UI.close(true); });
      }});
    }
    let lastFilters;
    function draw(){
      const filters = JSON.stringify([MS.q,rowKey().replace(/_a$/,''),MS.star]);
      if (lastFilters!==filters) selectedBin = null;
      lastFilters = filters;
      var stars = lsArr(STAR_K), cmps = lsArr(CMP_K);
      chips();
      var rows = drawViz(filt(MS, stars));
      currentRows = rows;
      if (typeof Directory!=='undefined') Directory.update('asm', M.list.length, rows, (key,value)=>{ MS[key]=value; MS.lim=20; draw(); });
      if (MS.sort==='rec'){ REC_P = recPri(); if (!LOCAL && myPlace() && typeof loadLocal==='function' && !draw._lw){ draw._lw = 1; loadLocal().then(function(){ if (MS.sort==='rec' && box.isConnected) draw(); }).catch(function(){}); } }
      rows.sort((MS_SORT.filter(function(x){ return x[0]===MS.sort; })[0]||MS_SORT[0])[2]);
      var LIMIT = Math.min(rows.length, MS.lim), shown = rows.slice(0, LIMIT);
      document.getElementById('msCnt').textContent = (rows.length===M.list.length ? '전체 ' : '조건에 맞는 의원 ')+rows.length+'명 · '+sortLab(MS.sort);
      reset.hidden = !(MS.q.trim() || MS.party || MS.sido || MS.star || MS.sort!=='rec' || rowKey()!=='part' || MS.big || selectedBin!=null);
      var out = '';
      document.getElementById('msIdx').innerHTML = ''; document.getElementById('msIdx').classList.remove('stick');
      if (!MS.big){
        out = '<div class="ui-list rowset ms-members">'+shown.map(m=>mRowUI(m, cmps)).join('')+'</div>';
        if (MS.sort==='name' && rows.length > 12){ var gA = {}; rows.forEach(function(m){ var c = choOf(m.name); gA[c] = (gA[c]||0)+1; }); document.getElementById('msIdx').innerHTML = '<span class="muted">가나다</span>'+['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'].map(function(c){ return '<button data-k="'+c+'" data-rk="1"'+(gA[c]?'':' disabled')+' aria-label="'+c+'으로 시작하는 의원 '+(gA[c]||0)+'명">'+c+'</button>'; }).join(''); }
      } else if (MS.sort==='name' && rows.length > 12){
        var g = {}, gAll = {}; shown.forEach(function(m){ var c = choOf(m.name); (g[c]=g[c]||[]).push(m); }); rows.forEach(function(m){ var c = choOf(m.name); gAll[c] = (gAll[c]||0)+1; });
        Object.keys(g).forEach(function(c){ out += '<div class="msgrp" id="msg-'+c+'"><b>'+c+'</b> <span class="muted">'+(g[c].length<gAll[c] ? g[c].length+' / '+gAll[c] : gAll[c])+'명</span></div><div class="mgrid">'+g[c].map(function(m){ return msCard(m, stars, cmps, rowKey()); }).join('')+'</div>'; });
        document.getElementById('msIdx').innerHTML = '<span class="muted">가나다</span>'+['ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'].map(function(c){ return '<button data-k="'+c+'"'+(gAll[c]?'':' disabled')+'>'+c+'</button>'; }).join('')+'<button data-k="top" class="mstop" aria-label="의원 목록 맨 위로">맨 위</button>';
        var ix = document.getElementById('msIdx'); ix.classList.add('stick'); ix.style.top = stickyTop()+'px';
      } else out = '<div class="mgrid">'+shown.map(function(m){ return msCard(m, stars, cmps, rowKey()); }).join('')+'</div>';
      list.innerHTML = rows.length ? out : UI.empty(MS.star && !stars.length ? '관심 의원이 없어요' : '조건에 맞는 의원이 없어요',
        selectedBin!=null ? '다른 구간을 고르거나 구간 선택을 해제해 주세요.' : MS.star && !stars.length ? '의원 상세에서 별을 누르면 여기에 모입니다.' : '검색어를 줄이거나 지역과 정당을 다시 골라 보세요.',
        '<button class="ui-tbtn" type="button" id="msClr">전체 의원 보기</button>');
      if (!rows.length) document.getElementById('msClr').onclick = clearFilters;
      var rest = rows.length - LIMIT;
      document.getElementById('msMore').innerHTML = rest > 0 ? '<button class="ui-btn full" type="button" id="msMoreB" style="margin-top:12px">'+Math.min(20, rest)+'명 더 보기 ('+LIMIT+'/'+rows.length+')</button>' : '';
      var mb = document.getElementById('msMoreB'); if (mb) mb.onclick = function(){ MS.lim = LIMIT + 20; draw(); var nx = list.querySelectorAll('.ui-row, .mcard')[LIMIT]; if (nx) nx.focus({preventScroll:true}); };
      cmpTray(M);
    }
    var t0; q.addEventListener('input', function(){ clearTimeout(t0); t0 = setTimeout(function(){ if (!box.isConnected) return; MS.q = q.value; MS.lim = 20; draw(); }, 150); });
    document.getElementById('msIdx').addEventListener('click', function(e){ var b=e.target.closest('button'); if(!b||b.disabled) return;
      const key = b.dataset.k;
      if (key!=='top'){
        const index = currentRows.findIndex(m=>choOf(m.name)===key);
        if (index<0) return;
        if (index>=MS.lim){ MS.lim = Math.ceil((index+1)/20)*20; draw(); }
      }
      const target = key==='top' ? q : MS.big ? document.querySelector('#msg-'+key+' + .mgrid .mcard') : list.querySelector('[data-cho="'+key+'"]');
      if (!target) return;
      target.focus({preventScroll:true});
      const idx = document.getElementById('msIdx');
      const offset = idx.classList.contains('stick') && key!=='top' ? idx.offsetHeight : 0;
      scrollTo({top:target.getBoundingClientRect().top+scrollY-stickyTop()-offset-8,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
    });
    list.addEventListener('click', function(e){
      var s = e.target.closest('[data-star]'), c = e.target.closest('[data-cmp]');
      if (s){ e.stopPropagation(); var st = lsArr(STAR_K), i = st.indexOf(s.dataset.star); if (i>=0) st.splice(i,1); else st.push(s.dataset.star); lsSet(STAR_K, st); ENG.dirty = true; draw(); return; }
      if (c){ e.stopPropagation(); toggleComparison(M, c.dataset.cmp); return; }
      var card = e.target.closest('.mcard[data-cd]'); if (!card) return;
      var m = M.list.filter(function(z){ return z.cd===card.dataset.cd; })[0]; if (m) location.hash = memHref(m);
    });
    list.addEventListener('keydown', function(e){ if (e.key!=='Enter' && e.key!==' ') return; var card = e.target.closest('.mcard,.mrow'); if (!card || e.target.closest('button')) return; e.preventDefault(); card.click(); });
    bindTips(list);
    box.__redraw = draw;
    /* 인사이트·주소(?sort=)에서 넘어온 정렬 */
    var qs = (location.hash.split('?')[1]||''), sm = qs.match(/sort=([a-z_]+)/);
    if (sm && MS_SORT.some(function(x){ return x[0]===sm[1]; })) setOrder(sm[1]);
    draw();
  }).catch(function(){
    if (!box.isConnected) return;
    box.innerHTML = '<div class="pg-list">'+UI.empty('국회의원 자료를 불러오지 못했어요', '연결을 확인한 후 다시 시도해 주세요.', '<button type="button" class="ui-tbtn" id="msRetry">다시 시도</button>')+'</div>';
    box.querySelector('#msRetry').onclick = function(){ membersSection(boxId); };
  });
}
/* 카드 안 수치 툴팁 (data-tip) */
function bindTips(root){
  var tip = document.getElementById('gtip');
  root.addEventListener('pointermove', function(e){
    var t = e.target.closest && e.target.closest('[data-tip]');
    if (!t || e.pointerType==='touch'){ tip.style.display='none'; return; }
    tip.innerHTML = esc(t.getAttribute('data-tip')); tip.style.display='block';
    var tw=tip.offsetWidth, th=tip.offsetHeight, lx=e.clientX+14, ly=e.clientY+14;
    if (lx+tw>innerWidth-8) lx=e.clientX-tw-10; if (ly+th>innerHeight-8) ly=e.clientY-th-10;
    tip.style.left=lx+'px'; tip.style.top=ly+'px';
  });
  root.addEventListener('pointerleave', function(){ tip.style.display='none'; });
}
/* 명부와 인물 상세가 같은 선택을 사용한다. 비교 선택으로 명부를 다시 그리면
   키보드 초점이나 그림에서 고른 구간이 사라지므로 단추와 하단 바만 갱신한다. */
function selectedMembers(M){
  return lsArr(CMP_K).map(cd=>M.list.find(m=>m.cd===cd)).filter(Boolean);
}
function setComparison(M, codes){
  lsSet(CMP_K, codes);
  const saved = lsArr(CMP_K);
  if (saved.join()!==codes.join()){
    UI.toast('비교할 의원을 저장하지 못했어요. 기기 저장 설정을 확인해 주세요.');
    return;
  }
  ENG.dirty = true;
  document.querySelectorAll('#msList [data-cmp], #msCmp').forEach(btn=>{
    const cd = btn.dataset.cmp || btn.closest('[data-cd]')?.dataset.cd;
    const on = saved.includes(cd);
    btn.setAttribute('aria-pressed', String(on));
    if (btn.matches('.ms-pick')) btn.firstElementChild.textContent = on ? '선택' : '비교';
    else {
      btn.classList.toggle('on', on);
      btn.textContent = on ? '비교 담김' : btn.id==='msCmp' ? '비교 담기' : '비교';
    }
  });
  cmpTray(M);
}
function toggleComparison(M, cd){
  const codes = lsArr(CMP_K);
  if (codes.includes(cd)) return setComparison(M, codes.filter(key=>key!==cd));
  if (codes.length>=3) return UI.toast('최대 3명까지 비교할 수 있어요. 선택한 의원을 먼저 빼 주세요.');
  setComparison(M, codes.concat(cd));
}
function cmpTray(M){
  const bar = document.getElementById('dgCmpBar');
  if (!bar) return;
  const members = selectedMembers(M);
  bar.classList.toggle('on', !!members.length);
  if (!members.length){ bar.replaceChildren(); return; }
  const names = members.map(m=>'<button type="button" class="cmp-remove" data-drop="'+esc(m.cd)+'" aria-label="'+esc(m.name+' '+m.dist)+' 비교에서 빼기">'+esc(m.name)+'<i aria-hidden="true">×</i></button>').join('');
  const label = members.length===1 ? '1명 더 선택' : members.length+'명 비교';
  bar.innerHTML = '<div class="cmp-names">'+names+'</div><button id="dgCmpGo" class="go" type="button" aria-haspopup="dialog"'+(members.length===1?' disabled':'')+'>'+label+'</button><button id="dgCmpClr" class="clr" type="button" aria-label="비교할 의원 모두 비우기">비우기</button>';
  bar.onclick = ev=>{
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.id==='dgCmpGo') return cmpShow(M);
    const codes = btn.dataset.drop ? members.map(m=>m.cd).filter(cd=>cd!==btn.dataset.drop) : [];
    setComparison(M, codes);
    const next = bar.querySelector('button') || document.querySelector('#msList [data-cmp]');
    if (next && next.getBoundingClientRect().bottom>0 && next.getBoundingClientRect().top<innerHeight) next.focus({preventScroll:true});
  };
}

/* 비율은 항상 100%, 건수는 한 지표 안에서 가장 큰 값을 기준으로 그린다. */
function comparisonBody(M, members){
  const nf = n=>n.toLocaleString('ko-KR');
  const names = members.map(m=>{
    const photo = m.ph ? '<img class="fact-portrait" src="local/'+esc(m.ph)+'" alt="" width="44" height="54">' : '';
    return '<a href="'+esc(memHref(m))+'">'+photo+'<strong>'+esc(m.name)+'</strong><span>'+esc(m.party)+'</span><span>'+esc(m.prop?'비례대표':m.dist)+'</span></a>';
  }).join('');
  function metric(title, read, unit, context){
    const vals = members.map(read);
    const max = unit==='%' ? 100 : Math.max(1,...vals.filter(Number.isFinite));
    const cells = vals.map((v,i)=>{
      const m = members[i];
      const value = v==null ? '자료 없음' : unit==='원' ? amanW(v) : nf(v)+unit;
      const note = context?.(m);
      const bar = v!=null && unit!=='원' ? '<span class="cmp-track" aria-hidden="true"><i style="width:'+Math.min(100,v/max*100)+'%"></i></span>' : '';
      return '<div><span class="cmp-sr">'+esc(m.name+' '+m.dist)+' </span><b'+(v==null?' class="muted"':'')+'>'+esc(value)+'</b>'+bar+(note?'<small>'+esc(note)+'</small>':'')+'</div>';
    }).join('');
    return '<div class="cmp-metric"><h3>'+title+'</h3><div class="cmp-cols">'+cells+'</div></div>';
  }
  return '<div class="cmp-body" style="--people:'+members.length+'"><div class="cmp-cols cmp-people">'+names+'</div>'+
    metric('본회의 표결 참여율', m=>m.tot ? m.part : null, '%', m=>m.tot ? nf(m.tot)+'건 중 '+nf(m.tot-m.absent)+'건' : '기록 없음')+
    metric('대표발의 법안', m=>m.pn, '건', m=>m.pn && m.pr!=null ? '성사 '+nf(m.pp)+'건 ('+nf(m.pr)+'%)' : '')+
    metric('쟁점 표결에서 당 다수와 다른 표', m=>m.cdn ? m.cdef : null, '%', m=>m.cdn ? nf(m.cdn)+'건 중 '+nf(m.cdd)+'건' : '비교 대상 없음')+
    metric('회의 발언', m=>m.spNA ? null : m.sp, '구간', m=>m.spNA ? '동명이인' : '')+
    metric('청원 소개', m=>m.pt, '건')+
    metric('신고 재산', m=>m.at, '원', m=>m.at!=null && m.ap!=null ? '전년 대비 '+(m.at>m.ap?'+':'')+amanW(m.at-m.ap) : '')+
    metric('최근 5년 보도', m=>m.nwNA ? null : m.nw, '건', m=>m.nwNA ? '동명이인' : '')+
    '<div class="cmp-notes"><strong>자료와 기준</strong><p>제22대 국회 기록입니다. 의원마다 재임 기간과 표결 건수가 다를 수 있어요. 비율은 100%, 건수는 각 항목에서 가장 큰 값에 맞춰 그렸습니다.</p>'+
    '<p>표결 참여에는 찬성, 반대, 기권이 포함돼요. 법안 성사는 원안가결, 수정가결, 대안반영을 합한 건수입니다. 반대가 10표 이상인 쟁점 표결에서 의원이 찬반을 선택한 건만 현재 소속 정당의 다수 의견과 비교합니다.</p>'+
    '<p class="cmp-period"></p><p>열린국회정보, 국회회의록과 보도 수집 자료'+(M.meta.gen?' · 자료 생성 '+esc(M.meta.gen):'')+'</p>'+(M.meta.ameta?.src?'<p>재산 자료 · '+esc(M.meta.ameta.src)+'</p>':'')+'</div></div>';
}
function cmpShow(M){
  const members = selectedMembers(M);
  if (members.length<2){ cmpTray(M); return; }
  const sh = UI.sheet({
    title:'국회의원 '+members.length+'명 비교', body:comparisonBody(M, members),
    foot:'<button type="button" class="ui-btn" id="cmpEdit">선택 변경</button><button type="button" class="ui-btn pri" id="cmpFull">전체 기록 비교</button>'
  });
  sh.classList.add('cmp-sheet');
  sh.querySelector('#cmpEdit').onclick = ()=>UI.close();
  sh.querySelector('#cmpFull').onclick = ()=>{
    // 비교 시트의 이력 한 칸을 그대로 이어 써서 뒤로 가면 명부로 돌아간다.
    const pushed = !!history.state?.uiSheet;
    UI.close(true,true);
    openCmpOverlay(pushed);
  };
  sh.querySelector('.cmp-people').addEventListener('click', UI.sheetDestination);
  // 공개일과 실제 수록 기간을 구분한다. 기간 파일이 없어도 요약 비교는 즉시 가능하다.
  loadReportJ().then(report=>{
    if (!sh.isConnected || report.meta.gen!==M.meta.gen) return;
    const per = report.meta.per;
    const dates = [['표결','vote'],['대표발의','bill'],['발언','sp']].flatMap(([label,key])=>{
      const period=per?.[key];
      return period?.from && period?.to ? [label+' '+period.from+' ~ '+period.to] : [];
    });
    const info = sh.querySelector('.cmp-period');
    if (dates.length) info.innerHTML = dates.map(esc).join('<br>');
  }).catch(()=>{});
}

/* ---------- 의원 상세: 원본 상세 창을 지금 화면 위에 겹쳐 띄운다 ---------- */
function openCmpOverlay(pushed){
  ENG.focusEl = document.getElementById('dgCmpGo');
  ENG.ret = location.hash || '#'; ENG.pushed = pushed; ENG.mode = 'cmp'; ENG.sheet = true; ENG.focusCd = null;
  var host = engineHost();
  host.hidden = false; host.classList.add('eng-sheet'); document.body.classList.add('sheet-on'); overlayInert(true);
  const wait = document.createElement('div');
  wait.className = 'cmp-wait';
  wait.innerHTML = '<span role="status">전체 기록을 불러오는 중입니다.</span><button type="button" class="ui-tbtn">취소</button>';
  host.append(wait);
  const cancel = wait.querySelector('button');
  cancel.onclick = ()=>closeSheetOverlay();
  cancel.focus({preventScroll:true});
  const fallback = ()=>{
    if (!wait.isConnected) return;
    closeSheetOverlay();
    UI.toast('전체 기록을 불러오지 못했어요. 요약 비교는 계속 이용할 수 있어요.');
  };
  ENG.guard = setTimeout(fallback, 30000);
  var go = function(){
    if (!wait.isConnected || !ENG.sheet || ENG.mode!=='cmp') return;
    var d = ENG.frame.contentDocument;
    if (!d) return fallback();
    d.documentElement.classList.add('sheetmode');
    var b = d.getElementById('cmpGo');
    if (!b){ setTimeout(go,250); return; }
    const style=document.querySelector('link[href^="compare.css"]');
    if(style && !d.getElementById('dgCompareStyle')){
      const link=d.createElement('link');
      link.id='dgCompareStyle'; link.rel='stylesheet'; link.href=style.href;
      d.head.append(link);
    }
    b.click();
    var md = d.getElementById('cmpModal');
    if (!md?.classList.contains('on')) return fallback();
    md.scrollTop=0;
    clearTimeout(ENG.guard);
    wait.remove();
    if (ENG.sheetObs) ENG.sheetObs.disconnect();
    ENG.sheetObs = new MutationObserver(function(){
      if (md.classList.contains('on')) return;
      var sh = d.getElementById('sheet');
      if (sh && sh.classList.contains('on')){ ENG.mode = 'sheet'; sheetWatch(); } else if (ENG.sheet) closeSheetOverlay();
    });
    ENG.sheetObs.observe(md, {attributes:true, attributeFilter:['class']});
    try{ ENG.frame.focus(); }catch(e){}
  };
  var stamp = localStorage.getItem(STAR_K)+'|'+localStorage.getItem(CMP_K);
  if (!ENG.frame) renderEngineFrameOnly('#/의원');
  else if (engineFullIfSliced('#/의원')){}
  else if (ENG.ready && ENG.stamp !== stamp){ ENG.ready = false; ENG.frame.src = ENGINE_URL + '&v=' + LOCAL_V + '&s=' + Date.now() + '#/의원'; }
  else if (ENG.ready){ go(); return; }
  ENG.afterReady = go;
}
/* 의원 요약 한 장 (2026-12-05): #/의원/{이름} 은 먼저 요약을 보이고, "전체 기록 보기"로 지금의 엔진 상세 창 */
var MEMSUM = null;
function memSumRemove(){ var el = document.getElementById('memSum'); if (el) el.remove(); document.body.classList.remove('memsum-on'); if (el && typeof UI!=='undefined' && UI.inertBg && !UI.isSheet()) UI.inertBg(false); var fz = MEMSUM && MEMSUM.focus && MEMSUM.focus.isConnected && MEMSUM.focus!==document.body ? MEMSUM.focus : (MEMSUM && MEMSUM.cd ? document.querySelector('#app [data-mcd="'+MEMSUM.cd+'"]') : null); if (fz) try{ fz.focus({preventScroll:true}); }catch(e){} MEMSUM = null; if (typeof UI!=='undefined') UI.header(); }
/* ===== 사람 상세 (2026-12-05 계약 2): 의원·단체장 모두 UI.person 틀 ===== */
/* 엔진 미리 받기: 요약이 뜬 뒤 한가할 때, 로더가 쓸 주소와 글자까지 같게. 절약 모드·느린 회선에서는 하지 않아요 */
var ENG_PRE = {};
function slowNet(){ var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection; return !!(c && (c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType||''))); }
function idle(fn, t){ if (window.requestIdleCallback) requestIdleCallback(fn, {timeout:t||2000}); else setTimeout(fn, 300); }
function prefetchEngine(cd){
  if (!cd || slowNet() || ENG_PRE[cd]) return; ENG_PRE[cd] = 1;
  idle(function(){
    var lo = function(u){ try{ return fetch(u, {priority:'low', credentials:'same-origin'}); }catch(e){ return fetch(u); } };
    /* 껍데기 주소는 iframe과 같게(해시만 빼고). 그 안의 V로 core·조각·app.js 주소를 맞춰요 */
    lo(ENGINE_URL+'&v='+LOCAL_V+'&m='+encodeURIComponent(cd)).then(function(r){ return r.ok ? r.text() : ''; }).then(function(t){
      var mv = /var V='([^']+)'/.exec(t||''); if (!mv) return; var V = mv[1];
      ['full/p/'+encodeURIComponent(cd)+'.json?v='+V, 'full/core.json?v='+V, 'full/app.js?v='+V+'&p=cd2'].forEach(function(u){ lo(u).then(function(r){ if (r && r.body && r.body.cancel && !r.ok) r.body.cancel(); }).catch(function(){}); });
    }).catch(function(){});
  });
}
function frameM(){ try{ return new URLSearchParams(ENG.frame.contentWindow.location.search).get('m'); }catch(e){ return ENG.fm || null; } }

/* 의원 요약: el 안에 section[data-pg=person]을 그리고 동작까지 붙여요.
   opt: {onFull(cd, tab, btn), onPick(cd), onTitle(text), focusId, focusTab, closeBtn} */
/* 사람 인라인 기록. 기존 전체 기록 엔진과 독립된 iframe 하나만 유지한다. */
const MEMBER_FULL_TABS = {votes:'의정활동',bills:'의정활동',speech:'발언',assets:'재산',news:'뉴스'};
function memberPanelAdapter(m, root) {
  var frame, instance, requested, seq=0, timer, probeTimer, themeObserver, sizeObserver, sizedBody, watching;
  var panelCodes={votes:'b',bills:'b',speech:'s',assets:'w',news:'n'};
  function send(type,data){ if(frame?.contentWindow && requested)frame.contentWindow.postMessage({v:1,instanceId:instance,seq:requested.seq,type,...data},location.origin); }
  function theme(){send('theme',{theme:document.documentElement.dataset.theme||'auto'}); try{ if (frame && UI.partyAccentInto) UI.partyAccentInto(frame.contentDocument, m.party, ':root'); }catch(e){} }
  function owner(){return root.closest('#memSum')||root.closest('.pg-detail');}
  function viewport(){
    if(!frame?.getClientRects().length)return;
    var own=owner(), bounds=own?.getBoundingClientRect(), r=frame.getBoundingClientRect();
    var lo=Math.max(0,bounds?.top||0,r.top), hi=Math.min(innerHeight,bounds?.bottom||innerHeight,r.bottom);
    send('viewport',{y:Math.max(0,lo-r.top),height:Math.max(0,hi-lo)});
  }
  function engineDocument(){
    // Direct DOM access is only for the expected same-origin frame and member.
    try {
      if(!frame?.contentDocument)return null;
      var actual=new URL(frame.contentWindow.location.href), expected=new URL(frame.src);
      if(actual.origin===location.origin && actual.pathname===expected.pathname && actual.searchParams.get('inline')==='1' && actual.searchParams.get('m')===m.cd && actual.searchParams.get('instance')===instance)return frame.contentDocument;
    }catch(e){}
    return null;
  }
  function fit(px){
    if(frame && Number.isFinite(px) && px>0 && px<1000000){
      var h=Math.ceil(px)+'px';if(frame.style.height!==h){frame.style.height=h;viewport();}
    }
  }
  function finish(req,body){
    if(requested!==req || !frame)return;
    if(body){
      fit(body.getBoundingClientRect().bottom);
      if(sizedBody!==body){
        sizeObserver?.disconnect();sizedBody=body;
        sizeObserver=new ResizeObserver(function(){if(body.isConnected)fit(body.getBoundingClientRect().bottom);});sizeObserver.observe(body);
      }
    }
    frame.style.visibility='';
    clearTimeout(timer);clearTimeout(probeTimer);req.resolve();viewport();
  }
  function probe(req){
    if(requested!==req || !root.isConnected)return;
    var doc=engineDocument(), sheet=doc?.querySelector('#sheet.on'), body=sheet?.querySelector('.sh-bd');
    if(body){
      var w=doc.defaultView, tab=sheet.querySelector('.tab[data-t="'+panelCodes[req.key]+'"]');
      var section=body.querySelector('.sec[data-p="'+panelCodes[req.key]+'"]');
      if(typeof w.dgInlineSelect==='function'){
        if(sheet.dataset.inlineSeq!==String(req.seq))w.dgInlineSelect(req.key,req.seq);
        else if(section && !section.hidden && section.childElementCount){finish(req,body);return;}
      }else if(performance.now()-req.started>=420 && tab && section){
        // Cached engine without the direct bridge: use its own synchronous tab and filter controls.
        if(tab.getAttribute('aria-selected')!=='true')tab.click();
        if(!section.hidden && section.childElementCount){
          if(panelCodes[req.key]==='b' && sheet.dataset.inlineFallbackKey!==req.key){
            body.querySelectorAll('[data-inline-group]').forEach(group=>group.hidden=group.dataset.inlineGroup!==req.key);
            var filter=body.querySelector('#actf [data-f="'+(req.key==='bills'?'발의':'')+'"]');
            if(filter && filter.getAttribute('aria-pressed')!=='true')filter.click();
          }
          sheet.dataset.inlineFallbackKey=req.key;sheet.setAttribute('role','region');sheet.removeAttribute('aria-modal');
          finish(req,body);return;
        }
      }
    }
    probeTimer=setTimeout(function(){probe(req);},125);
  }
  function receive(e){
    var d=e.data;
    if(e.origin!==location.origin||e.source!==frame?.contentWindow||d?.v!==1||d.instanceId!==instance||!requested||!root.isConnected)return;
    if(d.type==='hello'){send('select',{key:requested.key});theme();return;}
    if(d.seq!==requested.seq)return;
    if(d.type==='ready')finish(requested,engineDocument()?.querySelector('#sheet.on .sh-bd'));
    if(d.type==='height'&&Number.isSafeInteger(d.px))fit(d.px);
    if(d.type==='reveal'&&Number.isFinite(d.y)&&!frame.closest('[hidden]')){
      var y=frame.getBoundingClientRect().top+d.y, own=owner();
      if(own && getComputedStyle(own).overflowY==='auto')own.scrollTop+=y-own.getBoundingClientRect().top-16;
      else scrollBy(0,y-((typeof stickyTop==='function'?stickyTop():0)+12));
    }
    if(d.type==='escape')frame.closest('[role=tabpanel]')?.focus({preventScroll:true});
    if(d.type==='navigate'&&typeof d.route==='string'){try{if(/^#\/(의원|법안|발언|내의원|my|성적표)(?:\/|\?|$)/.test(decodeURIComponent(UI.personUrl(d.route).path)))location.hash=engineOuter(d.route);}catch(e){}}
  }
  function dispose(){
    clearTimeout(timer);clearTimeout(probeTimer); requested?.resolve(); requested=null;
    if(watching){removeEventListener('message',receive);removeEventListener('scroll',viewport,true);removeEventListener('resize',viewport);themeObserver?.disconnect();watching=false;}
    sizeObserver?.disconnect();sizeObserver=null;sizedBody=null;
    frame?.remove();frame=null;
  }
  return {select(key,panel){
    if (key!=='votes' && key!=='bills') return null;
    const slug=MEMBER_FULL_TABS[key];
    clearTimeout(timer);clearTimeout(probeTimer);requested?.resolve();
    return new Promise(function(resolve,reject){
      var req=requested={key,seq:++seq,started:performance.now(),resolve};
      if(!frame){
        instance=crypto.randomUUID(); frame=document.createElement('iframe');frame.className='ps-engine';frame.style.height='260px';
        addEventListener('message',receive);addEventListener('scroll',viewport,true);addEventListener('resize',viewport);watching=true;
        themeObserver=new MutationObserver(theme);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
        frame.addEventListener('load',function(){send('select',{key:requested?.key});theme();});
        frame.src=ENGINE_URL+'&inline=1&instance='+encodeURIComponent(instance)+'&key='+key+'&seq='+req.seq+'&v='+LOCAL_V+'&m='+encodeURIComponent(m.cd)+memHref(m)+'/'+encodeURIComponent(slug);
        panel.append(frame);
      }
      frame.style.visibility='hidden';
      frame.title=m.name+' 의원 '+({votes:'표결 기록',bills:'법안'}[key]||slug);
      send('select',{key});theme();
      timer=setTimeout(function(){
        if(requested!==req)return;
        reject(new Error('엔진 응답 지연'));dispose();
      },16000);
      probeTimer=setTimeout(function(){probe(req);},125);
    });
  },dispose};
}
function mountMemberReport(host,cd){
  var link='#/성적표/'+encodeURIComponent(cd);
  return new Promise(function(resolve,reject){
    if(!FX.slot.report) return reject(new Error('활동표를 불러올 수 없어요'));
    var slot=document.createElement('div');host.append(slot);
    var observer=new MutationObserver(function(){
      if(!host.isConnected || !host.contains(slot)){observer.disconnect();reject(new Error('활동표 자료 없음'));return;}
      var a=slot.querySelector('.fr-more');if(!a)return;
      a.href=link;a.textContent='의정 활동표 전체 보기';observer.disconnect();resolve();
    });
    observer.observe(host,{childList:true,subtree:true});
    FX.slot.report(slot,{mcd:cd});
  }).catch(function(){host.innerHTML='<p class="ui-fine">의정 활동표를 불러오지 못했어요.</p><a class="ui-btn" href="'+link+'">의정 활동표 전체 보기</a><button type="button" class="ui-btn">다시 시도</button>';host.querySelector('button').onclick=function(){host.replaceChildren();mountMemberReport(host,cd);};});
}

function renderMemberSummary(name, el, opt){
  opt = opt || {};
  return Promise.all([loadMembers(), loadReportJ().catch(function(){ return null; })]).then(function(a){
    var M = a[0], J = a[1];
    if (!el || !el.isConnected) return null;
    var same = M.list.filter(function(z){ return z.name===name; });
    if (same.length > 1){
      if (opt.onTitle) opt.onTitle(name+' 의원 '+same.length+'명');
      el.innerHTML = '<section class="pg" data-pg="person" data-kind="mem"><header class="pg-hd"><h2 class="ui-h1">같은 이름의 의원이 '+same.length+'명이에요</h2><p class="ui-fine">지역구를 보고 골라 주세요.</p></header><div class="pg-list"><div class="ui-list rowset">'+same.map(function(z){ return UI.row({href:'#/의원/'+encodeURIComponent(z.cd), ph:UI.ph(z.ph?'local/'+z.ph:null, z.name, z.party), t:esc(z.name)+(z.reele?' <small class="muted">'+esc(z.reele)+'</small>':''), s:UI.psq(z.party)+esc(z.party)+' · '+esc(z.prop?'비례대표':z.dist)}); }).join('')+'</div></div></section>';
      [].forEach.call(el.querySelectorAll('a[href^="#/의원/"]'), function(x){ x.addEventListener('click', function(ev){ if (!opt.onPick) return; ev.preventDefault(); opt.onPick(decodeURIComponent(x.getAttribute('href').split('/')[2])); }); });
      return el.firstChild;
    }
    var m = memFind(name);
    if (!m){ el.innerHTML = UI.empty('그 이름의 국회의원을 찾지 못했어요', '이름을 다시 확인해 주세요', '<a class="ui-tbtn" href="#/의원">국회의원 목록</a>'); return null; }
    var X = J && J.by[m.cd];   /* 의정 활동표 자료(같은 모집단 규칙) */
    if (opt.onTitle) opt.onTitle(m.name+' 의원');
    var stars = lsArr(STAR_K), on = stars.indexOf(m.cd)>=0, cm = lsArr(CMP_K).indexOf(m.cd)>=0;
    var cm2 = String(m.cmt||'').split(/[,·]\s*/).filter(Boolean);
    /* ② 대표 그림: 분포 속 이 의원 (fx_report와 같은 모집단: 수집 공백 제외, vt>0) */
    var pool = J ? J.pool.map(rpPart).filter(function(v){ return v!=null; }) : M.list.filter(function(z){ return z.tot; }).map(function(z){ return z.part; });
    var mine = J ? rpPart(X) : (m.tot ? m.part : null), mineMark=X?.gap?null:mine, md = pool.length>=3?vzMedian(pool):null, sz = UI.vizSize('hist');
    var per = J && J.meta.per && J.meta.per.vote;
    var why = X && X.gap ? '2026년 재보궐·승계로 들어와 표결 기록을 아직 모으지 못했어요. 점을 찍지 않았어요.' : (!mine && mine!==0 ? '표결 기록이 없어서 점을 찍지 않았어요.' : '');
    UI.note('mpart', '표결 참여', {how:['마름모가 이 의원, 굵은 선이 중앙값 '+(Math.round(md*10)/10)+'%예요.', '국회의원 '+pool.length+'명(표결 수집 공백 제외)의 분포예요.'], basis:['본회의 기명표결 중 이 의원 이름이 기록된 표결에서 찬성·반대·기권으로 표를 던진 비율이에요.'].concat(per ? ['기간 '+per.from+'~'+per.to+'.'] : []).concat(why ? [why] : []), caution:['출석률이 아니라 표를 던진 비율이에요.']});
    var viz = vzCard({title:'본회의 표결 참여율', href:'#/성적표/'+encodeURIComponent(m.cd), big: mine!=null ? (Math.round(mine*10)/10)+'%' : '', body:vzHist(pool, {w:sz.w, h:sz.h, unit:'pct', median:md, mine:mineMark, markOnly:false, label:'표결 참여율 분포 '+pool.length+'명, 중앙값 '+(Math.round(md*10)/10)+'%'+(mine!=null?', 이 의원 '+(Math.round(mine*10)/10)+'%':'')}),
      info:'mpart', meta:(X && X.vt ? X.vp.toLocaleString()+' / '+X.vt.toLocaleString()+'건 참여' : (m.tot ? (m.tot-m.absent).toLocaleString()+' / '+m.tot.toLocaleString()+'건 참여' : '기록 없음'))+(per?.from && per?.to?' · '+per.from.replaceAll('-','.')+' ~ '+per.to.replaceAll('-','.'):'')+(why ? ' · 점 없음' : ''), table:vzTable('표결 참여율 구간별 의원 수', ['구간','의원'], vzHistRows(pool, {unit:'pct'}))});
    var pa = X ? (X.pg||0)+(X.pa||0) : null;
    var SAME_NA = '자료 없음(같은 이름 의원 '+(m.same||2)+'명)';
    var spTxt = (m.spNA || (X && X.same && X.sp==null)) ? SAME_NA : X && X.sp!=null ? '위원 발언 '+X.sp.toLocaleString()+'구간'+(X.spc?' · 회의 진행 '+X.spc.toLocaleString()+'구간':'')+(X.spo?' · 다른 자리 '+X.spo.toLocaleString()+'구간':'') : '회의 발언 '+(m.sp||0)+'구간';
    var trends = memberTrends(J,X);
    var rows = [['의정활동','표결 기록', m.tot ? m.tot.toLocaleString()+'건 중 참여 '+(m.tot-m.absent).toLocaleString()+'건' : '기록 없음'], ['의정활동','법안', (m.pn||0)+'건'+(pa!=null?' · 가결·대안반영 '+pa+'건':'')], ['발언','발언', spTxt], ['재산','재산', m.at!=null ? '신고 재산 '+amanW(m.at) : (m.assetNote || '신고 자료 없음')], ['뉴스','뉴스', m.nwNA ? '보도 수 '+SAME_NA : '최근 5년 보도 '+(m.nw||0)+'건']].map(function(r){ return {t:r[1], s:r[2], act:'mem-tab', attrs:' data-mtab="'+r[0]+'"'}; });
    rows.push({href:'#/성적표/'+encodeURIComponent(m.cd), t:'의정 활동표', s:'회기별 기록과 분포'});
    var srcH = '<p class="ui-fine">'+(J && J.meta.src ? esc(J.meta.src) : '열린국회정보 OpenAPI')+'</p>'+(per ? '<p class="ui-fine">본회의 표결 기간 '+esc(per.from)+'~'+esc(per.to)+' · '+(per.n ? per.n.toLocaleString() : '')+'건</p>' : '')+(J && J.meta.gen ? '<p class="ui-fine">자료 생성 '+esc(J.meta.gen)+'</p>' : '');
    el.innerHTML = UI.person({kind:'mem',tabs:true,
      head:{media:m.prop||!m.sg?'':UI.factMedia({kind:'district',id:m.sg,label:m.sido?m.sido+'에서 '+m.dist.replace(m.sido+' ','')+' 선거구의 위치':m.dist+' 선거구',size:'person'}),photo:m.ph?'local/'+m.ph:null, name:m.name, party:m.party, line:UI.psq(m.party)+esc(m.prop?'비례대표':m.dist)+(m.reele?' · '+esc(m.reele):'')+' · '+esc(m.party), sub: cm2.length ? '위원회 · '+esc(cm2.slice(0,2).join(', '))+(cm2.length>2?' 외 '+(cm2.length-2)+'곳':'') : '', status: X && X.gap ? {tag:'중간 합류', meta:''} : null},
      viz:viz,
      stats:[{label:'대표발의', num:(m.pn||0)+'건'}, {label:'가결·대안반영', num: pa!=null ? pa+'건' : (m.pp!=null ? m.pp+'건' : null)}, {label:'당과 다른 표', num: m.cdn ? (m.cdd||0)+'/'+m.cdn+'건' : null}],
      trends:trends, rows:rows,
      acts:[{kind:'star', id:'msStar', act:'mem-star', on:on, label:'관심 의원 '+(on?'해제':'담기')}, {kind:'cmp', id:'msCmp', act:'mem-cmp', on:cm}, {kind:'main', id:'msFull', act:'mem-full', label:'전체 기록 보기'}],
      src:UI.acc('자료와 기준', '출처 · 기간', srcH)});
    var sec = el.querySelector('section.pg'); sec.dataset.cd = m.cd;
    var full = function(tab, btn){ if (opt.onFull) return opt.onFull(m.cd, tab, btn); };
    el.querySelector('#msFull').onclick = function(){ full(null, this); };
    var engine=memberPanelAdapter(m,sec);
    const openFull = (key,button) => full(MEMBER_FULL_TABS[key] || null,button);
    UI.mountPersonTabs(sec, {
      engine:engine.select, retry:engine.dispose, dispose:engine.dispose, openFull,
      render(host,key) {
        if (key==='report') return mountMemberReport(host,m.cd);
        return MemberRecords.render(host,key,{member:m,report:X,meta:M.meta,reportMeta:J?.meta,openFull});
      }
    });
    el.querySelector('#msStar').onclick = function(){ var st = lsArr(STAR_K), i = st.indexOf(m.cd); if (i>=0) st.splice(i,1); else st.push(m.cd); lsSet(STAR_K, st); ENG.dirty = true; var o2 = i<0; this.setAttribute('aria-pressed', o2); this.setAttribute('aria-label', '관심 의원 '+(o2?'해제':'담기')); this.querySelector('svg').setAttribute('fill', o2?'currentColor':'none'); this.classList.toggle('on', o2); UI.toast(o2 ? '관심 의원에 담았어요' : '관심 의원에서 뺐어요'); var b2 = document.getElementById('mcards'); if (b2 && b2.__redraw) b2.__redraw(); };
    el.querySelector('#msCmp').onclick = function(){ toggleComparison(M, m.cd); };
    prefetchEngine(m.cd);
    return sec;
  });
}
/* 앱: 겹침 창 껍데기(#memSum)에 의원 요약 */
function memSummary(name, opt){
  opt = opt || {};
  if (MEMSUM && MEMSUM.name===name && document.getElementById('memSum')) { document.querySelector('#memSum [data-pg=person]')?.personTabs?.select(UI.personUrl().key); return; }
  memSumRemove();
  MEMSUM = {name:name, ret:opt.ret||'#/의원', via:!!opt.viaLink, focus:opt.focusEl || document.activeElement};
  var wrap = document.createElement('div'); wrap.id = 'memSum'; wrap.className = 'personSum'; wrap.setAttribute('role','dialog'); wrap.setAttribute('aria-modal','true'); wrap.setAttribute('aria-label','국회의원 요약');
  wrap.innerHTML = '<div class="ms-in"><div class="ms-top"><button class="ui-x" type="button" id="msBack" aria-label="닫기"><svg viewBox="0 0 20 20" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.5 4.5-5.5 5.5 5.5 5.5"/></svg></button><b id="msTitle">국회의원</b></div><div class="ms-bd" id="msBd"><div class="skel" style="height:300px"></div></div></div>';
  document.body.appendChild(wrap); document.body.classList.add('memsum-on'); if (UI.inertBg) UI.inertBg(true);
  var close = function(){ if (MEMSUM && MEMSUM.via){ try{ history.back(); }catch(e){ memSumRemove(); } } else { var r = (MEMSUM && MEMSUM.ret) || '#/의원'; memSumRemove(); try{ history.replaceState(null, '', r); }catch(e){} if (typeof route==='function') route(); } };
  wrap.querySelector('#msBack').onclick = close;
  wrap.addEventListener('keydown', function(e){ if (e.key==='Escape'){ e.preventDefault(); close(); return; } if (e.key==='Tab'){ var f = [].filter.call(wrap.querySelectorAll('a[href],button:not([disabled]),summary,iframe,[tabindex]'), function(x){ return x.tabIndex>=0 && x.getClientRects().length; }); if (!f.length) return; var a0 = f[0], z = f[f.length-1], ae = document.activeElement, inL = f.indexOf(ae) >= 0; if (e.shiftKey && (ae===a0 || !inL)){ e.preventDefault(); z.focus(); } else if (!e.shiftKey && (ae===z || !inL)){ e.preventDefault(); a0.focus(); } } });
  var bd = document.getElementById('msBd');
  renderMemberSummary(name, bd, {
    onTitle:function(t){ var tt = document.getElementById('msTitle'); if (tt) tt.textContent = t; },
    onPick:function(k){ var r0 = MEMSUM; memSumRemove(); try{ history.replaceState(null, '', '#/의원/'+encodeURIComponent(k)); }catch(e){} memSummary(k, {ret:r0?r0.ret:'#/의원', viaLink:r0?r0.via:false}); },
    onFull:function(cd, tab, btn){
      if (ENG.sheet || !wrap.isConnected) return;
      ENG.retSum = {wrap, detailUrl:location.hash, focus:btn, scrollTop:wrap.scrollTop, stamp:memberMarkStamp()};
      openSheet(cd, tab||null, {replace:false, ret:MEMSUM?.ret||'#/의원'});
    }
  }).then(function(sec){
    if (!MEMSUM || MEMSUM.name!==name) return;
    if (sec && sec.dataset.cd) MEMSUM.cd = sec.dataset.cd;
    var ff = opt.focusId && document.getElementById(opt.focusId); if (!ff && opt.focusTab) ff = bd.querySelector('[data-mtab="'+opt.focusTab+'"]');
    (ff || document.getElementById('msBack')).focus({preventScroll:true}); if(opt.scrollTop)wrap.scrollTop=opt.scrollTop;
  }).catch(function(){ if (bd) bd.innerHTML = UI.empty('의원 자료를 불러오지 못했어요', '연결을 확인하고 다시 열어 주세요'); });
}

/* ----- 단체장 ----- */
var HSTAR_K = 'dg_star_heads';   /* 의원 별표 저장소(엔진이 읽어요)와 따로: 'h|이름|지역', 'g|시도키' */
var HEADS_SUM = null, HEADS_SUM_P = null;
function monthLabels(end){
  if(!/^\d{4}-\d{2}$/.test(end||''))return Array.from({length:12},(_,i)=>(i+1)+'번째 달');
  const [year,month]=end.split('-').map(Number);
  return Array.from({length:12},(_,i)=>new Date(Date.UTC(year,month-12+i,1)).toISOString().slice(0,7));
}
function loadHeadsSum(){   /* 데이터 담당이 만드는 local/heads.json(사람마다 요약 한 줄). 없으면 null */
  if (HEADS_SUM_P) return HEADS_SUM_P;
  return HEADS_SUM_P = fetch('local/heads.json?v='+LOCAL_V).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){ HEADS_SUM = j; return j; }).catch(function(){ return null; });
}
function hqFileKey(k){ return encodeURIComponent(k.replace(/\|/g, '_')); }
function loadHeadQuotes(k){   /* 사람 한 명의 언론 발언: 조각(local/hq/{키}.json)이 있으면 그것, 없으면 hq.json 전체 */
  var S = HEADS_SUM, f = S && S.h && S.h[k] && (S.h[k].f || S.h[k].file);
  var u = f ? 'local/hq/'+f+'?v='+LOCAL_V : 'local/hq/'+hqFileKey(k)+'.json?v='+LOCAL_V;
  return fetch(u).then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(j){ var rows = j.q || j.quotes || j; if (!Array.isArray(rows)) throw 0; return rows.map(function(r){ return Array.isArray(r) ? {s:r[1]!=null&&typeof r[0]==='number'?r[1]:r[0], d:typeof r[0]==='number'?r[2]:r[1]} : {s:r.s, d:r.d}; }); })
    .catch(function(){ return loadHQ().then(function(H){ return (H.byK[k]||[]).map(function(q){ return {s:q.s, d:q.d, cat:q.cat}; }); }); });
}
// 강남구 행정표준코드와 기존 지역 키는 같은 상세를 연다.
function leaderAreaKey(kind,key){return kind==='head'&&key==='1168000'?'1133000':key;}
function leaderData(L, kind, key, idx){
  key=leaderAreaKey(kind,key);
  if (kind==='gov'){
    var gov = (D.govs||[]).filter(function(g){ return g.key===key; })[0]; if (!gov) return null;
    var cd0 = (key==='세종'||key==='제주') ? '#'+key : Object.keys(D.basic).filter(function(c){ return govKeyOf(D.basic[c].sido)===key && L.index[c]; })[0];
    var pl = (gov.pledges||[]).slice().sort(function(a,c){ return (c.top?1:0)-(a.top?1:0); }).map(function(p){ var cs = pledgeFields(p,true); return {t:p.text, k:PL_MAP[p.cat]||p.cat, cats:cs, top:p.top, src:p.src}; });
    return {kind:'gov', key:key, cd:cd0, gov:gov, hk:'g|'+gov.key, region:gov.region, bkey:gov.key, name:gov.name, party:gov.party, photo:gov.photo, role:governorTitle(gov)+' · 민선 9기', duty:'지하철·버스, 큰 도로, 상하수도 같은 '+gov.region+' 살림을 맡아요', pl:pl, none:'공약 자료가 없어요.', namu:(L.govNamu||{})[gov.name], gone:gov.gone||null,
      base:govHref(gov.key)};
  }
  var hs = L.heads[key] || []; if (!hs.length) return null;
  var i = idx!=null && !isNaN(+idx) && hs[+idx] ? +idx : 0, x = hs[i], b = D.basic[key];
  return {kind:'head', key:key, idx:(hs.length>1 ? i : null), cd:key, x:x, b:b, hk:'h|'+x.name+'|'+x.area, region:(hs.length>1 ? x.area : (b?b.name:x.area)), oldRegion:(hs.length>1 && b ? b.name : null), bkey:key, name:x.name, party:x.party, photo:x.photo||null, role:localHeadTitle(x)+' · 민선 9기', duty:'인허가, 주차·보도, 청소, 복지 같은 '+(hs.length>1 ? x.area : (b?b.name:x.area))+' 살림을 맡아요',
    pl:(x.pledges||[]).map(function(p){ var k0 = plMain(p.t); return {t:p.t, k:k0!=='기타'?k0:'', cats:pledgeFields(p,false), src:x.psrc}; }), none:x.pstatus==='none' ? '무투표로 당선돼 선관위에 공약을 내지 않았어요.' : '아직 공약 자료를 모으지 못했어요.', namu:x.namu, gone:x.gone||null, multi:hs.length>1,
    base:headHref(key, hs.length>1 ? i : null)};
}
function leaderStarOn(k){ return lsArr(HSTAR_K).indexOf(k)>=0; }
/* 단체장 요약: el 안에 section[data-pg=person][data-kind=head|gov]. opt.onFull(route) 주면 그걸 불러요(없으면 해시 이동) */
var REPORT_QUARTER_MEDIANS=new WeakMap();
function memberTrends(J,X){
  if(!X)return [];
  if(!REPORT_QUARTER_MEDIANS.has(J))REPORT_QUARTER_MEDIANS.set(J,Object.fromEntries(['bq','sq'].map(id=>[id,vzMedian(J.pool.flatMap(x=>x[id]||[]).filter(Number.isFinite))])));
  const mids=REPORT_QUARTER_MEDIANS.get(J);
  return [['bq','분기별 대표발의','건'],['sq','분기별 위원 발언','구간']].filter(([id])=>Array.isArray(X[id])).map(([id,label,unit])=>{
    const values=X[id], recorded=values.filter(Number.isFinite), total=recorded.length?recorded.reduce((a,b)=>a+b,0):null;
    return {id,label,unit,periods:J.meta.q.map(String),values,total,median:mids[id],meta:total===null?'': '분기 평균 '+(total/recorded.length).toLocaleString('ko-KR',{maximumFractionDigits:1})+unit};
  });
}
function leaderQuoteTrend(meta, summary, list){
  const dates=list?.map(r=>r.d).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')).sort();
  const from=(summary?.qf||dates?.[0])?.slice(0,7), recent=summary?.ql||dates?.at(-1);
  const end=meta?.m1||meta?.gen?.slice(0,7)||recent?.slice(0,7);
  const periods=end?monthLabels(end):[], counts=summary?.qm||periods.map(mm=>dates?.filter(x=>x.slice(0,7)===mm).length??0);
  const values=periods.map((p,i)=>from&&p<from?null:counts[i]??null);
  const topics=values.filter(v=>v>0).length<3;
  const parts=list?Object.entries(list.reduce((a,r)=>{const k=r.cat||plMain(r.s||'');a[k]=(a[k]||0)+1;return a;},Object.create(null))).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ko')).map(([k,v])=>({k,v})):[];
  const total=summary?.q??list?.length??null;
  return {id:'leader-quotes',label:topics?'분야별 언론 발언':'달별 언론 발언',kind:topics?'topics':'columns',unit:'건',periods,values,from,parts,total,meta:recent?'최근 '+recent:'',note:from?'자료 수집 '+from+'부터 · 수록된 최초 발언 기준':'',sourceState:total===null||topics&&total>0&&!list?'loading':'ready'};
}
function leaderBudgetTrend(B,R,oldRegion){
  const values=B.years.map((_,i)=>Number.isFinite(R.T[i])?R.T[i]*1e6:null), first=values[0], i=B.years.indexOf(B.base), total=values[i]??null;
  const change=first>0&&total!==null?Math.round((total/first-1)*1000)/10:null;
  const meta=change===null?'비교 기준 자료 없음':B.years[0]+'년 대비 '+(change>0?'+':'')+change.toLocaleString('ko-KR',{maximumFractionDigits:1})+'%';
  return {id:'leader-budget',label:'연도별 본예산',unit:'원',periods:B.years.map(y=>y+'년'),values,total,meta,highlight:i,tag:oldRegion?'개편 전 기준':'취임 전 편성'};
}
function renderLeaderSummary(kind, key, idx, el, opt){
  opt = opt || {};
  return Promise.all([loadLocal(), loadBudgetJ().catch(function(){ return null; }), loadHeadsSum()]).then(function(a){
    var L = a[0], B = a[1], S = a[2]; if (!el || !el.isConnected) return null;
    var context=resolveLeaderContext(L,kind,key,idx), P=context?.P;
    if (!P){ el.innerHTML = UI.empty('그 단체장을 찾지 못했어요', '주소를 다시 확인해 주세요', '<a class="ui-tbtn" href="#/단체장">단체장 목록</a>'); return null; }
    if (!opt.keepTitle) document.title = P.name+' '+(kind==='gov'?governorTitle(P.gov):localHeadTitle(P.x))+' · 정치인 도감';
    /* ② 대표 그림: 그 사람 자신의 기록(약속). 약속이 없으면 연도별 본예산 */
    pledgeFieldNote(kind);
    var R0 = B && B.R[P.bkey], yi = B ? B.years.indexOf(B.base) : -1, T = R0 && R0.T ? R0.T[yi] : null;
    if (B) UI.note('bud26', '본예산', {basis:['일반·특별회계 세출 총계(기금 제외), 해마다 처음 세운 본예산이에요.'].concat(R0 && R0.x ? ['광주+전남 합산 자료예요.'] : []), caution:[B.base+'년 본예산은 '+(B.base-1)+'년 말, 민선 9기 취임(2026-07-01) 전에 민선 8기 집행부가 짰어요. 연임한 단체장이 아니라면 지금 단체장이 늘리거나 줄인 예산이 아니에요.'].concat(P.oldRegion ? ['이 구는 2026-07-01 개편으로 새로 생겨서, 예산은 개편 전 옛 '+P.oldRegion+' 기준이에요.'] : [])});
    var viz = '';
    if (P.pl.length){
      viz = pledgeFieldChart(P);
    } else if (R0){
      viz = vzCard({title:esc(P.region)+' 연도별 본예산', big:T ? esc(fmtWon(T*1e6)) : '', tag:'취임 전 편성', info:'bud26', body:vzBars(B.years.map(function(y, i){ return [String(y).slice(2)+'년', R0.T[i]!=null ? R0.T[i]*1e6 : null]; }), {unit:'won', hiLast:true, color:'var(--accent)', label:P.region+' 본예산 '+B.years[0]+'~'+B.years[B.years.length-1]+'년'}), meta:'본예산 · 기금 제외 · '+esc(P.none)});
    } else viz = vzCard({title:'약속에 담긴 주제', body:'<p class="vz-na">'+esc(P.none)+'</p>'});
    /* ③④ 숫자 3칸, 작은 그림 */
    var hs = S && S.h && S.h[P.hk];
    var qN = hs && hs.q!=null ? hs.q+'건' : '<span id="lsQ">…</span>';
    var quotesTrend = leaderQuoteTrend(S?.meta,hs);
    var trends = [quotesTrend];
    if (R0?.T) trends.push(leaderBudgetTrend(B,R0,P.oldRegion));
    var stats = [{label:'약속', num:P.pl.length ? P.pl.length+'건' : null}, {label:'언론 발언', num:qN}, {label:(P.oldRegion ? '옛 '+esc(P.oldRegion) : esc(P.region))+' '+(B?B.base:'')+'년 예산', num: T ? esc(fmtWon(T*1e6)) : null, tag:P.oldRegion ? '개편 전 기준' : '취임 전 편성', info: B ? 'bud26' : null}];
    var full = function(sec){ return P.base+'/전체'+(sec?'/'+sec:''); };
    var rows = [{href:full('약속'), t:'선거 때 한 약속', lead:P.pl.length ? {value:P.pl.length,unit:'건'} : null, s:P.pl.length ? '공약 원문' : esc(P.none)}, {href:full('발언'), t:'언론 발언', s:hs && hs.ql ? '최근 '+esc(hs.ql) : '<span id="lsQl">기사 본문 인용</span>'}, {href:full('살림'), t:esc(P.region)+' 살림', s:B ? B.base+'년 본예산 · 지방세 · 재정자립도' : '예산 · 지방세'}, {href:full('의회'), t:esc(P.region)+'의회 살림', s:'의회 경비와 의원 수'}, {href:full('정치인'), t:kind==='gov' ? '이 시·도의 다른 정치인' : '같은 지역의 다른 정치인', s:kind==='gov' ? '시장·군수·구청장과 국회의원' : '시·도지사와 국회의원'}];
    if (P.multi) (L.heads[key]||[]).forEach(function(y, j){ if (j===P.idx) return; rows.push({href:headHref(key, j), t:esc(y.name)+' '+esc(y.title), s:'같은 옛 '+esc(P.oldRegion||'')+' 지역 · '+esc(y.area)}); });
    if (P.namu) rows.push({href:P.namu, t:'나무위키', s:'새 창', attrs:' target="_blank" rel="noopener"'});
    var on = leaderStarOn(P.hk);
    var g = P.gone, status = g ? {tag:'권한대행 체제', meta:esc((g.since||'')+'부터'+(g.acting?' · '+g.acting:'')+(g.next?' · '+g.next:''))} : null;
    el.innerHTML = UI.person({kind:kind,tabs:true,external:P.namu,
      head:{media:kind==='gov'?UI.factRegion(key,'person'):UI.factRegion(key,'person',P.multi?(key==='2811000'?'개편 전 인천 중구 기준':'개편 전 인천 서구 기준'):''),photo:P.photo, name:P.name, party:P.party, line:UI.psq(P.party)+esc(P.role)+' · '+esc(P.party), sub:esc(P.duty), status:status},
      viz:viz, stats:stats, trends:trends, rows:rows,
      acts:[{kind:'link', id:'lsShare', act:'lead-share', label:'링크 복사'}, {kind:'main', id:'lsFull', act:'lead-full', href:full(''), label:'전체 기록 보기'}],
      src:UI.acc('자료와 기준', '출처', '<p class="ui-fine">나이·학력·경력은 선관위 당선인명부, 공약은 선관위 정책·공약마당과 각 시·도 공약 원문, 살림 숫자는 지방재정365·행정안전부 자료, 언론 발언은 언론 기사 본문의 직접 인용이에요.</p><p class="ui-fine">출처: '+L.meta.sources.map(function(s2){ return '<a class="lk" href="'+esc(s2.u)+'" target="_blank" rel="noopener">'+esc(s2.t)+'</a>'; }).join(' · ')+(g && g.src ? ' · <a class="lk" href="'+esc(g.src)+'" target="_blank" rel="noopener">권한대행 보도</a>' : '')+'</p>')});
    var sec = el.querySelector('section.pg'); sec.dataset.hk = P.hk;
    if (opt.onFull) sec.querySelector('#lsFull').addEventListener('click', function(ev){ if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return; ev.preventDefault(); opt.onFull(this.getAttribute('href')); });
    UI.mountPersonTabs(sec,{render:function(host,key){return mountLeaderSection(host,context,key,sec);}});
    var lsS0 = sec.querySelector('#lsStar'); if (lsS0) lsS0.onclick = function(){ var st = lsArr(HSTAR_K), i = st.indexOf(P.hk); if (i>=0) st.splice(i,1); else st.push(P.hk); lsSet(HSTAR_K, st); var o2 = i<0; this.setAttribute('aria-pressed', o2); this.setAttribute('aria-label', '관심 단체장 '+(o2?'해제':'담기')); this.querySelector('svg').setAttribute('fill', o2?'currentColor':'none'); this.classList.toggle('on', o2); UI.toast(o2 ? '관심 단체장에 담았어요' : '관심 단체장에서 뺐어요'); };
    sec.querySelector('#lsShare').onclick = function(){ var u = location.origin+location.pathname+location.search+location.hash; var done = function(){ UI.toast('링크를 복사했어요'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function(){ prompt('이 주소를 복사해 주세요', u); }); else prompt('이 주소를 복사해 주세요', u); };
    if (quotesTrend.sourceState==='loading') loadHeadQuotes(P.hk).then(list=>{
      if(!sec.isConnected||sec.dataset.hk!==P.hk)return;
      const next=leaderQuoteTrend(S?.meta||HQ?.meta,hs,list);
      const count=sec.querySelector('#lsQ');if(count)count.textContent=list.length+'건';
      const recent=sec.querySelector('#lsQl');if(recent&&next.meta)recent.textContent=next.meta;
      const old=sec.querySelector('[data-trend="leader-quotes"]');
      if(old)old.outerHTML=UI.trend(next);
    }).catch(()=>{
      if(!sec.isConnected||sec.dataset.hk!==P.hk)return;
      const count=sec.querySelector('#lsQ');if(count)count.textContent='자료 없음';
      const old=sec.querySelector('[data-trend="leader-quotes"]');
      if(old)old.outerHTML=UI.trend({...quotesTrend,sourceState:'missing'});
    });
    return sec;
  });
}
/* 단체장 전체 기록: 지금 사람 화면 전체(살림·발언·의회·다른 정치인·자료와 기준)에 구역 탭을 얹어요. el을 주면 그 안에 그려요 */
var LEAD_SECS = [['약속','약속'],['발언','언론 발언'],['살림','살림'],['의회','의회'],['정치인','다른 정치인'],['기준','자료와 기준']];
function renderLeaderFull(kind, key, idx, sec, el){
  key=leaderAreaKey(kind,key);
  return loadLocal().then(function(L){
    var target = el || APP, saved = APP;
    var cd0 = key;
    if (kind==='gov'){ cd0 = (key==='세종'||key==='제주') ? '#'+key : Object.keys(D.basic).filter(function(cd){ return govKeyOf(D.basic[cd].sido)===key && L.index[cd]; })[0]; if (!cd0){ target.innerHTML = UI.empty('그 시·도지사를 찾지 못했어요', '주소를 다시 확인해 주세요', '<a class="ui-tbtn" href="#/단체장">단체장 목록</a>'); return null; } }
    else if (!L.heads[key] || !L.heads[key].length){ target.innerHTML = UI.empty('그 단체장을 찾지 못했어요', '주소를 다시 확인해 주세요', '<a class="ui-tbtn" href="#/단체장">단체장 목록</a>'); return null; }
    APP = target; try{ drawMy(L, cd0, null, {only:kind, idx: idx!=null && !isNaN(+idx) ? +idx : null, fullRec:true}); } finally { APP = saved; }
    var top = target.querySelector('.ui-person'); if (!top) return null;
    var map = {약속: top.querySelector('section.pg > .pg-list'), 발언: top.querySelector('details[data-sec="발언"]'), 살림: top.querySelector('details[data-sec="살림"]') || top.querySelector('#psViz'), 의회: top.querySelector('.fxslot[data-fx="council"]') || top.querySelector('details[data-sec="살림"]'), 정치인: top.querySelector('details[data-sec="정치인"]'), 기준: top.querySelector('details[data-sec="기준"]')};
    [].forEach.call(top.querySelectorAll('#psAcc details'), function(d){ d.open = true; });
    var P = leaderData(L, kind, key, idx), base = P ? P.base : '';
    var tabs = '<nav class="ui-seg ps-tabs" role="tablist" aria-label="구역">'+LEAD_SECS.filter(function(s){ return map[s[0]]; }).map(function(s){ return '<a role="tab" href="'+esc(base+'/전체/'+s[0])+'" data-sec="'+s[0]+'" aria-selected="'+(sec===s[0])+'">'+s[1]+'</a>'; }).join('')+'</nav>';
    var hd = top.querySelector('section.pg > .pg-hd'); if (hd) hd.insertAdjacentHTML('beforeend', tabs + '<p class="ui-fine"><a class="rc" data-r="link" href="'+esc(base)+'">요약으로</a></p>');
    var go2 = function(s){ var t = map[s]; if (!t) return; if (t.tagName==='DETAILS') t.open = true; var y = t.getBoundingClientRect().top + scrollY - (typeof stickyTop==='function' ? stickyTop() : 0) - 12; scrollTo({top:Math.max(0, y)}); [].forEach.call(top.querySelectorAll('.ps-tabs [data-sec]'), function(a2){ a2.setAttribute('aria-selected', a2.dataset.sec===s); if (a2.dataset.sec===s){ var nv = a2.parentNode; if (nv && nv.scrollWidth > nv.clientWidth) nv.scrollLeft = a2.offsetLeft - (nv.clientWidth - a2.offsetWidth)/2; } }); };
    [].forEach.call(top.querySelectorAll('.ps-tabs [data-sec]'), function(a2){ a2.addEventListener('click', function(ev){ ev.preventDefault(); try{ history.replaceState(history.state, '', a2.getAttribute('href')); }catch(e){} go2(a2.dataset.sec); }); });
    if (sec) setTimeout(function(){ go2(sec); }, 120);
    if (P && !el) document.title = P.name+' 전체 기록 · 정치인 도감';
    return top;
  });
}
/* 앱 요약은 시트 아래에 그대로 둔다. 엔진 변경만 필요할 때 뒤 화면에 반영. */
function memberMarkStamp(){ return localStorage.getItem(STAR_K)+'|'+localStorage.getItem(CMP_K); }
function syncSheetMarks(rs){
  if (rs.stamp===memberMarkStamp()) return;
  var cd=MEMSUM?.cd, star=rs.wrap.querySelector('#msStar'), cmp=rs.wrap.querySelector('#msCmp');
  if (star && cd){ var on=lsArr(STAR_K).includes(cd); star.setAttribute('aria-pressed',on);star.setAttribute('aria-label','관심 의원 '+(on?'해제':'담기'));star.classList.toggle('on',on);star.querySelector('svg')?.setAttribute('fill',on?'currentColor':'none'); }
  if (cmp && cd){ var inCmp=lsArr(CMP_K).includes(cd);cmp.setAttribute('aria-pressed',inCmp);cmp.textContent=inCmp?'비교 담김':'비교 담기'; }
  document.getElementById('mcards')?.__redraw?.();
}
function finishSummarySheet(rs){
  if (ENG.retSum!==rs) return;
  var pushed=ENG.pushed, host=document.getElementById('engHost');
  ENG.sheet=false;ENG.retSum=null;ENG.pushed=false;ENG.afterReady=null;clearTimeout(ENG.guard);
  ENG.sheetObs?.disconnect();ENG.sheetObs=null;
  host.hidden=true;host.classList.remove('eng-sheet','eng-sheet-wait');
  document.body.classList.remove('sheet-on');
  if (ENG.frame){
    delete ENG.frame.dataset.summarySheet;
    try{ ENG.frame.contentDocument.documentElement.classList.remove('sheetmode','dg-summary-sheet','dg-sheet-staged'); }catch(e){}
  }
  for (var [el,inert] of rs.inert || []) if (el.isConnected) el.inert=inert;
  if (rs.wrap.isConnected && (!rs.fromPop || location.hash===rs.detailUrl)){
    rs.wrap.scrollTop=rs.scrollTop;
    syncSheetMarks(rs);
    rs.focus?.focus({preventScroll:true});
  }
  ENG.stamp=memberMarkStamp();
  if (!rs.fromPop && pushed) history.back();
  if (typeof setTabs==='function' && (!pushed || rs.fromPop)) setTabs(location.hash);
}
function dismissSummarySheet(rs,fromPop){
  if (fromPop) rs.fromPop=true;
  if (rs.closing) return;
  rs.closing=true;
  if (!rs.visible || (fromPop && location.hash!==rs.detailUrl)){ finishSummarySheet(rs);return; }
  var doc=ENG.frame?.contentDocument, sheet=doc?.getElementById('sheet');
  if (!sheet){ finishSummarySheet(rs);return; }
  if (sheet.classList.contains('on')) sheet.querySelector('.close')?.click();
  /* Flush the new transform before looking up CSS transitions. No sleep on reduced motion. */
  doc.defaultView.getComputedStyle(sheet).transform;
  var motion=[...sheet.getAnimations(),...(doc.getElementById('scrim')?.getAnimations()||[])].filter(a=>['transform','opacity'].includes(a.transitionProperty));
  if (!motion.length){finishSummarySheet(rs);return;}
  var timer=setTimeout(function(){finishSummarySheet(rs);},650);
  Promise.allSettled(motion.map(a=>a.finished)).then(function(){clearTimeout(timer);finishSummarySheet(rs);});
}

/* 전체 기록(엔진) 창을 닫으면 요약으로 돌아가고, 누른 버튼에 초점을 돌려 줘요 */
(function(){
  var orig = closeSheetOverlay;
  closeSheetOverlay = function(fromPop){
    var rs = ENG.retSum;
    if (rs?.wrap) return dismissSummarySheet(rs,!!fromPop);
    ENG.retSum = null;
    if (rs && fromPop && !/^#\/의원\//.test(decodeURIComponent(location.hash||''))) rs = null;
    if (rs){ ENG.ret = rs.detailUrl || '#/의원/'+encodeURIComponent(rs.name); if (fromPop){ ENG.pushed = false; } orig(!!fromPop); if(rs.detailUrl && location.hash!==rs.detailUrl && !fromPop) { var restore=function(){ if(location.hash===rs.detailUrl)memSummary(rs.name,{ret:rs.ret,viaLink:rs.via,focusId:rs.focusId,focusTab:rs.tab,focusEl:rs.opener,scrollTop:rs.scrollTop}); }; addEventListener('popstate',restore,{once:true}); } else memSummary(rs.name, {ret:rs.ret, viaLink:rs.via, focusId:rs.focusId, focusTab:rs.tab, focusEl:rs.opener,scrollTop:rs.scrollTop}); return; }
    return orig(fromPop);
  };
  /* 엔진 창이 요약에서 열렸으면(같은 주소에 기록 하나를 더함) 뒤로 가기는 요약으로 */
  addEventListener('popstate', function(){
    var rs=ENG.retSum;
    if (ENG.sheet && ENG.mode==='cmp' && ENG.pushed) return closeSheetOverlay(true);
    if (ENG.sheet && rs && (rs.wrap ? location.hash===rs.detailUrl : /^#\/의원\//.test(decodeURIComponent(location.hash||'')))) closeSheetOverlay(true);
  });
})();
function openSheet(name, tab, opt){
  opt = opt || {};
  var mk = memFind(name); if (mk) name = memKey(mk);
  ENG.focusEl = document.activeElement; ENG.focusCd = mk ? mk.cd : null; ENG.mode = 'sheet';
  ENG.pushed = !opt.replace || !!opt.viaLink;
  if (mk && memKey(mk)!==mk.name && name===mk.cd && /[^A-Z0-9]/.test(decodeURIComponent(location.hash).split('/')[2]||'')) dgToast('같은 이름의 의원이 2명이에요. 카드에서 지역구를 보고 골라 주세요.');
  var target = '#/의원/'+encodeURIComponent(name)+(tab?'/'+encodeURIComponent(tab):'');
  if (!ENG.sheet) ENG.ret = opt.ret || location.hash || '#';
  if (/^#\/의원\//.test(decodeURIComponent(ENG.ret||''))) ENG.ret = '#';
  ENG.sheet = true;
  try{ if (opt.replace) history.replaceState(null, '', target); else history.pushState(null, '', target); }catch(e){}
  var host = engineHost();
  var rs=ENG.retSum?.wrap ? ENG.retSum : null;
  if (rs){
    rs.inert=Array.from(document.body.children).filter(el=>el!==host && el.id!=='dgToast' && el.tagName!=='SCRIPT').map(el=>[el,el.inert]);
    host.classList.add('eng-sheet-wait');
    if (ENG.frame) ENG.frame.dataset.summarySheet='1';
  }
  host.hidden = false; host.classList.add('eng-sheet'); document.body.classList.add('sheet-on'); overlayInert(true);
  var go = function(){
    if (rs && ENG.retSum!==rs) return;
    var cw = ENG.frame.contentWindow;
    try{
      cw.document.documentElement.classList.add('sheetmode');
      if (rs) cw.document.documentElement.classList.add('dg-summary-sheet','dg-sheet-staged');
    }catch(e){}
    var key = name; if (!mk && MEMBERS){ var m2 = memFind(name); if (m2) key = memKey(m2); else { ENG.pushed = false; ENG.ret = '#'; closeSheetOverlay(); dgToast('그 이름의 국회의원을 찾지 못했어요.'); return; } }
    cw.location.replace(cw.location.href.split('#')[0] + target);
    sheetWatch(rs);
    /* 상세 창이 끝내 안 뜨면 덮개를 걷는다 (화면 잠김 방지) */
    clearTimeout(ENG.guard); ENG.guard = setTimeout(function(){ try{ var sh = ENG.frame.contentDocument.getElementById('sheet'); if (ENG.sheet && ENG.mode==='sheet' && !(sh && sh.classList.contains('on'))){ closeSheetOverlay(); dgToast('의원 기록을 열지 못했어요.'); } }catch(e){ closeSheetOverlay(); } }, 4000);
  };
  var stamp = localStorage.getItem(STAR_K)+'|'+localStorage.getItem(CMP_K);
  var mcd = mk ? mk.cd : null;
  if (ENG.frame && ENG.ready && frameM() && frameM()!==mcd){ ENG.ready = false; ENG.fm = mcd; ENG.frame.src = ENGINE_URL + '&v=' + LOCAL_V + (mcd ? '&m='+encodeURIComponent(mcd) : '') + target; }
  else if (!ENG.frame){
    renderEngineFrameOnly(target, mcd);
  } else if (ENG.ready && ENG.stamp !== stamp){
    /* 홈에서 별표·비교를 바꿨으면 엔진이 새 값을 읽도록 다시 띄운다 */
    ENG.ready = false; ENG.fm = frameM() ? mcd : null; ENG.frame.src = ENGINE_URL + '&v=' + LOCAL_V + '&s=' + Date.now() + (ENG.fm ? '&m='+encodeURIComponent(ENG.fm) : '') + target;
  } else if (ENG.ready){ ENG.afterReady=null;go();return; }
  ENG.afterReady = go;
}
function renderEngineFrameOnly(hash, mcd){
  var host = engineHost();
  ENG.frame = document.createElement('iframe');
  ENG.frame.title = '국회 기록'; ENG.frame.style.cssText = 'display:block; width:100%; border:0; background:transparent';
  if (ENG.retSum?.wrap) ENG.frame.dataset.summarySheet='1';
  ENG.fm = mcd || null;   /* 의원 상세로 처음 열 때는 그 의원 조각만 받게(&m=), 로더가 모르면 무시해요 */
  ENG.frame.src = ENGINE_URL + '&v=' + LOCAL_V + (mcd ? '&m='+encodeURIComponent(mcd) : '') + hash;
  ENG.frame.addEventListener('load', engineHook);
  host.appendChild(ENG.frame);
  window.addEventListener('resize', engineFit);
  new MutationObserver(engineTheme).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme','data-ui']});
  loadMembers();
}
/* 겹친 상세 창: Esc로 닫기 (포커스가 바깥에 있어도) */
addEventListener('keydown', function(e){
  if (e.key!=='Escape' || !ENG.sheet || !ENG.frame) return;
  try{ var d = ENG.frame.contentDocument, md = d.getElementById('cmpModal');
    if (md && md.classList.contains('on')){ var x = md.querySelector('#cmpX,.cmpx,[data-close],button[aria-label="닫기"]'); if (x) x.click(); else md.classList.remove('on'); return; }
    var sh = d.getElementById('sheet'), cl = sh && sh.querySelector('.sh-x,.close,button[aria-label="닫기"]');
    if (ENG.mode==='bill' && !(sh && sh.classList.contains('on'))){ billClose(); return; }
    if (cl) cl.click(); else ENG.frame.contentWindow.location.replace(ENG.frame.contentWindow.location.href.split('#')[0] + '#/의원');
  }catch(x){}
});
function sheetWatch(rs){
  if (!rs) try{ ENG.frame.focus(); }catch(e){}
  var d; try{ d = ENG.frame.contentDocument; }catch(e){ return; }
  var sh = d && d.getElementById('sheet'); if (!sh) return;
  if (ENG.sheetObs) ENG.sheetObs.disconnect();
  var seen = false;
  function update(){
    if (sh.classList.contains('on')){
      /* 전체 기록 창의 포인트 색 = 그 의원의 정당색 */
      try{ var hd = sh.querySelector('.sh-hd'), pty = null; if (hd && window.PCL) Object.keys(PCL).forEach(function(p){ if (!pty && hd.textContent.indexOf(p)>=0) pty = p; }); if (UI.partyAccentInto) UI.partyAccentInto(d, pty, '#sheet'); }catch(e){}
      if (!seen && rs){
        // The hidden, prepared child first paints at its offscreen transform.
        d.defaultView.getComputedStyle(sh).transform;
        requestAnimationFrame(function(){
          if (ENG.retSum!==rs || rs.closing || !sh.classList.contains('on')) return;
          rs.visible=true;
          document.getElementById('engHost').classList.remove('eng-sheet-wait');
          d.documentElement.classList.remove('dg-sheet-staged');
          ENG.frame.focus({preventScroll:true});
        });
      }
      seen = true;
    } else if (seen && ENG.sheet) closeSheetOverlay();
  }
  ENG.sheetObs = new MutationObserver(update);
  ENG.sheetObs.observe(sh, {attributes:true, attributeFilter:['class']});
  update();
}
/* 겹친 창이 열린 동안 뒤 화면은 포커스·클릭이 안 가게(inert) 하고, 상단 탭 강조를 기억해 둔다 */
function overlayInert(on){
  [].forEach.call(document.body.children, function(el){ if (el.id==='engHost' || el.id==='dgToast' || el.tagName==='SCRIPT') return; if (on) el.setAttribute('inert',''); else el.removeAttribute('inert'); });
  if (on){ var a = document.querySelector('nav.tabs a.on'); ENG.tabOn = a ? a.dataset.tab : null; }
}
function closeSheetOverlay(fromPop){
  if (!ENG.sheet && !document.body.classList.contains('sheet-on')) return;
  overlayInert(false);
  ENG.sheet = false; clearTimeout(ENG.guard);
  if (ENG.sheetObs) ENG.sheetObs.disconnect();
  if (ENG.mode==='cmp') ENG.frame?.contentDocument?.getElementById('cmpModal')?.classList.remove('on');
  var host = document.getElementById('engHost');
  host.querySelector('.cmp-wait')?.remove();
  host.classList.remove('eng-sheet'); host.hidden = true; document.body.classList.remove('sheet-on');
  try{ ENG.frame.contentDocument.documentElement.classList.remove('sheetmode'); }catch(e){}
  if (!fromPop){
    if (ENG.pushed){ ENG.skipRoute = true; setTimeout(function(){ ENG.skipRoute = false; }, 800); try{ history.back(); }catch(e){} }
    else { try{ history.replaceState(null, '', ENG.ret || '#'); }catch(e){} }
  }
  ENG.pushed = false;
  ENG.stamp = localStorage.getItem(STAR_K)+'|'+localStorage.getItem(CMP_K);
  var b = document.getElementById('mcards'); if (b && b.__redraw) b.__redraw();
  try{ var fe = ENG.focusCd && document.querySelector('#msList [data-cd="'+ENG.focusCd+'"]'); if (!fe && ENG.focusEl && ENG.focusEl.isConnected) fe = ENG.focusEl; if (!fe && ENG.mode==='cmp') fe = document.getElementById('dgCmpGo'); if (fe && fe.focus) fe.focus({preventScroll:true}); }catch(e){}
  if (typeof setTabs==='function'){ setTabs(location.hash); setTimeout(function(){ setTabs(location.hash); }, 150); }
}

/* ---------- 홈 데이터 인사이트: 국회 3 + 우리 동네 3 (모두 눌러서 해당 기록으로) ---------- */
function homeInsights(elId, which){
  var box = document.getElementById(elId); if (!box) return;
  var ph = function(id, tag){ return '<div class="kpi kload" id="'+id+'"><div class="ktag">'+tag+'</div><div class="knum">·</div><div class="klab muted">불러오는 중</div></div>'; };
  var ALL = [['kiA','쟁점 표결'],['kiB','표결 참여율'],['kiC','당론 이탈'],['kiD','세금 체납'],['kiE','동네 가게'],['kiF','단체장의 지갑']];
  var SEL = which==='asm' ? ALL.slice(0,3) : which==='econ' ? ALL.slice(3) : ALL;
  box.innerHTML = SEL.map(function(x){ return ph(x[0], x[1]); }).join('');
  var put = function(id, html){ var el = document.getElementById(id); if (el) el.outerHTML = html; };
  Promise.all([loadMembers(), loadLocal()]).then(function(a){
    var M = a[0], L = a[1], S = M.meta.stats||{}, list = M.list;
    var tot = Math.max.apply(null, list.map(function(m){ return m.tot||0; }));
    var cn = (L.meta && L.meta.contestedN) || 0;
    put('kiA', kpiCard('쟁점 표결', cn+'건', 'accent', '본회의 표결 '+tot.toLocaleString()+'건 중 찬반이 갈린 표결', '#/법안/쟁점'));
    var under = list.filter(function(m){ return m.tot && m.part<50; }).length;
    put('kiB', kpiCard('표결 참여율', S.medPart+'%', 'accent', '중앙값 · 절반도 안 한 의원 <b>'+under+'명</b>(기록 있는 '+list.filter(function(m){return m.tot;}).length+'명 중)', '#/의원?sort=part_a'));
    var dv = list.filter(function(m){ return m.cdn>=20; }).sort(function(x,y){ return (y.cdef||0)-(x.cdef||0); })[0];
    if (dv) put('kiC', kpiCard('당론 이탈', esc(dv.name), 'neg', esc(dv.party)+' · 당내 비교된 쟁점 '+dv.cdn+'건 중 <b>'+dv.cdd+'건('+dv.cdef+'%)</b> 당과 다르게', memHref(dv)));
  }).catch(function(){});
  try{
    var B = Object.keys(D.basic).map(function(cd){ return Object.assign({cd:cd}, D.basic[cd]); }).filter(function(b){ return b.report && b.report.chRatio!=null; }).sort(function(x,y){ return x.report.chRatio-y.report.chRatio; });
    var lo = B[0], hi = B[B.length-1];
    put('kiD', kpiCard('세금 체납', (hi.report.chRatio/lo.report.chRatio).toFixed(0)+'배', 'neg', '<b>'+esc(lo.name)+'</b> '+lo.report.chRatio.toFixed(2)+'% vs <b>'+esc(hi.name)+'</b> '+hi.report.chRatio.toFixed(1)+'%', '#/gu/'+hi.cd));
    var trip = Object.keys(D.sido).map(function(k){ var s2 = D.sido[k]; return s2.wallet&&s2.wallet.trip&&s2.wallet.trip.prev22 ? {k:k, d:(s2.wallet.trip.amt/s2.wallet.trip.prev22.amt-1)*100} : null; }).filter(Boolean).sort(function(x,y){ return y.d-x.d; })[0];
    if (trip) put('kiF', kpiCard('단체장의 지갑', '+'+trip.d.toFixed(0)+'%', 'neg', '<b>'+esc(trip.k)+'</b> 국외여비 4년 새 증가', '#/sido/'+(trip.k==='광주'||trip.k==='전남'?'전남광주':trip.k)));
  }catch(e){}
  if (SEL.some(function(s0){ return s0[0]==='kiE'; })) loadNation().then(function(N){
    var o=0, x=0; Object.keys(N.units).forEach(function(k){ var f = N.units[k].cats['일반음식점']; if (f){ o += (+f.ob['2025']||0); x += (+f.cb['2025']||0); } });
    put('kiE', kpiCard('동네 가게', (o-x>=0?'+':'−')+Math.abs(o-x).toLocaleString(), o-x>=0?'pos':'neg', '2025년 전국 음식점 '+(o-x>=0?'순증':'<b>순감</b>')+' · 개업 '+o.toLocaleString()+' / 폐업 '+x.toLocaleString(), '#/spot'));
  }).catch(function(){});
}

/* ---------- 홈 맨 아래: 국회 자료 출처 · 내려받기 · 통계 끄기 ---------- */
function assemblyFoot(elId){
  var el = document.getElementById(elId); if (!el) return;
  var off = localStorage.getItem('dogam.noTrack')==='1';
  el.innerHTML = '<details class="fold asmfoot"><summary>자료와 기준 <span class="muted" style="font-weight:500">· 내려받기</span></summary><div class="fine" style="line-height:1.75; margin-top:8px">'
    + '· 표결·법안: 열린국회정보 Open API(국회사무처), 공공누리 제1유형<br>'
    + '· 발언: 국회회의록시스템 국정감사 회의록, 언론 기사 속 큰따옴표 인용(본문은 저장하지 않음)<br>'
    + '· 재산: 국회공직자윤리위원회 정기 재산변동 공개(장관 겸직 등 미수록 의원은 따로 공개돼요)<br>'
    + '· 사진: 국회 홈페이지 프로필 · 지역구 경계: 오마이뉴스 2024_22_elec_map(MIT) · 뉴스: Google News 검색 결과 제목·링크<br>'
    + '· <b>표결 참여율</b>은 본회의 출석률이 아니라 기명표결에 실제 참여한 비율이에요. <b>당론 이탈률</b>은 같은 정당 다수와 다르게 투표한 비율로, 이 사이트가 계산한 값이에요. <b>쟁점 표결</b>은 반대가 10표 이상 나온 표결이에요.<br>'
    + '· 내려받기: <a class="lk" href="#" id="dgCsv">의원 299명 지표 CSV</a> · <a class="lk" href="dogam-a.json" download>전체 데이터 JSON (1/2)</a> · <a class="lk" href="dogam-b.json" download>(2/2)</a><br>'
    + '· 익명 방문 통계(Mixpanel)를 수집해요. 계정·이름 없이, 방문마다 새로 만드는 임시 번호로 화면 이동과 퀴즈 진행 단계만 기록해요. 찬반 답은 보내지 않아요. <a class="lk" href="#" id="dgNoTrack">'+(off?'수집 다시 켜기':'수집 끄기')+'</a>'
    + '</div></details>';
  document.getElementById('dgNoTrack').onclick = function(e){ e.preventDefault(); if (localStorage.getItem('dogam.noTrack')==='1') localStorage.removeItem('dogam.noTrack'); else localStorage.setItem('dogam.noTrack','1'); dgToast(localStorage.getItem('dogam.noTrack')==='1' ? '통계 수집을 껐어요. 다음 방문부터 기록하지 않아요.' : '통계 수집을 다시 켰어요.'); assemblyFoot(elId); el.querySelector('details').open = true; };
  document.getElementById('dgCsv').onclick = function(e){ e.preventDefault(); loadMembers().then(function(M){
    var cols = [['이름','name'],['정당','party'],['지역구','dist'],['선수','reele'],['위원회','cmt'],['표결 참여율(%)','part'],['기명표결 수','tot'],['불참','absent'],['당론 이탈률(%)','cdef'],['쟁점 비교 건수','cdn'],['쟁점 이탈 건수','cdd'],['대표발의','pn'],['발의 성사','pp'],['발언 구간','sp'],['청원 소개','pt'],['5년 보도','nw'],['재산(만원)','at'],['직전 재산(만원)','ap']];
    var q = function(v){ v = v==null ? '' : String(v); return /[",\n]/.test(v) ? '"'+v.replace(/"/g,'""')+'"' : v; };
    var csv = '\ufeff' + cols.map(function(c){ return c[0]; }).join(',') + '\n' + M.list.map(function(m){ return cols.map(function(c){ return q(c[1]==='dist' && m.prop ? '비례대표' : m[c[1]]); }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv'})); a.download = '정치인도감_의원299명_지표.csv'; document.body.appendChild(a); a.click(); a.remove();
  }); };
}

/* ---------- 법안 표결 바텀 시트(웹은 팝업): 법안 탭의 표결 내용(옛 앱 toggleVotes)을 그대로 띄운다 ---------- */
var BILL_CSS = '#dgBill{position:fixed; inset:0; z-index:60; visibility:visible!important}'
 + '#dgBill .dgb-sc{position:absolute; inset:0; background:rgba(10,10,12,.45); opacity:0; transition:opacity .2s}'
 + '#dgBill.on .dgb-sc{opacity:1}'
 + '#dgBill .dgb-in{position:absolute; left:50%; top:6vh; width:min(780px, calc(100vw - 32px)); max-height:88vh; overflow:auto; transform:translate(-50%, 12px); opacity:0; transition:transform .22s cubic-bezier(.2,0,0,1), opacity .2s; background:var(--bg); color:var(--ink); border:1px solid var(--line); border-radius:10px; padding:18px 20px 20px; box-shadow:0 10px 30px rgba(0,0,0,.25)}'
 + '#dgBill.on .dgb-in{transform:translate(-50%,0); opacity:1}'
 + '#dgBill .dgb-grab{display:none; width:40px; height:4px; border-radius:2px; background:var(--line); margin:0 auto 10px}'
 + '#dgBill .dgb-hd{display:flex; gap:12px; align-items:flex-start; justify-content:space-between}'
 + '#dgBill .dgb-meta{font-size:12.5px; color:var(--ink3)}'
 + '#dgBill h3{margin:4px 0 2px; font-size:20px; line-height:1.35}'
 + '#dgBill .dgb-nm{font-size:12.5px; color:var(--ink3)}'
 + '#dgBill .dgb-x{flex:none; width:36px; height:36px; border:1px solid var(--line); border-radius:6px; background:transparent; color:var(--ink); font-size:20px; line-height:1; cursor:pointer}'
 + '#dgBill .dgb-my{display:inline-block; margin-top:8px; font-size:12.5px; font-weight:700; padding:3px 8px; border-radius:4px; background:var(--hi)}'
 + '#dgBill .dgb-easy{margin:12px 0 4px; padding:0; list-style:none}'
 + '#dgBill .dgb-easy li{padding:5px 0 5px 14px; position:relative; font-size:14.5px; line-height:1.6}'
 + '#dgBill .dgb-easy li::before{content:""; position:absolute; left:2px; top:14px; width:5px; height:5px; border-radius:1px; background:currentColor; opacity:.5}'
 + '#dgBill .dgb-lb{font-size:12px; font-weight:700; color:var(--ink3); margin:14px 0 2px}'
 + '#dgBill .vpanel{display:block; margin-top:6px}'
 + '#dgBill .dgb-ft{margin-top:12px; font-size:13px}'
 + '#dgBill .dgb-ft a{color:inherit}'
 + '@media (max-width:760px){ #dgBill .dgb-in{left:0; right:0; top:auto; bottom:0; width:auto; max-height:88vh; border-radius:14px 14px 0 0; border-bottom:0; transform:translateY(100%); opacity:1; padding:10px 16px 24px} #dgBill.on .dgb-in{transform:translateY(0)} #dgBill .dgb-grab{display:block} }';
function openBillOverlay(id, b){
  ENG.focusEl = document.activeElement; ENG.focusCd = null;
  ENG.ret = location.hash || '#'; ENG.pushed = false; ENG.mode = 'bill'; ENG.sheet = true;
  var host = engineHost();
  host.hidden = false; host.classList.add('eng-sheet'); document.body.classList.add('sheet-on'); overlayInert(true);
  var go = function(){
    var cw = ENG.frame.contentWindow, d = cw.document;
    if (typeof cw.toggleVotes !== 'function'){   /* 옛 앱이 데이터를 다 받기 전이면 잠시 기다린다 */
      ENG.billTry = (ENG.billTry||0) + 1;
      if (ENG.billTry > 80 || !ENG.sheet){ ENG.billTry = 0; if (ENG.sheet){ closeSheetOverlay(); dgToast('법안 표결을 불러오지 못했어요.'); } return; }
      setTimeout(go, 250); return;
    }
    ENG.billTry = 0;
    try{ d.documentElement.classList.add('sheetmode'); }catch(e){}
    if (!d.getElementById('dgBillCss')){ var css = d.createElement('style'); css.id = 'dgBillCss'; css.textContent = BILL_CSS; d.head.appendChild(css); }
    var old = d.getElementById('dgBill'); if (old) old.remove();
    /* 법안 탭이 이미 그려져 있으면 같은 id 상자가 있으니 잠시 이름을 바꿔 둔다 */
    [].forEach.call(d.querySelectorAll('[id="vp-'+id+'"]'), function(x){ x.id = 'vp-'+id+'--hold'; });
    var my = '';
    try{ var st = mState(), a = st.ans[id]; if (a===1||a===-1||a===0) my = '<span class="dgb-my">나는 '+(a===1?'찬성':a===-1?'반대':'모르겠어요')+'</span>'; }catch(e){}
    var w = d.createElement('div'); w.id = 'dgBill'; w.style.setProperty('visibility', 'visible', 'important');
    w.innerHTML = '<div class="dgb-sc"></div><div class="dgb-in" role="dialog" aria-modal="true" aria-label="법안 표결"><div class="dgb-grab"></div>'
      + '<div class="dgb-hd"><div><div class="dgb-meta">'+esc((b&&b.dt)||'')+' 본회의 · '+esc((b&&b.cmt)||'')+'</div><h3>'+esc((b&&(b.title||b.name))||'법안')+'</h3>'+(b&&b.title?'<div class="dgb-nm">'+esc(b.name)+'</div>':'')+my+'</div><button class="dgb-x" aria-label="닫기">×</button></div>'
      + (b&&b.easy&&b.easy.length ? '<div class="dgb-lb">쉬운 설명</div><ul class="dgb-easy">'+b.easy.map(function(t){ return '<li>'+easyHTML(t)+'</li>'; }).join('')+'</ul>' : '')
      + '<div class="dgb-lb">법안 내용과 본회의 표결 (법안 탭과 같은 내용)</div><div class="vpanel" id="vp-'+esc(id)+'"></div>'
      + (b&&b.link ? '<div class="dgb-ft"><a href="'+esc(b.link)+'" target="_blank" rel="noopener">국회 의안 원문↗</a></div>' : '')
      + '</div>';
    d.body.appendChild(w);
    /* 포커스가 시트 안(iframe)에 있을 때의 Esc */
    if (!d.__dgEsc){ d.__dgEsc = 1; d.addEventListener('keydown', function(e){ if (e.key!=='Escape' || !d.getElementById('dgBill')) return; var sh = d.getElementById('sheet'); if (sh && sh.classList.contains('on')) return; e.preventDefault(); billClose(); }); }
    try{ cw.toggleVotes(id); }catch(e){}
    requestAnimationFrame(function(){ w.classList.add('on'); });
    var close = function(){ billClose(); };
    w.querySelector('.dgb-sc').addEventListener('click', close);
    w.querySelector('.dgb-x').addEventListener('click', close);
    /* 바텀 시트: 손잡이를 아래로 끌면 닫기 */
    var gb = w.querySelector('.dgb-grab'), inn = w.querySelector('.dgb-in'), y0 = null;
    inn.addEventListener('touchstart', function(e){ if (inn.scrollTop<=0) y0 = e.touches[0].clientY; }, {passive:true});
    inn.addEventListener('touchmove', function(e){ if (y0==null) return; var dy = e.touches[0].clientY - y0; if (dy>0) inn.style.transform = 'translateY('+dy+'px)'; }, {passive:true});
    inn.addEventListener('touchend', function(e){ if (y0==null) return; var dy = (e.changedTouches[0].clientY - y0); y0 = null; inn.style.transform = ''; if (dy > 90) close(); });
    try{ w.querySelector('.dgb-x').focus(); }catch(e){}
  };
  if (!ENG.frame) renderEngineFrameOnly('#/의원');
  else if (ENG.ready){ go(); return; }
  ENG.afterReady = go;
}
function billClose(){
  try{
    var d = ENG.frame.contentDocument, w = d.getElementById('dgBill');
    if (w) w.remove();
    [].forEach.call(d.querySelectorAll('[id$="--hold"]'), function(x){ x.id = x.id.replace(/--hold$/, ''); });
  }catch(e){}
  if (ENG.sheet && ENG.mode==='bill') closeSheetOverlay();
}

/* =====================================================================
   탭 구성 (2026-11-29 개편): 우리 동네 · 공약 · 경제생활 · 국회의원 · 지도
   ===================================================================== */
function setMy(cd, dong, sg){ try{ localStorage.setItem('dg_my', JSON.stringify({cd:cd, dong:dong||null})); if (sg) localStorage.setItem('dg_my_sg', sg); else localStorage.removeItem('dg_my_sg'); }catch(e){} }
function myPlace(){ try{ var j = JSON.parse(localStorage.getItem('dg_my')||'null'); if (j && j.cd) return j; }catch(e){} return null; }

/* ---------- 홈: 내 동네 요약 (공약 · 경제생활 · 국회의원) ---------- */
function localRepGroup(districts, reps) {
  const count = districts.length;
  const columns = count === 4 ? 2 : Math.min(count, 3);
  const people = districts.map(({sg}) => {
    const rep = reps[sg];
    const district = rep?.dn || rep?.dist || '';
    const face = UI.ph(rep?.ph && !rep.vacant ? 'local/'+rep.ph : null);
    const portrait = `<span class="local-rep-portrait">${face}</span>`;
    if (!rep || rep.vacant || !rep.name) {
      return `<li><div class="local-rep">${portrait}<strong>${rep?.vacant ? '공석' : '자료 없음'}</strong>${district ? `<small>${esc(district)}</small>` : ''}</div></li>`;
    }
    const href = '#/의원/'+encodeURIComponent(rep.cd || rep.name);
    return `<li><a class="local-rep" href="${href}" data-act="open-member">
      ${portrait}<strong>${esc(rep.name)}</strong><small>${esc(district)}</small>
    </a></li>`;
  });
  return `<section class="local-reps" aria-label="지역구 국회의원 ${count}명">
    <div class="local-reps-head">
      <h2>국회의원 <span>${count}명</span></h2>
      <button class="local-reps-pick ui-tbtn" type="button" data-local-rep-picker aria-haspopup="dialog">동으로 찾기 ${UI.CHEV}</button>
    </div>
    <ul class="local-reps-grid" style="--rep-columns:${columns};--rep-total:${count}">${people.join('')}</ul>
  </section>`;
}

function bindLocalRepPicker(root, local, cd, districts, badDong = null) {
  root.querySelector('[data-local-rep-picker]')?.addEventListener('click', () => {
    UI.sheet({
      title:'우리 국회의원 고르기',
      body:repChooser(cd, districts, local, badDong),
      onOpen:bindRepChooser
    });
  });
}

function homeMine(elId, vizId){
  var el = document.getElementById(elId); if (!el) return;
  var vz = vizId && document.getElementById(vizId);
  var me = myPlace();
  var finish=function(node,html){if(!node?.isConnected)return;node.innerHTML=html;node.removeAttribute('aria-busy');};
  var figureError=function(msg){finish(vz,'<h2 class="h-section">'+esc(msg)+'</h2>');};
  if (!me) return renderHome();
  el.innerHTML = '<div class="skel h-loading" role="status">지역 대표 자료를 불러오는 중이에요</div>';
  Promise.all([loadLocal(), loadMembers().catch(function(){ return null; })]).then(function(a){
    var L = a[0], M = a[1]; if (!el.isConnected) return;
    var cd = me.cd, ds = L.index[cd]; if (!ds){ unavailable();return; }
    var special = cd.charAt(0)==='#', b = special ? null : D.basic[cd], sido = special ? cd.slice(1) : b.sido;
    var pick = ds.length===1 ? ds[0] : (me.dong ? ds.filter(function(d){ return d.dongs.indexOf(me.dong)>=0; })[0] : null);
    var heads = L.heads[cd] || [], gov = (D.govs||[]).filter(function(g){ return g.key===govKeyOf(sido); })[0];
    var hi = headForDong(cd, me.dong, heads);
    var short = me.dong && pick ? me.dong : (b ? b.name : nameOfCd(cd)), href = myHref(cd, me.dong||undefined);
    var h = '<h1 class="h-title"><a href="'+href+'">'+esc(short)+' 대표</a></h1><div class="h-area"><p>'+esc(nameOfCd(cd)+(me.dong && pick ? ' '+me.dong : ''))+'</p><button class="ui-tbtn rc" data-r="link" id="mineClr" type="button">동네 바꾸기</button></div><div class="ui-list rowset h-people-list">';
    var portrait=function(url){return '<span class="home-lead">'+UI.ph(url)+'</span>';};
    var hs = hi!=null ? [heads[hi]] : heads.slice(0,1);
    hs.forEach(function(x){ var i = heads.indexOf(x); h += UI.row({href:headHref(cd, heads.length>1 ? i : null), attrs:' data-act="open-head" data-jump="p-head-0"', ph:portrait(x.photo), t:esc(x.name), s:UI.psq(x.party)+esc(x.title)+(hi==null && heads.length>1?' 외 '+(heads.length-1)+'명':'')+' · '+esc(x.party)}); });
    if (gov) h += UI.row({href:govHref(gov.key), attrs:' data-act="open-gov"', ph:portrait(gov.photo), t:esc(gov.name), s:UI.psq(gov.party)+'시·도지사 · '+esc(gov.party)});
    if (pick){ var r = L.reps[pick.sg];
      if (!r || r.vacant) h += UI.row({static:1, cls:'rc', ph:portrait(null), t:'국회의원 지금 공석', s:esc(r?.dn||'')});
      else { var mm = M && M.list.filter(function(z){ return z.cd===r.cd; })[0], md = M && M.meta.stats && M.meta.stats.medPart; h += UI.row({href:mm ? memHref(mm) : '#/의원/'+encodeURIComponent(r.name), attrs:' data-act="open-member"', ph:portrait(r.ph ? 'local/'+r.ph : null), t:esc(r.name), s:UI.psq(r.party)+'국회의원 · '+esc(r.dn||'')+' · '+esc(r.party), v: mm && mm.tot ? '<span class="ui-rv">참여 '+mm.part+'%'+vzBand(mm.part, md, {label:'표결 참여 '+mm.part+'%, 중앙값 '+md+'%'})+'</span>' : ''}); } }
    else h += localRepGroup(ds, L.reps);
    h += '</div><div class="h-after"><a class="ui-tbtn" href="'+href+'">'+esc(short)+' 한 장 보기</a></div>';
    finish(el,h);
    bindLocalRepPicker(el, L, cd, ds, !pick ? me.dong : null);
    el.querySelectorAll('[data-jump]').forEach(function(x){ x.addEventListener('click', function(){ try{ sessionStorage.setItem('dg_jump', x.dataset.jump); }catch(e){} }); });
    var c = document.getElementById('mineClr'); if (c) c.addEventListener('click', function(){ try{ localStorage.removeItem('dg_my'); localStorage.removeItem('dg_my_sg'); }catch(e){} if (document.getElementById('homeMine')) renderHome(); else homeMine(elId, vizId); });
    /* 대표 그림: 우리 구 예산 분야 띠 + 총액 */
    if (vz) loadBudgetJ().then(function(B){ var key=budKey(cd), place=b ? b.name : (gov ? gov.region : nameOfCd(cd)); finish(vz,budCard(B,key,place,'#/예산/'+cd,{layout:'home'})); }).catch(function(){figureError('예산 자료를 불러오지 못했어요');});
  }).catch(unavailable);
  function unavailable(){
    if(!el.isConnected)return;
    finish(el,'<h1 class="h-title">내 동네</h1><p>지역 대표 자료를 불러오지 못했어요.</p><div class="h-after"><a class="ui-tbtn" href="'+myHref(me.cd,me.dong||undefined)+'">동네 한 장</a> · <a class="ui-tbtn" href="#/my">동네 고르기</a></div>');
    figureError('예산 자료를 불러오지 못했어요');
  }
}
/* ---------- 국회의원 탭 ---------- */
function renderAssembly(){
  document.title = '국회의원 299명 · 정치인 도감';
  var mySg = null; try{ mySg = localStorage.getItem('dg_my_sg'); }catch(e){}
  var h = '<section class="pg" data-pg="asm"><div id="mcards" class="pg-c" style="display:contents"><header class="pg-hd"><h1 class="ui-h1">국회의원</h1></header><div class="pg-viz" style="min-height:220px"></div><div class="pg-list"><div class="skel" style="padding:30px 0">불러오는 중이에요</div></div></div>';
  h += '<aside class="pg-side"><div id="uiMoreSlot"></div>';
  /* 지역구 의원과 전국 통계는 목록 뒤에서 펼쳐 볼 수 있다. */
  h += '<section class="ui-accs" style="margin-top:26px"><details class="ui-acc" id="asmGlance"><summary><span class="ui-tx"><span class="ui-t">국회의원 299명의 기록</span><span class="ui-s" id="asmGlanceS">쟁점 표결 · 표결 참여 · 당과 다른 표</span></span>'+UI.CHEV+'</summary><div class="ui-accb">';
  h += '<div class="ctarow"><a class="ctac" id="asmMine" href="#/my"><b>우리 지역구 의원</b><span class="muted">사는 동을 고르면 바로 보여요</span></a><a class="ctac" href="#/내의원"><b>관심 의원 소식</b><span class="muted">별표한 의원의 발의·표결·발언</span></a></div>';
  h += '<div class="kpirow kp3" id="insights"></div></div></details></section>';
  h += '<section id="asmFoot"></section></aside><div class="pg-detail" data-empty="1"></div></section>';
  APP.innerHTML = h;
  homeInsights('insights', 'asm');
  membersSection('mcards');
  assemblyFoot('asmFoot');
  loadMembers().then(function(M){ var S = M.meta.stats||{}, el = document.getElementById('asmGlanceS'); if (el && S.medPart!=null) el.textContent = '표결 참여 중앙값 '+S.medPart+'%'; }).catch(function(){});
  if (mySg) loadLocal().then(function(L){ var r = L.reps[mySg], a = document.getElementById('asmMine'); if (!r || !a) return; if (r.vacant){ a.innerHTML = '<b>우리 지역구: 지금 공석</b><span class="muted">'+esc(r.dn||'')+'</span>'; return; } a.href = '#/의원/'+encodeURIComponent(r.name); a.innerHTML = '<b>우리 지역구 의원 '+esc(r.name)+'</b><span class="muted">'+esc(r.party)+' · '+esc(r.dn||'')+'</span>'; }).catch(function(){});
}
/* ---------- 공약 탭 ---------- */
var PL_CATS = [
  ['경제·일자리', /경제|일자리|기업|산업|창업|소상공인|상권|전통시장|투자|특구|농업|농촌|농가|어업|어촌|수산|스마트팜|일터|고용|취업|첨단|반도체|바이오|AICT|AI|물류|소득|연금/],
  ['교통·인프라', /교통|철도|도로|지하철|GTX|버스|역세권|주차|교량|공항|트램|도시철도|고속|(^|[^A-Za-z])IC([^A-Za-z]|$)|노선|SOC|인프라|지하화|순환선|KTX|SRT/],
  ['주거·도시', /주거|주택|재개발|재건축|도시재생|정비|신도시|부동산|아파트|도심|원도심|공원|도시 ?공간|개발|균형 ?발전|생활환경|정주/],
  ['복지·돌봄', /복지|돌봄|어르신|노인|장애|아동|아이|키즈|출산|육아|보육|건강|의료|병원|헬스|케어|여성|가족|안심|저출생|민생|반려/],
  ['교육', /교육|학교|학생|배움|평생학습|도서관|대학|인재|미래세대|에듀/],
  ['환경·문화', /(^|[^순])환경|문화|체육|예술|관광|생태(?!계)|탄소|녹색|기후|축제|하천|숲|정원|역사|스포츠|테마파크/],
  ['안전·행정', /안전|재난|방범|행정|소통|자치|청렴|민원|분권|공정|투명|주민 ?참여/]
];
var PL_MAP = {'경제일자리':'경제·일자리','교통인프라':'교통·인프라','주거부동산':'주거·도시','복지돌봄':'복지·돌봄','행정안전':'안전·행정','환경문화':'환경·문화'};
function plMain(t){ var best = null, bn = 0; PL_CATS.forEach(function(c){ var n = (t.match(new RegExp(c[1].source, 'g'))||[]).length; if (n > bn){ bn = n; best = c[0]; } }); return best || '기타'; }
function plCats(t){ var r = PL_CATS.filter(function(c){ return c[1].test(t); }).map(function(c){ return c[0]; }); return r.length ? r : ['기타']; }
var PL = {q:'', lvl:'', sido:'', cat:'', more:0};
var PL_SIDO = ['서울','부산','대구','인천','광주','대전','울산','세종','경기','강원','충북','충남','전북','전남','경북','경남','제주'];
function renderPledges(){
  document.title = '우리 지역 공약 · 정치인 도감';
  APP.innerHTML = '<div class="skel">공약을 불러오는 중이에요…</div>';
  loadLocal().then(function(L){
    if (!stillOn(/^#\/공약/)) return;
    var people = [];
    (D.govs||[]).forEach(function(g){ people.push({lvl:'sido', sido:(g.lofinKeys||[g.key])[0], sidoKey:g.key, area:g.region, title:'시·도지사', name:g.name, party:g.party, g:g, href:govHref(g.key),
      pledges:(g.pledges||[]).map(function(p){ var cs = pledgeFields(p,true); return {t:p.text, top:p.top, cats:cs, src:p.src}; })}); });
    headUniq(L).forEach(function(z){ var cd = z.cd, b = D.basic[cd], x = z.x; (function(){ people.push({lvl:'gu', cd:cd, sido:b?b.sido:'', area:(b?b.sido+' ':'')+x.area, title:x.title, name:x.name, party:x.party, note:x.note, href:headHref(cd, z.i), psrc:x.psrc, pstatus:x.pstatus,
      pledges:(x.pledges||[]).map(function(p){ return {t:p.t, r:p.r, cats:plCats(p.t)}; })}); })(); });
    drawPledges(people, L);
  }).catch(function(){ APP.innerHTML = '<div class="skel">공약 데이터를 불러오지 못했어요.</div>'; });
}
function drawPledges(people, L){
  var me = myPlace(), meSido = me ? (me.cd.charAt(0)==='#' ? me.cd.slice(1) : (D.basic[me.cd]||{}).sido) : null;
  var totP = people.reduce(function(a,p){ return a+p.pledges.length; }, 0);
  var nGu = people.filter(function(p){ return p.lvl==='gu'; }).length, nSido = people.length - nGu;
  var h = '<section class="pghd rec-pledges-head"><h1>우리 지역 공약</h1>'+UI.recordSwitch('pledges','head')+'<p class="lead">'+(nSido+nGu)+'명이 당선 때 낸 공약 '+totP.toLocaleString()+'건'+UI.infoBtn('plpl', '공약')+'</p><div class="ui-tags">'+UI.tag('이행 여부 아님')+'</div></section>';
  UI.note('plpl', '우리 지역 공약', {basis:['2026년 6월 지방선거에서 뽑힌 시·도지사 '+nSido+'명과 시장·군수·구청장 '+nGu+'명(226곳)이 낸 공약 '+totP.toLocaleString()+'건이에요.'], caution:['이행 여부가 아니라 당선 당시 약속이에요. 지켰는지는 여기서 판단하지 않아요.']});
  UI.note('plcat2', '분야', {basis:['시·도지사 공약은 원래 분류를 쓰고, 시장·군수·구청장 공약은 문장 속 낱말로 자동 분류했어요.'], caution:['한 공약이 여러 분야에 들 수 있어요.']});
  if (me){
    var mineP = people.filter(function(p){ return (p.lvl==='gu' && p.cd===me.cd) || (p.lvl==='sido' && p.sidoKey===govKeyOf(meSido)); });
    if (mineP.length){ h += '<section><h2 class="plh2">내 동네 공약 <small>'+esc(nameOfCd(me.cd))+' · <a class="lk" href="'+myHref(me.cd, me.dong||undefined)+'">한 장 보기</a></small></h2><div class="plgrid">'+mineP.sort(function(a,b){ return a.lvl==='gu'?-1:1; }).map(function(p){ return plCard(p, ''); }).join('')+'</div></section>'; }
  }
  h += '<section><h2 class="plh2">모든 지역 공약 찾아보기</h2>';
  h += '<div class="pltool"><div class="searchbox"><span class="ico"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5 18 18"/></svg></span><input id="plq" placeholder="공약 낱말·이름·지역 (예: 지하철, 돌봄, 수원)" autocomplete="off" aria-label="공약 찾기"></div>';
  h += '<select id="pls" class="search" aria-label="시·도"><option value="">전국</option>'+PL_SIDO.map(function(s){ return '<option value="'+s+'">'+s+'</option>'; }).join('')+'</select>';
  h += '<div class="seg2" role="group" aria-label="단체장"><button data-l="" aria-pressed="true">전체</button><button data-l="sido" aria-pressed="false">시·도지사</button><button data-l="gu" aria-pressed="false">시장·군수·구청장</button></div></div>';
  h += '<div class="ui-tags" style="margin-top:10px">'+UI.tag('분야 중복')+UI.infoBtn('plcat2', '분야')+'</div><div class="chiprow" id="plc" style="margin:6px 0 4px"></div><p class="mscnt muted" id="plcnt"></p><div class="plgrid" id="pllist"></div><div id="plmore"></div>';
  h += '</section>'+UI.src('<p class="ui-fine">출처: 시·도지사 공약은 각 시·도 공약 원문, 시장·군수·구청장은 중앙선거관리위원회 정책·공약마당 5대 공약(수집 '+esc((L.headsMeta.pledgeStat||{}).collectedAt||'')+'). 무투표로 당선된 '+((L.headsMeta.pledgeStat||{}).none||0)+'명은 공약을 내지 않았어요. 분야는 시·도지사 공약은 원래 분류를 쓰고, 시장·군수·구청장 공약은 문장 속 낱말로 자동 분류해서 한 공약이 여러 분야에 들어갈 수 있어요.</p>', '공약 출처 · 분야 나누는 법');
  APP.innerHTML = h;
  var q = document.getElementById('plq'); q.value = PL.q; document.getElementById('pls').value = PL.sido;
  [].forEach.call(APP.querySelectorAll('.pltool .seg2 button'), function(x){ x.setAttribute('aria-pressed', x.dataset.l===PL.lvl); });
  function match(p, useCat){
    if (PL.lvl && p.lvl!==PL.lvl) return null;
    if (PL.sido && !(p.sido===PL.sido || (PL.sido==='광주'||PL.sido==='전남') && p.sidoKey==='전남광주')) return null;
    var v = PL.q.trim(), who = v && (p.name+' '+p.area+' '+p.party).indexOf(v)>=0;
    var ps = p.pledges.filter(function(x){ return (!v || who || x.t.indexOf(v)>=0) && (!useCat || !PL.cat || x.cats.indexOf(PL.cat)>=0); });
    if (!p.pledges.length) return (!PL.cat && (!v || who)) ? [] : null;
    if (!ps.length) return null;
    return ps;
  }
  function draw(){
    var cnt = {}, base = 0; people.forEach(function(p){ var ps = match(p, false); if (!ps) return; ps.forEach(function(x){ base++; x.cats.forEach(function(c){ cnt[c] = (cnt[c]||0)+1; }); }); });
    document.getElementById('plc').innerHTML = '<button class="chip sm'+(PL.cat?'':' on')+'" data-c="">모든 분야 '+base.toLocaleString()+'</button>'+PL_CATS.concat([['기타']]).map(function(c){ return '<button class="chip sm'+(PL.cat===c[0]?' on':'')+'" data-c="'+c[0]+'"'+(cnt[c[0]]?'':' disabled')+'>'+(c[0]==='기타'?'분류 안 됨':c[0])+' '+(cnt[c[0]]||0).toLocaleString()+'</button>'; }).join('');
    var hits = []; people.forEach(function(p){ var ps = match(p, true); if (ps) hits.push({p:p, ps:ps}); });
    hits.sort(function(a,b){ return (a.p.lvl===b.p.lvl?0:a.p.lvl==='sido'?-1:1) || (PL_SIDO.indexOf(a.p.sido)-PL_SIDO.indexOf(b.p.sido)) || a.p.area.localeCompare(b.p.area,'ko'); });
    var nP = hits.reduce(function(a,x){ return a+x.ps.length; }, 0), LIM = 24 + PL.more*24;
    document.getElementById('plcnt').textContent = '공약 '+nP.toLocaleString()+'건 · 단체장 '+hits.length+'명';
    document.getElementById('pllist').innerHTML = hits.length ? hits.slice(0, LIM).map(function(x){ return plCard(x.p, PL.q.trim(), x.ps); }).join('') : '<p class="muted" style="padding:20px 0">조건에 맞는 공약이 없어요.</p>';
    document.getElementById('plmore').innerHTML = hits.length > LIM ? '<button class="msmorebtn" id="plMoreB">단체장 '+(hits.length-LIM)+'명 더 보기</button>' : '';
    var mb = document.getElementById('plMoreB'); if (mb) mb.onclick = function(){ PL.more++; draw(); };
  }
  var t0; q.addEventListener('input', function(){ clearTimeout(t0); t0 = setTimeout(function(){ PL.q = q.value; PL.more = 0; draw(); }, 120); });
  document.getElementById('pls').addEventListener('change', function(){ PL.sido = this.value; PL.more = 0; draw(); });
  APP.querySelector('.pltool .seg2').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; PL.lvl = b.dataset.l; PL.more = 0; [].forEach.call(this.children, function(x){ x.setAttribute('aria-pressed', x===b); }); draw(); });
  document.getElementById('plc').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b || b.disabled) return; PL.cat = b.dataset.c; PL.more = 0; draw(); });
  draw();
}
function plMark(t, v){ var s = esc(t); if (!v) return s; var ev = esc(v); return s.split(ev).join('<mark>'+ev+'</mark>'); }
function plCard(p, v, ps){
  ps = ps || p.pledges;
  var h = '<div class="rule-card plcard" data-surface="editorial"><div class="plhd">'+(p.g ? avatar(p.g, 40) : '')+'<div><div class="muted plar">'+plMark(p.area, v)+' '+esc(p.title)+(p.note?' · '+esc(p.note):'')+'</div><b class="plnm">'+plMark(p.name, v)+'</b> <span style="font-size:12.5px">'+partyTag(p.party)+'</span></div></div>';
  if (!p.pledges.length) h += '<p class="muted" style="font-size:13px">'+(p.pstatus==='none'?'무투표로 당선돼 선관위에 공약을 내지 않았어요.':'공약 자료가 없어요.')+'</p>';
  else h += '<ol class="plol" data-quote>'+ps.map(function(x){ return '<li><span class="pltx">'+(x.top&&!/^1호/.test(x.t)?'<span class="tag plt1">1호</span> ':'')+plMark(x.t, v)+'</span>'+(x.cats.length && x.cats[0]!=='기타'?'<span class="plcs">'+x.cats.slice(0,3).map(function(c){ return '<i>'+esc(c)+'</i>'; }).join('')+'</span>':'')+'</li>'; }).join('')+'</ol>'+(ps.length<p.pledges.length?'<div class="muted" style="font-size:12px">조건에 맞는 '+ps.length+'건만 보여요 · 전체 '+p.pledges.length+'건</div>':'');
  h += '<div class="plft rowset">'+UI.row({href:p.href,variant:'compact',t:esc(p.name)+' 기록 보기'})+''+(p.psrc?' <a class="rc" data-r="link" href="'+esc(p.psrc)+'" target="_blank" rel="noopener">선관위 원문↗</a>':'')+'</div></div>';
  return h;
}

/* =====================================================================
   우리 동네 = 사람 중심 (2026-12-03 개편)
   동네 한 장을 '이 동네를 맡은 사람' 3명(시장·군수·구청장 / 시·도지사 / 국회의원)으로 나누고,
   각자의 기록과 그 사람이 맡은 살림을 그림으로 보여 준다. 그림은 모두 손으로 그린 SVG·HTML 막대다.
   ===================================================================== */
function josa(w, a, b){ w = String(w||''); var c = w.charCodeAt(w.length-1); if (c>=0xAC00 && c<=0xD7A3) return w + (((c-0xAC00)%28) ? a : b); if (/[0-9]$/.test(w)) return w + ('013678'.indexOf(w.slice(-1))>=0 ? a : b); return w + a; }
function vzShort(v, unit){ if (v==null || isNaN(v)) return '자료 없음'; if (unit==='won') return fmtWon(v); if (unit==='pct') return (+v).toFixed(1)+'%'; return Math.round(v).toLocaleString(); }
/* 세로 막대: pts=[[라벨, 값]], o={unit, color, hiLast, note} */
function vzBars(pts, o){
  o = o||{}; pts = pts.filter(function(p){ return p[1]!=null && !isNaN(p[1]); }); if (!pts.length) return '<p class="muted vzna">자료 없음</p>';
  var n = pts.length, W = 320, H = 132, T = 18, B = 20, bw = Math.min(30, (W-8)/n*0.64), mx = Math.max.apply(null, pts.map(function(p){ return Math.abs(p[1]); })) || 1;
  var s = '<svg class="vzsvg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.label||'막대 그래프')+'">';
  pts.forEach(function(p, i){
    var cx = 4 + (W-8)*(i+0.5)/n, hh = Math.max(1.5, Math.abs(p[1])/mx*(H-T-B)), y = H-B-hh, last = i===n-1;
    s += '<rect x="'+(cx-bw/2).toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+hh.toFixed(1)+'" rx="2" fill="'+(o.hiLast ? (last ? 'var(--vz-me,#D97706)' : 'var(--vz-all,var(--accent))') : (o.color||'var(--accent)'))+'"><title>'+esc(p[0])+': '+esc(vzShort(p[1], o.unit))+'</title></rect>';
    if (n<=5 || last || i===0) s += '<text x="'+cx.toFixed(1)+'" y="'+(y-4).toFixed(1)+'" text-anchor="middle" class="vzv">'+esc(vzShort(p[1], o.unit))+'</text>';
    s += '<text x="'+cx.toFixed(1)+'" y="'+(H-5)+'" text-anchor="middle" class="vzx">'+esc(p[0])+'</text>';
  });
  return s+'</svg>';
}
/* 꺾은선: pts=[[라벨, 값]] */
function vzLine(pts, o){
  o = o||{}; pts = pts.filter(function(p){ return p[1]!=null && !isNaN(p[1]); }); if (pts.length<2) return pts.length ? '<p class="vzone"><b>'+esc(vzShort(pts[0][1], o.unit))+'</b> <span class="muted">'+esc(pts[0][0])+'</span></p>' : '<p class="muted vzna">자료 없음</p>';
  var W = 320, H = 126, L = 14, R = 14, T = 20, B = 20, vs = pts.map(function(p){ return p[1]; });
  var lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs); if (o.zero) lo = Math.min(0, lo); var pad = (hi-lo)*0.15 || Math.abs(hi)*0.1 || 1; lo -= pad; hi += pad;
  var X = function(i){ return L + (W-L-R)*i/(pts.length-1); }, Y = function(v){ return T + (H-T-B)*(1-(v-lo)/(hi-lo)); };
  var s = '<svg class="vzsvg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.label||'꺾은선 그래프')+'">';
  s += '<polyline fill="none" stroke="'+(o.color||'var(--accent)')+'" stroke-width="2.2" stroke-linejoin="round" points="'+pts.map(function(p, i){ return X(i).toFixed(1)+','+Y(p[1]).toFixed(1); }).join(' ')+'"/>';
  pts.forEach(function(p, i){ var x = X(i), y = Y(p[1]); s += '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="3.4" fill="var(--panel)" stroke="'+(o.color||'var(--accent)')+'" stroke-width="2"><title>'+esc(p[0])+': '+esc(vzShort(p[1], o.unit))+'</title></circle>';
    var pv = i>0 ? pts[i-1][1] : null, nv = i<pts.length-1 ? pts[i+1][1] : null, low = (pv!=null && p[1]<pv) && (nv==null || p[1]<nv) || (pv==null && nv!=null && p[1]<nv && i===0 && false);
    s += '<text x="'+x.toFixed(1)+'" y="'+(low ? y+16 : y-8).toFixed(1)+'" text-anchor="'+(i===0?'start':i===pts.length-1?'end':'middle')+'" class="vzv">'+esc(vzShort(p[1], o.unit))+'</text>';
    s += '<text x="'+x.toFixed(1)+'" y="'+(H-5)+'" text-anchor="'+(i===0?'start':i===pts.length-1?'end':'middle')+'" class="vzx">'+esc(p[0])+'</text>'; });
  return s+'</svg>';
}
/* 해마다 두 값(개업·폐업) */
function vzPair(years, A, Bv, o){
  o = o||{}; var n = years.length, W = 320, H = 132, T = 14, B = 20, mx = Math.max.apply(null, A.concat(Bv).filter(function(x){ return x!=null; })) || 1, gw = (W-8)/n, bw = Math.min(11, gw*0.36);
  var s = '<svg class="vzsvg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(o.label||'해마다 두 값')+'">';
  years.forEach(function(y, i){ var cx = 4 + gw*(i+0.5); [[A[i], 'var(--pos)', -1], [Bv[i], 'var(--neg)', 1]].forEach(function(z){ if (z[0]==null) return; var hh = Math.max(1, z[0]/mx*(H-T-B)); s += '<rect x="'+(cx + (z[2]<0 ? -bw-0.5 : 0.5)).toFixed(1)+'" y="'+(H-B-hh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+hh.toFixed(1)+'" rx="1.5" fill="'+z[1]+'"><title>'+esc(y)+' '+(z[2]<0?o.a:o.b)+' '+z[0].toLocaleString()+'</title></rect>'; });
    if (n<=6 || i%2===(n-1)%2) s += '<text x="'+cx.toFixed(1)+'" y="'+(H-5)+'" text-anchor="middle" class="vzx">'+esc(String(y).slice(-2))+'</text>'; });
  return s+'</svg><div class="vzleg"><span><i style="background:var(--pos)"></i>'+esc(o.a)+'</span><span><i style="background:var(--neg)"></i>'+esc(o.b)+'</span>'+(o.note?'<span class="muted">'+o.note+'</span>':'')+'</div>';
}
/* 100% 가로 띠: parts=[{k, v, c}] */
function vzStack(parts, o){
  o = o||{}; parts = parts.filter(function(p){ return p.v>0; }); var t = parts.reduce(function(a,p){ return a+p.v; }, 0); if (!t) return '<p class="muted vzna">자료 없음</p>';
  return '<div class="vzstack" role="img" aria-label="'+esc(o.label||'구성')+'">'+parts.map(function(p){ return '<i style="width:'+(p.v/t*100).toFixed(2)+'%; background:'+p.c+'" title="'+esc(p.k)+' '+esc(vzShort(p.v, o.unit))+'"></i>'; }).join('')+'</div>'
    + '<div class="vzleg">'+parts.map(function(p){ return '<span><i style="background:'+p.c+'"></i>'+esc(p.k)+' <b class="tn">'+esc(o.unit==='won'?fmtWon(p.v):p.v.toLocaleString()+(o.suf||''))+'</b>'+(o.pct!==false?' <span class="muted">'+Math.round(p.v/t*100)+'%</span>':'')+'</span>'; }).join('')+'</div>';
}
/* 299명 중 어디쯤: 막대 + 중앙값 눈금 */
function vzBullet(o){
  var w = Math.max(0, Math.min(100, (o.val||0)/(o.max||1)*100)), md = o.median!=null ? Math.max(0, Math.min(100, o.median/(o.max||1)*100)) : null;
  return '<div class="vzb"><div class="vzbh"><span>'+esc(o.label)+'</span><b class="tn">'+esc(o.txt)+'</b>'+'</div><div class="vzbt"><i style="width:'+w.toFixed(1)+'%; background:'+(o.color||'var(--accent)')+'"></i>'+(md!=null?'<u style="left:'+md.toFixed(1)+'%" title="중앙값"></u>':'')+'</div>'+(o.note?'<div class="vzbn muted">'+o.note+'</div>':'')+'</div>';
}
/* 세금 성적표 점수(같은 유형끼리 백분위 평균, 0~100) */
function vzGauge(score, grade){
  var bands = [['D',0,25],['C',25,50],['B',50,75],['A',75,100]];
  return '<div class="vzg" role="img" aria-label="세금 성적표 '+esc(grade||'')+'등급, '+score+'점">'+bands.map(function(b){ return '<i style="left:'+b[1]+'%; width:25%; background:'+GRADE_FILL[b[0]]+'; opacity:'+(b[0]===grade?1:0.28)+'"></i><span class="vzgl" style="left:calc('+b[1]+'% + 4px)'+(b[0]===grade?'; font-weight:800; color:var(--ink)':'')+'">'+b[0]+'</span>'; }).join('')+'<u style="left:'+Math.max(0,Math.min(100,score))+'%"><b class="tn">'+score+'</b></u></div>';
}
function vzBox(title, sub, body, wide){ return '<div class="vz'+(wide===2?' vzfull':wide?' vzw':'')+'"><h4>'+title+'</h4>'+(sub?'<div class="vzsub muted">'+sub+'</div>':'')+body+'</div>'; }
function pAva(name, party, photo, size){
  size = size||64;
  if (photo) return '<img class="pava" src="'+esc(photo)+'" alt="" width="'+size+'" height="'+Math.round(size*1.25)+'" loading="lazy" decoding="async" onerror="this.remove()" style="width:'+size+'px; height:'+Math.round(size*1.25)+'px">';
  return '';
}
var PCOL7 = {'경제·일자리':'#2456E8','교통·인프라':'#0F9D6B','주거·도시':'#F0A828','복지·돌봄':'#EC4899','교육':'#8B5CF6','환경·문화':'#14B8A6','안전·행정':'#64748B','기타':'#B8B2A9'};
function pledgeCatStack(list){
  var c = {}; list.forEach(function(t){ var k = plMain(t); c[k]=(c[k]||0)+1; });
  return vzStack(Object.keys(PCOL7).filter(function(k){ return c[k]; }).map(function(k){ return {k:k==='기타'?'분류 안 됨':k, v:c[k], c:PCOL7[k]}; }), {suf:'건', label:'공약 분야'});
}
/* 나무위키 바로가기 (국회의원 상세와 같은 자리·문구) */
function namuLink(u){ return u ? '<a class="pnamu" href="'+esc(u)+'" target="_blank" rel="noopener">나무위키에서 보기 (새 창)</a>' : ''; }
function pHead(id, roleTxt, name, party, photo, metaBits, career, duty, extra){
  var h = '<section class="person" id="'+id+'"><div class="phd">'+pAva(name, party, photo, 64)+'<div class="pid"><div class="prole">'+roleTxt+'</div><h2>'+esc(name)+' <span class="ptag">'+partyTag(party)+'</span></h2>';
  if (metaBits.length) h += '<div class="pmeta">'+metaBits.map(esc).join(' · ')+'</div>';
  if (career && career.length) h += '<ul class="pcar">'+career.slice(0,3).map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>';
  if (extra) h += extra;
  h += '</div></div><div class="pduty"><b>맡는 일</b> '+duty+'</div>';
  return h;
}
/* 동네 한 장 (2026-12-05): 3명 요약 + 살림 행. 사람별 내용은 각 상세로, 전체 내용은 "모두 펼쳐 보기"로 그대로 */
function roJ(w){ w = String(w||''); var c = w.charCodeAt(w.length-1); if (c>=0xAC00 && c<=0xD7A3){ var jj = (c-0xAC00)%28; return w + ((jj===0||jj===8) ? '로' : '으로'); } return w+'(으)로'; }
/* 동네 한 장 대표 그림: 같은 유형 시·군·구의 재정자립도 분포 + 우리 구 */
function mysJaripCard(cd, b){
  if (!b || !b.report || b.report.jarip==null) return vzCard({title:'재정자립도', body:'<p class="vz-na">이 지역은 같은 유형과 견줄 재정자립도 자료가 없어요</p>'});
  var pt = b.report.peerType, vals = Object.keys(D.basic).map(function(c){ var r = D.basic[c].report; return r && r.peerType===pt && r.jarip!=null && !isNaN(r.jarip) ? +r.jarip : null; }).filter(function(v){ return v!=null; });
  var md = vzMedian(vals), sz = UI.vizSize('hist'), on = oldGuNote(cd);
  UI.note('jarip', '쓰는 돈 중 스스로 버는 비율', {how:['마름모가 '+esc(b.name)+', 굵은 선이 같은 유형('+esc(pt)+') '+vals.length+'곳의 중앙값 '+pct(md)+'이에요.'], basis:['쓰는 돈 중 스스로 버는 비율(재정자립도)이에요. 2025년 기준.'].concat(on ? [esc(on)+'이에요.'] : []), caution:['동이 아니라 '+esc(b.name)+' 전체 값이에요.']});
  return vzCard({title:'쓰는 돈 중 스스로 버는 비율', href:'#/gu/'+cd, big:esc(pct(b.report.jarip)), tag:esc(pt)+' 전체 값', info:'jarip', legend:[['dia',esc(b.name)],['bar','같은 '+esc(pt)+' '+vals.length+'곳 중앙값 '+pct(md)]], meta:'2025년'+(on?' · '+esc(on):''), body:vzHist(vals, {w:sz.w, h:sz.h, unit:'pct', bins:20, median:md, mine:b.report.jarip, unitN:'곳', label:'같은 유형('+pt+') '+vals.length+'곳의 재정자립도 분포, 중앙값 '+pct(md)+', '+b.name+' '+pct(b.report.jarip)}),
    table:vzTable('재정자립도 구간별 '+pt+' 수', ['구간','곳'], vzHistRows(vals, {unit:'pct', bins:20, unitN:'곳'}).filter(function(r){ return r[1]!=='0곳'; }))});
}
function drawMySum(L, cd, dong){
  if (!stillOn(/^#\/my\//)) return;
  var ds = L.index[cd];
  var special = cd.charAt(0)==='#', b = special ? null : D.basic[cd], sido = special ? cd.slice(1) : b.sido, place = nameOfCd(cd);
  var origDong = dong, badDong = dong && !ds.some(function(d){ return d.dongs.indexOf(dong)>=0; });
  if (badDong) dong = null;
  var pick = ds.length===1 ? ds[0] : (dong ? ds.filter(function(d){ return d.dongs.indexOf(dong)>=0; })[0] || null : null);
  document.title = place+(dong?' '+dong:'')+' · 정치인 도감';
  var curMy = myPlace(), sameCd = curMy && curMy.cd===cd;
  if (!curMy || (sameCd && pick && dong && curMy.dong!==dong && !curMy.dong)) setMy(cd, pick && dong ? dong : null, pick ? pick.sg : null);
  var isMine = myPlace() && myPlace().cd===cd && (!dong || myPlace().dong===dong || !pick);
  var heads = special ? [] : (L.heads[cd] || []);
  var gov = (D.govs||[]).filter(function(g){ return g.key===govKeyOf(sido); })[0];
  var rep = pick ? L.reps[pick.sg] : null;
  var full = place+(dong&&pick?' '+dong:''), short = dong&&pick ? dong : (b ? b.name : place);
  var nP = heads.length + (gov?1:0) + 1;
  var h = '<div class="crumb"><a href="#">홈</a> › <a href="#/my">우리 동네</a> › '+esc(place)+(dong&&pick?' › '+esc(dong):'')+'</div>';
  h += '<section class="pg" data-pg="dn"><header class="pg-hd">'+myMapLink()+'<h1 class="ui-h1" style="margin-bottom:2px">'+esc(short)+' 대표</h1>';
  h += '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><span class="ui-fine" style="margin:0">'+esc(full)+'</span><a class="ui-tbtn" href="#/my">동네 바꾸기</a></div>';
  if (badDong) h += '<p class="ui-fine">주소의 동은 '+esc(place)+'에 없어서 '+esc(place)+' 전체로 보여 드려요.</p>';
  h += incheonNote(b)+'</header>';
  const locationFigure = UI.factMedia({kind:dong&&pick?'area':'gu',id:cd.replace(/^#/,''),label:dong&&pick?(b?.name||place)+' 안의 '+dong:(b?.sido?b.sido+'에서 '+b.name+'의 위치':place+'의 위치'),size:'neighborhood',dong:dong||'',seat:pick?.sg||'',seatName:rep?.dn||'',area:b?.name||place});
  /* 사람은 행 3개로(약속 1번은 각 상세 첫 화면에) */
  var card = function(href, ph, nm, role, duty, extra, act){ var rec = extra && extra.indexOf('mysRep')>=0; return UI.row({href:href, ph:ph, t:nm, s:role, s2: rec ? extra : '맡는 일 · '+duty, attrs:act?' data-act="'+act+'"':''}); };
  h += '<div class="pg-list"><div class="ui-list rowset">';
  heads.forEach(function(x, i){ var p1 = x.pledges && x.pledges[0];
    h += card(headHref(cd, heads.length>1 ? i : null), UI.ph(x.photo||null, x.name, x.party), esc(x.name), UI.psq(x.party)+esc(x.title)+' · '+esc(x.party), '인허가, 주차·보도, 청소, 복지', '', 'open-head'); });
  if (special) h += '<p class="ui-fine">'+esc(josa(sido,'은','는'))+' 기초 지자체가 없어서 시·도지사가 생활 행정까지 함께 맡아요.</p>';
  if (gov){ var gp1 = (gov.pledges||[]).filter(function(p){ return p.top; })[0] || (gov.pledges||[])[0];
    h += card(govHref(gov.key), UI.ph(gov.photo, gov.name, gov.party), esc(gov.name), UI.psq(gov.party)+esc(gov.region)+' 시·도지사 · '+esc(gov.party), '지하철·버스, 큰 도로, 상하수도, 시·도 예산', '', 'open-gov'); }
  if (rep && !rep.vacant) h += card('#/의원/'+encodeURIComponent(rep.name), UI.ph(rep.ph?'local/'+rep.ph:null, rep.name, rep.party), esc(rep.name), UI.psq(rep.party)+'국회의원 · '+esc(rep.dn||rep.dist||'')+' · '+esc(rep.party), '법을 만들고 나라 예산을 심사해요', '<span id="mysRep">기록을 불러오는 중이에요</span>', 'open-member');
  else if (rep && rep.vacant) h += '<div class="ui-pcard"><span class="ui-pch">'+UI.ph(null,'?')+'<span class="ui-tx"><span class="ui-t">국회의원 지금 공석</span><span class="ui-s">'+esc(rep.dn||'')+'</span></span></span>'+(rep.why?'<span class="ui-pcl">'+esc(rep.why)+'</span>':'')+'</div>';
  else h += localRepGroup(ds, L.reps);
  h += '</div></div>';
  h += '<div class="pg-viz" id="mysViz">'+locationFigure+mysJaripCard(cd, b)+'</div>';
  if (!isMine && myPlace()) h += '<div class="ui-hint setmy"><span style="flex:1;font-size:15px">내 동네를 '+esc(roJ(full))+' 바꿀까요?</span><button class="ui-btn sm" type="button" id="setMy">바꾸기</button></div>';
  /* 살림 행 */
  h += '<aside class="pg-side">';
  if (b){
    var rp = b.report||{};
    var ctx = {cd:cd};   /* 지금 보는 지역을 넘겨요. 저장된 동네는 바꾸지 않아요 */
    h += '<h2 class="ui-h2">'+esc(b.name)+' 살림</h2><div class="ui-list rowset">';
    h += UI.row({href:navHref('budget', ctx, '#/예산/'+cd), t:esc(navLabel('budget','예산')), s:'2026년 본예산, 어디에 쓰나요', cls:'sm', attrs:' data-nav="budget"'});
    h += UI.row({href:navHref('council', ctx, '#/의회/'+cd), t:esc(navLabel('council','지방의회 경비')), s:'의회 경비와 의원 수', cls:'sm', attrs:' data-nav="council"'});
    var jsr = b.jaripSeries||{}, jys = Object.keys(jsr).sort(); h += UI.row({href:'#/gu/'+cd, t:'세금·재정 지표', attrs:' data-nav="localEconomy"', s:(rp.grade ? '등급 '+rp.grade+' · ' : '')+'재정자립도 '+pct(b.jarip25)+(oldGuNote(cd)?' ('+oldGuNote(cd)+')':''), v:vzSpark(jys.map(function(y){ return jsr[y].r2; }), {label:'재정자립도 '+jys.filter(function(y){ return jsr[y].r2!=null; }).map(function(y){ return y+'년 '+jsr[y].r2+'%'; }).join(', ')}), cls:'sm'});
    h += '</div><h2 class="ui-h2">가게·상권</h2><div class="ui-list rowset">';
    h += UI.row({href:navHref('shops', ctx, '#/spot/'+cd), t:esc(navLabel('shops','동네 가게')), s:'<span id="mysBiz">그 자리에 뭐가 있었는지</span>', cls:'sm', attrs:' data-nav="shops"'});
    h += UI.row({href:navHref('brands', ctx, '#/brand'), t:esc(navLabel('brands','브랜드')), s:'프랜차이즈 지역 분포', cls:'sm', attrs:' data-nav="brands"'});
    h += UI.row({href:navHref('economy', ctx, '#/경제'), t:esc(navLabel('economy','경제생활')), s:'업종별 개업·폐업 흐름', cls:'sm', attrs:' data-nav="economy"'});
    h += '</div>';
  } else if (gov) h += '<h2 class="ui-h2">'+esc(gov.region)+' 살림</h2><div class="ui-list rowset">'+UI.row({href:navHref('budget', {cd:gov.key}, '#/예산/'+encodeURIComponent(gov.key)), t:esc(navLabel('budget','예산')), s:'분야별 예산', cls:'sm'})+UI.row({href:navHref('council', {cd:gov.key}, '#/의회/'+encodeURIComponent(gov.key)), t:esc(navLabel('council','지방의회 경비')), s:'의회 경비와 의원 수', cls:'sm'})+UI.row({href:'#/sido/'+esc(gov.key), t:'세금·재정 지표', s:'재정자립도, 지방세', cls:'sm'})+'</div>';
  h += '<div class="ui-accs" style="margin-top:26px">';
  h += UI.acc('모두 펼쳐 보기', '지역 대표의 공약과 예산, 기록을 한 화면에 (인쇄용)', '<button class="ui-btn full" type="button" id="mysFull">한 화면에 모두 보기</button>');
  h += UI.src('<p class="ui-fine">행정동 경계 안쪽 점이 어느 지역구에 들어가는지로 동마다 국회의원을 정했어요. 시장·군수·구청장과 시·도지사의 나이·학력·경력은 선관위 당선인명부, 공약은 선관위 정책·공약마당과 각 시·도 공약 원문, 살림 숫자는 지방재정365·행정안전부 자료, 동네 가게는 인허가 개업·폐업 신고예요.</p><p class="ui-fine">출처: '+L.meta.sources.map(function(s2){ return '<a class="lk" href="'+esc(s2.u)+'" target="_blank" rel="noopener">'+esc(s2.t)+'</a> ('+esc(s2.s)+')'; }).join(' · ')+'</p>', '지역구 '+esc(L.meta.basis)+' 기준');
  h += '</div>';
  h += '<div style="margin-top:16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="ui-btn sm" type="button" id="myCopy">이 한 장 링크 복사</button><span id="myMsg" class="ui-fine" role="status"></span></div></aside><div class="pg-detail" data-empty="1"></div></section>';
  APP.innerHTML = h;
  var sm = document.getElementById('setMy'); if (sm) sm.addEventListener('click', function(){ setMy(cd, pick && dong ? dong : null, pick ? pick.sg : null); var c = sm.closest('.setmy'); if (c) c.remove(); UI.toast('내 동네를 '+roJ(full)+' 바꿨어요'); });
  var fb = document.getElementById('mysFull'); if (fb) fb.addEventListener('click', function(){ drawMy(L, cd, origDong, {full:true}); window.scrollTo(0,0); });
  bindLocalRepPicker(APP, L, cd, ds, badDong ? origDong : null);
  var cp = document.getElementById('myCopy');
  if (cp) cp.addEventListener('click', function(){ var url = 'https://dogam.weekbiz.com/r/'+(cd==='#세종'?'sejong':cd==='#제주'?'jeju':cd)+'/'; var ok = function(){ document.getElementById('myMsg').textContent = '링크를 복사했어요'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function(){ prompt('이 주소를 복사해 주세요', url); }); else prompt('이 주소를 복사해 주세요', url); });
  if (rep && !rep.vacant) loadMembers().then(function(M){ var m = M.list.filter(function(z){ return z.cd===rep.cd; })[0], el = document.getElementById('mysRep'); if (!el) return; el.innerHTML = m && m.tot ? '표결 참여 '+m.part+'% · 대표발의 '+m.pn+'건' : '대표발의 '+((m&&m.pn)||0)+'건'; var a = el.closest('a'); if (a && m) a.href = memHref(m); }).catch(function(){});
  if (b) loadNation().then(function(N){ var u = N.units[b.sido+'|'+b.name], f = u && u.cats['일반음식점'], t = document.getElementById('mysBiz'); if (!t || !f) return; var net = (+f.ob['2025']||0)-(+f.cb['2025']||0); t.textContent = '2025년 음식점 '+(net>=0?'+':'−')+Math.abs(net).toLocaleString()+'곳 (개업−폐업)'; }).catch(function(){});
}
/* 단체장 상세 첫 화면 (2026-12-05): 신원 + 약속 행 + 큰 숫자 + 접힌 묶음. 기존 내용은 DOM째 접힌 묶음으로 옮긴다(지우지 않음) */
function pledgeFieldNote(kind){
  UI.note('pledge', '선거 공약', {
    basis:['선관위 정책·공약마당과 각 시·도의 공약 원문에 실린 내용입니다.',
      kind==='gov'?'원문 분류와 공약 제목에 쓰인 낱말로 분야를 나눴어요.':'공약 제목에 쓰인 낱말로 분야를 나눴어요.'],
    caution:['한 공약이 여러 분야에 포함될 수 있어요. 공약을 지켰는지는 따로 집계하지 않습니다.']
  });
}
function pledgeFieldChart(P){
  const counts=new Map();
  for(const p of P.pl) for(const k of p.cats||[p.k||'기타']) counts.set(k,(counts.get(k)||0)+1);
  const fields=[...counts].sort((a,b)=>b[1]-a[1]);
  return vzCard({title:'분야별 선거 공약',big:P.pl.length+'건',info:'pledge',
    body:vzBarsH(fields.map(([k,v])=>({k,v})), {max:P.pl.length,suf:'건',label:'공약 '+P.pl.length+'건의 분야'}),
    meta:'한 공약이 여러 분야에 포함될 수 있어요.',
    table:vzTable('공약별 분야',['번호','공약','분야'],P.pl.map((p,i)=>[String(i+1),p.t,pledgeLabel(p)]))});
}
function pledgeLabel(p){
  return p.cats?.length ? p.cats.join(', ') : p.k||'기타';
}
function leaderPledgeHtml(P,kind,prefix){
  prefix=prefix||'ps'; var h='';
  pledgeFieldNote(kind);
  h += '<h2 class="ui-h2" style="margin-top:18px"><span>선거 공약'+(P.pl.length?' '+P.pl.length+'건':'')+UI.infoBtn('pledge','선거 공약')+'</span></h2>';
  if (P.pl.length){
    var LIM = 5;
    h += '<div class="ui-list rowset" data-density="inset" id="'+prefix+'Pl" data-person-pledges>'+P.pl.map(function(p, i){ return UI.row({btn:1,variant:'inset', cls:'sm'+(i>=LIM?' ps-more':''), attrs:' data-pl="'+i+'"'+(i>=LIM?' hidden':''), num:i+1, t:esc(p.k ? plTitleShort(p.t) : p.t), s:esc(pledgeLabel(p))}); }).join('')+'</div>';
    if (P.pl.length > LIM) h += '<button class="ui-tbtn" type="button" id="'+prefix+'PlMore" data-person-pledges-more>약속 '+(P.pl.length-LIM)+'건 더 보기</button>';
  } else h += '<p class="ui-fine">'+esc(P.none)+'</p>';
  return h;
}
function bindLeaderPledges(top,P){
  var pm = top.querySelector('[data-person-pledges-more]'); if (pm) pm.addEventListener('click', function(){ [].forEach.call(top.querySelectorAll('.ps-more'), function(r){ r.hidden = false; }); pm.remove(); });
  var pl = top.querySelector('[data-person-pledges]'); if (pl) pl.addEventListener('click', function(e){ var r = e.target.closest('[data-pl]'); if (!r) return; var p = P.pl[+r.dataset.pl]; UI.sheet({title:'약속 '+(+r.dataset.pl+1)+' / '+P.pl.length, body:'<p style="font-size:17px;line-height:1.55;margin:4px 0 12px">'+esc(p.t)+'</p><p class="ui-fine">분야 · '+esc(pledgeLabel(p))+'</p>'+(p.top?'<p class="ui-fine">1호 공약</p>':'')+'<p class="ui-fine">당선 때 한 약속이에요. 지켰는지는 여기서 판단하지 않아요.</p>'+(p.src?'<a class="ui-tbtn" href="'+esc(p.src)+'" target="_blank" rel="noopener">원문 보기 (새 창)</a>':'')}); });
}
function leaderBudgetLocal(cd,b,heads,withCouncil){
  var h='', x=heads[0]||{title:'단체장'};
      var rp = b.report||{}, w = b.wallet||{};
      h += '<section class="person psal" id="p-sal"><h3 class="psub" style="margin-top:0">'+(heads.length>1 ? esc(heads.map(function(z){ return z.name; }).join('·'))+' 두 단체장이 나눠 맡는 옛 '+esc(b.name)+' 살림 <small class="muted">2026-07-01 개편 전 자료</small>' : esc(josa(x.title,'이','가'))+' 맡은 우리 '+esc(b.name)+' 살림')+'</h3><div class="vzgrid">';
      h += vzBox('세금 성적표 <b style="color:'+(GRADE_FILL[rp.grade]||'var(--ink)')+'">'+(rp.grade?rp.grade+'등급':'자료 없음')+'</b>', '같은 '+esc(rp.peerType||'')+' '+(rp.peerN||'')+'곳과 견준 백분위 평균 '+(rp.score!=null?rp.score+'점':'')+'. 재정자립도·체납·세수 성장을 셌어요.', rp.score!=null ? vzGauge(rp.score, rp.grade)+'<div class="vzkv"><span>세수 성장(5년 평균) <b>'+(rp.growth!=null?(rp.growth>0?'+':'')+rp.growth.toFixed(1)+'%':'자료 없음')+'</b></span><span>체납 비율 <b>'+(rp.chRatio!=null?pct(rp.chRatio,2):'자료 없음')+'</b></span></div>' : '<p class="muted vzna">자료 없음</p>');
      var js = b.jaripSeries||{}; h += vzBox('재정자립도', '살림 중 스스로 버는 몫. 2016년부터 바뀐 기준으로 이었어요.', vzLine(Object.keys(js).sort().filter(function(y){ return js[y].r2!=null; }).map(function(y){ return [y, js[y].r2]; }), {unit:'pct', label:'재정자립도 추이'}));
      var tx = b.tax||{}; h += vzBox('지방세 수입', '해마다 걷은 지방세(결산)', vzBars(Object.keys(tx).sort().map(function(y){ return [y.slice(2)+'년', tx[y]]; }), {unit:'won', hiLast:true, label:'지방세 수입 추이'}));
      var ps = b.pcSeries||{}; h += vzBox('인구와 1인당 지방세', '주민 1명당 지방세는 전체 지방세를 인구로 나눈 값이라 내가 낸 세금과 달라요.', vzLine(Object.keys(ps).sort().map(function(y){ return [y, ps[y].pop]; }), {label:'인구 추이', color:'var(--ink2)'})+'<div class="vzkv">'+Object.keys(ps).sort().map(function(y){ return '<span>'+y+' <b>'+fmtManFromChun(ps[y].pc)+'</b></span>'; }).join('')+'</div>');
      var ch = b.chenap||{}; h += vzBox('지방세 체납액', '그해 말 기준 밀린 지방세', vzBars(Object.keys(ch).sort().map(function(y){ return [y+'년', ch[y]]; }), {unit:'won', color:'var(--neg)', hiLast:true, label:'체납액 추이'}));
      var bud = [];
      if (w.giwan && w.giwan.chief) bud.push(['단체장 업무추진비', w.giwan.chief, w.giwan.prev && w.giwan.prev.chief]);
      if (w.festa && w.festa.amt) bud.push(['행사·축제 경비', w.festa.amt, w.festa.prev22 && w.festa.prev22.amt]);
      if (w.trip && w.trip.amt) bud.push(['국외여비', w.trip.amt, w.trip.prev22 && w.trip.prev22.amt]);
      if (bud.length) h += vzBox('2026년 예산에 편성한 돈', '실제 지출이 아니라 편성 계획이에요. 위 막대가 2026년, 아래 옅은 막대가 이전 기록(업무추진비는 전년, 나머지는 2022년)이에요.', '<div class="vzcmp">'+bud.map(function(x2){ var mx = Math.max(x2[1], x2[2]||0)||1, d = x2[2] ? (x2[1]/x2[2]-1)*100 : null; return '<div class="vzcr"><span>'+esc(x2[0])+'</span><div class="vzcb2"><div class="vzcb"><i style="width:'+(x2[1]/mx*100).toFixed(1)+'%"></i></div>'+(x2[2]?'<div class="vzcb old"><i style="width:'+(x2[2]/mx*100).toFixed(1)+'%"></i></div>':'')+'</div><b class="tn">'+fmtWon(x2[1])+(d!=null?' <em class="'+(d>0?'neg':'pos')+'">'+(d>0?'+':'')+d.toFixed(0)+'%</em>':'')+'</b></div>'; }).join('')+'</div>');
      h += vzBox('동네 가게', '', '<div id="pvBiz"><div class="skel" style="height:120px"></div></div>', 2);
      h += '</div>'+fxSlot('budget', {cd:cd})+(withCouncil?fxSlot('council',{cd:cd}):'')+'<div class="pfoot rowset"><a class="rc" data-r="compact" href="#/gu/'+cd+'">세금 이야기 전체</a><a class="rc" data-r="compact" href="#/spot/'+cd+'">그 자리, 뭐가 있었지?</a><a class="chip sm" href="#/공약">다른 지역 공약과 견주기</a></div></section>';
  return h;
}
function leaderBudgetWide(gov,sido,full,withCouncil){
  var h='',lks=gov.lofinKeys||[gov.key],sk0=lks.includes(sido)?sido:lks[0];
    (full && lks.length>1 ? lks : [sk0]).forEach(function(skX, ix){ var sk0 = skX, s0 = D.sido[skX] || {}; if (ix) h += '</div>';
    h += '<h3 class="psub">시·도지사가 맡은 '+esc(gov.region)+' 살림'+(lks.length>1?' <small class="muted">('+esc(sk0)+' 기준, 통합 전 자료)</small>':'')+'</h3><div class="vzgrid">';
    var sj = s0.jarip||{}; h += vzBox('재정자립도', '살림 중 스스로 버는 몫', vzLine(Object.keys(sj).sort().filter(function(y){ return sj[y].r2!=null; }).map(function(y){ return [y, sj[y].r2]; }), {unit:'pct'}));
    var st = s0.tax||{}; h += vzBox('지방세 수입', '해마다 걷은 지방세(결산)', vzBars(Object.keys(st).sort().map(function(y){ return [y.slice(2)+'년', st[y]]; }), {unit:'won', hiLast:true}));
    if (s0.sources) h += vzBox('2026년 돈이 들어오는 곳', '세입 예산 구성', vzStack(s0.sources.map(function(x2, i2){ return {k:x2.nm, v:x2.amt, c:SRC_COLORS[i2%SRC_COLORS.length]}; }), {unit:'won'}), true);
    var sr = s0.rate||{}; if (Object.keys(sr).length) h += vzBox('지방세 징수율', '매긴 세금 중 실제로 걷은 비율', vzLine(Object.keys(sr).sort().map(function(y){ return [y, sr[y].rate]; }), {unit:'pct', color:'var(--pos)'}));
    var sw = s0.wallet||{}; var sb = [];
    if (sw.festa && sw.festa.amt) sb.push(['행사·축제 경비', [['2018', sw.festa.prev18&&sw.festa.prev18.amt], ['2022', sw.festa.prev22&&sw.festa.prev22.amt], ['2026', sw.festa.amt]]]);
    if (sw.trip && sw.trip.amt) sb.push(['국외여비', [['2022', sw.trip.prev22&&sw.trip.prev22.amt], ['2026', sw.trip.amt]]]);
    sb.forEach(function(x2){ h += vzBox(esc(x2[0]), '예산 편성액(실제 지출 아님)', vzBars(x2[1], {unit:'won', hiLast:true, color:'#B98A2E'})); });
    });
    h += '</div>'+fxSlot('budget', {sido:gov.key})+(withCouncil?fxSlot('council',{sido:gov.key}):'')+'<div class="pfoot rowset"><a class="rc" data-r="compact" href="#/sido/'+esc(gov.key)+'">시·도 살림 전체</a></div></section>';
  return h;
}
function personSources(L){var h='';
  h += '<section><details class="metric"><summary>자료와 기준</summary><div class="body">국회의원 지역구는 '+esc(L.meta.basis)+' 기준이에요. 행정동 경계 안쪽 점이 어느 지역구에 들어가는지로 동마다 국회의원을 정했어요. 시장·군수·구청장과 시·도지사의 나이·학력·경력은 선관위 당선인명부, 공약은 선관위 정책·공약마당과 각 시·도 공약 원문, 살림 숫자는 지방재정365·행정안전부 자료, 동네 가게는 인허가 개업·폐업 신고예요.<br><br>출처: '+L.meta.sources.map(function(s2){ return '<a class="lk" href="'+esc(s2.u)+'" target="_blank" rel="noopener">'+esc(s2.t)+'</a> ('+esc(s2.s)+')'; }).join(' · ')+'</div></details></section>';
return h;
}
function bindLeaderShops(root,b){
  if (b) loadNation().then(function(N){
    var box = root.querySelector('#pvBiz'); if (!box) return;
    var u = N.units[b.sido+'|'+b.name]; if (!u){ box.innerHTML = '<p class="muted">자료 없음</p>'; return; }
    var f = u.cats['일반음식점'] || {}, k = u.cats['카페·휴게음식점'] || {};
    var ys = Object.keys(f.ob||{}).sort().filter(function(y){ return y<='2025'; }).slice(-10);
    var o25 = (f.ob||{})['2025']||0, c25 = (f.cb||{})['2025']||0;
    var hh = '<div class="vzgrid in">';
    hh += '<div><div class="vzsub muted">음식점 문 연 곳과 닫은 곳 ('+ys[0]+'~'+ys[ys.length-1]+'년, 해마다)</div>'+vzPair(ys, ys.map(function(y){ return (f.ob||{})[y]||0; }), ys.map(function(y){ return (f.cb||{})[y]||0; }), {a:'개업', b:'폐업', note:'2025년 '+(o25-c25>=0?'+':'−')+Math.abs(o25-c25).toLocaleString()+'곳 · 지금 영업 '+(f.open||0).toLocaleString()+'곳'})+'</div>';
    if (u.surv && u.surv.s) hh += '<div><div class="vzsub muted">2019~2020년에 문 연 음식점·카페가 몇 년 뒤에도 남아 있나 ('+u.surv.n.toLocaleString()+'곳 추적)</div>'+vzLine(u.surv.s.map(function(v, i){ return [i+'년', v]; }), {unit:'pct', color:'var(--neg)', zero:false})+'</div>';
    var net = Object.keys(u.cats).map(function(c){ var x = u.cats[c]; return {c:c, n:((x.ob||{})['2025']||0)-((x.cb||{})['2025']||0), open:x.open||0}; }).filter(function(x){ return x.open>=10 && x.n!==0; }).sort(function(a,c){ return c.n-a.n; });
    var sel = net.slice(0,4).concat(net.slice(-4).filter(function(x){ return x.n<0 && net.slice(0,4).indexOf(x)<0; }));
    if (sel.length){ var mxn = Math.max.apply(null, sel.map(function(x){ return Math.abs(x.n); }))||1; hh += '<div class="vzw2"><div class="vzsub muted">2025년 업종별 늘고 줄어든 가게 (영업 중 10곳 이상 업종)</div><div class="vzdiv">'+sel.map(function(x){ return '<div class="vzdr"><span>'+esc(x.c)+'</span><div class="vzdb"><i class="'+(x.n>=0?'p':'n')+'" style="width:'+(Math.abs(x.n)/mxn*50).toFixed(1)+'%"></i></div><b class="tn '+(x.n>=0?'pos':'neg')+'">'+(x.n>0?'+':'−')+Math.abs(x.n).toLocaleString()+'</b></div>'; }).join('')+'</div></div>'; }
    hh += '</div><p class="fine">인허가 개업·폐업 신고로 센 숫자예요(기준 '+esc(N.asOf||'')+'). 매출이나 임대료를 뜻하지 않아요.</p>';
    box.innerHTML = hh;
  }).catch(function(){});

 }

function resolveLeaderContext(L,kind,key,idx){
  const P=leaderData(L,kind,key,idx);
  return P?{L,P,kind}:null;
}
async function mountLeaderSection(host,ctx,key,summary){
  const {L,P,kind}=ctx, gov=kind==='gov', cd=P.cd, b=D.basic[cd], sido=cd?.startsWith('#')?cd.slice(1):b?.sido;
  const prefix=host.parentElement.id+'-';
  if(key==='pledges'){
    host.innerHTML=leaderPledgeHtml(P,kind,prefix);
    bindLeaderPledges(host,P);
    if(P.pl.length){
      host.insertAdjacentHTML('beforeend',pledgeFieldChart(P));
      const links=[...new Set(P.pl.map(p=>p.src).filter(Boolean))];
      if(links.length)host.insertAdjacentHTML('beforeend','<div class="pfoot">'+links.map(u=>'<a class="rc" data-r="link" href="'+esc(u)+'" target="_blank" rel="noopener">공약 원문 ↗</a>').join('')+'</div>');
    }
  }
  if(key==='quotes'){
    host.innerHTML=hqSlot(P.hk,'full',prefix+'quotes');
    await fillHQ(host);
    if(!host.firstElementChild)host.innerHTML='<p class="ui-fine">언론 발언 기록이 없어요.</p>';
  }
  if(key==='budget'){
    if(gov){
      host.innerHTML='<section class="person psal">'+leaderBudgetWide(P.gov,sido,true,false);
      const B=await loadBudgetJ().catch(()=>null), R=B?.R[P.bkey];
      if(R && host.isConnected)host.insertAdjacentHTML('afterbegin',vzCard({title:esc(P.region)+' 연도별 본예산',tag:'취임 전 편성',info:'bud26',body:vzBars(B.years.map((y,i)=>[String(y),R.T[i]!=null?R.T[i]*1e6:null]),{unit:'won',hiLast:true})}));
    }else if(b){
      host.innerHTML=leaderBudgetLocal(cd,b,L.heads[cd]||[],false);bindLeaderShops(host,b);
    }else host.innerHTML='<p class="ui-fine">이 지역의 살림 자료가 없어요.</p>';
    fxFill(host);
  }
  if(key==='council'){
    host.innerHTML=fxSlot('council',gov?{sido:P.key}:{cd:cd})+'<p><a class="rc" data-r="link" href="#/의회/'+encodeURIComponent(gov?P.key:cd)+'">의회 살림 전체 보기</a></p>';
    fxFill(host);
  }
  if(key==='people'){
    host.innerHTML=personAreaBlock(L,kind,cd,sido,P.gov||(D.govs||[]).find(g=>g.key===govKeyOf(sido)),L.heads[cd]||[],L.index[cd]||[]);
    if(P.multi) (L.heads[cd]||[]).forEach(function(x,i){if(i!==P.idx)host.insertAdjacentHTML('beforeend',pMini(headHref(cd,i),UI.ph(x.photo,x.name,x.party),esc(x.title),x.name,x.party,esc(x.area)));});
  }
  if(key==='sources'){
    host.innerHTML=personSources(L);
    const detail=host.querySelector('details');if(detail)detail.open=true;
    const src=summary.querySelector('.pg-src .ui-accb');if(src)host.insertAdjacentHTML('beforeend',src.innerHTML);
  }
}

function personRestructure(L, kind, cd, heads, gov, sido){
  if (kind==='head' && heads.length!==1) return;
  var x = kind==='head' ? heads[0] : null, b = D.basic[cd];
  var oldId = kind==='head' ? 'p-head-0' : 'p-gov', old = document.getElementById(oldId); if (!old) return;
  var P = kind==='head'
    ? {name:x.name, party:x.party, photo:x.photo||null, role:localHeadTitle(x)+' · 민선 9기', duty:'인허가, 주차·보도, 청소, 복지 같은 '+(b?b.name:'')+' 살림을 맡아요', pl:(x.pledges||[]).map(function(p){ var k = plMain(p.t); return {t:p.t, k:k!=='기타'?k:'', cats:pledgeFields(p,false), src:x.psrc}; }), none: x.pstatus==='none' ? '무투표로 당선돼 선관위에 공약을 내지 않았어요.' : '아직 공약 자료를 모으지 못했어요.'}
    : {name:gov.name, party:gov.party, photo:gov.photo, role:governorTitle(gov)+' · 민선 9기', duty:'지하철·버스, 큰 도로, 상하수도 같은 '+gov.region+' 살림을 맡아요', pl:(gov.pledges||[]).slice().sort(function(a,c){ return (c.top?1:0)-(a.top?1:0); }).map(function(p){ return {t:p.text, k:PL_MAP[p.cat]||p.cat, cats:pledgeFields(p,true), src:p.src, top:p.top}; }), none:'공약 자료가 없어요.'};
  var pidHtml = (old.querySelector('.pid')||{}).innerHTML || '';
  var dutyHtml = (old.querySelector('.pduty')||{}).innerHTML || '';
  var h = '<section class="pg" data-pg="'+(kind==='head'?'hd':'gov')+'"><header class="pg-hd"><div class="ui-phd">'+UI.ph(P.photo, P.name, P.party, true)+'<div class="ui-tx"><h1 class="ui-q" style="margin:0">'+esc(P.name)+'</h1><span class="ui-s" style="white-space:normal">'+UI.psq(P.party)+esc(P.role)+' · '+esc(P.party)+'</span><button class="ui-tbtn" type="button" id="psProf" style="padding:4px 0;min-height:36px;align-self:flex-start">프로필</button></div></div>';
  h += '<p class="ui-sub" style="margin-top:8px">'+esc(P.duty)+'</p></header>';
  /* 대표 그림: 기초는 공약 한 건당 한 칸(제목으로 나눈 대표 주제), 광역은 연도별 본예산 */
  if (kind==='head') UI.note('plgrid', '공약에 담긴 주제', {how:['칸 하나가 공약 한 건이에요. 번호는 수록 순서예요.'], basis:['제목으로 나눈 대표 주제예요. 한 공약에 대표 주제 하나만 적어요.'], caution:['지켰는지는 여기서 판단하지 않아요.']});
  if (kind==='head') h += '<div class="pg-viz">'+(P.pl.length ? vzCard({title:'공약에 담긴 주제', big:P.pl.length+'건', body:'<ol class="vz-units" role="img" aria-label="'+esc('공약 '+P.pl.length+'건의 대표 주제: '+P.pl.map(function(p, i){ return (i+1)+' '+(p.k||'기타'); }).join(', '))+'">'+P.pl.map(function(p, i){ return '<li><b>'+(i+1)+'</b><span>'+esc(p.k||'기타')+'</span></li>'; }).join('')+'</ol>', tag:'이행 여부 아님', info:'plgrid', table:vzTable('공약 '+P.pl.length+'건의 대표 주제', ['번호','대표 주제','제목'], P.pl.map(function(p, i){ return [String(i+1), p.k||'기타', p.t]; }))}) : vzCard({title:'공약에 담긴 주제', body:'<p class="vz-na">'+esc(P.none)+'</p>'}))+'</div>';
  else h += '<div class="pg-viz" id="psViz" style="min-height:190px"></div>';
  h += '<div class="pg-list">';
  h += leaderPledgeHtml(P,kind);
  h += '</div><aside class="pg-side"><div class="ui-accs" id="psAcc" style="margin-top:14px"></div><div class="ui-cta-pad"></div></aside><div class="pg-detail" data-empty="1"></div>';
  var href2 = kind==='gov' ? '#/sido/'+encodeURIComponent(gov.key) : '#/예산/'+cd;
  h += '<div class="ui-cta"><button class="ui-btn sq" type="button" id="psShare" aria-label="링크 복사"><svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 12a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1"/><path d="M12 8a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1"/></svg></button><a class="ui-btn pri" href="'+href2+'">'+esc(kind==='gov' ? gov.region : (b?b.name:''))+' 살림 보기</a></div></section>';
  var top = document.createElement('div'); top.className = 'ui-person'; top.innerHTML = h;
  old.parentNode.insertBefore(top, old);
  if (kind==='gov') loadBudgetJ().then(function(B){ var el = document.getElementById('psViz'); if (!el) return; var R0 = B.R[gov.key]; if (!R0){ el.innerHTML = vzCard({title:esc(gov.region)+' 본예산', body:'<p class="vz-na">이 시·도의 예산 자료가 아직 없어요</p>'}); return; } var pts = B.years.map(function(y, i){ return [String(y).slice(2)+'년', R0.T[i]!=null ? R0.T[i]*1e6 : null]; }); var last = R0.T[B.years.length-1];
    UI.note('bud26', '본예산', {basis:['일반·특별회계 세출 총계(기금 제외), 해마다 처음 세운 본예산이에요.'].concat(R0.x ? ['광주+전남 합산 자료예요.'] : []), caution:[B.base+'년 본예산은 '+(B.base-1)+'년 말, 민선 9기 취임(2026-07-01) 전에 민선 8기 집행부가 짰어요. 연임한 단체장이 아니라면 지금 단체장이 늘리거나 줄인 예산이 아니에요.']});
    el.innerHTML = vzCard({title:esc(gov.region)+' 연도별 본예산', href:'#/예산/'+encodeURIComponent(gov.key), big:last ? esc(fmtWon(last*1e6)) : '', body:vzBars(pts, {unit:'won', hiLast:true, color:'var(--accent)', label:gov.region+' 본예산 '+B.years[0]+'~'+B.years[B.years.length-1]+'년'}), tag:'취임 전 편성', info:'bud26', meta:'본예산 · 기금 제외 · '+B.years[0]+'~'+B.years[B.years.length-1]+(R0.x?' · 광주+전남 합산':''), table:vzTable(gov.region+' 연도별 본예산', ['연도','본예산'], B.years.map(function(y, i){ return [y+'년', R0.T[i]!=null ? fmtWon(R0.T[i]*1e6) : '자료 없음']; }))}); }).catch(function(){});
  var acc = top.querySelector('#psAcc');
  var mk = function(t, s, nodes){ nodes = nodes.filter(Boolean); if (!nodes.length) return; var d = document.createElement('details'); d.className = 'ui-acc rc-acc'; d.innerHTML = '<summary class="rc" data-r="compact"><span class="ui-tx"><span class="ui-t">'+t+'</span>'+(s?'<span class="ui-s">'+s+'</span>':'')+'</span>'+UI.CHEV+'</summary><div class="ui-accb"></div>'; var bd = d.lastChild; nodes.forEach(function(n){ bd.appendChild(n); }); acc.appendChild(d); return d; };
  /* 살림 */
  var sayId = kind==='head' ? 'p-say-0' : 'p-say-g', say = document.getElementById(sayId);
  var salNodes = [];
  if (kind==='head'){ salNodes.push(document.getElementById('p-sal')); }
  else if (say){ var n = say.nextSibling; while (n){ var nx = n.nextSibling; salNodes.push(n); n = nx; } }
  var rp = b && b.report || {};
  var dSal = mk(kind==='head' ? esc(josa(x.title,'이','가'))+' 맡은 '+esc(b?b.name:'')+' 살림' : '시·도지사가 맡은 '+esc(gov.region)+' 살림', kind==='head' ? (rp.grade ? '세금 성적표 '+rp.grade+'등급 · 재정자립도 '+pct(b.jarip25) : '재정자립도·지방세·체납·가게')+(oldGuNote(cd)?' · '+oldGuNote(cd):'') : '재정자립도·지방세·세입·징수율', salNodes);
  if (dSal) dSal.dataset.sec = '살림';
  var dSay = mk('언론에 한 말', '최근 기사 속 발언', [say]); if (dSay) dSay.dataset.sec = '발언';
  var area = [].filter.call(APP.querySelectorAll('section.person.psal'), function(s2){ return s2.id!=='p-sal' && !top.contains(s2); })[0];
  var dAr = mk(kind==='head' ? '같은 지역의 다른 정치인' : '이 시·도의 다른 정치인', kind==='head' ? '시·도지사와 국회의원' : '시장·군수·구청장과 국회의원', [area]);
  if (dAr) dAr.dataset.sec = '정치인';
  var vz = old.querySelector('.vzgrid');
  mk('약속 분야 그림과 원문', '분야별 막대와 출처', [vz]);
  var met = APP.querySelector('details.metric'); if (met){ var sec = met.closest('section'); var dSrc = mk('자료와 기준', '출처 · 계산 기준', [met.querySelector('.body')]); if (dSrc) dSrc.dataset.sec = '기준'; if (sec) sec.remove(); }
  old.hidden = true;  /* 남은 것은 위 프로필 시트가 그대로 보여 줌 */
  top.querySelector('#psProf').addEventListener('click', function(){ UI.sheet({title:'프로필', body:'<div class="ui-prof">'+pidHtml+'</div>'+(dutyHtml?'<p class="ui-fine" style="margin-top:12px">'+dutyHtml+'</p>':'')}); });
  bindLeaderPledges(top,P);
  top.querySelector('#psShare').addEventListener('click', function(){ var url = location.href.split('?')[0].replace(/\/\?[^#]*/, '/'); var done = function(){ UI.toast('링크를 복사했어요'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.origin+location.pathname+location.hash).then(done, function(){ prompt('이 주소를 복사해 주세요', location.href); }); else prompt('이 주소를 복사해 주세요', location.href); });
}
function drawMy(L, cd, dong, opt){
  opt = opt || {}; var ONLY = opt.only || null;
  if (!ONLY && !opt.full && L.index[cd]) return drawMySum(L, cd, dong);
  if (!stillOn(ONLY ? /^#\/단체장\// : /^#\/my\//)) return;
  var ds = L.index[cd];
  if (!ds){ APP.innerHTML = '<div class="skel">해당 지역을 찾지 못했어요. <a class="lk" href="#/my">다시 고르기</a></div>'; return; }
  var special = cd.charAt(0)==='#', b = special ? null : D.basic[cd], sido = special ? cd.slice(1) : b.sido, place = nameOfCd(cd);
  var origDong = dong, badDong = dong && !ds.some(function(d){ return d.dongs.indexOf(dong)>=0; });
  if (badDong) dong = null;
  var pick = ds.length===1 ? ds[0] : (dong ? ds.filter(function(d){ return d.dongs.indexOf(dong)>=0; })[0] || null : null);
  document.title = place+(dong?' '+dong:'')+' · 정치인 도감';
  if (ONLY) pick = null;
  var curMy = myPlace(), sameCd = curMy && curMy.cd===cd;
  if (!ONLY && (!curMy || (sameCd && pick && dong && curMy.dong!==dong && !curMy.dong))) setMy(cd, pick && dong ? dong : null, pick ? pick.sg : null);
  var isMine = ONLY || (myPlace() && myPlace().cd===cd && (!dong || myPlace().dong===dong || !pick));
  var heads = special ? [] : (L.heads[cd] || []);
  var gov = (D.govs||[]).filter(function(g){ return g.key===govKeyOf(sido); })[0];
  var gp = gov && (L.govp||{})[gov.region] || {};
  var rep = pick ? L.reps[pick.sg] : null;
  var full = place+(dong&&pick?' '+dong:'');
  var h = '<div class="crumb"><a href="#">홈</a> › <a href="#/my">우리 동네</a> › '+esc(place)+(dong&&pick?' › '+esc(dong):'')+'</div>';
  if (!ONLY) h += myMapLink();
  var nPeople = heads.length + (gov?1:0) + 1;
  h += '<section class="pghd"><h1>'+esc(josa(full,'을','를'))+' 맡은 사람들</h1><p class="lead">이 동네 일은 '+nPeople+'명이 나눠 맡아요. 누가 무엇을 맡는지, 그 사람이 약속한 것과 맡은 살림, 지금까지의 기록을 그림으로 모았어요.</p></section>';
  if (badDong) h += '<div class="rule-card setmy"><span>주소의 동은 '+esc(place)+'에 없어서 '+esc(place)+' 전체로 보여 드려요.</span></div>';
  if (!isMine) h += '<div class="rule-card setmy"><span>지금 내 동네는 <b>'+esc(nameOfCd(myPlace().cd)+(myPlace().dong?' '+myPlace().dong:''))+'</b>'+josa(nameOfCd(myPlace().cd)+(myPlace().dong?' '+myPlace().dong:''),'이에요','예요').replace(/^.*?(이에요|예요)$/,'$1')+'.</span><button class="mxgo2" id="setMy">이곳을 내 동네로 정하기</button></div>';
  if (ONLY){ var whoNm = ONLY==='gov' ? (gov?gov.name:'') : heads.map(function(z){ return z.name; }).join('·'); h = '<div class="crumb"><a href="#">홈</a> › <a href="#/단체장">단체장</a> › '+esc(whoNm)+'</div>'; document.title = whoNm+' '+(ONLY==='gov'&&gov?governorTitle(gov):(heads[0]?localHeadTitle(heads[0]):''))+' · 정치인 도감'; }
  if (!ONLY) h += incheonNote(b);
  /* 사람 바로 가기 */
  var navItems = [];
  heads.forEach(function(x, i){ navItems.push(['p-head-'+i, pAva(x.name, x.party, x.photo||null, 28), x.name, x.title]); });
  if (gov) navItems.push(['p-gov', pAva(gov.name, gov.party, gov.photo, 28), gov.name, '시·도지사']);
  if (rep && !rep.vacant) navItems.push(['p-rep', pAva(rep.name, rep.party, rep.ph ? 'local/'+rep.ph : null, 28), rep.name, '국회의원']);
  else navItems.push(['p-rep', rep && rep.vacant ? '<span class="pava noimg" style="width:28px;height:35px;font-size:12px;background:var(--ink3)">?</span>' : '<span class="pstk">'+ds.slice(0,3).map(function(d){ var r2 = L.reps[d.sg]||{}; return pAva(r2.name, r2.party, r2.ph ? 'local/'+r2.ph : null, 24); }).join('')+'</span>', rep && rep.vacant ? '공석' : ds.length+'명 중 고르기', '국회의원']);
  if (!ONLY) h += '<nav class="pnav" aria-label="이 동네를 맡은 사람">'+navItems.map(function(x){ return '<a href="#'+x[0]+'" data-sec="'+x[0]+'">'+x[1]+'<span><b>'+esc(x[2])+'</b><em>'+esc(x[3])+'</em></span></a>'; }).join('')+'</nav>';

  /* 1. 시장·군수·구청장 */
  if (ONLY==='head' && opt.idx!=null && heads[opt.idx]){ heads = [heads[opt.idx]]; document.title = heads[0].name+' '+heads[0].title+' · 정치인 도감'; h = h.replace(/› [^<]*<\/div>$/, '› '+esc(heads[0].name)+'</div>'); }
  if (!ONLY || ONLY==='head') heads.forEach(function(x, i){
    var unit = b.name.slice(-1);
    h += pHead('p-head-'+i, esc(x.area)+' '+esc(x.title)+' · 민선 9기'+(x.note?' · '+esc(x.note):''), x.name, x.party, x.photo||null,
      [x.age?x.age+'세':'', x.sex||'', x.job||''].filter(Boolean), x.career, '인허가, 주차·보도, 청소, 복지 창구처럼 생활 행정과 '+(heads.length>1?'개편으로 나뉜 지역의 ':'우리 '+esc(unit)+' ')+'살림을 맡아요.', (x.edu ? '<div class="pedu">학력 · '+esc(x.edu)+'</div>' : '')+namuLink(x.namu));
    h += '<div class="vzgrid">';
    if (x.pledges && x.pledges.length){
      h += vzBox('선거 때 약속한 5가지', '당선 때 한 약속이에요. 지켰는지는 여기서 판단하지 않아요.', '<ol class="pplol">'+x.pledges.map(function(p){ var k = plMain(p.t); return '<li>'+esc(p.t)+(k!=='기타'?' <i class="pcat" style="--pc:'+PCOL7[k]+'">'+esc(k)+'</i>':'')+'</li>'; }).join('')+'</ol>'+pledgeCatStack(x.pledges.map(function(p){ return p.t; }))+(x.psrc?'<div class="vzsrc"><a class="lk" href="'+esc(x.psrc)+'" target="_blank" rel="noopener">선관위 정책·공약마당 원문↗</a></div>':''), 2);
    } else h += vzBox('선거 때 약속한 것', '', '<p class="muted">'+(x.pstatus==='none'?'무투표로 당선돼 선관위에 공약을 내지 않았어요.':'아직 공약 자료를 모으지 못했어요.')+'</p>', 2);
    h += '</div>'+hqSlot('h|'+x.name+'|'+x.area, ONLY ? 'full' : 'mini', 'p-say-'+i)+'</section>';
    if (i===heads.length-1 && b){
      h += leaderBudgetLocal(cd,b,heads,true);
    }
  });
  if (special && !ONLY) h += '<section class="person"><p class="muted">'+esc(josa(sido,'은','는'))+' 기초 지자체가 없어서 시·도지사가 생활 행정까지 함께 맡아요.</p></section>';

  /* 2. 시·도지사 */
  if (gov && (!ONLY || ONLY==='gov')){
    var lks = gov.lofinKeys || [gov.key], sk0 = lks.indexOf(sido)>=0 ? sido : lks[0], s0 = D.sido[sk0] || {};
    h += pHead('p-gov', esc(gov.region)+' 시·도지사 · 민선 9기'+(gov.note?' · '+esc(gov.note):''), gov.name, gov.party, gov.photo,
      [gp.age?gp.age+'세':'', gp.sex||'', gp.job||''].filter(Boolean), gp.career, '광역 교통·광역 개발, 시·도 예산 '+(s0.budget26?fmtWon(lks.reduce(function(a,k){ return a+((D.sido[k]||{}).budget26||{total:0}).total; },0)):'')+'을 맡아요.', (gp.edu ? '<div class="pedu">학력 · '+esc(gp.edu)+'</div>' : '') + namuLink((LOCAL && LOCAL.govNamu || {})[gov.name]) + (gov.vote ? '<div class="pvote"><span>당선 득표율 <b class="tn">'+gov.vote+'%</b></span><div class="vzbt"><i style="width:'+gov.vote+'%; background:var(--ink2)"></i><u style="left:50%" title="과반"></u></div><span class="muted">2026-06-03 · 눈금은 과반</span></div>' : ''));
    h += '<div class="vzgrid">';
    var gps = (gov.pledges||[]);
    h += vzBox('공약 '+gps.length+'건', '분야는 원문의 분류예요.', '<ol class="pplol">'+gps.slice().sort(function(a,c){ return (c.top?1:0)-(a.top?1:0); }).map(function(p){ var k = PL_MAP[p.cat]||p.cat; return '<li>'+(p.top&&!/^1호/.test(p.text)?'<span class="tag plt1">1호</span> ':'')+esc(p.text)+' <i class="pcat" style="--pc:'+(PCOL7[k]||'#999')+'">'+esc(k)+'</i>'+(p.src?' <a class="muted" href="'+esc(p.src)+'" target="_blank" rel="noopener" style="font-size:11.5px">출처↗</a>':'')+'</li>'; }).join('')+'</ol>'
      + (function(){ var c = {}; gps.forEach(function(p){ var k = PL_MAP[p.cat]||p.cat; c[k]=(c[k]||0)+1; }); return vzStack(Object.keys(c).map(function(k){ return {k:k, v:c[k], c:PCOL7[k]||'#999'}; }), {suf:'건'}); })(), 2);
    h += '</div>'+hqSlot('g|'+gov.key, ONLY ? 'full' : 'mini', 'p-say-g');
    h += leaderBudgetWide(gov,sido,ONLY==='gov',true);
  }

  /* 3. 국회의원 */
  if (ONLY) h += personAreaBlock(L, ONLY, cd, sido, gov, heads, ds);
  else {
  if (pick && rep && !rep.vacant){
    h += pHead('p-rep', esc(rep.dn||rep.dist)+' 국회의원 · 22대 · '+esc(rep.reele||''), rep.name, rep.party, rep.ph ? 'local/'+rep.ph : null, [rep.cmt||''].filter(Boolean), null, '법을 만들고 나라 예산(국비)을 심사해요. 지역구는 2024년 4월 선거 기준이에요.', '<div id="pvBio"></div>');
    h += '<div id="pvRep"><div class="skel" style="height:220px"></div></div></section>';
  } else {
    h += '<section class="person" id="p-rep"><h2 class="psub" style="margin-top:0">우리 국회의원은 누구일까요?</h2>';
    if (rep && rep.vacant) h += '<div class="rule-card fact-caution"><b>'+esc(rep.dn||'')+' 지역구는 지금 공석이에요.</b>'+(rep.why?'<p class="muted" style="margin:6px 0 0">'+esc(rep.why)+(rep.src?' <a class="lk" href="'+esc(rep.src)+'" target="_blank" rel="noopener">보도↗</a>':'')+'</p>':'')+'</div>';
    else {
      h += repChooser(cd, ds, L, badDong ? origDong : null);
    }
    h += '</section>';
  }

  }
  h += personSources(L);
  if (!ONLY) h += '<section><div style="display:flex; gap:10px; flex-wrap:wrap"><button class="footnote-btn" id="myCopy" style="border:1.5px solid var(--accent); padding:9px 16px; border-radius:4px; font-size:13.5px; font-weight:600">이 한 장 링크 복사</button><span id="myMsg" class="muted" style="align-self:center"></span></div></section>';
  APP.innerHTML = h;

  bindRepChooser(APP);
  fillHQ(APP);
  fxFill(APP);
  fxRestore();
  if (ONLY) try{ personRestructure(L, ONLY, cd, heads, gov, sido); }catch(e){ console.error('personRestructure', e); }
  var sm = document.getElementById('setMy'); if (sm) sm.addEventListener('click', function(){ setMy(cd, pick && dong ? dong : null, pick ? pick.sg : null); var c = sm.closest('.setmy'); if (c) c.innerHTML = '<span>내 동네를 <b>'+esc(full)+'</b>(으)로 바꿨어요.</span>'; });
  APP.querySelectorAll('.pnav a').forEach(function(a){ a.addEventListener('click', function(e){ e.preventDefault(); var t = document.getElementById(a.dataset.sec); if (t) t.scrollIntoView({behavior:'smooth', block:'start'}); }); });
  var cp = document.getElementById('myCopy');
  if (cp) cp.addEventListener('click', function(){ var url = 'https://dogam.weekbiz.com/r/'+(cd==='#세종'?'sejong':cd==='#제주'?'jeju':cd)+'/'; var ok = function(){ document.getElementById('myMsg').textContent = '링크를 복사했어요'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function(){ prompt('이 주소를 복사해 주세요', url); }); else prompt('이 주소를 복사해 주세요', url); });
  (function(){ var links = [].slice.call(APP.querySelectorAll('.pnav a')); if (!links.length || !window.IntersectionObserver) return; var io = new IntersectionObserver(function(es){ es.forEach(function(e2){ if (!e2.isIntersecting) return; var id = e2.target.id; links.forEach(function(a){ a.classList.toggle('on', a.dataset.sec===id || (id==='p-sal' && a.dataset.sec==='p-head-0')); }); }); }, {rootMargin:'-45% 0px -50% 0px'}); APP.querySelectorAll('.person[id]').forEach(function(sec){ io.observe(sec); }); })();
  try{ var jp = sessionStorage.getItem('dg_jump'); if (jp){ sessionStorage.removeItem('dg_jump'); setTimeout(function(){ var t = document.getElementById(jp); if (t) t.scrollIntoView({block:'start'}); }, 80); } }catch(e){}

  /* 동네 가게 (비동기) */
  if (b) bindLeaderShops(APP,b);

  /* 국회의원 기록 (비동기) */
  if (pick && rep && !rep.vacant) Promise.all([loadMembers(), loadMember(rep.cd).catch(function(){ return null; })]).then(function(a){
    var box = document.getElementById('pvRep'); if (!box) return;
    var M = a[0], X = a[1] || {}, m = M.list.filter(function(z){ return z.cd===rep.cd; })[0] || {}, S = M.meta.stats||{};
    var med = function(f){ var v = M.list.map(f).filter(function(x){ return x!=null && !isNaN(x); }).sort(function(p,q){ return p-q; }); return v.length ? v[Math.floor(v.length/2)] : null; };
    var mx = function(f){ return Math.max.apply(null, M.list.map(f).filter(function(x){ return x!=null && !isNaN(x); })); };
    var rk = function(f){ var me = f(m); if (me==null) return null; return M.list.filter(function(z){ var v = f(z); return v!=null && v>me; }).length+1; };
    var nWith = M.list.filter(function(z){ return z.tot; }).length;
    var bio = document.getElementById('pvBio'); if (bio){ var bt = []; if (m.by) bt.push((2026-(+m.by))+'세'); if (X.sex) bt.push(X.sex); bio.innerHTML = (bt.length?'<div class="pmeta">'+bt.map(esc).join(' · ')+'</div>':'')+((X.bio||[]).length?'<ul class="pcar">'+X.bio.slice(0,3).map(function(z){ return '<li>'+esc(String(z).replace(/^(\s|&bull;|•|·)+/,''))+'</li>'; }).join('')+'</ul>':''); }
    var nAs = M.list.filter(function(z){ return z.at!=null; }).length;
    var hh = '<div class="vzgrid"><div class="vz vzw vzr3"><h4>국회의원 299명 가운데 어디쯤일까</h4><div class="vzsub muted">막대는 이 의원, 세로 눈금은 기록이 있는 의원들의 중앙값이에요(표결은 '+nWith+'명, 재산은 '+nAs+'명 기준).</div>';
    hh += vzBullet({label:'표결 참여율', val:m.part, max:100, median:S.medPart, txt:m.tot?m.part+'%':'집계 전', rank:m.tot?rk(function(z){ return z.tot?z.part:null; }):null, n:nWith, note:m.tot?(m.tot-m.absent).toLocaleString()+' / '+m.tot.toLocaleString()+'건에 참여':''});
    hh += vzBullet({label:'대표발의', val:m.pn, max:mx(function(z){ return z.pn; }), median:med(function(z){ return z.pn; }), txt:(m.pn||0)+'건', rank:rk(function(z){ return z.pn; }), n:299, note:'가결·대안반영 '+(m.pp||0)+'건 · 성사율 '+(m.pr||0)+'%'});
    hh += m.cdn ? vzBullet({label:'당론 이탈률', val:m.cdef, max:Math.max(25, mx(function(z){ return z.cdn>=20?z.cdef:null; })), median:S.medCdef, txt:(m.cdef||0)+'%', color:'#B98A2E', note:'당내 비교가 가능한 쟁점 '+(m.cdn||0)+'건 중 '+(m.cdd||0)+'건을 같은 당 다수와 다르게'}) : vzBullet({label:'당론 이탈률', val:0, max:1, txt:'집계 전', note:'당내 비교가 가능한 쟁점 표결이 아직 없어요.'});
    hh += vzBullet({label:'회의 발언 구간', val:m.sp, max:mx(function(z){ return z.sp; }), median:med(function(z){ return z.sp; }), txt:(m.sp||0)+'건', rank:rk(function(z){ return z.sp; }), n:299});
    if (m.at==null) hh += vzBullet({label:'신고 재산', val:0, max:1, txt:'자료 없음', note:'장관 겸직 등으로 정부공직자윤리위원회가 따로 공개해요.'});
    if (m.at!=null) hh += vzBullet({label:'신고 재산', val:m.at, max:mx(function(z){ return z.at; }), median:med(function(z){ return z.at; }), txt:amanW(m.at), rank:rk(function(z){ return z.at; }), n:M.list.filter(function(z){ return z.at!=null; }).length, color:'var(--ink3)', note:'1년 새 '+((m.at-m.ap)>=0?'+':'−')+amanW(Math.abs(m.at-m.ap))});
    hh += '</div>';
    if (m.tot) hh += vzBox('본회의 표결 '+m.tot.toLocaleString()+'건에서', '22대 국회 기명표결 전체', vzStack([{k:'찬성', v:m.yes||0, c:'#1F7A4D'}, {k:'반대', v:m.no||0, c:'#B42318'}, {k:'기권', v:m.abs||0, c:'#B98A2E'}, {k:'불참', v:m.absent||0, c:'#C9C3BA'}], {suf:'건', label:'표결 구성'}));
    if (X.cvote) hh += vzBox('찬반이 갈린 쟁점 표결에서', '반대가 10표 이상 나온 표결', vzStack([{k:'찬성', v:X.cvote.y||0, c:'#1F7A4D'}, {k:'반대', v:X.cvote.n||0, c:'#B42318'}, {k:'기권', v:X.cvote.a||0, c:'#B98A2E'}, {k:'불참', v:X.cvote.x||0, c:'#C9C3BA'}], {suf:'건'}));
    if (X.propRes){ var PR = {'가결':'#1F7A4D','대안반영':'#3E63DD','수정가결':'#0E9384','계류':'#C9C3BA','폐기':'#B42318','철회':'#8A8580','부결':'#D1495B'}; hh += vzBox('대표발의 '+(m.pn||0)+'건은 지금', '처리 결과별', vzStack(Object.keys(X.propRes).map(function(k){ return {k:k, v:X.propRes[k], c:PR[k]||'#999'}; }), {suf:'건'})); }
    if (X.assetCats && X.assetCats.length){ var AC = ['#A8763E','#3F6A9E','#0F9D6B','#8B5CF6','#8A8580','#14B8A6'], debt = X.assetCats.filter(function(z){ return /채무/.test(z.k); }).reduce(function(a2,z){ return a2+(+z.v||0); }, 0)*1000; hh += vzBox('재산은 무엇으로', '국회공보 정기 재산변동 공개 · 비율은 채무를 빼기 전 자산 합계 기준', vzStack(X.assetCats.filter(function(z){ return !/채무/.test(z.k) && z.v>0; }).map(function(x2, i2){ return {k:x2.k, v:x2.v*1000, c:AC[i2%AC.length]}; }), {unit:'won', pct:true})+(debt?'<div class="vzkv"><span>채무 <b class="neg">−'+fmtWon(debt)+'</b></span><span>순재산 <b>'+amanW(m.at)+'</b></span></div>':'')); }
    if (rep.bills && rep.bills.length) hh += vzBox('최근 대표발의', '', '<ul class="plist">'+rep.bills.map(function(x2){ return '<li><a class="lk" href="'+esc(x2.link)+'" target="_blank" rel="noopener">'+esc(x2.name)+'</a> <span class="muted tn">'+esc(x2.dt)+'</span></li>'; }).join('')+'</ul>');
    if (rep.cv && rep.cv.length) hh += vzBox('최근 쟁점 표결에서의 선택', '', '<ul class="plist">'+rep.cv.map(function(x2){ return '<li><b class="'+(x2.r==='찬성'?'pos':x2.r==='반대'?'neg':'muted')+'">'+esc(x2.r)+'</b> '+esc(x2.name)+' <span class="muted tn">'+esc(x2.dt)+' · 찬 '+x2.y+' 반 '+x2.n+'</span></li>'; }).join('')+'</ul>');
    hh += '</div>'+fxSlot('report', {mcd:rep.cd})+'<div class="pfoot rowset"><a class="rc" data-r="compact" href="#/성적표/'+esc(rep.cd)+'">'+esc(rep.name)+' 의원 의정 활동표</a><a class="rc" data-r="compact" href="'+memHref(m.cd?m:{name:rep.name, cd:rep.cd})+'">'+esc(rep.name)+' 의원 상세 기록</a><a class="chip sm" href="#/매칭">내 표결과 비교 찾기</a></div>';
    box.innerHTML = hh; fxFill(box);
  }).catch(function(){ var box = document.getElementById('pvRep'); if (box) box.innerHTML = '<p class="muted">의원 기록을 불러오지 못했어요.</p>'; });
}

/* ---------- 국회의원이 여럿인 시·군·구: 크게 보여 주고, 동으로 고르게 ---------- */
var RP_NW = null, RP_PMAX = 200;
function rpStats(){ return loadMembers().then(function(M){ RP_NW = M.list.filter(function(z){ return z.tot; }).length; RP_PMAX = Math.max.apply(null, M.list.map(function(z){ return z.pn||0; })) || 200; }).catch(function(){}); }
function repChooser(cd, ds, L, dongBad){
  var S = L.meta.stats || {};
  var h = '<div class="rch"><div class="rchhd"><b>'+esc(nameOfCd(cd))+'에는 국회의원이 '+ds.length+'명 있어요.</b> 사는 동이 어느 지역구인지에 따라 우리 국회의원이 달라져요. 아래에서 내 동을 눌러 주세요.'+(dongBad?' <span class="muted">(주소의 "'+esc(dongBad)+'"은 이 지역 동 목록에 없어요.)</span>':'')+'</div>';
  h += '<div class="rchq searchbox"><span class="ico"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5 18 18"/></svg></span><input class="rchin" placeholder="동 이름으로 찾기 (예: '+esc((ds[0].dongs[0]||'').replace(/\d.*$/,''))+')" autocomplete="off" aria-label="동 이름으로 찾기"></div>';
  h += '<p class="rchmsg muted" aria-live="polite"></p><div class="rchgrid">';
  ds.forEach(function(d){
    var r = L.reps[d.sg] || {};
    h += '<div class="rchc" style="--pc:var(--ink3)">'; var st0 = '';
    if (r.vacant){ h += '<div class="rchp"><span class="pava noimg" style="width:72px;height:90px;background:var(--ink3)">?</span><div><div class="prole">'+esc(r.dn||'')+'</div><h3>지금 공석</h3><div class="muted" style="font-size:13px">'+esc(r.why||'국회의원 자리가 비어 있어요.')+'</div></div></div>'; }
    else {
      h += '<div class="rchp">'+pAva(r.name, r.party, r.ph ? 'local/'+r.ph : null, 72)+'<div><div class="prole">'+esc(r.dn||r.dist)+' 국회의원</div><h3>'+esc(r.name)+' <span class="ptag">'+partyTag(r.party)+'</span></h3><div class="muted" style="font-size:13px">'+esc(r.reele||'')+(r.cmt?' · '+esc(r.cmt.split(',')[0]):'')+'</div></div></div>';
      st0 = vzBullet({label:'표결 참여율', val:r.part, max:100, median:S.medPart, txt:r.part!=null?r.part+'%':'집계 전', n:RP_NW, note:'눈금은 중앙값 '+S.medPart+'%'+(RP_NW?' · 표결 기록이 있는 '+RP_NW+'명 기준':'')});
      st0 += vzBullet({label:'대표발의', val:r.prop, max:RP_PMAX, median:S.medProp, txt:(r.prop||0)+'건', n:S.n||299, note:'눈금은 중앙값 '+S.medProp+'건 · 막대 끝은 최다 '+RP_PMAX+'건'});
    }
    if (d.with && d.with.length) h += '<div class="fine" style="margin:4px 0 0">'+d.with.map(nameOfCd).map(esc).join(', ')+'와 함께 뽑는 지역구예요.</div>';
    h += '<div class="rchd"><div class="rchdl">이 지역구의 동 '+d.dongs.length+'곳</div><div class="rchdc">'+d.dongs.map(function(n2){ return '<a class="rchdong rc" data-r="link" href="'+myHref(cd, n2)+'" data-dong="'+esc(n2)+'">'+esc(n2)+'</a>'; }).join('')+'</div></div>'+st0;
    h += '</div>';
  });
  return h+'</div></div>';
}
function bindRepChooser(root){
  root.querySelectorAll('.rch').forEach(function(box){
    var q = box.querySelector('.rchin'); if (!q) return;
    q.addEventListener('input', function(){
      var v = q.value.trim(), hit = 0;
      box.querySelectorAll('.rchdong').forEach(function(a){ var on = !!v && a.dataset.dong.indexOf(v)>=0; a.classList.toggle('hit', on); a.classList.toggle('dim', !!v && !on); if (on) hit++; });
      box.querySelectorAll('.rchc').forEach(function(c){ var n = c.querySelectorAll('.rchdong.hit').length; c.classList.toggle('hit', !!v && n>0); c.classList.toggle('dim', !!v && n===0); });
      var msg = box.querySelector('.rchmsg'); if (msg) msg.textContent = !v ? '' : hit===0 ? '"'+v+'"에 맞는 동이 없어요. 동 이름 앞부분만 넣어 보세요(예: 반포, 우1).' : hit===1 ? '맞는 동이 하나예요. Enter를 누르면 바로 가요.' : '맞는 동이 '+hit+'곳이에요. 내 동을 눌러 주세요.';
    });
    q.addEventListener('keydown', function(e){ if (e.key!=='Enter') return; var v = q.value.trim(), hits = [].slice.call(box.querySelectorAll('.rchdong.hit')), ex = hits.filter(function(a){ return a.dataset.dong===v; })[0]; var a = ex || (hits.length===1 ? hits[0] : null); if (a){ e.preventDefault(); location.hash = a.getAttribute('href'); } });
  });
}

/* ---------- 우리 동네 고르기: 시·도 → 시·군·구 → (국회의원이 여럿이면) 동 ---------- */
var RP_SIDO = ['서울','경기','인천','부산','대구','광주','대전','울산','세종','강원','충북','충남','전북','전남','경북','경남','제주'];
var RP_TILE = {'인천':[0,0],'서울':[1,0],'경기':[2,0],'강원':[3,0],'충남':[0,1],'세종':[1,1],'충북':[2,1],'경북':[3,1],'전북':[0,2],'대전':[1,2],'대구':[2,2],'울산':[3,2],'광주':[0,3],'전남':[1,3],'경남':[2,3],'부산':[3,3],'제주':[0,4]};
function regionPicker(elId, opt){
  opt = opt || {};
  var el = document.getElementById(elId); if (!el) return;
  Promise.all([loadLocal(), rpStats()]).then(function(a){ var L = a[0];
    if (!el.isConnected) return;
    var st = {sido:opt.sido||null, cd:opt.cd||null};
    /* 단계는 주소(#/my?sido=…&cd=…)에 남겨 브라우저 뒤로 가기로 앞 단계에 돌아가게 한다 */
    var go = function(sd, c){ location.hash = '#/my' + (sd ? '?sido='+encodeURIComponent(sd)+(c?'&cd='+encodeURIComponent(c):'') : ''); };
    var bySido = {}; Object.keys(D.basic).forEach(function(cd){ var b = D.basic[cd]; if (L.index[cd]) (bySido[b.sido] = bySido[b.sido] || []).push(cd); });
    function steps(n){ return '<ol class="rpst">'+['시·도','시·군·구','동'].map(function(t, i){ var inner = '<b>'+(i+1)+'</b>'+t; return '<li class="'+(i<n?'done':i===n?'cur':'')+'">'+(i<n ? '<button type="button" data-step="'+i+'" aria-label="'+t+' 다시 고르기">'+inner+'</button>' : inner)+'</li>'; }).join('')+'</ol>'; }
    function head(n){ var T = ['어느 시·도에 사세요?','어느 시·군·구에 사세요?','어느 동에 사세요?']; return '<div class="rphd"><div><h2 tabindex="-1" class="ui-h1" style="margin:8px 0 4px">'+(n===0 && opt.title ? opt.title : T[n])+' <small class="muted" style="font-size:13px;font-weight:500">'+(n+1)+'/3</small></h2></div>'+steps(n)+'</div>'; }
    function draw(){
      var h = '';
      if (!st.sido){
        h += head(0)+'<div class="pg-viz">'+vzTiles(RP_SIDO.map(function(s){ var p = RP_TILE[s] || [0,5]; return {key:s, name:s, col:p[0], row:p[1], aria:s}; }), {label:'시·도 고르기, 지도처럼 놓은 칸'})+'<p class="vz-note">칸은 실제 지도와 비슷한 자리에 놓았어요. 면적이나 인구를 뜻하지 않아요.</p></div>';
      } else if (!st.cd){
        var list = (bySido[st.sido]||[]).slice().sort(function(a,b){ return D.basic[a].name.localeCompare(D.basic[b].name,'ko'); });
        h += head(1)+'<div class="rpbar"><button class="rpback rc" data-r="link" data-back="sido">시·도 다시 고르기</button><b>'+esc(SIDO_FULL[st.sido]||st.sido)+'</b></div><div class="rpleg muted"><span>색 점은 세금 성적표 등급</span>'+['A','B','C','D'].map(function(g){ return '<span><i style="background:'+GRADE_FILL[g]+'"></i>'+g+'</span>'; }).join('')+'</div><div class="rpgrid g5 rowset" data-density="inset">'+list.map(function(cd){ var b = D.basic[cd], g = b.report && b.report.grade, nr = (L.index[cd]||[]).length, hd = (L.heads[cd]||[]); var reps = (L.index[cd]||[]).map(function(d){ return L.reps[d.sg]||{}; }), vac = reps.filter(function(r){ return r.vacant; }).length; var now = hd.map(function(x){ return x.area==='서구' && x.note ? '서해구' : x.area; }).filter(function(x){ return x && x!==b.name; }); return '<button class="rpb rc" data-r="inset" data-cd="'+cd+'" aria-label="'+esc(b.name)+'" aria-describedby="rpd-'+cd+'"><b>'+esc(b.name)+'</b><span class="muted" id="rpd-'+cd+'">'+(now.length ? '지금 '+esc(now.join('·'))+' · ' : '')+(vac===nr ? '국회의원 지금 공석' : '국회의원 '+nr+'명'+(vac?' (1곳 공석)':''))+'</span>'+(g?'<i class="rpg" style="background:'+GRADE_FILL[g]+'" title="세금 성적표 '+g+'등급"></i>':'')+'</button>'; }).join('')+'</div>';
      } else {
        h += head(2)+'<div class="rpbar"><button class="rpback rc" data-r="link" data-back="cd">시·군·구 다시 고르기</button><b>'+esc(nameOfCd(st.cd))+'</b></div>'+repChooser(st.cd, L.index[st.cd], L);
      }
      el.innerHTML = '<div class="rpick">'+h+'</div>';
      el.querySelectorAll('[data-sido],[data-tile]').forEach(function(b){ b.addEventListener('click', function(){ var s2 = b.dataset.sido || b.dataset.tile; if (s2==='세종'||s2==='제주'){ location.hash = myHref('#'+s2); return; } go(s2); }); });
      el.querySelectorAll('[data-cd]').forEach(function(b){ b.addEventListener('click', function(){ var cd = b.dataset.cd; if ((L.index[cd]||[]).length<=1){ location.hash = myHref(cd); return; } go(st.sido, cd); }); });
      el.querySelectorAll('[data-back]').forEach(function(b){ b.addEventListener('click', function(){ if (b.dataset.back==='sido') go(null); else go(st.sido); }); });
      el.querySelectorAll('[data-step]').forEach(function(b){ b.addEventListener('click', function(){ if (b.dataset.step==='0') go(null); else go(st.sido); }); });
      if (opt.focus){ var h2 = el.querySelector('.rphd h2'); if (h2) h2.focus({preventScroll:true}); var top = el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--navH'))||105) - 12; if (st.sido) scrollTo({top:Math.max(0, top)}); }
      bindRepChooser(el);
    }
    draw();
  }).catch(function(){});
}
function dongSearchBox(id, sgid, ph){ return '<div class="searchbox" style="margin-top:14px"><span class="ico"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5 18 18"/></svg></span><input id="'+id+'" placeholder="'+(ph||'동 이름으로 찾기 (예: 옥수동)')+'" autocomplete="off" aria-label="동 이름으로 찾기" style="font-size:17px"><div class="sugg" id="'+sgid+'" hidden></div></div>'; }
function bindDongSearch(id, sgid){
  var q = document.getElementById(id), sg = document.getElementById(sgid); if (!q) return; var items = [];
  localSearchItems(function(more){ items = more.filter(function(it){ return !it.person; }); if (q.value.trim()) q.dispatchEvent(new Event('input')); });
  var t0; q.addEventListener('input', function(){ clearTimeout(t0); t0 = setTimeout(function(){ var v = q.value.trim().replace(/\s+/g,' '); if (!v){ sg.hidden = true; return; } var hit = items.filter(function(it){ return (it.k||it.t).indexOf(v) >= 0; }).sort(function(a,b){ return a.t.length-b.t.length; }).slice(0, 6); sg.innerHTML = hit.map(function(it){ return '<a href="'+it.href+'"><span>'+esc(it.t)+'</span><span class="muted">'+esc(it.s)+'</span></a>'; }).join('') || '<a><span class="muted">찾는 동이 없어요. 동 이름을 줄여서 넣어 보세요 (예: 행당)</span></a>'; sg.hidden = false; }, 150); });
  q.addEventListener('keydown', function(e){ if (e.key!=='Enter') return; var a = sg.querySelector('a[href]'); if (a){ e.preventDefault(); sg.hidden = true; location.hash = a.getAttribute('href'); } });
  document.addEventListener('click', function(e){ if (!sg.contains(e.target) && e.target!==q) sg.hidden = true; });
}
function renderPickPage(q){
  document.title = '우리 동네 고르기 · 정치인 도감';
  var ps = new URLSearchParams(q||''), sd = ps.get('sido'), c = ps.get('cd');
  if (sd && RP_SIDO.indexOf(sd)<0) sd = null; if (c && !(D.basic[c] && D.basic[c].sido===sd)) c = null;
  APP.innerHTML = '<div class="crumb"><a href="#">홈</a> › 우리 동네 고르기</div><section class="pg" data-pg="pick"><header class="pg-hd">'+myMapLink()+dongSearchBox('pkq','pksg')+'</header><div class="pg-list" id="pickBox" style="margin-top:4px"></div><aside class="pg-side" id="uiMoreSlot"></aside><div class="pg-detail" data-empty="1"></div></section>';
  bindDongSearch('pkq','pksg');
  regionPicker('pickBox', {sido:sd, cd:c, focus:!!sd});
}

/* =====================================================================
   정치인 먼저 (2026-12-03 개편): 사람이 기본, 지역은 그 사람의 속성
   ===================================================================== */
function pMini(href, ava, role, name, party, sub){ return UI.row({href:href,variant:'compact',cls:'pmini',ph:ava,t:esc(name),s:role+(party?' · '+esc(party):''),s2:sub}); }
function headHref(cd, i){ return '#/단체장/'+encodeURIComponent(cd)+(i?'/'+i:''); }
function headUniq(L){ var seen = {}, out = []; Object.keys(L.heads).forEach(function(cd){ (L.heads[cd]||[]).forEach(function(x, i){ var k = x.name+'|'+x.area; if (seen[k]) return; seen[k] = 1; out.push({cd:cd, i:i, x:x, sido:(D.basic[cd]||{}).sido}); }); }); return out; }
function govHref(key){ return '#/단체장/시도/'+encodeURIComponent(key); }
function renderPerson(kind, key, idx, full, sec){
  /* 기존 주소는 요약 한 장, …/전체[/{구역}]는 전체 기록(지금 사람 화면 전체 + 구역 탭) */
  if (full){ APP.innerHTML = '<div class="skel">기록을 불러오는 중이에요…</div>'; return renderLeaderFull(kind, key, idx, sec||null).catch(function(){ APP.innerHTML = '<div class="skel">기록을 불러오지 못했어요.</div>'; }); }
  APP.innerHTML = '<div class="skel" style="height:420px"></div>';
  loadLocal().then(function(L){
    if (kind==='head' && (!L.heads[key] || !L.heads[key].length) && key.charAt(0)==='#'){ location.replace('#/단체장/시도/'+encodeURIComponent(key.slice(1))); return; }
    return renderLeaderSummary(kind, key, idx, APP);
  }).catch(function(){ APP.innerHTML = '<div class="skel">기록을 불러오지 못했어요.</div>'; });
}
/* 같은 지역의 정치인 + 맡은 지역 (사람 화면 끝) */
function personAreaBlock(L, kind, cd, sido, gov, heads, ds){
  var nHeadsHere = kind==='gov' ? headUniq(L).filter(function(z){ return govKeyOf(z.sido)===gov.key; }).length : 1;
  var h = '<section class="person psal"><h3 class="psub" style="margin-top:0">'+(kind==='gov' ? (nHeadsHere ? '이 시·도의 시장·군수·구청장 '+nHeadsHere+'명' : '이 시·도의 다른 정치인') : '같은 지역의 다른 정치인')+'</h3><div class="pminis">';
  if (kind==='head'){
    if (gov) h += pMini(govHref(gov.key), pAva(gov.name, gov.party, gov.photo, 40), '시·도지사', gov.name, gov.party, esc(gov.region));
    (ds||[]).forEach(function(d){ var r = L.reps[d.sg]||{}; h += r.vacant ? pMini(myHref(cd), '<span class="pava noimg" style="width:40px;height:50px;background:var(--ink3)">?</span>', '국회의원', '지금 공석', '', esc(r.dn||'')) : pMini(memHref({name:r.name, cd:r.cd}), pAva(r.name, r.party, r.ph?'local/'+r.ph:null, 40), '국회의원', r.name, r.party, esc(r.dn||'')+' · 동 '+d.dongs.length+'곳'); });
  } else {
    headUniq(L).filter(function(z){ return govKeyOf(z.sido)===gov.key; }).sort(function(a,c){ return a.x.area.localeCompare(c.x.area,'ko'); }).forEach(function(z){ h += pMini(headHref(z.cd, z.i), pAva(z.x.name, z.x.party, z.x.photo||null, 40), esc(z.x.title), z.x.name, z.x.party, esc(z.x.area)); });
  }
  h += '</div>';
  h = h.replace('<div class="pminis"></div>', '').replace(/<h3 class="psub" style="margin-top:0">이 시·도의 다른 정치인<\/h3>$/, '');
  if (kind==='gov'){
    var sgs = {}, regs = []; Object.keys(L.index).forEach(function(c){ var sd = c.charAt(0)==='#' ? c.slice(1) : (D.basic[c]||{}).sido; if (govKeyOf(sd)!==gov.key) return; L.index[c].forEach(function(d){ if (sgs[d.sg]) return; sgs[d.sg] = 1; var r = L.reps[d.sg]; if (r) regs.push(r); }); });
    regs.sort(function(a,c){ return (a.dn||'').localeCompare(c.dn||'','ko'); });
    if (regs.length) h += '<h3 class="psub">이 시·도의 지역구 국회의원 '+regs.length+'명</h3><div class="faces">'+regs.map(function(r){ return r.vacant ? '<a class="face" href="#/지역구" title="'+esc(r.dn||'')+' 공석" style="--pc:var(--ink3)"><span class="noimg">?</span><span class="fn">공석</span></a>' : '<a class="face" href="'+memHref({name:r.name, cd:r.cd})+'" title="'+esc(r.name+' · '+r.party+' · '+(r.dn||''))+'" style="--pc:var(--ink3)">'+(r.ph?'<img src="local/'+esc(r.ph)+'" alt="" loading="lazy" width="52" height="65">':'<span class="noimg">'+esc(r.name.charAt(0))+'</span>')+'<span class="fn">'+esc(r.name)+'</span></a>'; }).join('')+'</div>';
  }
  h += '<div class="pfoot rowset">'+(kind==='head' ? '<a class="rc" data-r="compact" href="'+myHref(cd)+'">'+esc(nameOfCd(cd))+' 동네 한 장</a>' : '<a class="rc" data-r="compact" href="#/my?sido='+encodeURIComponent(sido)+'">'+esc(gov.region)+'에서 내 동네 고르기</a>')+'<a class="chip sm" href="#/단체장">단체장 모두 보기</a></div></section>';
  return h;
}
/* 단체장 목록 (#/단체장) */
var HL = {sido:'', party:'', q:'', more:0};
function governorTitle(g){
  return g.region+(/도$/.test(g.region)?'지사':'장');
}
function localHeadTitle(h){
  return h.area.replace(/[시군구]$/,'')+h.title;
}
function pledgeFields(p,gov){
  const labels = gov ? [PL_MAP[p.cat]||p.cat,...plCats(p.text).filter(k=>k!=='기타')] : plCats(p.t);
  return [...new Set(labels.map(k=>Object.hasOwn(PCOL7,k)?k:'기타'))];
}
function leaderRows(govs, heads){
  function entry(x, head){
    const gov = !head;
    const regions = gov ? [...new Set([x.key,...(x.lofinKeys||[])])] : [...new Set([head.sido,govKeyOf(head.sido)])];
    const job = gov ? governorTitle(x) : head.sido+' '+localHeadTitle(x);
    const aliases = gov ? regions.map(r=>r+(/도$/.test(x.region)?'도지사':'시장')) : [head.sido+x.area,x.title];
    const search = [x.name,job,...aliases,x.party,x.gone?.acting||''].join(' ').normalize('NFC').replace(/[\s·_-]+/g,'');
    const fields = new Map();
    for(const p of x.pledges||[]){
      for(const k of pledgeFields(p,gov)) fields.set(k,(fields.get(k)||0)+1);
    }
    const primary = [...fields.keys()].filter(k=>k!=='기타').sort((a,b)=>fields.get(b)-fields.get(a))[0];
    return {x,job,gov,regions,search,fields,primary,cd:head?.cd,href:gov?govHref(x.key):headHref(head.cd,head.i),
      count:x.pledges?.length || null};
  }
  const gu = heads.slice().sort((a,b)=>(RP_SIDO.indexOf(a.sido)-RP_SIDO.indexOf(b.sido)) || a.x.area.localeCompare(b.x.area,'ko'));
  return {gov:govs.map(x=>entry(x)),gu:gu.map(z=>entry(z.x,z))};
}
function leaderFilter(rows, filters){
  const q = (filters.q||'').normalize('NFC').replace(/[·_-]+/g,'').trim();
  const terms = q.split(/\s+/).filter(Boolean).map(t=>t
    .replace(/^(서울|부산|대구|인천|광주|대전|울산)(특별시|광역시|시)(?!장)/,'$1')
    .replace(/^(경기|강원|제주|전북)(?:특별자치)?도(?!지사)/,'$1')
    .replace(/^(충|전|경)[청라상](남|북)도(?!지사)/,'$1$2'));
  return rows.filter(row=>(!filters.party || row.x.party===filters.party) &&
    (!filters.sido || row.regions.includes(filters.sido)) && (!filters.category || row.fields.has(filters.category)) &&
    terms.every(t=>row.search.includes(t) || (/^[ㄱ-ㅎ]+$/.test(t) && choStr(row.x.name).includes(t))));
}
function leaderOrder(list,sort,category,local){
  if(sort==='pledges'){
    const amount=r=>category ? r.fields.get(category)??0 : r.count??-1;
    list.sort((a,b)=>amount(b)-amount(a));
  }else if(local){
    const idx=list.indexOf(local);
    if(idx>0) list.unshift(...list.splice(idx,1));
  }
  return list;
}
function leaderFields(rows){
  const byField = new Map(Object.keys(PCOL7).map(key=>[key,{key,count:0,people:0}]));
  let total=0, known=0;
  for(const row of rows){
    if(row.count==null) continue;
    known++;
    total+=row.count;
    for(const [k,n] of row.fields){
      const field=byField.get(k);
      field.count+=n;
      field.people++;
    }
  }
  return {known,total,fields:[...byField.values()].sort((a,b)=>b.count-a.count)};
}
function renderHeadsList(){
  document.title = '단체장 · 정치인 도감';
  APP.innerHTML = '<h1 class="ui-h1">단체장</h1><div class="skel">불러오는 중이에요</div>';
  loadLocal().then(function(L){
    if (!stillOn(/^#\/단체장\/?$/)) return;
    const rows = leaderRows(D.govs||[],headUniq(L));
    HL.seg ||= 'gov';
    HL.sort ||= 'region';
    HL.category ||= '';
    const me = myPlace(), mine = {};
    if(me){
      const sd=me.cd.startsWith('#')?me.cd.slice(1):D.basic[me.cd]?.sido;
      mine.gov=rows.gov.find(r=>r.x.key===govKeyOf(sd));
      const localHeads=L.heads[me.cd]||[];
      const head=localHeads[headForDong(me.cd,me.dong,localHeads)??0];
      if(head) mine.gu=rows.gu.find(r=>r.x.area===head.area && r.x.name===head.name);
    }
    var h = '<section class="pg" data-pg="head"><header class="pg-hd"><h1 class="ui-h1">단체장 '+(rows.gov.length+rows.gu.length)+'명</h1>';
    h += '<div class="searchbox"><span class="ico">'+UI.SEARCH_ICON+'</span><input id="hlq" type="search" placeholder="이름, 지역, 정당 검색" autocomplete="off" aria-label="단체장 이름, 지역, 정당 검색"></div>';
    h += hubEntries('head');
    h += '<div id="hlseg"></div><div class="ui-fchips" id="hlChips"></div></header><div class="pg-viz" id="hlViz"></div><div class="pg-list"><div class="ms-results"><p class="ui-cnt" id="hlCnt" aria-live="polite" tabindex="-1"></p><button id="hlResetAll" type="button" class="ui-tbtn" hidden>조건 초기화</button></div><button id="hlClearCat" type="button" class="ui-tbtn" hidden></button><div id="hlout"></div></div><aside class="pg-side" id="uiMoreSlot"></aside><div class="pg-detail" data-empty="1"></div></section>';
    APP.innerHTML = h;
    fillRecordCards(APP.querySelector('[data-pg="head"]'),'head',L);
    const q=document.getElementById('hlq'), reset=document.getElementById('hlResetAll'), clearCat=document.getElementById('hlClearCat');
    const viz=document.getElementById('hlViz'), out=document.getElementById('hlout');
    const sortLabels={region:'지역순', pledges:'공약 많은 순'};
    const segLabels={gov:'시·도지사',gu:'시장·군수·구청장'};
    let timer;
    q.value=HL.q;
    function rowHTML(row){
      const {x,job,gov,href,primary,count,fields}=row;
      const field=HL.category || primary;
      const amount=field ? fields.get(field) : null;
      const total=count==null?'공약 자료 없음':'공약 '+count+'건';
      const topic=field ? field+' '+amount+'건' : '';
      const acting=x.gone?.acting;
      return UI.row({href,ph:UI.ph(x.photo||null,x.name,x.party),cls:'hl-row',t:esc(x.name),badge:x.gone?'권한대행':null,
        s:UI.psq(x.party)+esc(x.party)+' · '+esc(job),s2:x.gone?esc([x.gone.why,acting].filter(Boolean).join(' · ')):'',
        v:'<span class="hl-pledges">'+esc(total)+(topic?'<small>'+esc(topic)+'</small>':'')+'</span>',
        attrs:' data-act="'+(gov?'open-gov':'open-head')+'" aria-label="'+esc([x.name,job,x.party,x.gone?.why,acting,total,topic].filter(Boolean).join(', '))+'"'});
    }
    function optSheet(kind){
      const isSort=kind==='sort', isParty=kind==='party', label=isSort?'정렬':isParty?'정당':'지역';
      const keys=isSort?Object.keys(sortLabels):isParty?
        [...new Set(rows[HL.seg].map(r=>r.x.party))]:HL.seg==='gov'?rows.gov.map(r=>r.x.key):RP_SIDO;
      const choices=HL[kind] && !keys.includes(HL[kind])?[HL[kind],...keys]:keys;
      const opts=isSort?choices.map(k=>[k,sortLabels[k]]):['',...choices].map(k=>
        [k,k||label+' 전체',leaderFilter(rows[HL.seg],{...HL,[kind]:k}).length]);
      const markup=opts.map(([key,name,n])=>'<button class="ui-opt rc" data-r="inset" type="button" role="radio" data-o="'+esc(key)+'" aria-checked="'+(HL[kind]===key)+'"'+(key&&n===0?' disabled':'')+'><span>'+(isParty&&key?UI.psq(key):'')+esc(name)+'</span>'+(isSort?'':'<span class="c">'+n+'명</span>')+'</button>').join('');
      const sheet=UI.sheet({title:isSort?'정렬':segLabels[HL.seg]+' '+label,body:'<div class="rowset" data-density="inset" role="radiogroup" aria-label="'+label+'">'+markup+'</div>'});
      sheet.addEventListener('click',ev=>{
        const b=ev.target.closest('[data-o]');
        if(!b || b.disabled) return;
        HL[kind]=b.dataset.o;
        HL.more=0;
        UI.close();
        draw();
        document.getElementById({party:'hlChP',sido:'hlChR',sort:'hlChS'}[kind])?.focus({preventScroll:true});
      });
    }
    reset.onclick=()=>{
      clearTimeout(timer);
      q.value=HL.q=HL.party=HL.sido=HL.category='';
      HL.sort='region'; HL.more=0; HL.expanded=false;
      draw(); q.focus();
    };
    clearCat.onclick=()=>{
      HL.category=''; HL.more=0; draw();
      document.getElementById('hlCnt').focus({preventScroll:true});
    };
    function drawHViz(base){
      const {known,total,fields}=leaderFields(base);
      const missing=base.length-known, max=fields[0]?.count||1;
      const title='분야별 공약';
      UI.note('plcat',title,{how:['막대를 누르면 이 분야의 공약을 낸 단체장만 명단에 남아요.'],
        basis:[HL.seg==='gov'?'공약 원문의 분류와 제목에 쓰인 낱말로 분야를 나눴어요.':'공약 제목에 쓰인 낱말로 분야를 나눴어요.',
          '한 공약이 여러 분야에 속할 수 있어요. 분야별 건수를 더하면 전체 건수보다 클 수 있습니다.']});
      const more=!!HL.expanded;
      const fmt=n=>n.toLocaleString('ko-KR');
      const bars=fields.map(({key,count,people},i)=>
        '<button class="hl-field" data-hlcat="'+esc(key)+'" data-count="'+count+'" data-people="'+people+'" type="button" aria-controls="hlout" aria-pressed="'+(key===HL.category)+'"'+(!more && i>=5?' hidden':'')+(!count && key!==HL.category?' disabled':'')+
        ' aria-label="'+esc(key)+' 공약 '+count+'건, 단체장 '+people+'명"><span>'+esc(key)+'</span><span class="hl-track" aria-hidden="true"><i style="width:'+(count/max*100)+'%;background:'+PCOL7[key]+'"></i></span><b>'+fmt(count)+'건</b><span>'+people+'명</span></button>').join('');
      const expand='<button type="button" class="ui-tbtn" id="hlExpand" aria-expanded="'+more+'" aria-controls="hlFields">'+(more?'접기':'전체 '+fields.length+'개 분야 보기')+'</button>';
      const intro='<p class="hl-basis">'+segLabels[HL.seg]+' '+known+'명'+(missing?' · 자료가 없는 '+missing+'명 제외':'')+' · 한 공약이 여러 분야에 포함될 수 있어요.</p>';
      const body=known?intro+'<div class="hl-columns" aria-hidden="true"><span>분야</span><span>공약</span><span>단체장</span></div><div id="hlFields">'+bars+'</div>'+expand:
        '<p class="hl-basis">'+(base.length?'공약 자료가 없어요.':'조건에 맞는 단체장이 없어요.')+'</p>';
      viz.innerHTML=vzCard({title,href:'#/공약',info:'plcat',big:known?fmt(total)+'건':'',
        body:'<div class="hl-explorer">'+body+'</div>',
        table:known?vzTable('분야별 공약과 단체장',['분야','공약','단체장'],fields.map(f=>[f.key,fmt(f.count)+'건',f.people+'명'])):''});
    }
    viz.addEventListener('click',ev=>{
      const b=ev.target.closest('[data-hlcat],#hlExpand');
      if(!b || b.disabled) return;
      if(b.id==='hlExpand'){
        HL.expanded=b.getAttribute('aria-expanded')!=='true';
      }else{
        HL.category=HL.category===b.dataset.hlcat?'':b.dataset.hlcat;
        HL.more=0;
      }
      draw();
      const focus=b.id==='hlExpand'?viz.querySelector('#hlExpand'):[...viz.querySelectorAll('[data-hlcat]')].find(x=>x.dataset.hlcat===b.dataset.hlcat);
      focus?.focus({preventScroll:true});
    });
    function draw(autoSwitch=false){
      if(!q.isConnected)return;
      const filtered={gov:leaderFilter(rows.gov,HL),gu:leaderFilter(rows.gu,HL)};
      const other=HL.seg==='gov'?'gu':'gov';
      if(autoSwitch && !filtered[HL.seg].length && filtered[other].length) HL.seg=other;
      const list=filtered[HL.seg], alternate=HL.seg==='gov'?'gu':'gov';
      const base=HL.category?leaderFilter(rows[HL.seg],{...HL,category:''}):list;
      drawHViz(base);
      if(typeof Directory!=='undefined') Directory.update('head',rows.gov.length+rows.gu.length,
        list.map(r=>({sido:r.regions[0],party:r.x.party})),(key,value)=>{ HL[key]=value; HL.more=0; draw(); });
      const seg=document.getElementById('hlseg');
      seg.innerHTML=UI.seg([['gov','시·도지사 '+filtered.gov.length],['gu','시장·군수·구청장 '+filtered.gu.length]],HL.seg,'data-hseg');
      function switchTo(value){
        HL.seg=value; HL.more=0; draw();
        seg.querySelector('[aria-selected=true]')?.focus({preventScroll:true});
      }
      seg.querySelectorAll('[data-hseg]').forEach(b=>b.onclick=()=>switchTo(b.dataset.hseg));
      document.getElementById('hlChips').innerHTML=UI.chip('hlChR',esc(HL.sido||'지역 전체'),!!HL.sido)+UI.chip('hlChP',esc(HL.party||'정당 전체'),!!HL.party)+UI.chip('hlChS',sortLabels[HL.sort],HL.sort!=='region');
      document.getElementById('hlChR').onclick=()=>optSheet('sido');
      document.getElementById('hlChP').onclick=()=>optSheet('party');
      document.getElementById('hlChS').onclick=()=>optSheet('sort');
      const active=!!(HL.q.trim()||HL.sido||HL.party||HL.category||HL.sort!=='region');
      reset.hidden=!active;
      clearCat.hidden=!HL.category;
      clearCat.textContent='분야 선택 해제';
      const local=!active && mine[HL.seg];
      leaderOrder(list,HL.sort,HL.category,local);
      const count=document.getElementById('hlCnt');
      const selected=HL.category ? list.reduce((n,row)=>n+row.fields.get(HL.category),0) : 0;
      const unknown=list.filter(row=>row.count==null).length;
      count.textContent=list.length+'명'+(local?' · 내 동네 먼저':'')+(HL.category?' · '+HL.category+' '+selected+'건':unknown?' · 공약 자료 없음 '+unknown+'명':'');
      const limit=20+HL.more*20;
      if(!list.length){
        const n=filtered[alternate].length;
        out.innerHTML=UI.empty('찾는 단체장이 없어요',n?segLabels[alternate]+' 중 '+n+'명이 조건에 맞아요.':'검색어나 조건을 바꿔 보세요.',
          n?'<button class="ui-tbtn" type="button" data-hseg2="'+alternate+'">'+segLabels[alternate]+' 보기</button>':'');
        const btn=out.querySelector('[data-hseg2]');
        if(btn)btn.onclick=()=>switchTo(alternate);
        return;
      }
      out.innerHTML='<div class="ui-list rowset">'+list.slice(0,limit).map(rowHTML).join('')+'</div>'+
        (list.length>limit?'<button class="ui-btn full" type="button" id="hlMore">'+Math.min(20,list.length-limit)+'명 더 보기 ('+limit+'/'+list.length+')</button>':'');
      const more=out.querySelector('#hlMore');
      if(more)more.onclick=()=>{ HL.more++; draw();out.querySelectorAll('.hl-row')[limit]?.focus({preventScroll:true}); };
    }
    q.addEventListener('input',()=>{
      clearTimeout(timer);
      timer=setTimeout(()=>{
        if(!q.isConnected)return;
        HL.q=q.value; HL.more=0; draw(true);
      },120);
    });
    draw();
    if (window.UI) UI.placeMore();
  }).catch(function(){ if(stillOn(/^#\/단체장\/?$/)) APP.innerHTML = UI.empty('단체장 자료를 불러오지 못했어요', '연결을 확인하고 다시 열어 주세요'); });
}
/* 홈: 국회의원 얼굴 299명 (정당별) */
function homeFaces(elId){
  var el = document.getElementById(elId); if (!el) return;
  loadMembers().then(function(M){
    if (!el.isConnected) return;
    var by = {}; M.list.forEach(function(m){ (by[m.party] = by[m.party] || []).push(m); });
    var ps = Object.keys(by).sort(function(a,c){ return by[c].length-by[a].length; });
    var h = '<div class="sechead"><div><h2>국회의원 299명</h2><p class="lead" style="font-size:14.5px">정당별 가나다순</p></div><a class="lk" href="#/의원">카드로 자세히 보기</a></div>';
    ps.forEach(function(p){ var L2 = by[p].slice().sort(function(a,c){ return a.name.localeCompare(c.name,'ko'); }); h += '<div class="fgrp'+(L2.length>12?' fcut':'')+'"><div class="fgh"><b>'+esc(p)+'</b> <span class="muted">'+L2.length+'명</span>'+(L2.length>12?'<button class="fmore" type="button">'+(L2.length-12)+'명 더 보기</button>':'')+'</div><div class="faces">'+L2.map(function(m){ return '<a class="face" href="'+memHref(m)+'" title="'+esc(m.name+' · '+m.party+' · '+(m.prop?'비례대표':m.dist))+'" style="--pc:var(--ink3)">'+(m.ph?'<img src="local/'+esc(m.ph)+'" alt="" loading="lazy" width="52" height="65">':'<span class="noimg">'+esc(m.name.charAt(0))+'</span>')+'<span class="fn">'+esc(m.name)+'</span></a>'; }).join('')+'</div></div>'; });
    el.innerHTML = h;
    el.querySelectorAll('.fmore').forEach(function(b){ b.addEventListener('click', function(){ var g = b.closest('.fgrp'); var on = g.classList.toggle('fopen'); b.textContent = on ? '접기' : (g.querySelectorAll('.face').length-12)+'명 더 보기'; }); });
  }).catch(function(){});
}
/* 홈: 단체장 (시·도지사 줄 + 시·도별 시장·군수·구청장) */
var HM_SIDO = null;
function homeHeads(elId){
  var el = document.getElementById(elId); if (!el) return;
  loadLocal().then(function(L){
    if (!el.isConnected) return;
    if (!HM_SIDO){ var me = myPlace(); HM_SIDO = me && D.basic[me.cd] ? D.basic[me.cd].sido : '서울'; }
    var draw = function(){
      var h = '<div class="sechead"><div><h2>시·도지사 16명</h2></div><a class="lk" href="#/단체장">단체장 모두 보기</a></div>';
      h += '<div class="hrow">'+(D.govs||[]).map(function(g){ return '<a class="hface" href="'+govHref(g.key)+'" style="--pc:var(--ink3)">'+pAva(g.name, g.party, g.photo, 52)+'<b>'+esc(g.name)+'</b><span class="muted">'+esc(g.key)+'</span></a>'; }).join('')+'</div>';
      var list = headUniq(L).filter(function(z){ return z.sido===HM_SIDO; });
      list.sort(function(a,c){ return a.x.area.localeCompare(c.x.area,'ko'); });
      h += '<div class="sechead" style="margin-top:26px"><div><h2>시장·군수·구청장 '+headUniq(L).length+'명</h2><p class="lead" style="font-size:14.5px">시·도를 고르면 그곳 단체장이 나와요.</p></div></div>';
      h += '<div class="chiprow hmsd">'+RP_SIDO.filter(function(s2){ return s2!=='세종' && s2!=='제주'; }).map(function(s2){ return '<button class="chip sm'+(s2===HM_SIDO?' on':'')+'" data-hs="'+s2+'">'+s2+'</button>'; }).join('')+'</div>';
      h += '<div class="pminis">'+list.map(function(z){ var p1 = z.x.pledges && z.x.pledges[0]; return pMini(headHref(z.cd, z.i), pAva(z.x.name, z.x.party, z.x.photo||null, 40), esc(z.x.area)+' '+esc(z.x.title), z.x.name, z.x.party, p1 ? '1. '+esc(p1.t) : (z.x.pstatus==='none'?'무투표 당선 · 공약 미제출':'공약 자료 없음')); }).join('')+'</div>';
      el.innerHTML = h;
      el.querySelectorAll('[data-hs]').forEach(function(b){ b.addEventListener('click', function(){ HM_SIDO = b.dataset.hs; draw(); }); });
    };
    draw();
  }).catch(function(){});
}

/* =====================================================================
   데이터가 먼저 (2026-12-03): 고르기 전에 전국 그림을 보여 주고, 점 하나가 정치인 한 명.
   내 동네는 위치(선택) 또는 고르기로 좁히고, 그림 안에서 강조한다.
   ===================================================================== */
var DPTS = null;
function loadDongPts(){ if (DPTS) return Promise.resolve(DPTS); return fetch('local/dongpt.json?v='+LOCAL_V).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){ DPTS = j; return j; }); }
function locateMe(done){
  if (!navigator.geolocation){ dgToast('이 브라우저는 위치를 쓸 수 없어요. 동네 고르기로 골라 주세요.'); return; }
  dgToast('위치를 확인하는 중이에요. 좌표는 이 기기 안에서만 써요.');
  navigator.geolocation.getCurrentPosition(function(pos){
    Promise.all([loadDongPts(), loadLocal()]).then(function(a){
      var P = a[0], L = a[1], la = pos.coords.latitude, lo = pos.coords.longitude, k = Math.cos(la*Math.PI/180), best = null, bd = 1e9;
      P.p.forEach(function(q){ var dx = (q[1]-lo)*k, dy = q[0]-la, d = dx*dx+dy*dy; if (d < bd){ bd = d; best = q; } });
      var km = Math.sqrt(bd)*111;
      if (!best || km > 10){ dgToast('국내 동네를 찾지 못했어요. 직접 골라 주세요.'); return; }
      var cd = P.cds[best[2]], dong = best[3], ds = L.index[cd] || [], d = ds.filter(function(x){ return x.dongs.indexOf(dong)>=0; })[0];
      if (done) done({cd:cd, dong:dong, sg:d ? d.sg : null, km:km, acc:pos.coords.accuracy||null});
    }).catch(function(){ dgToast('위치 자료를 불러오지 못했어요.'); });
  }, function(err){ dgToast(err && err.code===1 ? '위치 사용을 허용하지 않았어요. 동네 고르기로 골라 주세요.' : '위치를 확인하지 못했어요. 동네 고르기로 골라 주세요.'); }, {timeout:9000, maximumAge:600000});
}
/* 지금 저장된 내 동네의 사람들 (그림 안에서 강조) */
function myPeople(L){
  var me = myPlace(), out = {rep:null, cd:null, gov:null};
  if (!me) return out;
  out.cd = me.cd;
  var sg = null; try{ sg = localStorage.getItem('dg_my_sg'); }catch(e){}
  if (sg && L.reps[sg] && !L.reps[sg].vacant) out.rep = L.reps[sg].cd;
  var sd = me.cd.charAt(0)==='#' ? me.cd.slice(1) : (D.basic[me.cd]||{}).sido; out.gov = govKeyOf(sd);
  return out;
}
var HD = {metric:'part', party:''};
var HD_METRICS = [
  ['part','표결 참여율', function(m){ return m.tot ? m.part : null; }, function(v){ return v.toFixed(1)+'%'; }, '본회의 기명표결에 실제로 참여한 비율이에요(출석률 아님).'],
  ['pn','대표발의', function(m){ return m.pn; }, function(v){ return Math.round(v)+'건'; }, '직접 대표로 낸 법안 수예요.'],
  ['cdef','당론 이탈률', function(m){ return m.cdn>=20 ? m.cdef : null; }, function(v){ return v.toFixed(1)+'%'; }, '찬반이 갈린 표결에서 같은 당 다수와 다르게 투표한 비율이에요. 비교 가능한 표결이 20건 이상인 의원만 셌어요.'],
  ['sp','회의 발언', function(m){ return m.spNA ? null : m.sp; }, function(v){ return Math.round(v)+'구간'; }, '국회 영상회의록에서 본회의·상임위·국정감사·특위 등 모든 회의의 발언 구간 수예요.'],
  ['at','신고 재산', function(m){ return m.at; }, function(v){ return amanW(v); }, '국회공보 정기 재산변동 공개 기준이에요.']
];
function homeData(elId, only){
  var el = document.getElementById(elId); if (!el) return;
  Promise.all([loadMembers(), loadLocal(), loadMatch().catch(function(){ return null; })]).then(function(a){
    if (!el.isConnected) return;
    var M = a[0], L = a[1], MT = a[2], mine = myPeople(L);
    var SEC = [['dots','hdDots',drawDots,[M, mine]],['votes','hdParty',drawPartyVotes,[M, MT]],['pledge','hdPledge',drawPledgeMix,[L, mine]],['gu','hdGu',drawGuWaffle,[L, mine]]].filter(function(x){ return !only || x[0]===only; });
    el.innerHTML = SEC.map(function(x){ return '<section id="'+x[1]+'" class="hdsec"></section>'; }).join('');
    /* 그림 하나가 실패해도 나머지는 그린다 */
    SEC.map(function(x){ return [x[2], x[3]]; }).forEach(function(f){ try{ f[0].apply(null, f[1]); }catch(e){ try{ console.error('homeData', f[0].name, e); window.__hdErr = (window.__hdErr||'')+f[0].name+': '+e.message+' '; }catch(x){} } });
  }).catch(function(e){ try{ console.error('homeData load', e); window.__hdErr = 'load: '+(e&&e.message); }catch(x){} });
}
function drawDots(M, mine){
  var box = document.getElementById('hdDots'); if (!box) return;
  var mt = HD_METRICS.filter(function(x){ return x[0]===HD.metric; })[0] || HD_METRICS[0];
  var vals = M.list.map(function(m){ return {m:m, v:mt[2](m)}; }).filter(function(x){ return x.v!=null && !isNaN(x.v); });
  var sorted = vals.map(function(x){ return x.v; }).sort(function(a,b){ return a-b; }), med = sorted[Math.floor(sorted.length/2)];
  var lo = sorted[0], hi = sorted[sorted.length-1]; if (mt[0]==='part') { lo = Math.floor(lo/10)*10; hi = 100; } if (mt[0]==='cdef' || mt[0]==='pn' || mt[0]==='sp') lo = 0;
  var capped = mt[0]==='at' || mt[0]==='sp'; if (capped){ hi = sorted[Math.floor(sorted.length*0.97)]; }   /* 재산은 상위 3%가 너무 멀어 끝 칸에 모은다 */
  var NB = window.innerWidth < 640 ? 30 : 50, bins = [];
  for (var i=0;i<NB;i++) bins.push([]);
  var PO = {}; Object.keys(M.list.reduce(function(o,m){ o[m.party]=(o[m.party]||0)+1; return o; }, {})).forEach(function(p, i){ PO[p] = i; });
  vals.sort(function(a,b){ return (PO[a.m.party]-PO[b.m.party]) || a.m.name.localeCompare(b.m.name,'ko'); });
  vals.forEach(function(x){ var t = (Math.min(x.v, hi)-lo)/((hi-lo)||1); var b = Math.max(0, Math.min(NB-1, Math.floor(t*NB))); bins[b].push(x); });
  var maxStack = Math.max.apply(null, bins.map(function(b){ return b.length; })) || 1, PH = window.innerWidth < 640 ? 230 : 300, DS = Math.max(4, Math.min(window.innerWidth < 640 ? 8 : 10, Math.floor(PH/maxStack))), H = PH + 26;
  var parties = {}; vals.forEach(function({m}){ parties[m.party]=(parties[m.party]||0)+1; });
  if (HD.party && !parties[HD.party]) HD.party='';
  var meM = mine.rep ? M.list.filter(function(z){ return z.cd===mine.rep; })[0] : null, meV = meM ? mt[2](meM) : null;
  var h = '<div class="sechead"><div><h2>국회의원 '+vals.length+'명의 기록 분포</h2><p class="lead" style="font-size:14.5px">점 하나는 의원 한 명이에요.'+(meM && meV!=null ? ' 큰 점은 <b>우리 의원 '+esc(josa(meM.name,'이에요','예요'))+'</b>('+mt[3](meV)+').' : '')+'</p></div></div>';
  h += '<div class="chiprow hdm" role="group" aria-label="기준">'+HD_METRICS.map(function(x){ return '<button class="chip sm'+(x[0]===mt[0]?' on':'')+'" data-m="'+x[0]+'">'+x[1]+'</button>'; }).join('')+'</div>';
  h += '<div class="dotplot" style="height:'+H+'px; --ds:'+(DS-1)+'px" role="img" aria-label="'+esc(mt[1])+' 분포, 의원 '+vals.length+'명">';
  bins.forEach(function(b, bi){ b.forEach(function(x, k){ var me = meM && x.m.cd===meM.cd, dim = HD.party && x.m.party!==HD.party; h += '<a tabindex="-1" class="dot'+(me?' me':'')+(dim?' dim':'')+'" href="'+memHref(x.m)+'" style="left:'+((bi+0.5)/NB*100).toFixed(2)+'%; bottom:'+(22+k*DS)+'px; --pc:'+(me ? 'var(--vz-me,#D97706)' : pcol(x.m.party))+'" data-tip="'+esc(x.m.name+' · '+x.m.party+' · '+mt[1]+' '+mt[3](x.v))+'" aria-label="'+esc(x.m.name+' '+mt[3](x.v))+'">'+(me && meM.ph ? '<img src="local/'+esc(meM.ph)+'" alt="">' : '')+'</a>'; }); });
  var mx = ((Math.min(med, hi)-lo)/((hi-lo)||1)*100);
  h += '<i class="dpmed" style="left:'+mx.toFixed(2)+'%"><span>중앙값 '+mt[3](med)+'</span></i>';
  var axT = function(v){ return String(mt[3](v)).replace(/\.0(?=%)/, ''); };
  h += '<div class="dpax"><span>'+axT(lo)+'</span><span>'+axT(hi)+(capped?' 이상':'')+'</span></div></div>';
  /* 점 색은 정당색(2026-12-06 소유자 지시). 정당을 고르면 다른 정당 점은 옅게 */
  h += '<p class="fine">'+mt[4]+' 기록이 있는 '+vals.length+'명이에요.'+(capped?' 가장 많은 3%는 오른쪽 끝 칸에 모았어요.':'')+' 점 색은 정당이고, 정당을 고르면 그 정당 의원만 진하게 보여요.</p>';
  h += '<div class="chiprow hdp">'+['<button class="chip sm'+(HD.party?'':' on')+'" data-p="">모든 정당</button>'].concat(Object.keys(parties).sort(function(a,b){ return parties[b]-parties[a]; }).map(function(p){ return '<button class="chip sm'+(HD.party===p?' on':'')+'" data-p="'+esc(p)+'"><i class="psw" style="background:'+pcol(p)+'"></i>'+esc(p)+' '+parties[p]+'</button>'; })).join('')+'</div>';
  const visible = vals.filter(x=>!HD.party || x.m.party===HD.party).map(x=>x.m);
  h += '<button id="dotsRoll" type="button" aria-haspopup="dialog">'+esc(HD.party||'의원')+' '+visible.length+'명 명단과 수치 보기'+UI.CHEV+'</button>';
  box.innerHTML = h;
  box.querySelector('#dotsRoll').onclick=()=>Front.records(visible,mt,HD.party);
  box.querySelectorAll('[data-m],[data-p]').forEach(b=>{
    const key = b.hasAttribute('data-m')?'m':'p';
    b.setAttribute('aria-pressed',String(b.classList.contains('on')));
    b.onclick=()=>{
      if(key==='m') HD.metric=b.dataset.m; else HD.party=b.dataset.p;
      drawDots(M,mine);
      box.querySelector('[data-'+key+'].on')?.focus({preventScroll:true});
    };
  });
  tapPop(box, '.dot');
  bindTips(box);
}
function drawPartyVotes(M, MT){
  var box = document.getElementById('hdParty'); if (!box || !MT) return;
  var byCd = {}; M.list.forEach(function(m){ byCd[m.cd] = m; });
  var P = {};
  MT.bills.forEach(function(b){ MT.midx.forEach(function(cd, j){ var m = byCd[cd]; if (!m) return; var c = b.v.charAt(j); var o = P[m.party] = P[m.party] || {y:0, n:0, a:0, x:0, k:0}; if (c==='1') o.y++; else if (c==='2') o.n++; else if (c==='3') o.a++; else if (c==='0') o.x++; else return; o.k++; }); });
  var ps = Object.keys(P).filter(function(p){ return P[p].k >= 100; }).sort(function(a,b){ return P[b].k-P[a].k; });
  var h = '<div class="sechead"><div><h2>찬반이 갈린 표결 '+((LOCAL&&LOCAL.meta&&LOCAL.meta.contestedN)||MT.bills.length)+'건, 정당은 어떻게 투표했나'+((LOCAL&&LOCAL.meta&&LOCAL.meta.contestedN&&LOCAL.meta.contestedN!==MT.bills.length)?' <small class="muted" style="font-size:13px;font-weight:500">(쉬운 설명을 붙인 '+MT.bills.length+'건으로 셌어요)</small>':'')+'</h2><p class="lead" style="font-size:14.5px">반대가 10표 이상 나온 본회의 표결(회기 결정 같은 절차 안건 3건은 뺐어요)에서 정당 의원들이 고른 비율이에요. 정당을 누르면 위 그림에서 그 정당 의원이 진하게 보여요.</p></div><a class="lk" href="#/매칭">내 표결과 비교 찾기</a></div><div class="pvlist">';
  ps.forEach(function(p){ var o = P[p], t = o.k||1; h += '<button class="pvrow'+(HD.party===p?' on':'')+'" data-p="'+esc(p)+'" aria-pressed="'+(HD.party===p)+'"><span class="pvn">'+esc(p)+'</span><span class="pvbar"><i style="width:'+(o.y/t*100).toFixed(1)+'%" class="vp-yes"></i><i style="width:'+(o.n/t*100).toFixed(1)+'%" class="vp-no"></i><i style="width:'+(o.a/t*100).toFixed(1)+'%" class="vp-abstain"></i><i style="width:'+(o.x/t*100).toFixed(1)+'%" class="vp-skip"></i></span><span class="pvt tn">찬 '+Math.round(o.y/t*100)+'% · 반 '+Math.round(o.n/t*100)+'%'+(o.x?' · 불참 '+Math.round(o.x/t*100)+'%':'')+'</span></button>'; });
  h += '</div><div class="vzleg"><span><i class="vp-yes"></i>찬성</span><span><i class="vp-no"></i>반대</span><span><i class="vp-abstain"></i>기권</span><span><i class="vp-skip"></i>불참</span><span class="muted">의원 표결 기록이 100건 이상인 정당만 보여요. 정당은 지금 소속 기준이에요.</span></div>';
  box.innerHTML = h;
  box.querySelectorAll('.pvrow').forEach(function(b){ b.addEventListener('click', function(){ HD.party = HD.party===b.dataset.p ? '' : b.dataset.p; drawDots(M, myPeople(LOCAL)); drawPartyVotes(M, MT); var t = document.getElementById('hdDots'); if (t) t.scrollIntoView({behavior:'smooth', block:'start'}); }); });
}
function drawPledgeMix(L, mine){
  var box = document.getElementById('hdPledge'); if (!box) return;
  var c = {}, tot = 0, add = function(ks){ ks.forEach(function(k){ c[k]=(c[k]||0)+1; }); tot++; };
  (D.govs||[]).forEach(function(g){ (g.pledges||[]).forEach(function(p){ var k0 = PL_MAP[p.cat]||p.cat, ks = [k0]; plCats(p.text).forEach(function(k){ if (k!=='기타' && ks.indexOf(k)<0) ks.push(k); }); add(ks); }); });
  headUniq(L).forEach(function(z){ (z.x.pledges||[]).forEach(function(p){ add(plCats(p.t)); }); });
  var ks = Object.keys(PCOL7).filter(function(k){ return c[k]; }).sort(function(a,b){ return (a==='기타')-(b==='기타') || c[b]-c[a]; }), mx = Math.max.apply(null, ks.map(function(k){ return c[k]; }));
  var h = '<div class="sechead"><div><h2>단체장 243명이 약속한 것 '+tot.toLocaleString()+'건</h2><p class="lead" style="font-size:14.5px">시·도지사와 시장·군수·구청장의 공약을 분야별로 셌어요. 분야를 누르면 그 공약과 약속한 사람이 나와요.</p></div><a class="lk" href="#/단체장">단체장 모두 보기</a></div><div class="plmix">';
  ks.forEach(function(k){ h += '<button class="plmr" data-c="'+esc(k)+'"><span>'+esc(k==='기타'?'분류 안 됨':k)+'</span><span class="plmb"><i style="width:'+(c[k]/mx*100).toFixed(1)+'%; background:'+PCOL7[k]+'"></i></span><b class="tn">'+c[k].toLocaleString()+'건</b></button>'; });
  h += '</div><p class="fine">시·도지사 공약은 원문의 분류에 문장 속 낱말을 더하고, 시장·군수·구청장 공약은 문장 속 낱말로 분야를 붙였어요. 한 공약이 여러 분야에 들어갈 수 있어서 막대를 더하면 '+tot.toLocaleString()+'건보다 많아요. 「공약 찾기」와 같은 기준이에요.</p>';
  h += '<h3 class="psub">시·도지사 16명</h3><div class="hrow">'+(D.govs||[]).map(function(g){ var me = mine.gov===g.key; return '<a class="hface'+(me?' me':'')+'" href="'+govHref(g.key)+'" style="--pc:var(--ink3)">'+pAva(g.name, g.party, g.photo, 52)+'<b>'+esc(g.name)+'</b><span class="muted">'+esc(g.key)+(me?' · 우리 시·도':'')+'</span></a>'; }).join('')+'</div>';
  box.innerHTML = h;
  box.querySelectorAll('[data-c]').forEach(function(b){ b.addEventListener('click', function(){ PL.cat = b.dataset.c; PL.q = ''; PL.lvl = ''; PL.sido = ''; PL.more = 0; location.hash = '#/공약'; }); });
}
function drawGuWaffle(L, mine){
  var box = document.getElementById('hdGu'); if (!box) return;
  var G = {A:[], B:[], C:[], D:[]};
  Object.keys(D.basic).forEach(function(cd){ var b = D.basic[cd], g = b.report && b.report.grade; if (g && G[g]) G[g].push(cd); });
  ['A','B','C','D'].forEach(function(g){ G[g].sort(function(a,c){ return (D.basic[a].sido+D.basic[a].name).localeCompare(D.basic[c].sido+D.basic[c].name,'ko'); }); });
  var GN = {A:'', B:'', C:'', D:''};   /* 평가하는 말은 쓰지 않아요 */
  var GS = {A:'color-mix(in srgb,var(--ink) 78%,var(--bg))', B:'color-mix(in srgb,var(--ink) 52%,var(--bg))', C:'color-mix(in srgb,var(--ink) 30%,var(--bg))', D:'color-mix(in srgb,var(--ink) 14%,var(--bg))'};   /* 등급은 색 대신 같은 색의 명도 단계 */
  var n = G.A.length+G.B.length+G.C.length+G.D.length;
  var h = '<div class="sechead"><div><h2>시·군·구 '+n+'곳의 살림, 맡은 단체장과 함께</h2><p class="lead" style="font-size:14.5px">칸 하나가 시·군·구 한 곳이에요. 진하기는 세금 성적표 등급(같은 유형끼리 비교)이고, 누르면 그곳을 맡은 단체장의 기록이 열려요.</p></div><a class="lk" href="#/경제">경제생활 자세히</a></div><div class="waf">';
  ['A','B','C','D'].forEach(function(g){ h += '<div class="wafc"><div class="wafh"><b>'+g+'등급</b> <span class="tn">'+G[g].length+'곳</span></div><div class="wafg">'+G[g].map(function(cd){ var b = D.basic[cd], hd = (L.heads[cd]||[])[0], me = mine.cd===cd; return '<a class="wsq'+(me?' me':'')+'" href="'+(hd?headHref(cd):'#/gu/'+cd)+'" style="background:'+GS[g]+'" data-tip="'+esc(b.sido+' '+b.name+' · 세금 성적표 '+g+'등급')+'" aria-label="'+esc(b.sido+' '+b.name+' '+g+'등급')+'"></a>'; }).join('')+'</div></div>'; });
  h += '</div>'+(mine.cd && D.basic[mine.cd] ? '<p class="fine">테두리 칸이 우리 '+esc(D.basic[mine.cd].name)+'예요.</p>' : '');
  box.innerHTML = h;
  bindTips(box); tapPop(box, '.wsq');
}
/* 터치 기기: 작은 점·칸은 먼저 이름·값 말풍선을 띄우고, 말풍선의 링크로 이동 */
function tapPop(root, sel){
  if (!window.matchMedia || !matchMedia('(hover: none)').matches) return;
  root.addEventListener('click', function(e){
    var t = e.target.closest(sel); if (!t || !root.contains(t)) return;
    e.preventDefault();
    var pop = document.getElementById('dotPop'); if (!pop){ pop = document.createElement('div'); pop.id = 'dotPop'; pop.setAttribute('role','dialog'); document.body.appendChild(pop); document.addEventListener('click', function(ev){ if (!pop.contains(ev.target) && !ev.target.closest('.dot,.wsq')) pop.hidden = true; }); }
    var r = t.getBoundingClientRect();
    pop.innerHTML = '<b>'+esc(t.getAttribute('data-tip')||'')+'</b><a class="lk" href="'+t.getAttribute('href')+'">기록 보기</a>';
    pop.hidden = false; var tbH2 = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tabbarH')) || 0; pop.style.top = Math.max(8, Math.min(r.top + scrollY - 64, scrollY + innerHeight - tbH2 - 8 - pop.offsetHeight))+'px'; pop.style.left = Math.max(8, Math.min(innerWidth - 248, r.left + r.width/2 - 120))+'px';
  }, true);
}

/* =====================================================================
   단체장 발언 (2026-12-03): 기사 본문 따옴표 안의 말 · 매일 09시 갱신
   자료: local/hq.json (scripts/heads_quotes.mjs → build_local.mjs)
   사람 키: 'h|이름|지역'(시장·군수·구청장) · 'g|시도키'(시·도지사)
   ===================================================================== */
/* 발언 화면 스타일은 이 파일과 함께 배포한다: index.html이 캐시에 남아 있어도 새 화면이 맨글자로 보이지 않게 */
(function(){ if (document.getElementById('hqcss')) return; var st = document.createElement('style'); st.id = 'hqcss'; st.textContent = "/* 단체장 발언 (2026-12-05: 국회의원 발언 탭과 같은 형식) */\n:root{--hqpos:#1F7A4D}\n@media (prefers-color-scheme: dark){ :root:not([data-theme=\"light\"]){--hqpos:#5FBF8C} }\n:root[data-theme=\"dark\"]{--hqpos:#5FBF8C}\n.hqv{--hqmono:ui-monospace,\"SF Mono\",Menlo,Consolas,monospace}\n.hqbar{display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:4px 0 16px; margin:0 0 16px; border-bottom:1px solid var(--rule)}\n.hqbar input{flex:1 1 220px; min-width:180px; height:50px; padding:0 16px; border:1px solid var(--rule); border-radius:8px; background:var(--panel); color:var(--ink); font:inherit; font-size:15px}\n.hqbar input:focus{outline:2px solid var(--accent); outline-offset:-1px}\n.hqctl{display:flex; align-items:center; gap:8px; flex:0 1 auto; min-width:0; flex-wrap:wrap}\n.hqctl select{height:46px; padding:0 34px 0 12px; border-radius:8px; border:1px solid var(--rule); background-color:var(--panel); color:var(--ink); font:inherit; font-size:13px; font-weight:700; cursor:pointer; flex:none; width:168px}\n.hqseg{display:inline-flex; border:1px solid var(--rule); border-radius:8px; overflow:hidden; flex:none}\n.hqseg button{border:0; border-left:1px solid var(--rule); background:var(--panel); color:var(--ink2); height:46px; padding:0 12px; font:inherit; font-size:13px; font-weight:700; cursor:pointer; white-space:nowrap}\n.hqseg button:first-child{border-left:0}\n.hqseg button em{font-style:normal; margin-left:5px; opacity:.6; font-family:var(--hqmono); font-size:11.5px}\n.hqseg button[aria-pressed=true]{background:var(--accent); color:#fff}\n.hqseg button[aria-pressed=true] em{opacity:.85}\n.hqmeta{display:flex; align-items:center; gap:7px; margin-left:auto; flex:0 0 auto}\n.hqmeta span{border-radius:999px; padding:5px 12px; font-size:12.5px; font-weight:600; white-space:nowrap; background:color-mix(in srgb, var(--hqpos) 12%, transparent); color:var(--hqpos)}\n.hqmeta b{font-family:var(--hqmono); font-weight:800; margin-left:3px}\n.hqhead{background:var(--panel); border:1px solid var(--rule); border-radius:8px; padding:16px 18px 2px; margin-bottom:12px}\n.hqthd{display:flex; align-items:baseline; gap:9px; flex-wrap:wrap; margin-bottom:5px}\n.hqthd h2{margin:0; font-size:18px; font-weight:800; letter-spacing:-.02em}\n.hqtot{background:color-mix(in srgb, var(--accent) 12%, transparent); color:var(--accent); border-radius:999px; padding:3px 11px; font-size:12.5px; font-weight:700}\n.hqtot b{font-family:var(--hqmono); font-weight:800; margin-right:1px}\n.hqlede{margin:0 0 4px; font-size:13px; color:var(--ink2); line-height:1.65; max-width:62ch}\n.hqlede b{color:var(--ink); font-weight:700}\n.hqfine{margin:0 0 12px; font-size:12px; color:var(--ink3); line-height:1.6}\n.hqfine a{color:var(--accent)}\n.hqfrow{display:grid; grid-template-columns:44px 1fr; align-items:start; gap:10px; padding:9px 0; border-top:1px solid var(--rule)}\n.hqfrl{font-size:11.5px; font-weight:800; color:var(--ink3); letter-spacing:.03em; padding-top:9px; white-space:nowrap}\n.hqgrp{display:flex; gap:6px; flex-wrap:wrap}\n.hqgrp button{padding:7px 13px; min-height:38px; border-radius:6px; background:var(--panel); border:1px solid var(--rule); font:inherit; font-size:13px; font-weight:700; color:var(--ink3); cursor:pointer; white-space:nowrap}\n.hqgrp button:hover{border-color:var(--ink3); color:var(--ink)}\n.hqgrp button[aria-pressed=true]{background:var(--ink); color:var(--bg); border-color:var(--ink)}\n.hqgrp button em{font-style:normal; font-variant-numeric:tabular-nums; opacity:.6; font-size:11.5px; margin-left:3px}\n.hqcnt{display:flex; align-items:baseline; gap:8px; padding:12px 0 10px; border-top:1px solid var(--rule); font-size:12.5px; color:var(--ink3); font-weight:600}\n.hqcnt b{font-family:var(--hqmono); font-size:15px; font-weight:800; color:var(--ink)}\n.hqcnt .hqord{margin-left:auto; font-size:12px; font-weight:500; text-align:right}\n.hqclr{font:inherit; font-size:12.5px; background:none; border:0; padding:0 0 0 6px; cursor:pointer; color:var(--accent)}\n.hqgrid{display:grid; grid-template-columns:1fr; gap:12px}\n.qc{background:var(--panel); border:1px solid var(--rule); border-radius:8px; padding:14px 16px 13px; display:flex; flex-direction:column; gap:8px; transition:border-color .16s; min-width:0}\n.qc:hover{border-color:var(--ink3)}\n.qc.on{border-color:var(--accent); box-shadow:0 0 0 3px color-mix(in srgb, var(--accent) 10%, transparent)}\n.qc-hd{display:flex; align-items:center; gap:9px; min-width:0}\n.qc-who{display:flex; align-items:center; gap:8px; color:inherit; text-decoration:none; min-width:0}\n.qc-ph{width:26px; height:32px; border-radius:2px; overflow:hidden; flex:none; background:var(--bg2); display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:800; color:var(--ink3)}\n.qc-ph img{width:100%; height:100%; object-fit:cover; display:block}\n.qc-nm{font-size:14.5px; font-weight:800; color:var(--ink); letter-spacing:-.02em; white-space:nowrap}\n.qc-who:hover .qc-nm, .qc-who:focus-visible .qc-nm{text-decoration:underline; text-underline-offset:3px}\n.qc-pt{font-size:12px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0}\n.qc-rl{font-size:12px; color:var(--ink3); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0}\n.qc-src{font-size:12px; font-weight:700; padding:2px 7px; border-radius:3px; white-space:nowrap; background:color-mix(in srgb, var(--hqpos) 12%, transparent); color:var(--hqpos); flex:0 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis}\n.qc-hd time{margin-left:auto; font-size:12px; color:var(--ink3); font-variant-numeric:tabular-nums; white-space:nowrap; flex:none}\n.qc-tx{display:block; width:100%; text-align:left; background:none; border:0; padding:0; cursor:pointer; font:inherit; color:var(--ink); font-size:15.5px; line-height:1.72; letter-spacing:-.015em; word-break:keep-all; overflow-wrap:anywhere}\n.qc-tx:hover{color:var(--accent)}\n.qc-mk{font-size:20px; font-weight:800; color:var(--ink3); opacity:.42; line-height:1; vertical-align:-3px; margin-right:1px; font-style:normal}\n.qc-mk.cl{vertical-align:-5px; margin:0 0 0 1px}\n.qc-bd{font-style:italic}\n.qc-tx mark, .qc-who mark{background:color-mix(in srgb, var(--accent) 20%, transparent); color:inherit; padding:0 1px; border-radius:2px}\n.qc-ft{display:flex; align-items:center; gap:8px; padding-top:2px}\n.qc-tg{flex:1 1 auto; min-width:0; display:flex; gap:5px; flex-wrap:wrap}\n.qc-tg span{font-size:12px; padding:2px 7px; border-radius:4px; background:var(--panel); border:1px solid var(--rule); color:var(--ink3); font-weight:600; white-space:nowrap}\n.qc-lnk{flex:0 0 auto; display:inline-flex; align-items:center; min-height:36px; padding:0 6px; font-size:12.5px; font-weight:700; color:var(--ink2); text-decoration:none; white-space:nowrap} .qc-lnk:hover{color:var(--accent); text-decoration:underline; text-underline-offset:3px}\n.qc-more{flex:0 0 auto; display:inline-flex; align-items:center; gap:3px; background:none; border:0; padding:6px 0 6px 6px; margin:0; cursor:pointer; font:inherit; font-size:12.5px; font-weight:700; color:var(--accent); white-space:nowrap}\n.qc-more:hover{text-decoration:underline; text-underline-offset:3px}\n.qc-more svg{width:11px; height:11px; transition:transform .18s}\n.qc.on .qc-more svg{transform:rotate(90deg)}\n.qc-x{border-top:1px dashed var(--rule); padding-top:12px; margin-top:2px}\n.qc-xh{font-size:12px; font-weight:700; color:var(--ink3); margin-bottom:7px}\n.qc-art{display:block; padding:7px 0; text-decoration:none}\n.qc-art b{display:block; font-size:14px; font-weight:600; color:var(--ink); line-height:1.5}\n.qc-art:hover b{color:var(--accent)}\n.qc-art span{display:block; font-size:12px; color:var(--ink3); margin-top:2px}\n.qc-xl{display:flex; flex-wrap:wrap; gap:4px 16px; margin-top:6px}\n.qc-xl a{display:inline-flex; align-items:center; min-height:32px; font-size:13px; font-weight:700; color:var(--accent); text-decoration:none}\n.qc-xl a:hover{text-decoration:underline; text-underline-offset:3px}\n.qc-xn{font-size:12px; color:var(--ink3); margin:4px 0 0}\n.hqmorebtn{margin-top:14px}\n.hqlist{display:grid; gap:10px}\n.hqslot{margin-top:18px; padding-top:14px; border-top:1px solid var(--rule); scroll-margin-top:calc(var(--navH,105px) + 12px)}\n.hqh:focus{outline:none}\n.hqera{font-style:normal}\n.hqh{font-size:16px; margin:0 0 10px; display:flex; align-items:baseline; gap:8px; flex-wrap:wrap}\n.hqh small{font-weight:400; color:var(--ink3); font-size:12.5px}\n.hqmon{display:flex; align-items:flex-end; gap:3px; height:34px; margin:2px 0 3px; max-width:420px}\n.hqmon i{flex:1; background:var(--accent); opacity:.7; border-radius:1px 1px 0 0}\n.hqmon i.z{background:var(--rule); opacity:1}\n.hqmonl{display:flex; justify-content:space-between; max-width:420px; font-size:10.5px; color:var(--ink3); margin-bottom:10px}\n.hqcats{margin-bottom:10px}\n.hqpl{font-style:normal; font-size:10px; font-weight:700; color:var(--accent); margin-left:4px; border:1px solid currentColor; border-radius:3px; padding:0 3px}\n.chip.on .hqpl{color:inherit}\n@media (max-width:640px){\n  .qc{padding:13px 14px 12px} .qc.on{box-shadow:none}\n  .qc-rl{display:none}\n  .qc-hd{flex-wrap:wrap; row-gap:4px}\n  .qc-who, .qc-pt, .qc-src{flex:none}\n  .hqhead{padding:14px 14px 2px}\n  .hqfrow{grid-template-columns:1fr; gap:5px; padding:8px 0}\n  .hqfrl{padding-top:0}\n  .hqgrp{flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; padding-bottom:2px}\n  .hqgrp::-webkit-scrollbar{display:none}\n  .hqgrp button{flex:none}\n  .hqcats{flex-wrap:nowrap; overflow-x:auto; padding-bottom:4px; scrollbar-width:none} .hqcats .chip{flex:none}\n}\n@media (max-width:560px){\n  .hqbar input{flex-basis:100%}\n  .hqctl{width:100%}\n  .hqctl select{flex:1 1 auto; width:auto}\n  .hqseg{flex:1 1 100%; order:2}\n  .hqseg button{flex:1 1 auto; padding:0 6px}\n  .hqmeta{width:100%; margin-left:0}\n  .hqmeta span{flex:1 1 0; text-align:center}\n}\n"; document.head.appendChild(st); })();
/* =====================================================================
   확장 기능 자리 (2026-12-04): 의정 성적표 · 예산 한눈에 · 의회 살림
   각 기능은 자기 파일(fx_report.js / fx_budget.js / fx_council.js)에서
   FX.page[kind] = function(arg){...}   (#/성적표[/의원코드] · #/예산[/지역] · #/의회[/지역])
   FX.slot[kind] = function(el, data){...} (사람 화면·동네 한 장 안의 칸)
   을 등록한다. 등록이 없으면 칸은 비어 있고 화면은 '준비 중'을 보인다.
   ===================================================================== */
window.FX = window.FX || {page:{}, slot:{}};
/* 공통 규칙 (2026-12-04): hidden 속성은 어떤 클래스의 display보다 우선한다.
   .msmorebtn{display:block}처럼 display를 정한 요소는 hidden을 붙여도 그대로 보여서, 다 본 뒤에도 '더 보기'가 남고 숫자가 음수로 내려갔다.
   index.html이 캐시에 남아 있어도 적용되게 여기서도 넣는다. */
(function(){ if (document.getElementById('basecss')) return; var st = document.createElement('style'); st.id = 'basecss'; st.textContent = '[hidden]{display:none !important} .dot.dim{opacity:.18} .pnamu{display:inline-flex; align-items:center; min-height:32px; margin-top:6px; font-size:13.5px; font-weight:600; color:var(--accent); text-decoration:none} .pnamu:hover{text-decoration:underline}'; document.head.appendChild(st); })();
/* '더 보기' 버튼 문구: 남은 게 없으면 null(버튼을 그리지 않는다). step은 한 번에 더 보이는 수 */
function moreText(rem, step, unit){ rem = Math.max(0, rem|0); if (!rem) return null; var n = Math.min(step, rem); return n+(unit||'건')+' 더 보기'+(rem > n ? ' <span class="muted">(남은 '+rem.toLocaleString()+(unit||'건')+')</span>' : ''); }
function fxSlot(kind, data){ var a = ''; for (var k in data) if (data[k]!=null) a += ' data-'+k+'="'+esc(String(data[k]))+'"'; return '<div class="fxslot" data-fx="'+kind+'"'+a+'></div>'; }
function fxFill(root){ [].forEach.call((root||document).querySelectorAll('.fxslot[data-fx]'), function(el){ if (el._fx) return; var f = FX.slot[el.dataset.fx]; if (!f) return; el._fx = 1; try{ f(el, el.dataset); }catch(e){ el.innerHTML = ''; } }); }
/* 사람 화면·동네 한 장에서 칸 안 링크로 나갔다가 뒤로 오면 보던 자리로 */
document.addEventListener('click', function(e){
  var a = e.target.closest && e.target.closest('#app .fxslot a[href^="#"], #app .pfoot a[href^="#"]'); if (!a) return;
  var h = location.hash||''; try{ h = decodeURIComponent(h); }catch(x){}
  if (!/^#\/(my|단체장)\//.test(h)) return;
  try{ sessionStorage.setItem('dg_ret', JSON.stringify({h:h, y:Math.round(window.scrollY), t:(a.getAttribute('href')||'')})); }catch(x){}
}, true);
function fxRestore(){
  var r = null; try{ r = JSON.parse(sessionStorage.getItem('dg_ret')||'null'); }catch(e){}
  if (!r) return; var h = location.hash||''; try{ h = decodeURIComponent(h); }catch(e){}
  if (r.h!==h) return; sessionStorage.removeItem('dg_ret');
  setTimeout(function(){ window.scrollTo(0, r.y); var a = [].filter.call(APP.querySelectorAll('a[href]'), function(x){ return x.getAttribute('href')===r.t; })[0]; if (a) try{ a.focus({preventScroll:true}); }catch(e){} }, 450);
}
function fxRoute(kind, arg){
  var f = FX.page[kind]; try{ arg = arg ? decodeURIComponent(arg) : null; }catch(e){}
  if (!f){ APP.innerHTML = '<div class="skel">이 화면은 준비 중이에요.</div>'; return; }
  try{ f(arg); }catch(e){ APP.innerHTML = '<div class="skel">화면을 그리지 못했어요.</div>'; }
}
var HQ = null, HQ_P = null;
function loadHQ(){
  if (HQ && HQ.available) return Promise.resolve(HQ);
  if (HQ_P) return HQ_P;
  return HQ_P = Promise.all([loadLocal(), fetch('local/hq.json?v='+LOCAL_V).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; })]).then(function(a){
    var L = a[0], J = a[1] || {meta:{}, p:[], q:[]}, who = {};
    headUniq(L).forEach(function(z){ var x = z.x; who['h|'+x.name+'|'+x.area] = {gone:x.gone||null, kind:'head', name:x.name, party:x.party, photo:x.photo||null, role:x.area+' '+x.title, area:x.area, sidos:[z.sido], href:headHref(z.cd, (L.heads[z.cd]||[]).length>1 ? z.i : null)+'/전체/발언', jump:'p-say-0', cd:z.cd, pcats:(x.pledges||[]).map(function(p){ return plMain(p.t); })}; });
    (D.govs||[]).forEach(function(g){ var job = (L.govp[g.region]||{}).job || ''; who['g|'+g.key] = {kind:'gov', name:g.name, party:g.party, photo:g.photo||null, role:/(시장|지사)$/.test(job) ? job : g.region+(/도$/.test(g.region) ? '지사' : '장'), area:g.region, sidos:g.lofinKeys||[g.key], href:govHref(g.key)+'/전체/발언', jump:'p-say-g', key:g.key, pcats:(g.pledges||[]).map(function(p){ return PL_MAP[p.cat]||p.cat; })}; });
    var Q = [], byK = {};
    (J.q||[]).forEach(function(r){ var k = J.p[r[0]], w = who[k]; if (!w) return; var q = {i:Q.length, k:k, w:w, s:r[1], d:r[2], ms:r[3], mu:r[4], mt:r[5], n:r[6]||1, cat:plMain(r[1])}; Q.push(q); (byK[k] = byK[k] || []).push(q); });
    HQ = {available:!!a[1], meta:J.meta||{}, Q:Q, byK:byK, who:who, nPeople:Object.keys(byK).length};
    if (!HQ.available) HQ_P = null;   /* 못 받았으면 다음에 다시 받는다 */
    return HQ;
  }).catch(function(e){ HQ_P = null; throw e; });
}
function hqToday(){ return new Date(Date.now()+9*3600e3).toISOString().slice(0,10); }
function hqDate(d){
  if (!d) return '';
  var t = hqToday(), diff = Math.round((Date.parse(t)-Date.parse(d))/864e5), p = d.split('-');
  if (diff===0) return '오늘'; if (diff===1) return '어제'; if (diff>1 && diff<7) return diff+'일 전';
  return (p[0]!==t.slice(0,4) ? p[0]+'년 ' : '')+(+p[1])+'월 '+(+p[2])+'일';
}
function hqDay(d){
  var p = d.split('-'), wd = '일월화수목금토'.charAt(new Date(Date.UTC(+p[0], +p[1]-1, +p[2])).getUTCDay()), t = hqToday();
  var lab = (p[0]!==t.slice(0,4) ? p[0]+'년 ' : '')+(+p[1])+'월 '+(+p[2])+'일 '+wd+'요일';
  var r = hqDate(d); return /오늘|어제|전$/.test(r) ? r+' · '+lab : lab;
}
function hqHi(s, v){ var e = esc(s); if (!v) return e; var ev = esc(v); return e.split(ev).join('<mark>'+ev+'</mark>'); }
/* 발언 카드 한 장 (2026-12-05: 국회의원 발언 카드와 같은 형식). withWho=false면 사람 화면 안(누가 말했는지 이미 보이는 곳) */
function hqPh(w){ return w.photo?'<span class="qc-ph"><img class="fact-portrait" src="'+esc(w.photo)+'" alt="" width="40" height="48" loading="lazy" decoding="async" onerror="this.parentElement.remove()"></span>':''; }
(function(){ if (document.getElementById('tdcss')) return; var st = document.createElement('style'); st.id = 'tdcss'; st.textContent = '.qc-tx[aria-expanded="false"]{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}.hqlede .ui-info.inl{vertical-align:-4px}#unote .ui-info.inl{vertical-align:-5px}.umbar .ui-info.inl{flex:none}'; document.head.appendChild(st); })();
function hqCard(q, withWho, hi){
  var w = q.w, era = q.d < '2026-06-04' ? '후보 때' : q.d < '2026-07-01' ? '당선인 때' : '', tg = '';
  if (q.cat!=='기타') tg += '<span>'+esc(q.cat)+'</span>';
  if (era) tg += '<span class="hqera" title="민선 9기 취임(2026-07-01) 전에 한 말">'+era+'</span>';
  var h = '<article class="qc" data-surface="editorial" data-qi="'+q.i+'"><header class="qc-hd">';
  if (withWho) h += '<a class="qc-who rc" data-r="link" href="'+w.href+'" data-hqjump="'+w.jump+'">'+hqPh(w)+'<span class="qc-nm">'+hqHi(w.name, hi)+'</span><span class="qc-pt">'+UI.psq(w.party)+''+esc(w.party||'무소속')+'</span></a><span class="qc-rl">'+hqHi(w.role, hi)+'</span>';
  h += '<span class="qc-src" title="'+esc(q.ms||'')+(q.n>1 ? ' 외 '+(q.n-1)+'곳' : '')+'">'+esc(q.ms||'언론')+'</span><time datetime="'+esc(q.d)+'" title="기사 보도일">'+esc(q.d)+'</time></header>';
  h += '<button type="button" class="qc-tx rc" data-r="inset" data-hqx data-quote aria-expanded="false"><span class="qc-mk">“</span><span class="qc-bd">'+hqHi(q.s, hi)+'</span><span class="qc-mk cl">”</span></button>';
  h += '<div class="qc-ft"><div class="qc-tg">'+tg+'</div><a class="qc-lnk rc" data-r="link" href="'+esc(q.mu)+'" target="_blank" rel="noopener" title="'+esc(q.mt||'')+'">원문 ↗</a><button type="button" class="qc-more rc" data-r="link" data-hqx aria-expanded="false">기사 보기<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button></div>';
  return h+'</article>';
}
/* 카드 펼침: 이 발언이 실린 기사 */
function hqBody(q, inOwn){
  var w = q.w;
  return '<div class="qc-x"><div class="qc-xh">이 발언이 실린 기사</div><a class="qc-art rc" data-r="compact" href="'+esc(q.mu)+'" target="_blank" rel="noopener"><b>'+esc(q.mt||'기사 제목 없음')+'</b><span>'+esc(q.ms||'')+' · '+esc(q.d)+' 보도</span></a>'
    + (q.n>1 ? '<p class="qc-xn">같은 말을 실은 기사가 '+(q.n-1)+'곳 더 있어요. 가장 완전한 문장을 실은 기사 하나로 묶었어요.</p>' : '')
    + '<div class="qc-xl"><a class="rc" data-r="link" href="'+esc(q.mu)+'" target="_blank" rel="noopener">기사 원문 보기 ↗</a>'+(inOwn ? '' : '<a class="rc" data-r="link" href="'+w.href+'" data-hqjump="'+w.jump+'">'+esc(w.name)+'의 발언 모두 보기</a>')+'</div></div>';
}
document.addEventListener('click', function(e){
  var b = e.target.closest && e.target.closest('[data-hqx]'); if (!b || !HQ) return;
  var c = b.closest('.qc'), q = c && HQ.Q[+c.dataset.qi]; if (!q) return;
  var on = !c.classList.contains('on'); c.classList.toggle('on', on);
  c.querySelectorAll('[data-hqx]').forEach(function(x){ x.setAttribute('aria-expanded', on ? 'true' : 'false'); });
  var x = c.querySelector('.qc-x'); if (!on){ if (x) x.remove(); return; }
  if (!x){ var sl = c.closest('.hqslot'); c.insertAdjacentHTML('beforeend', hqBody(q, !!(sl && sl.dataset.mode!=='mini'))); hqBindJump(c); }
});
function hqBindJump(root, onGo){
  root.querySelectorAll('[data-hqjump]').forEach(function(a){ if (a._hqj) return; a._hqj = 1; a.addEventListener('click', function(){ window.HQ_JUMP = a.dataset.hqjump; try{ sessionStorage.setItem('dg_jump', a.dataset.hqjump); }catch(e){} if (onGo) onGo(a); }); });
}
/* 발언 칸으로 이동해 왔으면: 내용을 채운 뒤 고정 메뉴 아래로 맞추고 제목에 포커스 */
function hqLanded(el){
  if (window.HQ_JUMP!==el.id) return; window.HQ_JUMP = null;
  requestAnimationFrame(function(){ el.scrollIntoView({block:'start'}); var hd = el.querySelector('.hqh'); if (hd){ hd.setAttribute('tabindex','-1'); try{ hd.focus({preventScroll:true}); }catch(e){} } });
}
/* 달마다 실린 발언 (최근 12개월) */
function hqMonths(list){
  var t = hqToday(), y = +t.slice(0,4), m = +t.slice(5,7), ms = [];
  for (var i = 11; i >= 0; i--){ var mm = m-i, yy = y; while (mm < 1){ mm += 12; yy--; } ms.push(yy+'-'+(mm<10?'0':'')+mm); }
  var c = {}; list.forEach(function(q){ var k = (q.d||'').slice(0,7); c[k] = (c[k]||0)+1; });
  var mx = Math.max.apply(null, ms.map(function(k){ return c[k]||0; })) || 1;
  return '<div class="hqmon" role="img" aria-label="최근 12개월 달마다 실린 발언 수">'+ms.map(function(k){ var v = c[k]||0; return '<i'+(v?'':' class="z"')+' style="height:'+(v ? Math.max(8, v/mx*100) : 4)+'%" title="'+(+k.slice(5))+'월 '+v+'건"></i>'; }).join('')+'</div><div class="hqmonl"><span>'+(+ms[0].slice(5))+'월</span><span>달마다 실린 발언</span><span>'+(+ms[11].slice(5))+'월</span></div>';
}
/* 사람 화면·동네 한 장의 자리 (비동기로 채운다) */
function hqSlot(k, mode, id){ return '<div class="hqslot" id="'+id+'" data-hk="'+esc(k)+'" data-mode="'+mode+'"><div class="skel" style="height:72px"></div></div>'; }
function fillHQ(root){
  var slots = [].slice.call(root.querySelectorAll('.hqslot')); if (!slots.length) return;
  return loadHQ().then(function(H){
    slots.forEach(function(el){
      if (!el.isConnected) return;
      var k = el.dataset.hk, mode = el.dataset.mode, w = H.who[k], list = H.byK[k] || [];
      if (!w){ el.remove(); return; }
      var upd = H.meta.gen ? '마지막 갱신 '+esc(H.meta.gen) : '';
      if (mode==='mini'){
        if (!list.length){ el.remove(); return; }
        el.innerHTML = '<h4 class="hqh">최근에 한 말 <small>언론 기사 본문 인용</small></h4><div class="hqlist">'+list.slice(0,2).map(function(q){ return hqCard(q, false); }).join('')+'</div><div class="pfoot rowset"><a class="rc" data-r="compact" href="'+w.href+'" data-hqjump="'+w.jump+'">'+esc(w.name)+'의 발언 '+list.length+'건 모두 보기</a></div>';
        hqBindJump(el); hqLanded(el); return;
      }
      if (!list.length && w.gone){ el.innerHTML = '<h4 class="hqh">언론 발언</h4><p class="muted">'+esc(w.gone.why)+'해 발언을 더 모으지 않아요. '+esc(w.gone.acting||'')+(w.gone.next?' 체제이고, '+esc(w.gone.next)+'에서 새 군수를 뽑아요.':'')+'</p>'; hqLanded(el); return; }
      if (!list.length){ el.innerHTML = '<h4 class="hqh">언론 발언</h4><p class="muted">최근 기사 본문에서 '+esc(w.name)+' '+esc(w.kind==='gov'?'시·도지사':'단체장')+'의 직접 인용을 아직 찾지 못했어요. 이름과 직함이 함께 적힌 말만 모아서, 보도가 적으면 비어 있을 수 있어요. 매일 아침 새 기사를 확인해요.</p>'; hqLanded(el); return; }
      var st = {cat:'', more:0}, pc = {}; (w.pcats||[]).forEach(function(c2){ pc[c2] = 1; });
      var cc = {}; list.forEach(function(q){ if (q.cat!=='기타') cc[q.cat] = (cc[q.cat]||0)+1; });
      var cats = Object.keys(cc).sort(function(a,b){ return cc[b]-cc[a]; });
      var d0 = list[list.length-1].d, d1 = list[0].d;
      var h = '<h4 class="hqh">언론 발언 <b class="tn">'+list.length+'건</b> <small>'+esc(hqDate(d0))+(d0!==d1?'부터 '+esc(hqDate(d1))+'까지':'')+' 기사 · 최신순'+(upd?' · '+upd:'')+'</small></h4>';
      if (cats.length >= 2) h += '<div class="chiprow hqcats" role="group" aria-label="분야로 거르기"><button class="chip sm on" data-c="" aria-pressed="true">전체 '+list.length+'</button>'+cats.map(function(c2){ return '<button class="chip sm" data-c="'+esc(c2)+'" aria-pressed="false"><i class="psw" style="background:'+PCOL7[c2]+'"></i>'+esc(c2)+' '+cc[c2]+(pc[c2]?'<i class="hqpl" title="공약에도 있는 분야">공약</i>':'')+'</button>'; }).join('')+'</div>';
      h += '<div class="hqlist" aria-live="polite"></div><button class="msmorebtn hqmore" hidden></button><p class="fine">한 사람당 최근 기사 인용 최대 40건. 날짜는 보도일이에요. 말한 사람이 이름과 직함으로 분명한 인용만 실었어요. 여러 매체가 같은 말을 실으면 가장 완전한 문장을 실은 기사 하나로 묶고, 그 기사로 연결해요. 분야는 말에 나온 낱말로 나눠서 틀릴 수 있어요.</p>';
      el.innerHTML = h;
      var box = el.querySelector('.hqlist'), mb = el.querySelector('.hqmore');
      function draw(){
        var L2 = list.filter(function(q){ return !st.cat || q.cat===st.cat; }), lim = 5 + st.more*10;
        box.innerHTML = L2.slice(0, lim).map(function(q){ return hqCard(q, false); }).join('');
        var mt = moreText(L2.length - lim, 10); mb.hidden = !mt; mb.innerHTML = mt || '';
        el.querySelectorAll('.hqcats [data-c]').forEach(function(b){ var on = b.dataset.c===st.cat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on?'true':'false'); });
      }
      mb.addEventListener('click', function(){ if (mb.hidden) return; var n0 = box.children.length; st.more++; draw(); if (mb.hidden){ var nx = box.children[n0]; var a2 = nx && nx.querySelector('a'); if (a2){ a2.focus({preventScroll:true}); nx.scrollIntoView({block:'nearest'}); } } });
      var cr = el.querySelector('.hqcats'); if (cr) cr.addEventListener('click', function(e){ var b = e.target.closest('[data-c]'); if (!b) return; st.cat = b.dataset.c; st.more = 0; draw(); });
      draw(); hqLanded(el);
    });
  }).catch(function(){ slots.forEach(function(el){ if (el.isConnected) el.innerHTML = '<p class="muted">발언을 불러오지 못했어요.</p>'; }); });
}
/* 단체장 발언 탭 (#/단체장발언) — 2026-12-05 국회의원 발언 탭(말말말)과 같은 형식 */
var HQS = {q:'', sido:'', lvl:'', cat:'', mine:0, more:0, sort:'new'};
var HQ_SORTS = [['new','최신순','최신 발언부터'],['old','오래된순','가장 오래된 발언부터'],['name','단체장 가나다순','이름 가나다 · 같은 사람은 최신순'],['area','지역순','시·도와 시·군·구 가나다 · 같은 곳은 최신순'],['media','매체순','매체 이름 가나다 · 같은 매체는 최신순'],['long','발언 긴 순','문장이 긴 발언부터'],['news','같은 말 실은 매체 많은 순','여러 매체가 함께 실은 발언부터']];
function renderHeadQuotes(){
  document.title = '단체장 발언 · 정치인 도감';
  APP.innerHTML = '<div class="skel">발언을 불러오는 중이에요…</div>';
  loadHQ().then(function(H){
    if (!stillOn(/^#\/단체장발언/)) return;
    var L = LOCAL, my = myPlace(), myKeys = {};
    if (my && my.cd){ (L.heads[my.cd]||[]).forEach(function(x){ myKeys['h|'+x.name+'|'+x.area] = 1; }); var sd = my.cd.charAt(0)==='#' ? my.cd.slice(1) : (D.basic[my.cd]||{}).sido; if (sd) myKeys['g|'+govKeyOf(sd)] = 1; }
    if (!my) HQS.mine = 0;
    if (!HQ_SORTS.some(function(s){ return s[0]===HQS.sort; })) HQS.sort = 'new';
    var nGov = Object.keys(H.byK).filter(function(k){ return k.charAt(0)==='g'; }).length;
    var latest = H.Q.reduce(function(m, q){ return q.d > m ? q.d : m; }, '');
    var fine = '날짜는 기사 보도일 · 사람마다 최근 기사에서 최대 40건 · 시·도지사 '+nGov+'명, 시장·군수·구청장 '+(H.nPeople-nGov)+'명의 말 · 매일 아침 9시에 새 기사를 더해요'+(H.meta.gen?' (마지막 갱신 '+esc(H.meta.gen)+')':'');
    UI.note('hq', '단체장 발언', {how:['카드를 누르면 그 발언이 실린 기사가 나와요. 긴 발언은 4줄까지 보이고 누르면 전부 보여요.'], basis:['시·도지사와 시장·군수·구청장이 한 말 가운데 언론 기사 본문에서 가져온 따옴표 안의 발언 원문이에요.', '말한 사람이 이름과 직함으로 분명한 인용만 모았어요.']});
    var h = '<div class="hqv"><h1 class="rec-title">단체장 발언</h1>'+UI.recordSwitch('speech','head');
    if (!H.Q.length){ APP.innerHTML = h+'<div class="hqhead"><div class="hqthd"><h2>말말말</h2></div><p class="hqlede">아직 모은 발언이 없어요. 내일 아침 갱신 뒤에 다시 와 주세요.</p><p class="hqfine">'+fine+'</p></div></div>'; return; }
    h += '<div class="hqbar"><input type="search" id="hqq" placeholder="발언·단체장 이름·지역 검색" aria-label="발언 찾기 (말·이름·지역)" autocomplete="off">'
      + '<span class="hqctl"><select id="hqsort" aria-label="발언 정렬 기준" title="정렬 기준">'+HQ_SORTS.map(function(s){ return '<option value="'+s[0]+'">'+s[1]+'</option>'; }).join('')+'</select>'
      + '<span class="hqseg" id="hql" role="group" aria-label="직책"></span></span>'
      + '</div>';
    h += '<div class="hqhead"><div class="hqthd"><h2>수집한 발언</h2></div>'
      + '<p class="hqlede">기사 본문 직접 인용'+UI.infoBtn('hq', '단체장 발언')+'</p>'
      + '<p class="vz-meta hqfine">최신 보도 '+esc(latest)+(H.meta.gen?' · 갱신 '+esc(H.meta.gen):'')+'</p>'
      + '<div class="hqfrow"><span class="hqfrl">분야</span><div class="hqgrp" id="hqc" role="group" aria-label="분야"></div></div>'
      + '<div class="hqfrow"><span class="hqfrl">지역</span><div class="hqgrp" id="hqsd" role="group" aria-label="지역"></div></div>'
      + '<div class="hqcnt" id="hqn" aria-live="polite"></div></div>'
      + '<div class="hqgrid" id="hqout"></div><div id="hqmorew"></div>'
      + '<section class="ui-more"><h2 class="ui-h2">더 살펴보기</h2><div class="ui-list rowset">'+UI.row({href:'#/발언', t:'발언 모아 보기', s:'국회의원, 대통령, 장관의 말까지 한 번에', cls:'sm'})+UI.row({href:'#/공약', t:'공약 찾기', s:'당선 때 한 약속 검색', cls:'sm'})+'</div></section>'
      + UI.src('<p class="ui-fine">'+fine+'</p>', '보도일 · 수집 범위 · 갱신')+'</div>';
    APP.innerHTML = h;
    var qi = document.getElementById('hqq'), so = document.getElementById('hqsort'); qi.value = HQS.q; so.value = HQS.sort;
    function base(skip){
      var v = HQS.q.trim();
      return H.Q.filter(function(q){ var w = q.w;
        if (skip!=='lvl' && HQS.lvl && w.kind!==HQS.lvl) return false;
        if (skip!=='sido' && HQS.sido && w.sidos.indexOf(HQS.sido)<0) return false;
        if (skip!=='sido' && HQS.mine && !myKeys[q.k]) return false;
        if (skip!=='cat' && HQS.cat && q.cat!==HQS.cat) return false;
        if (v && (q.s+' '+w.name+' '+w.role+' '+w.sidos.join(' ')).indexOf(v)<0) return false;
        return true; });
    }
    function areaKey(w){ return (w.sidos[0]||'')+' '+(w.kind==='gov' ? '' : w.area); }
    function sorted(A){
      var s = HQS.sort, B2 = A.slice(), ko = function(a, b){ return String(a).localeCompare(String(b), 'ko'); }, nw = function(a, b){ return a.d < b.d ? 1 : a.d > b.d ? -1 : a.i - b.i; };
      if (s==='old') return B2.sort(function(a, b){ return a.d < b.d ? -1 : a.d > b.d ? 1 : a.i - b.i; });
      if (s==='name') return B2.sort(function(a, b){ return ko(a.w.name, b.w.name) || nw(a, b); });
      if (s==='area') return B2.sort(function(a, b){ return ko(areaKey(a.w), areaKey(b.w)) || nw(a, b); });
      if (s==='media') return B2.sort(function(a, b){ return ko(a.ms||'', b.ms||'') || nw(a, b); });
      if (s==='long') return B2.sort(function(a, b){ return b.s.length - a.s.length || nw(a, b); });
      if (s==='news') return B2.sort(function(a, b){ return (b.n||1) - (a.n||1) || nw(a, b); });
      return B2.sort(nw);
    }
    function btn(attr, val, label, n, on){ return '<button '+attr+'="'+esc(val)+'" aria-pressed="'+(on?'true':'false')+'">'+label+(n!=null ? ' <em>'+n.toLocaleString()+'</em>' : '')+'</button>'; }
    function draw(){
      var ae = document.activeElement, fg = ae && ae.closest && ae.closest('.hqgrp, .hqseg') ? [ae.parentNode.id, ae.getAttribute('data-c')!=null ? 'data-c' : ae.getAttribute('data-s')!=null ? 'data-s' : 'data-l', ae.getAttribute('data-c')||ae.getAttribute('data-s')||ae.getAttribute('data-l')||''] : null;
      var fMore = ae && ae.id==='hqMore', fClr = ae && /hqclr/.test(ae.id||''), nOld = document.querySelectorAll('#hqout .qc').length;
      /* 분야 */
      var Bc = base('cat'), cc = {}; Bc.forEach(function(q){ if (q.cat!=='기타') cc[q.cat] = (cc[q.cat]||0)+1; });
      if (HQS.cat && !cc[HQS.cat]) HQS.cat = '';
      document.getElementById('hqc').innerHTML = btn('data-c', '', '전체', Bc.length, !HQS.cat)+Object.keys(PCOL7).filter(function(c2){ return cc[c2]; }).map(function(c2){ return btn('data-c', c2, esc(c2), cc[c2], HQS.cat===c2); }).join('');
      /* 지역 */
      var Bs = base('sido'), sc = {}, nMy = 0; Bs.forEach(function(q){ q.w.sidos.forEach(function(s2){ sc[s2] = (sc[s2]||0)+1; }); if (myKeys[q.k]) nMy++; });
      document.getElementById('hqsd').innerHTML = btn('data-s', '', '전국', Bs.length, !HQS.sido && !HQS.mine)+(my ? btn('data-s', '__my', '우리 동네', nMy, !!HQS.mine) : '')+RP_SIDO.filter(function(s2){ return sc[s2] || HQS.sido===s2; }).map(function(s2){ return btn('data-s', s2, esc(s2), sc[s2]||0, HQS.sido===s2 && !HQS.mine); }).join('');
      /* 직책 */
      var Bl = base('lvl'), lc = {gov:0, head:0}; Bl.forEach(function(q){ lc[q.w.kind]++; });
      document.getElementById('hql').innerHTML = [['','전체',Bl.length],['gov','시·도지사',lc.gov],['head','시장·군수·구청장',lc.head]].map(function(x){ return btn('data-l', x[0], x[1], x[2], HQS.lvl===x[0]); }).join('');
      var R2 = sorted(base()), so2 = HQ_SORTS.filter(function(s){ return s[0]===HQS.sort; })[0];
      var any = HQS.q.trim() || HQS.sido || HQS.lvl || HQS.cat || HQS.mine;
      document.getElementById('hqn').innerHTML = '<b>'+R2.length.toLocaleString()+'</b>건 <span>· '+new Set(R2.map(function(q){ return q.k; })).size+'명</span>'+(any?' <button class="hqclr" id="hqclr">조건 지우기</button>':'')+'<span class="hqord">'+so2[1]+'</span>';
      var lim = 30 + HQS.more*30, hi = HQS.q.trim();
      var out = document.getElementById('hqout');
      out.innerHTML = R2.length ? R2.slice(0, lim).map(function(q){ return hqCard(q, true, hi); }).join('') : '<p class="muted" style="margin:24px 0">조건에 맞는 발언이 없어요.'+(any?' <button class="hqclr" id="hqclr2">조건 지우기</button>':'')+'</p>';
      var mt2 = moreText(R2.length - lim, 30);
      document.getElementById('hqmorew').innerHTML = mt2 ? '<button class="msmorebtn hqmorebtn" id="hqMore">'+mt2+'</button>' : '';
      hqBindJump(out, function(a){ HQS.retY = window.scrollY; HQS.retI = [].indexOf.call(out.querySelectorAll('.qc-who'), a); });
      var mb = document.getElementById('hqMore'); if (mb) mb.onclick = function(){ HQS.more++; draw(); };
      if (fg){ var box = document.getElementById(fg[0]); var fb = box && ([].filter.call(box.querySelectorAll('button'), function(x){ return x.getAttribute(fg[1])===fg[2]; })[0] || box.querySelector('button')); if (fb) fb.focus({preventScroll:true}); }
      else if (fMore){ var nc = document.querySelectorAll('#hqout .qc')[nOld]; var nl = nc && (nc.querySelector('.qc-who') || nc.querySelector('.qc-tx')); if (nl){ nl.focus({preventScroll:true}); nc.scrollIntoView({block:'nearest'}); } }
      else if (fClr) qi.focus();
      [document.getElementById('hqclr'), document.getElementById('hqclr2')].forEach(function(b){ if (b) b.onclick = function(){ HQS.q = ''; HQS.sido = ''; HQS.lvl = ''; HQS.cat = ''; HQS.mine = 0; HQS.more = 0; qi.value = ''; draw(); }; });
    }
    var t0; qi.addEventListener('input', function(){ clearTimeout(t0); t0 = setTimeout(function(){ HQS.q = qi.value; HQS.more = 0; draw(); }, 140); });
    so.addEventListener('change', function(){ HQS.sort = so.value; HQS.more = 0; draw(); });
    document.getElementById('hql').addEventListener('click', function(e){ var b = e.target.closest('[data-l]'); if (!b) return; HQS.lvl = b.dataset.l; HQS.more = 0; draw(); });
    document.getElementById('hqc').addEventListener('click', function(e){ var b = e.target.closest('[data-c]'); if (!b) return; HQS.cat = b.dataset.c; HQS.more = 0; draw(); });
    document.getElementById('hqsd').addEventListener('click', function(e){ var b = e.target.closest('[data-s]'); if (!b) return; var v = b.dataset.s; if (v==='__my'){ HQS.mine = 1; HQS.sido = ''; } else { HQS.mine = 0; HQS.sido = v; } HQS.more = 0; draw(); });
    draw();
    /* 사람 화면에 갔다가 뒤로 오면: 보던 자리와 누른 카드로 */
    if (HQS.retY!=null){ var ry = HQS.retY, ri = HQS.retI; HQS.retY = null; requestAnimationFrame(function(){ window.scrollTo(0, ry); var w2 = document.querySelectorAll('#hqout .qc-who')[ri]; if (w2) try{ w2.focus({preventScroll:true}); }catch(e){} }); }
  }).catch(function(){ APP.innerHTML = '<div class="skel">발언을 불러오지 못했어요.</div>'; });
}
