/* fx_council.js — 의회 살림 (2026-12-04)
   전국 지방의회 243곳(광역 17 + 기초 226)의 의회 관련 경비를 같은 유형끼리 견줘 보여 준다.
   자료: local/council.json (scripts/build_council.mjs ← 지방재정365 재정데이터셋)
   라우트: #/의회 (고르기, 내 동네가 있으면 그 의회) · #/의회/{시군구코드 7자리|시도키}
   칸: FX.slot.council(el, {cd} | {sido})
   영남일보 「대구경북 9대 지방의회 업무추진비 전수조사」(2026-06-20)의 보는 법을 전국 공개 자료로 옮겼다.
   기사는 실제 사용내역 합산, 이 화면의 비교는 예산 편성액과 결산 합계라서 기준이 다르다는 점을 화면마다 밝힌다. */
(function(){
'use strict';
var V = 1;
var CJ = null, CJ_P = null;
function loadCouncil(){
  if (CJ) return Promise.resolve(CJ);
  if (CJ_P) return CJ_P;
  return CJ_P = fetch('local/council.json?v='+V).then(function(r){ if (!r.ok) throw new Error('council '+r.status); return r.json(); }).then(function(j){ CJ = j; return j; }).catch(function(e){ CJ_P = null; throw e; });
}

/* ---------- 스타일 ---------- */
(function(){ if (document.getElementById('fxcouncilcss')) return; var st = document.createElement('style'); st.id = 'fxcouncilcss'; st.textContent = [
'.fc-hd{padding:22px 0 4px} .fc-hd h1{font-size:clamp(26px,3.6vw,38px)} .fc-hd .lead{max-width:780px; margin-top:6px; line-height:1.6}',
'.fc-sec{margin-top:26px} .fc-sec>h2{font-size:19px; margin:0 0 4px; letter-spacing:-.02em} .fc-sec>.fc-sub{font-size:13px; color:var(--ink2); margin:0 0 10px; line-height:1.6; max-width:820px}',
'.fc-box{border:1px solid var(--rule); border-radius:8px; background:var(--panel); padding:14px 16px; min-width:0}',
'.fc-box h3{font-size:15px; margin:0 0 2px} .fc-box .fc-cap{font-size:12.5px; color:var(--ink2); line-height:1.5; margin:0 0 6px}',
'.fc-grid{display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px}',
'.fc-grid3{display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px}',
'@media (max-width:1000px){ .fc-grid3{grid-template-columns:repeat(2,minmax(0,1fr))} }',
'@media (max-width:700px){ .fc-grid,.fc-grid3{grid-template-columns:1fr} }',
/* 점 그림 */
'.fc-strip{margin:6px 0 2px}',
'.fc-srow{position:relative; height:20px; font-size:12px; line-height:20px}',
'.fc-srow span{position:absolute; top:0; white-space:nowrap}',
'.fc-srow .me{font-weight:700; color:var(--ink)}',
'.fc-srow .md{color:var(--ink2)}',
'.fc-sdots{position:relative; margin:4px 0}',
'.fc-sdots i{position:absolute; width:7px; height:7px; margin:-3.5px 0 0 -3.5px; border-radius:50%; background:var(--vz-all,var(--ink3)); opacity:.9}',
'.fc-sdots b{position:absolute; width:10px; height:10px; margin:-6.5px 0 0 -6.5px; border-radius:1px; background:var(--vz-me,#D97706); border:1.5px solid var(--panel); transform:rotate(45deg); z-index:2}',
'.fc-sdots u{position:absolute; top:-6px; bottom:-6px; width:0; border-left:2px solid var(--ink); z-index:1}',
'.fc-sax{display:flex; justify-content:space-between; font-size:11px; color:var(--ink3); border-top:1px solid var(--rule); padding-top:2px}',
'.fc-snote{font-size:12px; color:var(--ink3); margin:4px 0 0; line-height:1.55}',
'.fc-tbl{margin-top:6px; font-size:12.5px} .fc-tbl summary{cursor:pointer; color:var(--ink2); min-height:36px; display:inline-flex; align-items:center}',
'.fc-tw{max-height:280px; overflow:auto; border:1px solid var(--rule); border-radius:4px; margin-top:4px}',
'.fc-tbl table,.fc-ct{width:100%; border-collapse:collapse; font-size:12.5px} .fc-tbl th,.fc-tbl td,.fc-ct th,.fc-ct td{padding:5px 8px; border-bottom:1px solid var(--rule2); text-align:left} .fc-tbl .r,.fc-ct .r{text-align:right; white-space:nowrap} .fc-tbl tr.on td{color:var(--accent); font-weight:700} .fc-tbl thead th{position:sticky; top:0; background:var(--panel); font-weight:700}',
'.fc-ct tr.t td{border-top:1px solid var(--rule); font-weight:700} .fc-ct td i{display:inline-block; width:10px; height:10px; border-radius:2px; margin-right:6px; vertical-align:-1px} .fc-ct td small{color:var(--ink3); font-size:11.5px; margin-left:4px}',
/* 범례·꺾은선 */
'.fc-lgw .vz-leg{margin:4px 0 4px} .fc-lgdot .vz-leg i.lg-all{border-radius:50%} .fc-lgtr .vz-leg i.lg-me{width:14px; height:3px; border-radius:2px}',
'.fc-svg{display:block; width:100%; height:auto; max-width:480px; overflow:visible} .fc-svg .x{font-size:10.5px; fill:var(--ink3)} .fc-svg .va{font-size:10.5px; font-weight:700; fill:var(--ink)}',
/* 고르기 */
'.fc-pick{border:1px solid var(--rule); border-radius:8px; background:var(--panel); padding:12px 14px; margin-top:22px}',
'.fc-pick h2{font-size:15px; margin:0 0 8px}',
'.fc-chips{display:flex; flex-wrap:wrap; gap:6px}',
'.fc-chips button,.fc-chips a{font:inherit; font-size:13px; min-height:36px; padding:6px 12px; border:1px solid var(--rule); border-radius:999px; background:var(--panel); color:var(--ink); cursor:pointer; display:inline-flex; align-items:center; text-decoration:none; box-sizing:border-box}',
'.fc-chips button[aria-pressed="true"]{background:var(--ink); color:var(--bg); border-color:var(--ink)}',
'.fc-chips a.gw{font-weight:700; border-color:var(--accent); color:var(--accent)}',
'.fc-chips a.on{background:var(--accent); color:var(--panel); border-color:var(--accent)}',
'.fc-list{margin-top:10px}',
'.fc-mine{display:flex; flex-wrap:wrap; gap:8px; margin:12px 0 0}',
'.fc-mine a{flex:1 1 240px; border:1px solid var(--rule); border-radius:8px; background:var(--panel); padding:12px 14px; color:inherit; text-decoration:none}',
'.fc-mine a b{display:block; font-size:15px} .fc-mine a span{font-size:12.5px; color:var(--ink2)} .fc-mine a:hover b,.fc-mine a:focus-visible b{text-decoration:underline}',
'.fc-mine a.cur{border-color:var(--accent)}',
/* 사용내역 확인하기 */
'.fc-links{display:flex; flex-wrap:wrap; gap:8px; margin:6px 0 4px}',
'.fc-links a,.fc-btn{font:inherit; font-size:13.5px; font-weight:600; min-height:38px; padding:7px 14px; border:1px solid var(--rule); border-radius:8px; background:var(--panel); color:var(--ink); text-decoration:none; display:inline-flex; align-items:center; gap:6px; cursor:pointer; box-sizing:border-box}',
'.fc-btn.pri{background:var(--accent); color:var(--panel); border-color:var(--accent)}',
'.fc-form{display:grid; gap:10px; margin-top:6px}',
'.fc-form fieldset{border:1px solid var(--rule); border-radius:8px; padding:10px 12px; margin:0; min-width:0} .fc-form legend{font-size:13px; font-weight:700; padding:0 4px}',
'.fc-row{display:flex; flex-wrap:wrap; gap:6px 10px; align-items:center}',
'.fc-form label{display:inline-flex; align-items:center; gap:6px; font-size:13.5px; min-height:36px}',
'.fc-form input[type=date]{font:inherit; font-size:14px; padding:5px 8px; border:1px solid var(--rule); border-radius:6px; background:var(--panel); color:var(--ink); min-height:36px; max-width:100%; box-sizing:border-box}',
'.fc-form input[type=checkbox]{width:18px; height:18px; accent-color:var(--accent); margin:0}',
'.fc-form textarea{font:inherit; font-size:13.5px; line-height:1.6; width:100%; box-sizing:border-box; min-height:260px; padding:10px 12px; border:1px solid var(--rule); border-radius:8px; background:var(--bg); color:var(--ink); resize:vertical}',
'.fc-st{font-size:12.5px; color:var(--pos); min-height:18px}',
'.fc-err{font-size:12.5px; color:var(--neg); line-height:1.5} .fc-err:empty{display:none} .fc-err:not(:empty){margin-top:6px}',
'.fc-form input[aria-invalid="true"]{border-color:var(--neg); outline:1px solid var(--neg)}',
'.fc-btn:disabled{opacity:.45; cursor:not-allowed}',
'.fc-xl{display:flex; flex-wrap:wrap; gap:8px; margin:12px 0 0} .fc-xl .chip{min-height:36px}',
'.fc-ol{margin:6px 0 0; padding-left:20px; font-size:13.5px; line-height:1.7} .fc-ol li{margin:3px 0} .fc-ol small{display:block; color:var(--ink3); font-size:11.5px; line-height:1.5}',
'.fc-ref{border:1px solid var(--rule); border-left:3px solid var(--accent); padding:12px 14px; background:var(--panel); border-radius:0 8px 8px 0; font-size:13.5px; line-height:1.65}',
'.fc-src{font-size:11.5px; color:var(--ink3); line-height:1.55; margin-top:8px} .fc-src a{color:var(--ink2)}',
'.fc-cmp{display:grid; gap:6px; margin-top:10px} .fc-cmp div{display:grid; grid-template-columns:minmax(0,8.5em) 1fr auto; gap:8px; align-items:center; font-size:12.5px} .fc-cmp em{font-style:normal; color:var(--ink2); line-height:1.35} .fc-cmp s{display:block; height:12px; border-radius:2px; background:var(--vz-hi,var(--accent)); text-decoration:none} .fc-cmp s.o{background:var(--vz-all,var(--ink3))}',
/* 칸 */
'.fc-slot{margin-top:18px; padding-top:14px; border-top:1px solid var(--rule)}',
'.fc-slot h4{font-size:16px; margin:0 0 2px; display:flex; flex-wrap:wrap; gap:4px 8px; align-items:center} .fc-slot h4 small{font-weight:400; color:var(--ink3); font-size:12.5px}',
'.fc-slot .fc-cap{font-size:12.5px; color:var(--ink2); margin:0 0 4px; line-height:1.5}',
'.fc-slot .fc-strip{max-width:640px}',
'.fc-slot .fc-one{margin:8px 0 0; font-size:13px; color:var(--ink2); line-height:1.55}',
'.fc-slot .fc-sp{margin-top:14px}',
'.fc-slot .pfoot{margin-top:10px}',
'.fc-three .ui-3{margin:12px 0 4px} .fc-three .ui-3 b{font-size:clamp(16px,4.6vw,22px); white-space:nowrap} .fc-hd .vz-meta{margin:2px 0 0}',
'.fc-warn{border-left:3px solid var(--warn); margin:10px 0 0; font-size:13.5px; line-height:1.6}',
'.fc-sec>.ui-tags{margin:2px 0 10px} .fc-box .ui-tags{margin:2px 0 6px} .fc-slot .ui-tags{margin:4px 0 4px}',
'.fc-ref h3{font-size:15px; margin:0 0 6px} .fc-look{margin-top:10px} .fc-look details.ui-acc{border-top:1px solid var(--rule2)} .fc-look details.ui-acc>summary{min-height:48px}',
'.fc-srcw{margin-top:22px} .fc-srcb h3{font-size:13px; font-weight:700; color:var(--ink2); margin:16px 0 2px} .fc-srcb h3:first-child{margin-top:2px}',
'details.fc-acc>summary{cursor:pointer; min-height:40px; display:flex; align-items:center; font-weight:700}',
'@media (max-width:640px){ .fc-box{padding:12px 13px} .fc-pick{padding:11px 12px} }'
].join('\n'); document.head.appendChild(st); })();

/* ---------- 이름·숫자 ---------- */
var SIDO_COUNCIL = {서울:'서울특별시의회', 부산:'부산광역시의회', 대구:'대구광역시의회', 인천:'인천광역시의회', 광주:'광주광역시의회', 대전:'대전광역시의회', 울산:'울산광역시의회', 세종:'세종특별자치시의회', 경기:'경기도의회', 강원:'강원특별자치도의회', 충북:'충청북도의회', 충남:'충청남도의회', 전북:'전북특별자치도의회', 전남:'전라남도의회', 경북:'경상북도의회', 경남:'경상남도의회', 제주:'제주특별자치도의회'};
var SIDO_ORDER = (typeof RP_SIDO!=='undefined' && RP_SIDO) || Object.keys(SIDO_COUNCIL);
var TYPE_LAB = {광역:'광역의회', 시:'시의회', 군:'군의회', 구:'자치구의회'};
function cName(k, e){ if (!e) return k; return e.t==='광역' ? (SIDO_COUNCIL[k]||k+'의회') : e.s+' '+e.n+'의회'; }
function man(won){ if (won==null || isNaN(won)) return '자료 없음'; if (won===0) return '0원'; if (Math.abs(won) >= 1e8){ var e8 = won/1e8; return (e8 >= 100 ? Math.round(e8).toLocaleString() : e8.toFixed(e8>=10?1:2).replace(/\.?0+$/,''))+'억 원'; } return Math.round(won/1e4).toLocaleString()+'만 원'; }
function yIdx(J, y){ return J.meta.by.indexOf(y); }
function sIdx(J, y){ return J.meta.sy.indexOf(y); }
function sumG(e, gs, yi){ var s = 0, any = false; gs.forEach(function(g){ var a = e.b[g]; if (a && a[yi]!=null){ s += a[yi]; any = true; } }); return any ? s*1000 : null; }
function allG(J){ return J.meta.grp.map(function(g){ return g[0]; }); }
var MET = {
  biz:  {lab:'업무추진비·공통경비', g:['biz','ops']},
  pay:  {lab:'의정비', g:['pay']},
  trip: {lab:'국외여비', g:['trip']},
  all:  {lab:'의회 관련 경비 전체', g:null},
  stl:  {lab:'의회 관련 경비 결산'}
};
/* 의원 1명당 값(원) */
function perM(J, e, mk, y){
  var yi = yIdx(J, y); if (yi<0) return null; var m = e.m[yi]; if (!m) return null;
  if (mk==='stl'){ var si = sIdx(J, y); if (si<0 || e.st[si]==null) return null; return e.st[si]*1000/m; }
  var t = sumG(e, MET[mk].g || allG(J), yi); return t==null ? null : t/m;
}
function total(J, e, mk, y){
  if (mk==='stl'){ var si = sIdx(J, y); return si<0 || e.st[si]==null ? null : e.st[si]*1000; }
  var yi = yIdx(J, y); return yi<0 ? null : sumG(e, MET[mk].g || allG(J), yi);
}
function median(a){ a = a.filter(function(v){ return v!=null && !isNaN(v); }).sort(function(x,y){ return x-y; }); if (!a.length) return null; var h = a.length>>1; return a.length%2 ? a[h] : (a[h-1]+a[h])/2; }
function peers(J, t){ return Object.keys(J.c).filter(function(k){ return J.c[k].t===t; }); }
function lastBy(J){ return J.meta.by[J.meta.by.length-1]; }
function lastSy(J){ return J.meta.sy[J.meta.sy.length-1]; }
function gaSort(J, keys){ return keys.slice().sort(function(a,b){ return cName(a, J.c[a]).localeCompare(cName(b, J.c[b]), 'ko'); }); }
/* 주소의 인자를 의회 키로 */
function keyOfArg(J, a){
  if (!a) return null; a = String(a).trim();
  if (a==='#세종' || a==='세종시') return '세종'; if (a==='#제주' || a==='제주도') return '제주';
  if (J.c[a]) return a;
  if (a==='전남광주') return '전남광주';
  return null;
}

/* ---------- 공통 부품(ui.js·viz.js)을 쓰되, 없을 때도 화면이 깨지지 않게 ---------- */
function N(key, title, o){ if (window.UI && UI.note) UI.note(key, title, o); return key; }
function IB(key, label){ return window.UI && UI.infoBtn ? UI.infoBtn(key, label) : ''; }
function TG(t){ return window.UI && UI.tag ? UI.tag(t) : '<span class="ui-tag">'+t+'</span>'; }
function TGS(a){ return '<div class="ui-tags">'+a.map(TG).join('')+'</div>'; }
function LEG(a, cls){ var h = typeof vzLegend==='function' ? vzLegend(a) : ''; return h ? '<div class="fc-lgw'+(cls?' '+cls:'')+'">'+h+'</div>' : ''; }
function ACC(t, s, body){ return window.UI && UI.acc ? UI.acc(t, s, body, false) : '<details class="fc-acc"><summary>'+t+'</summary>'+body+'</details>'; }
function SRC(body, sub){ return window.UI && UI.src ? UI.src(body, sub) : '<details id="pgSrc" class="fc-acc"><summary>자료와 기준</summary>'+body+'</details>'; }
function meta(t){ return '<p class="vz-meta">'+t+'</p>'; }
function ratio(a, b){ return (a/b).toFixed(2)+'배'; }

/* 시트의 '자료와 기준 전체 보기': 시트가 닫히며 스크롤을 되돌린 뒤에 한 번 더 그 자리로 간다(이 화면의 접기에만) */
if (!window.__fcSrcJump){ window.__fcSrcJump = 1; document.addEventListener('click', function(ev){ var b = ev.target.closest && ev.target.closest('[data-act="open-src"]'); if (!b) return; var d = document.querySelector('.fc-srcw #pgSrc'); if (!d) return; setTimeout(function(){ if (!d.isConnected) return; d.open = true; var hd = document.querySelector('header.top'), off = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0; scrollTo({top:Math.max(0, d.getBoundingClientRect().top + scrollY - off - 8)}); }, 520); }); }

/* ---------- 설명(ⓘ) 본문: 그릴 때마다 다시 등록해요 ---------- */
var BIZ_SAME = '여기 숫자는 예산 편성액이고, 기사 숫자는 실제 사용액이라 기준이 달라요.';
var FEW = '의장·부의장·위원장 몫은 의원 수와 상관없이 자리마다 잡혀서, 의원이 적은 의회일수록 1명당 값이 커질 수 있어요.';
function noteDot(J){
  N('fcDot', '점 그림 읽는 법', {
    how:['점 하나가 의회 하나예요. 같은 종류 의회끼리 의원 1명당 금액을 점으로 찍었어요.', '오른쪽일수록 의원 1명당 금액이 커요.', '호박색 마름모가 이 의회, 세로선이 중앙값이에요.', '그림 아래 값 줄에 이 의회 값과 중앙값의 몇 배인지 적었어요.', '표로 보기를 누르면 가나다순 표가 나와요.'],
    basis:['같은 종류 의회끼리 견줘요: 광역의회 17곳, 시의회 75곳, 군의회 82곳, 자치구의회 69곳.', '의원 1명당 = 그해 금액 ÷ 그해 예산 자료의 지방의회 인원이에요.'],
    caution:[FEW, '순위가 아니라 분포예요.']
  });
}
function noteBiz(J, typeLab){
  N('fcBiz', '업무추진비·공통경비', {
    basis:['영남일보가 대구·경북 기초의회 사용내역에서 더한 항목(의장·부의장·상임위원장 업무추진비와 의정운영 공통경비)을 전국 '+typeLab+'에 같은 방식으로 나눠 봤어요.', '업무추진비·공통경비 = 의회운영 업무추진비(의장·부의장·상임위원장 몫) + 의정운영 공통경비.', '2026년 값은 2025년 말에 편성한 예산이라 새 임기(2026-07-01) 전 정원 기준이에요.'],
    caution:[BIZ_SAME]
  });
}

/* ---------- 점 그림: 같은 유형 의회마다 점 하나, 중앙값 선, 이 의회 강조 ---------- */
function dotStrip(J, k, mk, y, o){
  o = o||{}; var t = o.type || J.c[k].t, P = peers(J, t);
  var vals = P.map(function(p){ return {k:p, v:perM(J, J.c[p], mk, y)}; }).filter(function(x){ return x.v!=null; });
  if (!vals.length) return '<p class="muted">자료 없음</p>';
  var mx = Math.max.apply(null, vals.map(function(x){ return x.v; })) || 1, md = median(vals.map(function(x){ return x.v; }));
  var X = function(v){ return 1.5 + v/mx*97; };
  /* 점이 겹치지 않게 줄을 나눠 쌓는다(가로 위치는 값 그대로) */
  var lanes = [0,1,-1,2,-2,3,-3], last = {}, sep = o.sep || 2.3, maxL = 0;
  var me = k ? vals.filter(function(x){ return x.k===k; })[0] : null;
  var dots = vals.slice().sort(function(a,b){ return a.v-b.v; }).map(function(x){
    var px = X(x.v), L = null;
    for (var i=0;i<lanes.length;i++){ var l = lanes[i]; if (last[l]==null || px-last[l] >= sep){ L = l; break; } }
    if (L==null){ L = lanes.slice().sort(function(a,b){ return last[a]-last[b]; })[0]; }
    last[L] = px; if (Math.abs(L)>maxL) maxL = Math.abs(L);
    return {k:x.k, v:x.v, x:px, l:L};
  });
  var step = 7, H = (maxL*2+1)*step + 10, mid = H/2;
  var lab = o.lab || TYPE_LAB[t]+' '+vals.length+'곳';
  var aria = lab+'의 의원 1명당 '+MET[mk].lab+' 분포. 점 하나가 의회 하나이고 오른쪽일수록 금액이 커요. 중앙값 '+man(md)+(me?', '+cName(k, J.c[k])+' '+man(me.v)+', 중앙값의 '+ratio(me.v, md):'')+'.';
  var s = o.legend ? LEG([['all','의회 한 곳']].concat(me ? [['dia','이 의회']] : []).concat([['bar','중앙값']]), 'fc-lgdot') : '';
  s += '<div class="fc-strip" role="img" aria-label="'+esc(aria)+'">';
  var dm = me ? dots.filter(function(d){ return d.k===k; })[0] : null;
  if (me) s += '<div class="fc-srow"><span class="me tn" style="left:'+dm.x.toFixed(2)+'%; transform:translateX(-'+dm.x.toFixed(2)+'%)">'+esc(o.meLab||'이 의회')+' '+esc(man(me.v))+'</span></div>';
  s += '<div class="fc-sdots" style="height:'+H+'px">';
  dots.forEach(function(d){ if (me && d.k===k) return; s += '<i style="left:'+d.x.toFixed(2)+'%; top:'+(mid+d.l*step).toFixed(1)+'px" title="'+esc(cName(d.k, J.c[d.k])+' '+man(d.v))+'"></i>'; });
  if (md!=null) s += '<u style="left:'+X(md).toFixed(2)+'%"></u>';
  if (me){ s += '<b style="left:'+dm.x.toFixed(2)+'%; top:'+(mid+dm.l*step).toFixed(1)+'px" title="'+esc(cName(k, J.c[k])+' '+man(me.v))+'"></b>'; }
  s += '</div><div class="fc-sax tn"><span>0</span><span>'+esc(man(mx))+'</span></div>';
  if (md!=null) s += '<div class="fc-srow"><span class="md tn" style="left:'+X(md).toFixed(2)+'%; transform:translateX(-'+X(md).toFixed(2)+'%)">중앙값 '+esc(man(md))+'</span></div>';
  s += '</div>';
  /* 카드마다 다른 값은 그 카드 값 줄에 */
  s += meta(me ? '이 의회 '+esc(man(me.v))+(md ? ' · 중앙값의 '+ratio(me.v, md) : '') : '중앙값 '+esc(man(md))+' · '+vals.length+'곳');
  if (o.table){
    var rows = gaSort(J, vals.map(function(x){ return x.k; }));
    var vm = {}; vals.forEach(function(x){ vm[x.k] = x.v; });
    s += '<details class="fc-tbl"><summary>표로 보기 ('+vals.length+'곳, 가나다순)</summary><div class="fc-tw"><table><thead><tr><th scope="col">의회</th><th scope="col" class="r">의원 수</th><th scope="col" class="r">1명당</th></tr></thead><tbody>'
      + rows.map(function(r){ var e = J.c[r]; return '<tr'+(r===k?' class="on"':'')+'><td>'+esc(cName(r, e))+'</td><td class="r tn">'+(e.m[yIdx(J, y)]||'')+'명</td><td class="r tn">'+esc(man(vm[r]))+'</td></tr>'; }).join('')+'</tbody></table></div></details>';
  }
  return s;
}

/* ---------- 해마다: 이 의회 vs 같은 유형 중앙값 ---------- */
function trendSvg(J, k, mk){
  var e = J.c[k], ys = J.meta.by, P = peers(J, e.t);
  var me = ys.map(function(y){ return perM(J, e, mk, y); });
  var md = ys.map(function(y){ return median(P.map(function(p){ return perM(J, J.c[p], mk, y); })); });
  var all = me.concat(md).filter(function(v){ return v!=null; }); if (!all.length) return '<p class="muted">자료 없음</p>';
  var W = 340, H = 150, L = 8, R = 8, T = 22, B = 22, hi = Math.max.apply(null, all), lo = Math.min.apply(null, all), rg = (hi-lo) || hi*0.2 || 1; hi += rg*0.25; lo = Math.max(0, lo-rg*0.5);
  var Xf = function(i){ return L + (W-L-R)*i/(ys.length-1); }, Yf = function(v){ return T + (H-T-B)*(1-(v-lo)/(hi-lo)); };
  var line = function(arr){ var pts = []; arr.forEach(function(v, i){ if (v!=null) pts.push(Xf(i).toFixed(1)+','+Yf(v).toFixed(1)); }); return pts.join(' '); };
  var s = LEG([['me','이 의회'],['line','같은 '+TYPE_LAB[e.t]+' 중앙값']], 'fc-lgtr');
  s += '<svg class="fc-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(cName(k, e)+' 의원 1명당 '+MET[mk].lab+' '+ys[0]+'-'+ys[ys.length-1]+'년: '+ys.map(function(y, i){ return y+'년 '+man(me[i]); }).join(', '))+'">';
  s += '<line x1="'+L+'" x2="'+(W-R)+'" y1="'+(H-B)+'" y2="'+(H-B)+'" stroke="var(--rule)"/>';
  s += '<polyline fill="none" stroke="var(--ink)" stroke-width="1.4" points="'+line(md)+'"/>';
  s += '<polyline fill="none" stroke="var(--vz-me,#D97706)" stroke-width="2.6" stroke-linejoin="round" points="'+line(me)+'"/>';
  me.forEach(function(v, i){ if (v==null) return; s += '<circle cx="'+Xf(i).toFixed(1)+'" cy="'+Yf(v).toFixed(1)+'" r="3.2" fill="var(--panel)" stroke="var(--vz-me,#D97706)" stroke-width="2"><title>'+ys[i]+'년 '+esc(man(v))+' (중앙값 '+esc(man(md[i]))+')</title></circle>'; });
  var fi = -1; for (var a=0;a<me.length;a++){ if (me[a]!=null){ fi = a; break; } }
  var li = me.length-1; while (li>=0 && me[li]==null) li--;
  var ly = function(i){ return (md[i]!=null && me[i] < md[i]) ? Yf(me[i])+16 : Yf(me[i])-8; };
  if (fi>=0) s += '<text x="'+Xf(fi).toFixed(1)+'" y="'+ly(fi).toFixed(1)+'" class="va" text-anchor="start">'+esc(man(me[fi]))+'</text>';
  if (li>fi) s += '<text x="'+Xf(li).toFixed(1)+'" y="'+ly(li).toFixed(1)+'" class="va" text-anchor="end">'+esc(man(me[li]))+'</text>';
  var mi = md.length-1; while (mi>=0 && md[mi]==null) mi--;
  if (mi>=0) s += '<text x="'+Xf(mi).toFixed(1)+'" y="'+((me[mi]!=null && me[mi] < md[mi]) ? Yf(md[mi])-8 : Yf(md[mi])+16).toFixed(1)+'" class="x" text-anchor="end">중앙값 '+esc(man(md[mi]))+'</text>';
  ys.forEach(function(y, i){ if (i%2 && i!==ys.length-1) return; s += '<text x="'+Xf(i).toFixed(1)+'" y="'+(H-6)+'" class="x" text-anchor="'+(i===0?'start':i===ys.length-1?'end':'middle')+'">'+String(y).slice(2)+'년</text>'; });
  s += '</svg>';
  if (fi>=0 && li>fi) s += meta(ys[fi]+'년 '+esc(man(me[fi]))+' → '+ys[li]+'년 '+esc(man(me[li])));
  return s;
}

/* ---------- 해마다: 예산 편성 vs 결산 ---------- */
function budStlSvg(J, k){
  var e = J.c[k], ys = J.meta.sy;
  var B2 = ys.map(function(y){ return total(J, e, 'all', y); }), S = ys.map(function(y){ return total(J, e, 'stl', y); });
  var all = B2.concat(S).filter(function(v){ return v!=null; }); if (!all.length) return '<p class="muted">자료 없음</p>';
  var W = 340, H = 150, T = 18, Bm = 22, mx = Math.max.apply(null, all)*1.12, n = ys.length, gw = (W-8)/n, bw = Math.min(13, gw*0.36);
  var s = LEG([['all','예산 편성액'],['box','결산(실제 쓴 돈)']]);
  s += '<svg class="fc-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(cName(k, e)+' 의회 관련 경비, 해마다 예산 편성액과 결산액: '+ys.map(function(y, i){ return y+'년 예산 '+man(B2[i])+' 결산 '+man(S[i]); }).join(', '))+'">';
  s += '<line x1="4" x2="'+(W-4)+'" y1="'+(H-Bm)+'" y2="'+(H-Bm)+'" stroke="var(--rule)"/>';
  ys.forEach(function(y, i){ var cx = 4 + gw*(i+0.5);
    [[B2[i], 'var(--vz-all,var(--ink3))', -1, '예산'], [S[i], 'var(--vz-hi,var(--accent))', 1, '결산']].forEach(function(z){ if (z[0]==null) return; var hh = Math.max(1, z[0]/mx*(H-T-Bm)); s += '<rect x="'+(cx + (z[2]<0 ? -bw-0.5 : 0.5)).toFixed(1)+'" y="'+(H-Bm-hh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+hh.toFixed(1)+'" rx="1.5" fill="'+z[1]+'"><title>'+y+'년 '+z[3]+' '+esc(man(z[0]))+'</title></rect>'; });
    if (i%2===(n-1)%2) s += '<text x="'+cx.toFixed(1)+'" y="'+(H-6)+'" class="x" text-anchor="middle">'+String(y).slice(2)+'년</text>'; });
  var li = n-1; if (S[li]!=null) s += '<text x="'+(4+gw*(li+0.5)+bw).toFixed(1)+'" y="'+(H-Bm-Math.max(S[li], B2[li]||0)/mx*(H-T-Bm)-5).toFixed(1)+'" class="va" text-anchor="end">'+esc(man(S[li]))+'</text>';
  s += '</svg>';
  if (B2[li] && S[li]!=null) s += meta(ys[li]+'년 결산 '+esc(man(S[li]))+' ÷ 예산 '+esc(man(B2[li]))+' = '+Math.round(S[li]/B2[li]*100)+'%');
  return s;
}

/* ---------- 해마다 한 값(막대): 지난해들은 연한 색, 마지막 해는 호박색 ---------- */
function barsSvg(ys, vals, o){
  o = o||{}; var all = vals.filter(function(v){ return v!=null; }); if (!all.length) return '<p class="muted">자료 없음</p>';
  var W = 340, H = 150, T = 18, Bm = 22, mx = Math.max.apply(null, all)*1.12 || 1, n = ys.length, gw = (W-8)/n, bw = Math.min(18, gw*0.5), li = n-1;
  var s = LEG([['all','해마다'],['me', ys[li]+'년']]);
  s += '<svg class="fc-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc((o.label||'')+': '+ys.map(function(y, i){ return y+'년 '+man(vals[i]); }).join(', '))+'">';
  s += '<line x1="4" x2="'+(W-4)+'" y1="'+(H-Bm)+'" y2="'+(H-Bm)+'" stroke="var(--rule)"/>';
  ys.forEach(function(y, i){ var cx = 4 + gw*(i+0.5), v = vals[i];
    if (v!=null){ var hh = Math.max(v>0?1.5:0, v/mx*(H-T-Bm)); s += '<rect x="'+(cx-bw/2).toFixed(1)+'" y="'+(H-Bm-hh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+hh.toFixed(1)+'" rx="1.5" fill="'+(i===li?'var(--vz-me,#D97706)':'var(--vz-all,var(--ink3))')+'"><title>'+y+'년 '+esc(man(v))+'</title></rect>'; }
    if (i%2===(n-1)%2) s += '<text x="'+cx.toFixed(1)+'" y="'+(H-6)+'" class="x" text-anchor="middle">'+String(y).slice(2)+'년</text>'; });
  if (vals[li]!=null) s += '<text x="'+(4+gw*(li+0.5)+bw/2).toFixed(1)+'" y="'+(H-Bm-vals[li]/mx*(H-T-Bm)-5).toFixed(1)+'" class="va" text-anchor="end">'+esc(man(vals[li]))+'</text>';
  s += '</svg>';
  if (o.meta) s += meta(o.meta);
  return s;
}

/* ---------- 2026 돈의 구성 ---------- */
var GCOL = {pay:'var(--ink2)', biz:'var(--accent)', ops:'color-mix(in srgb, var(--accent) 50%, var(--panel))', trip:'#B98A2E', dom:'color-mix(in srgb, #B98A2E 50%, var(--panel))', dev:'var(--ink3)', etc:'color-mix(in srgb, var(--ink3) 45%, var(--panel))'};
var GDESC = {pay:'월정수당 + 의정활동비', biz:'의장·부의장·상임위원장 몫', ops:'의회·위원회 공동 활동', trip:'의원 해외 연수·출장', dom:'의원 국내 출장', dev:'의원 역량개발·정책개발', etc:'연금·건강보험·의장협의체'};
function compo(J, k){
  var e = J.c[k], y = lastBy(J), yi = yIdx(J, y), parts = J.meta.grp.map(function(g){ var a = e.b[g[0]]; return {k:g[1], g:g[0], v:a && a[yi]!=null ? a[yi]*1000 : 0, c:GCOL[g[0]]}; }).filter(function(p){ return p.v>0; });
  var t = parts.reduce(function(a, p){ return a+p.v; }, 0); if (!t) return '<p class="muted">자료 없음</p>';
  var m = e.m[yi];
  N('fcMix', y+'년 예산 구성', {basis:['% = 항목 금액 ÷ 이 의회 '+y+'년 의회 관련 경비 예산 합계('+man(t)+').', '1명당 = 금액 ÷ 의원 '+(m||'')+'명.', '업무추진비·공통경비 합계는 의회운영 업무추진비와 의정운영 공통경비 두 줄을 더한 값이에요.']});
  return '<div class="vzstack" role="img" aria-label="'+esc(y+'년 예산 구성: '+parts.map(function(p){ return p.k+' '+man(p.v); }).join(', '))+'">'+parts.map(function(p){ return '<i style="width:'+(p.v/t*100).toFixed(2)+'%; background:'+p.c+'" title="'+esc(p.k+' '+man(p.v))+'"></i>'; }).join('')+'</div>'
    + '<table class="fc-ct"><thead><tr><th scope="col">항목</th><th scope="col" class="r">합계</th><th scope="col" class="r">1명당</th></tr></thead><tbody>'
    + parts.map(function(p){ return '<tr><td><i style="background:'+p.c+'"></i>'+esc(p.k)+'<small>'+esc(GDESC[p.g]||'')+'</small></td><td class="r tn">'+esc(man(p.v))+' <span class="muted">'+Math.round(p.v/t*100)+'%</span></td><td class="r tn">'+(m?esc(man(p.v/m)):'')+'</td></tr>'; }).join('')
    + '<tr class="t"><td>합계</td><td class="r tn">'+esc(man(t))+'</td><td class="r tn">'+(m?esc(man(t/m)):'')+'</td></tr></tbody></table>'
    + meta('합계 '+esc(man(t))+' · %는 합계 대비 · 1명당은 ÷ 의원 '+(m||'')+'명');
}

/* ---------- 사용내역 확인하기 ---------- */
function todayKST(){ return new Date(Date.now()+9*3600e3).toISOString().slice(0,10); }
function krDate(d){ var p = d.split('-'); return (+p[0])+'년 '+(+p[1])+'월 '+(+p[2])+'일'; }
function actBlock(J, k){
  var e = J.c[k], nm = cName(k, e), q = nm+' 업무추진비 사용내역';
  N('fcFind', '공개 내역 찾기', {
    basis:['행정안전부 집행기준은 의장·부의장·상임위원장 업무추진비와 의정운영 공통경비를 사람·위원회별로 최소 분기마다 홈페이지에 올리도록 하고 있어요.', '공개 화면 주소는 의회마다 달라서 검색으로 찾아요.'],
    caution:['영남일보 대구·경북 전수조사가 쓴 보는 법을 규칙에 맞춰 옮겼어요.', '해당하는 건이 있다고 바로 규칙 위반은 아니에요. 증빙에 사유를 적으면 허용되는 예외가 있어요.']
  });
  N('fcFoi', '정보공개청구 문안', {
    how:['홈페이지에 없거나 합계만 있으면 정보공개청구로 건별 내역을 받을 수 있어요.', '기간과 대상을 고르면 붙여 넣을 문안이 만들어져요.'],
    caution:['청구는 직접 정보공개포털에서 내요. 이 사이트는 대신 내지 않아요.']
  });
  N('fcPortal', '정보공개포털 청구 절차', {
    how:['정보공개포털(open.go.kr)에 로그인한 뒤 청구신청에서 청구 기관을 '+esc(nm)+'로 고르고 문안을 붙여 넣어요.'],
    basis:['「공공기관의 정보공개에 관한 법률」에 따라 기관은 원칙적으로 청구를 받은 날부터 10일 안에 공개 여부를 정해요.']
  });
  var look = '<ol class="fc-ol">'
    + '<li>합계를 의원 수로 나눠 같은 종류 의회와 견줘요.</li>'
    + '<li>같은 가게 이름이 몇 번, 얼마나 나오는지 세요.</li>'
    + '<li>옷·명함·기념품처럼 물품을 산 건이 있는지, 목적이 적혀 있는지 봐요.</li>'
    + '<li>시간·요일·장소를 집행기준(밤 11시 이후, 주말·공휴일, '+(e.t==='광역' ? '시·도 밖' : '인접 시·군·구 밖')+')과 맞춰 봐요.</li>'
    + '<li>1명당 식사비가 5만 원을 넘는 건, 50만 원 이상인데 상대방이 비어 있는 건을 찾아요.</li>'
    + '<li>사용내역을 아예 올리지 않았거나 합계만 올렸는지도 기록해요.</li>'
    + '</ol><p class="fc-snote">영남일보 대구·경북 전수조사가 쓴 보는 법을 규칙에 맞춰 옮겼어요. 해당하는 건이 있다고 바로 규칙 위반은 아니에요. 증빙에 사유를 적으면 허용되는 예외가 있어요.</p>';
  var h = '<div class="fc-box"><h3>1. 의회 홈페이지에서 공개 내역 찾기'+IB('fcFind', '공개 내역 찾기')+'</h3><p class="fc-cap">주소가 의회마다 달라 검색으로 찾아요</p>'
    + '<div class="fc-links"><a href="https://www.google.com/search?q='+encodeURIComponent(q)+'" target="_blank" rel="noopener">구글에서 찾기 ↗</a><a href="https://search.naver.com/search.naver?query='+encodeURIComponent(q)+'" target="_blank" rel="noopener">네이버에서 찾기 ↗</a><a href="https://www.google.com/search?q='+encodeURIComponent(nm+' 업무추진비 공개 조례')+'" target="_blank" rel="noopener">관련 조례 찾기 ↗</a></div>'
    + meta('검색어: '+esc(q))
    + '<div class="fc-look">'+TGS(['위반 판정 아님'])+ACC('찾은 내역에서 볼 것 6가지', '가게·물품·시간·장소', look)+'</div></div>';
  h += '<div class="fc-box"><h3>2. 정보공개청구 문안 만들기'+IB('fcFoi', '정보공개청구 문안')+'</h3>'+TGS(['대신 내지 않음'])+'<p class="fc-cap">건별 내역을 청구할 문안을 만들어요</p>'
    + '<div class="fc-form" id="fcForm"><fieldset><legend>기간</legend><div class="fc-row fc-chips" role="group" aria-label="기간 빨리 고르기"><button type="button" data-p="term" aria-pressed="true">새 임기(2026-07-01)부터</button><button type="button" data-p="y2025" aria-pressed="false">2025년 1년</button><button type="button" data-p="m12" aria-pressed="false">최근 12개월</button></div>'
    + '<div class="fc-row" style="margin-top:6px"><label>시작 <input type="date" id="fcFrom" aria-describedby="fcDErr"></label><label>끝 <input type="date" id="fcTo" aria-describedby="fcDErr"></label></div><div class="fc-err" id="fcDErr" role="alert"></div></fieldset>'
    + '<fieldset><legend>대상</legend><div class="fc-row"><label><input type="checkbox" value="의장 업무추진비" checked>의장</label><label><input type="checkbox" value="부의장 업무추진비" checked>부의장</label><label><input type="checkbox" value="상임위원장(예산결산특별위원장 포함) 업무추진비" checked>상임위원장</label><label><input type="checkbox" value="의정운영공통경비(의회·상임위원회·교섭단체)" checked>의정운영 공통경비</label></div></fieldset>'
    + '<label for="fcTxt" style="font-weight:700; min-height:0">청구 문안</label><textarea id="fcTxt" readonly></textarea>'
    + '<div class="fc-row"><button type="button" class="fc-btn pri" id="fcCopy">문안 복사</button><a class="fc-btn" href="https://www.open.go.kr/" target="_blank" rel="noopener">정보공개포털 열기 ↗</a>'+IB('fcPortal', '정보공개포털 청구 절차')+'</div><div class="fc-st" id="fcSt" aria-live="polite"></div></div></div>';
  return h;
}
function bindAct(J, k){
  var jb = document.getElementById('fcJump');
  if (jb) jb.addEventListener('click', function(){ var t0 = document.getElementById('fcCheck'); if (!t0) return; var top = t0.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--navH'))||105) - 12; scrollTo({top:Math.max(0, top)}); var h2 = t0.querySelector('h2'); if (h2){ h2.setAttribute('tabindex','-1'); h2.focus({preventScroll:true}); } });
  var e = J.c[k], nm = cName(k, e), f = document.getElementById('fcFrom'), t = document.getElementById('fcTo'), tx = document.getElementById('fcTxt'); if (!f || !t || !tx) return;
  var today = todayKST();
  var draw = function(){
    var items = [].map.call(document.querySelectorAll('#fcForm input[type=checkbox]:checked'), function(c){ return c.value; });
    var a = f.value, b = t.value, miss = !a || !b, bad = !!(a && b && a > b), er = document.getElementById('fcDErr'), cp = document.getElementById('fcCopy');
    [f, t].forEach(function(x){ if (bad || !x.value) x.setAttribute('aria-invalid','true'); else x.removeAttribute('aria-invalid'); });
    if (er) er.textContent = bad ? '시작일이 끝나는 날보다 늦어요. 날짜를 고치면 문안이 다시 만들어져요.' : miss ? '시작일과 끝나는 날을 모두 넣어 주세요.' : '';
    if (cp) cp.disabled = bad || miss;
    if (bad || miss) return;
    tx.value = '[청구 기관]\n'+nm+' (의회사무'+(e.t==='광역'?'처':'국')+')\n\n[청구 내용]\n'
      + (a && b ? krDate(a)+'부터 '+krDate(b)+'까지 ' : '')+nm+'의 업무추진비 집행내역 공개를 청구합니다.\n\n'
      + '1. 대상: '+(items.length ? items.join(', ') : '(대상을 골라 주세요)')+'\n'
      + '2. 항목: 집행 일자와 시간, 금액, 장소(사용처 상호), 집행 목적, 대상 인원, 사용자, 결제 방법\n'
      + '3. 요약이나 합계가 아니라 건별 내역으로 공개해 주시기 바랍니다.\n'
      + '4. 엑셀 등 편집할 수 있는 전자파일로 받기를 원합니다.\n'
      + '5. 개인정보(일반인 성명 등)는 가린 뒤 공개해 주셔도 됩니다.\n\n'
      + '[공개 방법]\n전자파일, 정보통신망(정보공개포털)으로 받기';
  };
  var preset = function(p){
    if (p==='term'){ f.value = '2026-07-01'; t.value = today < '2026-07-01' ? '2026-07-01' : today; }
    else if (p==='y2025'){ f.value = '2025-01-01'; t.value = '2025-12-31'; }
    else { var d = new Date(Date.parse(today)); d.setUTCFullYear(d.getUTCFullYear()-1); d.setUTCDate(d.getUTCDate()+1); f.value = d.toISOString().slice(0,10); t.value = today; }
    [].forEach.call(document.querySelectorAll('#fcForm [data-p]'), function(b){ b.setAttribute('aria-pressed', b.dataset.p===p ? 'true' : 'false'); });
    draw();
  };
  [].forEach.call(document.querySelectorAll('#fcForm [data-p]'), function(b){ b.addEventListener('click', function(){ preset(b.dataset.p); }); });
  [f, t].forEach(function(x){ x.addEventListener('change', function(){ [].forEach.call(document.querySelectorAll('#fcForm [data-p]'), function(b){ b.setAttribute('aria-pressed','false'); }); draw(); }); });
  [].forEach.call(document.querySelectorAll('#fcForm input[type=checkbox]'), function(c){ c.addEventListener('change', draw); });
  var st = document.getElementById('fcSt');
  document.getElementById('fcCopy').addEventListener('click', function(){
    var ok = function(){ st.textContent = '복사했어요. 정보공개포털 청구 화면에 붙여 넣으세요.'; }, fb = function(){ tx.removeAttribute('readonly'); tx.select(); try{ document.execCommand('copy'); ok(); }catch(err){ st.textContent = '문안을 길게 눌러 직접 복사해 주세요.'; } tx.setAttribute('readonly',''); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tx.value).then(ok, fb); else fb();
  });
  preset('term');
}

/* ---------- 자료와 기준(화면 맨 아래 접기 하나): 출처 · 계산 기준 · 검증 · 규칙 · 참고한 조사 ---------- */
function srcBody(J){
  var s = J.meta.src, Y = J.meta.yn;
  return '<div class="fc-srcb">'
    + '<h3>출처</h3><ol class="fc-ol">'
    + s.map(function(x){ return '<li>행정안전부 '+esc(x.path)+' 「'+esc(x.nm)+'」<small>pdtaId '+esc(x.id)+' · '+esc(x.basis)+' · '+esc(x.years)+'</small></li>'; }).join('')
    + '<li>의원 수는 「'+esc(s[0].nm)+'」의 그해 지방의회 인원이에요. 결산은 「'+esc(s[1].nm)+'」의 지방의회경비, 국외여비 결산은 「'+esc(s[2].nm)+'」예요.</li>'
    + '<li>'+esc(Y.pub)+' '+esc(Y.date)+' 「'+esc(Y.title)+'」 <a href="'+esc(Y.url)+'" target="_blank" rel="noopener">기사 원문 ↗</a></li>'
    + '<li>국민권익위원회 보도자료 2025-01-23(지방의회 예산 집행 실태 점검)</li>'
    + '</ol><p class="fc-snote">자료 받은 날 '+esc(J.meta.built)+' · 원자료 단위(천원·원)를 만 원·억 원으로 반올림해 보여 드려요.</p>'
    + '<h3>계산 기준</h3><ol class="fc-ol">'
    + '<li>의원 1명당 = 그해 금액 ÷ 그해 예산 자료의 지방의회 인원. 2026년 값은 2025년 말에 편성한 예산이라 새 임기(2026-07-01) 전 정원 기준이에요.</li>'
    + '<li>업무추진비·공통경비 = 의회운영 업무추진비(의장·부의장·상임위원장 몫) + 의정운영 공통경비. 영남일보가 더한 항목과 같은 묶음이에요.</li>'
    + '<li>'+FEW+'</li>'
    + '<li>같은 종류 의회끼리 견줘요: 광역의회 17곳, 시의회 75곳, 군의회 82곳, 자치구의회 69곳. 광주와 전남은 2026년 자료도 따로 집계돼요. 인천 중구·동구·서구는 2026-07-01 개편 전 구 기준이에요.</li>'
    + '<li>'+BIZ_SAME+'</li>'
    + '</ol>'
    + '<h3>검증</h3><ol class="fc-ol"><li>해마다 원자료 합계와 화면 자료 합계가 같아요. 2020·2023·2026년의 공통경비·업무추진비·국외여비는 지방재정365 「지방의회 관련경비(2020년 이후)」(pdtaId SX88IF1N6Q4GFIMC34WM1505557)와 243곳 모두 같아요.</li></ol>'
    + '<h3>규칙</h3><ol class="fc-ol">'
    + '<li>의장·부의장·상임위원장 업무추진비와 의정활동에 드는 비용은 규칙이 정한 직무활동에만 써요.<small>행정안전부령 「지방자치단체 업무추진비 집행에 관한 규칙」 제2조·제3조</small></li>'
    + '<li>간담회 식사는 특별한 사유가 없으면 1명 1회 5만 원 이하예요. 한 건이 50만 원 이상이면 주된 상대방의 소속이나 주소와 이름을 증빙에 적어요.<small>행정안전부 「세출예산 집행기준」(지방자치단체 회계관리 훈령 별표)</small></li>'
    + '<li>주말·공휴일, 해당 시·군·구와 경계를 맞댄 시·군·구 밖 지역(시·도의회는 그 시·도 밖), 밤 11시부터 다음 날 6시까지, 술을 주로 파는 업종에서는 직무 관련 증빙이 없으면 쓰지 않아요.<small>같은 집행기준</small></li>'
    + '<li>사용자·일시·장소·목적·인원·금액·결제 방법을 최소 분기마다, 분기가 끝나고 1개월 안에 홈페이지에 공개해요. 조례로 더 자주 공개하게 정할 수 있어요.<small>같은 집행기준 「공개방법」</small></li>'
    + '<li>의원은 여비·업무추진비 같은 예산을 목적 밖 용도로 써서 의회에 손해를 끼치면 안 돼요.<small>대통령령 「지방의회의원 행동강령」 제5조(국민권익위원회 소관)</small></li>'
    + '</ol>'
    + '<h3>참고한 조사</h3><ol class="fc-ol">'
    + '<li>국민권익위원회는 2023년 청렴도 하위 28개 지방의회의 2022년 7월부터 2023년 12월까지 예산 집행을 점검해 부당 사용 약 25억 원을 확인했다고 발표했어요. 회의 증빙 없는 식사비 13,740건(약 18억 2천만 원), 50만 원 이상인데 상대방 증빙이 없는 260건(약 2억 5천만 원, 16개 의회), 단체복 구입 10개 의회 1억 6천만 원이 들어 있어요.<small>국민권익위원회 보도자료 2025-01-23</small></li>'
    + '<li>권익위는 2026년 하반기에 지방의회 업무추진비 실태를 다시 점검하겠다고 영남일보에 밝혔어요.<small>영남일보 2026-06-20 보도</small></li>'
    + '<li>영남일보는 대구 9개 구·군의회와 경북 22개 시·군의회의 홈페이지 공개 사용내역(2022년 7월부터 2026년 4월까지)을 모두 더해, 의회별 총액, 의원 수, 같은 가게 반복 사용, 단체복·명함 구입, 사용내역 공개 여부, 조례 유무를 살폈어요.<small>영남일보 2026-06-20 「대구경북 9대 지방의회 업무추진비 전수조사」</small></li>'
    + '</ol></div>';
}

/* ---------- 영남일보 기사 속 숫자(대구·경북만) ---------- */
var RULE_SHORT = {'업무추진비 관련 조례가 있다':'관련 조례 있음', '조례 대신 규칙으로 정했다':'조례 대신 규칙', '조례·규칙이 모두 없다':'조례·규칙 모두 없음'};
function ynBlock(J, k){
  var Y = J.meta.yn, r = Y.c[k], e = J.c[k]; if (!r && !(e.t!=='광역' && (e.s==='대구' || e.s==='경북'))) return '';
  var totAll = '기사는 '+Y.tot.map(function(t){ return t[0]+' '+t[2]; }).join(', ')+'으로 합계를 냈어요.';
  var mine = Y.tot.filter(function(t){ return t[0].indexOf(e.s)===0; })[0];
  var basis = ['기사가 의회 홈페이지에 공개된 사용내역을 더한 실제 사용액이에요.', '조사 범위는 '+Y.period+'이에요.'];
  if (r && r.note) basis.push(r.note);
  if (!(r && r.amt)) basis.push(r && (r.closed || r.note) ? totAll : '기사에 이 의회의 개별 금액은 없어요. '+totAll);
  if (r && r.rule) basis.push('업무추진비 조례: 기사는 이 의회에 '+r.rule+'고 전했어요(2026-06 보도 기준).');
  else if (e.s==='대구' && e.t!=='광역') basis.push(Y.daeguRule);
  N('fcYn', '영남일보 전수조사', {
    how: r && r.amt ? ['파란 막대가 기사의 실제 사용액, 연한 막대가 같은 항목(의장단 업무추진비 + 의정운영 공통경비)의 해마다 예산 편성액이에요.'] : [],
    basis: basis.map(esc),
    caution: r && r.amt ? ['기사 숫자는 여러 해 동안 실제로 쓴 돈의 합계라서 두 숫자를 바로 견줄 수 없어요.', BIZ_SAME] : [BIZ_SAME]
  });
  var h = '<div class="fc-ref"><h3>영남일보 전수조사 속 이 의회'+IB('fcYn', '영남일보 전수조사')+'</h3>';
  if (r && r.amt){
    var bz = [2023, 2024, 2025, 2026].map(function(y){ return [y, total(J, e, 'biz', y)]; }).filter(function(x){ return x[1]!=null; });
    if (bz.length){ var mx = Math.max.apply(null, bz.map(function(x){ return x[1]; }).concat([r.amt]));
      h += LEG([['box','기사 실제 사용액'],['all','해마다 예산 편성액']])
        + '<div class="fc-cmp" role="img" aria-label="'+esc('기사 속 실제 사용액 '+man(r.amt)+'와 해마다 예산 편성액 '+bz.map(function(x){ return x[0]+'년 '+man(x[1]); }).join(', '))+'"><div><em>기사 실제 사용액<br>(여러 해 합계)</em><s style="width:'+(r.amt/mx*100).toFixed(1)+'%"></s><b class="tn">'+esc(man(r.amt))+'</b></div>'
        + bz.map(function(x){ return '<div><em>'+x[0]+'년 예산 편성액<br>(1년)</em><s class="o" style="width:'+(x[1]/mx*100).toFixed(1)+'%"></s><b class="tn">'+esc(man(x[1]))+'</b></div>'; }).join('')+'</div>'; }
    h += meta('실제 사용액 '+esc(r.txt)+(r.n?' · 의원 '+r.n+'명':'')+(r.cnt?' · '+r.cnt.toLocaleString()+'건':''));
  } else if (r && r.closed) h += meta('사용내역 비공개 · 기사 합계에서 빠짐');
  else if (r && r.note) h += meta('사용처 미게재(기사)');
  else if (mine) h += meta('개별 금액 없음 · '+esc(e.s)+' '+((mine[0].match(/(\d+)개/)||[])[1]||'')+'곳 합계 '+esc(mine[2]));
  if (r && r.rule) h += meta('조례: '+esc(RULE_SHORT[r.rule]||r.rule)+' (2026-06 보도)');
  h += '<div class="fc-src">'+esc(Y.pub)+' '+esc(Y.date)+' 「'+esc(Y.title)+'」 <a href="'+esc(Y.url)+'" target="_blank" rel="noopener">기사 원문 ↗</a></div></div>';
  return h;
}

/* ---------- 고르기 ---------- */
function pickBlock(openSido){
  return '<div class="fc-pick" id="fcPick"><h2>다른 의회 고르기</h2><div class="fc-chips" role="group" aria-label="시·도 고르기">'
    + SIDO_ORDER.map(function(s){ return '<button type="button" data-s="'+esc(s)+'" aria-pressed="'+(s===openSido?'true':'false')+'">'+esc(s)+'</button>'; }).join('')+'</div><div class="fc-list" id="fcList"></div></div>';
}
function bindPick(J, curK, openSido){
  var box = document.getElementById('fcPick'); if (!box) return;
  var by = {}; Object.keys(J.c).forEach(function(k){ var e = J.c[k]; if (e.t==='광역') return; (by[e.s] = by[e.s] || []).push(k); });
  var draw = function(s){
    var L = document.getElementById('fcList'); if (!L) return;
    if (!s){ L.innerHTML = ''; return; }
    var ks = (by[s]||[]).slice().sort(function(a,b){ return J.c[a].n.localeCompare(J.c[b].n, 'ko'); });
    var entry = function(k,t,cl){ var on=k===curK; return '<a class="rc '+cl+(on?' on':'')+'" data-r="inset" href="#/의회/'+encodeURIComponent(k)+'"'+(on?' aria-current="page"':'')+'><span class="ui-t">'+esc(t)+'</span>'+(on?'<span class="rc-check" aria-hidden="true">✓</span>':UI.CHEV)+'</a>'; };
    L.innerHTML = '<div class="rowset" data-density="inset">'+entry(s,SIDO_COUNCIL[s],'gw')+ks.map(function(k){ return entry(k,J.c[k].n+'의회',''); }).join('')+'</div>'
      + ((s==='광주'||s==='전남') ? meta('전남광주통합특별시(2026-07-01 출범) 전 자료 · 광주·전남 따로') : '');
  };
  [].forEach.call(box.querySelectorAll('[data-s]'), function(b){ b.addEventListener('click', function(){ var on = b.getAttribute('aria-pressed')==='true'; [].forEach.call(box.querySelectorAll('[data-s]'), function(x){ x.setAttribute('aria-pressed','false'); }); if (!on) b.setAttribute('aria-pressed','true'); draw(on ? null : b.dataset.s); }); });
  draw(openSido);
}

/* ---------- 전체 화면 ---------- */
function councilPage(J, k, mine){
  var e = J.c[k], nm = cName(k, e), yB = lastBy(J), yS = lastSy(J), yi = yIdx(J, yB), m = e.m[yi];
  var tAll = total(J, e, 'all', yB), tS = total(J, e, 'stl', yS);
  var P = peers(J, e.t), pB = perM(J, e, 'biz', yB), mdB = median(P.map(function(p){ return perM(J, J.c[p], 'biz', yB); }));
  noteDot(J); noteBiz(J, TYPE_LAB[e.t]);
  N('fcBs', '예산과 결산', {how:['연한 막대가 예산 편성액, 진한 막대가 결산(실제 쓴 돈)이에요.'], basis:['결산 비율 = 그해 결산 ÷ 그해 예산 편성액.'], caution:['예산은 그해 예산서의 편성액이라, 추가경정예산으로 늘면 결산이 100%를 넘을 수 있어요.']});
  var h = '<div class="crumb"><a href="#">홈</a> › <a href="#/의회">의회 살림</a> › '+esc(nm)+'</div>';
  if (mine) h += mine;
  h += '<section class="fc-hd"><h1>'+esc(nm)+' 살림</h1>';
  h += UI_THREE([['의회 관련 경비', man(tAll)], ['업무추진비·공통경비 1명당', man(pB)], ['같은 '+TYPE_LAB[e.t]+' '+P.length+'곳 중앙값', man(mdB)]]);
  h += meta('의원 '+(m||'-')+'명 · '+yB+'년 예산 · 업무추진비·공통경비 합계 '+esc(man(total(J, e, 'biz', yB)))+' · '+yS+'년 결산 '+esc(man(tS)));
  h += '<div class="fc-xl"><a class="rc" data-r="compact" href="#/예산/'+encodeURIComponent(k)+'">같은 지역 예산 한눈에 →</a><button type="button" class="chip sm" id="fcJump">사용내역 확인하기 ↓</button></div>';
  if (k==='광주' || k==='전남') h += '<div class="rule-card fc-warn">전남광주통합특별시(2026-07-01 출범) 전 '+esc(SIDO_COUNCIL[k])+' 몫 · <a href="#/의회/'+(k==='광주'?'전남':'광주')+'">'+esc(SIDO_COUNCIL[k==='광주'?'전남':'광주'])+' 보기 →</a></div>';
  if (e.s==='인천' && e.t==='구' && /^(중구|동구|서구)$/.test(e.n)) h += '<div class="rule-card fc-warn">인천 행정구역 개편(2026-07-01) 전 '+esc(e.n)+' 기준</div>';
  h += '</section>';

  h += '<section class="fc-sec"><h2>의원 1명당 업무추진비·공통경비'+IB('fcBiz', '업무추진비·공통경비')+'</h2>'+TGS(['편성액 기준'])
    + '<div class="fc-grid"><div class="fc-box"><h3>'+esc(TYPE_LAB[e.t])+' '+P.length+'곳 속 위치'+IB('fcDot', '점 그림')+'</h3><p class="fc-cap">'+yB+'년 예산 편성액 ÷ 의원 수</p>'+dotStrip(J, k, 'biz', yB, {table:true, legend:true})+'</div>'
    + '<div class="fc-box"><h3>해마다 의원 1명당</h3><p class="fc-cap">'+J.meta.by[0]+'-'+yB+'년 예산 편성액 ÷ 그해 의원 수</p>'+trendSvg(J, k, 'biz')+'</div></div>';
  var yn = ynBlock(J, k); if (yn) h += '<div style="margin-top:12px">'+yn+'</div>';
  h += '</section>';

  h += '<section class="fc-sec"><h2>같은 '+esc(TYPE_LAB[e.t])+' '+P.length+'곳과 견주면'+IB('fcDot', '점 그림')+'</h2><div class="fc-grid3">'
    + '<div class="fc-box"><h3>의정비</h3><p class="fc-cap">월정수당 + 의정활동비, '+yB+'년 예산 ÷ 의원 수</p>'+dotStrip(J, k, 'pay', yB, {table:true})+'</div>'
    + '<div class="fc-box"><h3>국외여비</h3><p class="fc-cap">의원 국외여비, '+yB+'년 예산 ÷ 의원 수</p>'+dotStrip(J, k, 'trip', yB, {table:true})+'</div>'
    + '<div class="fc-box"><h3>실제 쓴 돈 전체</h3><p class="fc-cap">의회 관련 경비 '+yS+'년 결산 ÷ 의원 수</p>'+dotStrip(J, k, 'stl', yS, {table:true})+'</div>'
    + '</div></section>';

  var trY = J.meta.sy, trV = trY.map(function(y, i){ return e.tr[i]!=null ? e.tr[i]*1000 : null; });
  h += '<section class="fc-sec"><h2>돈이 어디에 잡혔나</h2><div class="fc-grid"><div class="fc-box"><h3>'+yB+'년 예산 구성'+IB('fcMix', yB+'년 예산 구성')+'</h3>'+compo(J, k)+'</div>'
    + '<div class="fc-box"><h3>예산과 결산, 해마다'+IB('fcBs', '예산과 결산')+'</h3><p class="fc-cap">의회 관련 경비 전체, '+J.meta.sy[0]+'-'+yS+'년</p>'+budStlSvg(J, k)
    + '<h3 style="margin-top:14px">국외여비 결산</h3><p class="fc-cap">의원 국외여비로 실제 쓴 돈, '+trY[0]+'-'+yS+'년</p>'+barsSvg(trY, trV, {label:nm+' 국외여비 결산', meta: yS+'년 결산 '+man(trV[trV.length-1])})
    + '</div></div></section>';

  h += '<section class="fc-sec" id="fcCheck"><h2>건별 사용내역 직접 확인하기</h2><p class="fc-sub">어디에 썼는지는 의회가 공개해요</p><div class="fc-grid">'+actBlock(J, k)+'</div></section>';
  h += pickBlock(e.s);
  h += '<div class="fc-srcw">'+SRC(srcBody(J), '출처 · 계산 기준 · 규칙')+'</div>';
  return h;
}
function UI_THREE(cells){ return '<div class="fc-three">'+(window.UI && UI.three ? UI.three(cells) : '<div class="ui-3">'+cells.map(function(c){ return '<div><em>'+c[0]+'</em><b>'+c[1]+'</b></div>'; }).join('')+'</div>')+'</div>'; }

/* 전국 둘러보기(내 동네가 없을 때) */
function overview(J){
  var yB = lastBy(J), yi = yIdx(J, yB), ks = Object.keys(J.c);
  var tot = ks.reduce(function(a, k){ return a + (total(J, J.c[k], 'all', yB)||0); }, 0), mm = ks.reduce(function(a, k){ return a + (J.c[k].m[yi]||0); }, 0);
  noteDot(J); noteBiz(J, '의회');
  var h = '<section class="fc-sec"><h2>의원 1명당 업무추진비·공통경비'+IB('fcBiz', '업무추진비·공통경비')+'</h2>'+TGS(['편성액 기준'])+'<div class="fc-grid">';
  ['광역','시','군','구'].forEach(function(t, i){ h += '<div class="fc-box"><h3>'+esc(TYPE_LAB[t])+(i===0?IB('fcDot', '점 그림'):'')+'</h3><p class="fc-cap">'+yB+'년 예산 편성액 ÷ 의원 수</p>'+dotStrip(J, null, 'biz', yB, {type:t, table:true, legend:i===0})+'</div>'; });
  return {lead: '전국 '+ks.length+'곳 · 의원 '+mm.toLocaleString()+'명 · '+yB+'년 예산 '+man(tot), body: h+'</div></section>'};
}

FX.page.council = function(arg){
  APP.innerHTML = '<div class="crumb"><a href="#">홈</a> › 의회 살림</div><div class="skel" style="height:240px"></div>';
  loadCouncil().then(function(J){
    if (!stillOn(/^#\/의회/)) return;
    var k = keyOfArg(J, arg), mp = (typeof myPlace==='function') ? myPlace() : null, mk = mp ? keyOfArg(J, mp.cd) : null;
    if (k==='전남광주'){
      document.title = '전남광주통합특별시의회 살림 · 정치인 도감';
      APP.innerHTML = '<div class="crumb"><a href="#">홈</a> › <a href="#/의회">의회 살림</a> › 전남광주</div><section class="fc-hd"><h1>전남광주통합특별시의회 살림</h1>'+meta('2026-07-01 출범 · 자료는 통합 전 광주·전남 따로')+'<div class="fc-xl"><a class="rc" data-r="compact" href="#/예산/'+encodeURIComponent('전남광주')+'">같은 지역 예산 한눈에 →</a></div></section><div class="fc-mine"><a href="#/의회/광주"><b>광주광역시의회</b><span>통합 전 광주 몫</span></a><a href="#/의회/전남"><b>전라남도의회</b><span>통합 전 전남 몫</span></a></div>';
      return;
    }
    if (arg && !k){ document.title = '의회 살림 · 정치인 도감'; APP.innerHTML = '<div class="crumb"><a href="#">홈</a> › <a href="#/의회">의회 살림</a></div><section class="fc-hd"><h1>의회를 찾지 못했어요</h1><p class="lead">주소의 지역 코드가 자료에 없어요. 아래에서 골라 주세요.</p></section>'+pickBlock(null); bindPick(J, null, null); return; }
    if (!k && mk && J.c[mk]){
      /* 내 동네가 있으면 그 기초의회(세종·제주는 광역의회)를 바로 보여 준다 */
      var e0 = J.c[mk];
      var mine = '<div class="fc-mine" style="margin-top:4px"><a class="cur" href="#/의회/'+encodeURIComponent(mk)+'" aria-current="page"><b>'+esc(cName(mk, e0))+'</b><span>내 동네 의회 · 지금 보는 화면</span></a>'+(e0.t!=='광역' ? '<a href="#/의회/'+encodeURIComponent(e0.s)+'"><b>'+esc(SIDO_COUNCIL[e0.s])+'</b><span>내 동네 시·도의회</span></a>' : '')+'</div>';
      document.title = cName(mk, e0)+' 살림 · 정치인 도감';
      APP.innerHTML = councilPage(J, mk, mine);
      bindAct(J, mk); bindPick(J, mk, e0.s); return;
    }
    if (!k){
      document.title = '의회 살림 · 정치인 도감';
      N('fcAbout', '의회 살림', {how:['우리 지역 의회가 의원 1명당 얼마를 편성하고 쓰는지 같은 종류 의회와 견줘 보고, 사용내역을 직접 확인하는 방법까지 모았어요.', '위에서 의회를 고르면 그 의회가 강조된 화면이 열려요.'], basis:['영남일보의 대구·경북 지방의회 업무추진비 전수조사 방법을 전국 공개 자료로 옮겼어요.']});
      var ov = overview(J);
      APP.innerHTML = '<div class="crumb"><a href="#">홈</a> › 의회 살림</div><section class="fc-hd"><h1>의회 살림'+IB('fcAbout', '의회 살림')+'</h1>'+meta(esc(ov.lead))+'</section>'+pickBlock(null)+ov.body+'<div class="fc-srcw">'+SRC(srcBody(J), '출처 · 계산 기준 · 규칙')+'</div>';
      bindPick(J, null, null); return;
    }
    var e = J.c[k];
    document.title = cName(k, e)+' 살림 · 정치인 도감';
    APP.innerHTML = councilPage(J, k);
    bindAct(J, k); bindPick(J, k, e.s);
  }).catch(function(){ if (!stillOn(/^#\/의회/)) return; APP.innerHTML = '<div class="crumb"><a href="#">홈</a> › 의회 살림</div><div class="skel">의회 살림 자료를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</div>'; });
};

/* ---------- 칸: 사람 화면 안의 요약(설명은 ⓘ 하나, 그 화면의 '자료와 기준'으로 이어지지 않게 src:false) ---------- */
FX.slot.council = function(el, data){
  data = data || {};
  loadCouncil().then(function(J){
    if (!el.isConnected) return;
    var keys = [];
    if (data.sido){ if (data.sido==='전남광주') keys = ['광주','전남']; else { var s = keyOfArg(J, data.sido); if (s) keys = [s]; } }
    else if (data.cd){ var c = keyOfArg(J, data.cd); if (c && c!=='전남광주') keys = [c]; }
    keys = keys.filter(function(k){ return J.c[k]; });
    if (!keys.length){ el.remove(); return; }
    var yB = lastBy(J), yS = lastSy(J), S0 = J.meta.src;
    N('fcSlot', '의회 살림', {
      how:['점 하나가 의회 하나예요. 같은 종류 의회끼리 의원 1명당 업무추진비·공통경비를 찍었어요. 오른쪽일수록 금액이 커요.', '호박색 마름모가 이 의회, 세로선이 중앙값이에요.'],
      basis:['업무추진비·공통경비 = 의회운영 업무추진비(의장·부의장·상임위원장 몫) + 의정운영 공통경비.', '출처: 행정안전부 지방재정365 재정데이터셋 「'+esc(S0[0].nm)+'」(예산 편성액). 의원 수는 「'+esc(S0[0].nm)+'」의 그해 지방의회 인원이에요.', '결산은 「'+esc(S0[1].nm)+'」의 지방의회경비예요.'],
      caution:[BIZ_SAME, FEW], src:false
    });
    var h = '<div class="fc-slot">';
    keys.forEach(function(k, i){
      var e = J.c[k], m = e.m[yIdx(J, yB)], tS = total(J, e, 'stl', yS), mS = e.m[yIdx(J, yS)];
      h += '<div'+(i?' class="fc-sp"':'')+'><h4>'+(i?'':'의회 살림 ')+'<small>'+esc(cName(k, e))+(m?' · 의원 '+m+'명':'')+(keys.length>1?' · 통합 전 자료':'')+'</small>'+(i?'':IB('fcSlot', '의회 살림'))+'</h4>'
        + (i?'':TGS(['편성액 기준']))
        + '<p class="fc-cap">의원 1명당 업무추진비·공통경비 · '+yB+'년 예산 · '+esc(TYPE_LAB[e.t])+' '+peers(J, e.t).length+'곳</p>'+dotStrip(J, k, 'biz', yB, {legend:i===0})
        + meta(yS+'년 결산 '+esc(man(tS))+(mS&&tS!=null?' · 1명당 '+esc(man(tS/mS)):'')) + '</div>';
    });
    h += '<div class="pfoot">'+keys.map(function(k){ return '<a class="chip sm" href="#/의회/'+encodeURIComponent(k)+'">'+(keys.length>1?esc(SIDO_COUNCIL[k])+' ':'')+'의회 살림 자세히 →</a>'; }).join('')+'</div></div>';
    el.innerHTML = h;
  }).catch(function(){ el.remove(); });
};
})();
