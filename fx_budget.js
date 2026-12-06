/* =====================================================================
   fx_budget.js : 「예산 한눈에」 (2026-12-04)
   대전참여자치시민연대 '모니(Moni)'의 네 기능을 243개 지자체 전부로 넓혔다.
   (1) 회계연도별 분야·부문 예산 한눈에  (2) 사업 이름으로 연도별 예산 추이 찾기
   (3) 결산하고 남은 돈(세계잉여금, 이월금 포함)   (4) 정보공개청구 문안 만들기(보내지 않음)
   라우트  #/예산[/지역키]   지역키 = 시군구코드 7자리 · 시도키(서울…제주) · 전남광주(광주+전남 합산)
   칸      FX.slot.budget(el, {cd | sido})
   자료    local/budget.json(전국 색인) · local/budget/{키}.json · local/budget/biz/{키}.json(세부사업, 검색할 때만)
   만드는 법  node scripts/build_budget.mjs  (원자료 .runtime/local/budget/, 지방재정365 재정데이터셋)
   ===================================================================== */
(function(){
var FBV = 1;
var FB = {idx:null, idxP:null, reg:{}, biz:{}, cur:null};
var SIDO_LONG = {서울:'서울특별시',부산:'부산광역시',대구:'대구광역시',인천:'인천광역시',광주:'광주광역시',대전:'대전광역시',울산:'울산광역시',세종:'세종특별자치시',경기:'경기도',강원:'강원특별자치도',충북:'충청북도',충남:'충청남도',전북:'전북특별자치도',전남:'전라남도',경북:'경상북도',경남:'경상남도',제주:'제주특별자치도',전남광주:'전남광주 (광주+전남 합산)'};
var TYPE_TXT = {'광역':'시·도','시':'시','군':'군','구':'자치구'};
var SUG = ['축제','청년','경로당','출산','주차','도로','공원','관광','버스','어린이집'];

function fbJSON(u){ return fetch(u+'?v='+FBV).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); }
function fbIdx(){ if (FB.idx) return Promise.resolve(FB.idx); if (FB.idxP) return FB.idxP; return FB.idxP = fbJSON('local/budget.json').then(function(j){ FB.idx = j; return j; }).catch(function(e){ FB.idxP = null; throw e; }); }
function fbReg(k){ if (FB.reg[k]) return Promise.resolve(FB.reg[k]); return fbJSON('local/budget/'+encodeURIComponent(k)+'.json').then(function(j){ FB.reg[k] = j; return j; }); }
function fbBiz(k){ if (FB.biz[k]) return FB.biz[k]; return FB.biz[k] = fbJSON('local/budget/biz/'+encodeURIComponent(k)+'.json').then(function(B){
  B.nn = B.n.map(function(s){ return s.replace(/\s+/g,'').toLowerCase(); }); B.cv = []; return B; }).catch(function(e){ delete FB.biz[k]; throw e; }); }

/* 숫자: 자료는 백만원 단위 */
function wonSp(v){ if (v==null || isNaN(v)) return '자료 없음'; var sg = v<0?'-':''; v = Math.abs(v);
  if (v>=1e12) return sg+(v/1e12).toFixed(v>=1e13?1:2).replace(/\.?0+$/,'')+'조 원';
  if (v>=1e10) return sg+Math.round(v/1e8).toLocaleString()+'억 원';
  if (v>=1e8) return sg+(v/1e8).toFixed(1).replace(/\.0$/,'')+'억 원';
  if (v>=1e4) return sg+Math.round(v/1e4).toLocaleString()+'만 원'; return sg+Math.round(v).toLocaleString()+'원'; }
function W(m){ return wonSp(Math.round(m*1e6)); }
/* 100% 가로 띠(vzStack과 같은 생김새). parts[].v는 원 단위 */
function fbStack(parts, o){ o = o||{}; parts = parts.filter(function(p){ return p.v>0; }); var t = 0; parts.forEach(function(p){ t += p.v; }); if (!t) return '<p class="muted">자료 없음</p>';
  return '<div class="vzstack" role="img" aria-label="'+esc(o.label||'구성')+'">'+parts.map(function(p){ return '<i style="width:'+(p.v/t*100).toFixed(2)+'%; background:'+p.c+'" title="'+esc(p.k+' '+wonSp(p.v))+'"></i>'; }).join('')+'</div>'
    + '<div class="vzleg">'+parts.map(function(p){ return '<span><i style="background:'+p.c+'"></i>'+esc(p.k)+' <b class="tn">'+esc(wonSp(p.v))+'</b> <span class="muted">'+Math.round(p.v/t*100)+'%</span></span>'; }).join('')+'</div>'; }
/* 글 줄이기(2026-12-05): 공통 부품(ui.js·viz.js)을 쓰는 얇은 래퍼. 설명 key는 모두 fb로 시작 */
function N(key, title, o){ if (window.UI && UI.note) UI.note(key, title, o); return key; }
function IB(key, label){ return window.UI && UI.infoBtn ? UI.infoBtn(key, label) : ''; }
function TG(t){ return window.UI && UI.tag ? UI.tag(t) : '<span class="ui-tag">'+t+'</span>'; }
function TGS(a){ a = a.filter(Boolean); return a.length ? '<div class="ui-tags">'+a.map(TG).join('')+'</div>' : ''; }
function LEG(a){ return typeof vzLegend==='function' ? vzLegend(a) : ''; }
function META(t, id){ return '<p class="vz-meta"'+(id?' id="'+id+'"':'')+'>'+t+'</p>'; }
function FOOT(k){ return window.UI && UI.foot ? UI.foot(k) : ''; }
function SRC(body, sub){ return window.UI && UI.src ? UI.src(body, sub) : '<details id="pgSrc"><summary>자료와 기준</summary>'+body+'</details>'; }
function prior(I){ return I.base===2026; }
function priorTxt(I){ return I.base+'년 본예산은 '+(I.base-1)+'년 말, 민선 9기 취임(2026-07-01) 전에 민선 8기 집행부가 짰어요. 연임한 단체장이 아니라면 지금 단체장이 늘리거나 줄인 예산이 아니에요. 민선 9기 단체장이 처음 짜는 본예산은 '+(I.base+1)+'년 예산이에요.'; }
function Wsh(m){ var v = Math.abs(m)*1e6, s = m<0?'-':''; if (v>=1e12) return s+(v/1e12).toFixed(v>=1e13?1:2).replace(/\.?0+$/,'')+'조'; if (v>=1e8) return s+Math.round(v/1e8).toLocaleString()+'억'; if (v>=1e4) return s+Math.round(v/1e4).toLocaleString()+'만'; return s+'0'; }
function nice(v){ var e = Math.pow(10, Math.floor(Math.log10(v))), f = v/e; return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e; }
function man(won){ if (won==null || !isFinite(won)) return '자료 없음'; var m = won/1e4; return (m>=100 ? Math.round(m).toLocaleString() : m.toFixed(1))+'만 원'; }
function pc1(a, b){ return b ? (a/b*100) : null; }
function sgn(v, d){ return (v>0?'+':'')+v.toFixed(d==null?1:d); }
function fbKey(a){
  if (a==null) return null; a = String(a).trim(); if (a.charAt(0)==='#') a = a.slice(1);
  if (/^\d{7}$/.test(a)) return D.basic[a] ? a : null;
  if (a==='전남광주' || (D.sido && D.sido[a])) return a;
  return null;
}
function fbDefaultKey(){ var m = myPlace && myPlace(); return m && fbKey(m.cd) || null; }
function lum(hex){ var n = parseInt(hex.slice(1),16), r = (n>>16)/255, g = ((n>>8)&255)/255, b = (n&255)/255; var f = function(c){ return c<=0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055, 2.4); }; return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b); }
function inkOn(hex){ return lum(hex) > 0.36 ? '#1A1917' : '#FFFFFF'; }
function median(a){ var s = a.slice().sort(function(x,y){ return x-y; }), n = s.length; return n ? (n%2 ? s[(n-1)/2] : (s[n/2-1]+s[n/2])/2) : null; }
function q(a, p){ var s = a.slice().sort(function(x,y){ return x-y; }); return s[Math.min(s.length-1, Math.max(0, Math.floor((s.length-1)*p)))]; }
function wOf(el, d){ var w = el && el.clientWidth; return w && w>100 ? w : (d||320); }
function orgName(k){
  if (k==='광주' || k==='전남' || k==='전남광주') return '전남광주통합특별시청';
  if (D.sido[k]) return SIDO_LONG[k]+'청';
  var b = D.basic[k]; return SIDO_LONG[b.sido]+' '+b.name+'청';
}

/* ---------- 스타일 ---------- */
(function(){ if (document.getElementById('fxbudgetcss')) return; var st = document.createElement('style'); st.id = 'fxbudgetcss'; st.textContent = [
'.fb-hd h1{font-size:clamp(26px,3.6vw,38px); line-height:1.25; word-break:keep-all}',
'.fb-hd h1 .fb-big{color:var(--accent)}',
'.fb-kick{font-size:13px; font-weight:700; color:var(--ink2); margin-bottom:6px}',
'.fb-pick{display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin:14px 0 4px}',
'.fb-pick label{font-size:13px; color:var(--ink2)}',
'.fb-pick select{font:inherit; font-size:14.5px; min-height:40px; padding:6px 10px; border:1px solid var(--rule); border-radius:4px; background:var(--panel); color:var(--ink); max-width:100%}',
'.fb-note{font-size:13px; color:var(--ink2); border-left:3px solid var(--accent); padding:4px 0 4px 10px; margin:10px 0 0}',
'.fb-tm{position:relative; width:100%; border-radius:4px; overflow:hidden; background:var(--rule); margin-top:4px}',
'.fb-tb{position:absolute; box-sizing:border-box; border:1px solid var(--panel); padding:0; margin:0; background:var(--c); color:#fff; text-align:left; cursor:pointer; overflow:hidden; font:inherit}',
'.fb-tb i{position:absolute; box-sizing:border-box; border-left:1px solid rgba(255,255,255,.32); border-top:1px solid rgba(255,255,255,.32); pointer-events:none}',
'.fb-tb.lt i{border-color:rgba(0,0,0,.14)}',
'.fb-tb[aria-pressed="true"]{outline:3px solid var(--ink); outline-offset:-3px; z-index:2}',
'.fb-tb:focus-visible{outline:3px solid var(--accent); outline-offset:-3px; z-index:3}',
'.fb-tl{position:absolute; left:7px; top:6px; right:5px; line-height:1.28; pointer-events:none; word-break:keep-all}',
'.fb-tl b{display:block; font-size:13px; font-weight:700}',
'.fb-tl em{display:block; font-style:normal; font-size:11.5px; opacity:.92; font-variant-numeric:tabular-nums}',
'.fb-tb.sm .fb-tl b{font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis} .fb-tb.sm .fb-tl em{display:none}',
'.fb-tmd{margin-top:12px; display:grid; grid-template-columns:minmax(0,1.3fr) minmax(0,1fr); gap:14px; align-items:start}',
'.fb-tmd h5{font-size:15px; margin:0 0 6px; display:flex; flex-wrap:wrap; gap:4px 10px; align-items:baseline}',
'.fb-tmd h5 small{font-weight:400; font-size:12.5px; color:var(--ink2)}',
'.fb-srow{display:grid; grid-template-columns:minmax(6em,9.5em) minmax(0,1fr) 6.6em; gap:8px; align-items:center; font-size:13px; margin:5px 0}',
'.fb-srow .bar{height:10px; background:var(--rule); border-radius:2px; overflow:hidden}',
'.fb-srow .bar i{display:block; height:100%; background:var(--c)}',
'.fb-srow b{font-weight:600; text-align:right; white-space:nowrap}',
'.vzgrid .fb-w2{grid-column:span 2}',
'@media (max-width:1100px){ .vzgrid .fb-w2{grid-column:auto} }',
'.fb-tbl{width:100%; border-collapse:collapse; font-size:13px; margin-top:8px}',
'.fb-tbl th, .fb-tbl td{padding:6px 6px; border-bottom:1px solid var(--rule); text-align:right}',
'.fb-tbl th:first-child, .fb-tbl td:first-child{text-align:left}',
'.fb-tbl th{font-weight:600; color:var(--ink2); font-size:12px}',
'.fb-dot{display:inline-block; width:9px; height:9px; border-radius:2px; margin-right:6px; vertical-align:baseline}',
'details.fb-det{margin-top:10px} details.fb-det summary{cursor:pointer; font-size:13px; color:var(--ink2); min-height:36px; display:flex; align-items:center}',
'.fb-svg{display:block; width:100%; height:auto; overflow:visible}',
'.fb-svg text{font-size:11px; fill:var(--ink3); font-family:inherit}',
'.fb-svg text.v{fill:var(--ink2); font-weight:600}',
'.fb-svg text.hl{fill:var(--accent); font-weight:700}',
'.fb-svg .grid{stroke:var(--rule); stroke-width:1}',
'.fb-leg{display:flex; flex-wrap:wrap; gap:4px 12px; font-size:12px; color:var(--ink2); margin-top:6px}',
'.fb-leg span{display:inline-flex; align-items:center}',
'.fb-dv{margin-top:4px}',
'.fb-dvr{display:grid; grid-template-columns:7.2em minmax(0,1fr) 8.6em; gap:8px; align-items:center; font-size:13px; min-height:26px}',
'.fb-dvr .ax{position:relative; height:12px}',
'.fb-dvr .ax::before{content:""; position:absolute; left:50%; top:-7px; bottom:-7px; border-left:1px solid var(--ink3)}',
'.fb-dvr .ax i{position:absolute; top:0; height:12px; border-radius:2px}',
'.fb-dvr .tn{text-align:right; white-space:nowrap}',
'.fb-dvh{display:grid; grid-template-columns:7.2em minmax(0,1fr) 8.6em; gap:8px; font-size:11.5px; color:var(--ink3); margin-bottom:2px}',
'.fb-dvh span:nth-child(2){display:flex; justify-content:space-between}',
'.fb-chips{display:flex; flex-wrap:wrap; gap:6px; margin:6px 0 8px}',
'.fb-chips button{font:inherit; font-size:13px; min-height:36px; padding:6px 12px; border:1px solid var(--rule); border-radius:4px; background:var(--panel); color:var(--ink2); cursor:pointer}',
'.fb-chips button[aria-pressed="true"]{background:var(--ink); color:var(--bg); border-color:var(--ink)}',
'.fb-chips button:focus-visible{outline:2px solid var(--accent); outline-offset:1px}',
'.fb-stript{font-size:14px; margin:4px 0 0} .fb-stript b{font-size:16px}',
'.fb-qbar{display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin:6px 0}',
'.fb-qbar input{flex:1 1 260px; font:inherit; font-size:16px; min-height:44px; padding:8px 12px; border:1px solid var(--rule); border-radius:4px; background:var(--panel); color:var(--ink)}',
'.fb-qbar input:focus{outline:2px solid var(--accent); outline-offset:0; border-color:var(--accent)}',
'.fb-qbar select{font:inherit; font-size:14px; min-height:44px; padding:6px 10px; border:1px solid var(--rule); border-radius:4px; background:var(--panel); color:var(--ink); max-width:100%}',
'.fb-qsum{font-size:14.5px; margin:10px 0 4px} .fb-qsum b{font-size:17px}',
'.fb-ql{list-style:none; margin:8px 0 0; padding:0}',
'.fb-ql li{display:grid; grid-template-columns:minmax(0,1fr) 112px 7.5em; gap:4px 10px; align-items:center; padding:8px 0; border-top:1px solid var(--rule); font-size:13.5px}',
'.fb-ql li .nm{min-width:0; overflow-wrap:anywhere}',
'.fb-ql li .nm small{display:block; font-size:12px; color:var(--ink3); margin-top:1px}',
'.fb-ql li .amt{text-align:right; white-space:nowrap}',
'.fb-ql li .amt small{display:block; font-size:11.5px; color:var(--ink3)}',
'.fb-ql li .act{grid-column:1 / -1; display:flex; gap:8px; flex-wrap:wrap}',
'.fb-ql li .act button{font:inherit; font-size:12px; min-height:32px; padding:4px 10px; border:1px solid var(--rule); border-radius:4px; background:none; color:var(--ink2); cursor:pointer}',
'.fb-lkb{font:inherit; font-size:12px; background:none; border:0; padding:0 4px; min-height:36px; display:inline-flex; align-items:center; vertical-align:middle; margin:-12px 0; color:var(--accent); cursor:pointer; text-decoration:underline; text-underline-offset:2px}',
'.fb-sp{display:flex; align-items:flex-end; gap:2px; height:26px}',
'.fb-sp i{flex:1; background:var(--accent); opacity:.75; border-radius:1px 1px 0 0; min-height:1px}',
'.fb-sp i.z{background:var(--rule); opacity:1}',
'.fb-tag{font-style:normal; font-size:11px; color:var(--ink2); border:1px solid var(--rule); border-radius:3px; padding:0 4px; margin-left:4px; white-space:nowrap}',
'.fb-tag.fd{color:#B98A2E; border-color:currentColor}',
'.fb-two{display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px}',
'.fb-two h5{font-size:14px; margin:6px 0 2px}',
'.fb-foi textarea{width:100%; box-sizing:border-box; font:inherit; font-size:13.5px; line-height:1.6; min-height:230px; padding:10px 12px; border:1px solid var(--rule); border-radius:4px; background:var(--bg); color:var(--ink); resize:vertical}',
'.fb-foi .seg2 button{min-height:38px}',
'.fb-foi .seg2 button[aria-pressed="true"]{background:var(--ink); color:var(--bg)}',
'.fb-act{display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-top:8px}',
'.fb-act .chip{min-height:38px; display:inline-flex; align-items:center}',
'.fb-src{font-size:12.5px; color:var(--ink3); margin:18px 0 8px; line-height:1.6}',
'.fb-hdm{display:flex; flex-wrap:wrap; align-items:center; gap:6px 8px; margin:-4px 0 6px; font-size:13.5px; color:var(--ink2)}',
'.fb-hdm .ui-tags{margin:0}',
'.fb-hdm a{color:var(--accent)}',
'.fb-pg .vz h4{display:flex; flex-wrap:wrap; align-items:center; gap:2px 6px}',
'.fb-pg .vz .ui-tags{margin:2px 0 6px}',
'.fb-pg .vz-meta{margin:6px 0 0}',
'.fb-sub{font-size:14px; margin:16px 0 4px; display:flex; flex-wrap:wrap; align-items:center; gap:4px 8px}',
'.fb-sub .ui-tags{margin:0}',
'.fb-stleg .vz-leg i.lg-dot{background:var(--vz-all)}',
'.fb-pick .ui-tags{margin:0}',
'.fb-slot .ui-tags{margin:4px 0 6px}',
'.fb-slot h4 .ui-info.inl{margin-left:-2px}',
'.fb-pg .vz .vzsub{color:var(--ink2); font-size:12.5px; line-height:1.5; margin:0 0 6px}',
'.fb-pg .vz h4{font-size:15px; margin:0 0 2px}',
'.fb-kpis{display:flex; flex-wrap:wrap; gap:10px; margin:16px 0 6px}',
'.fb-kpi{border:1px solid var(--rule); border-radius:8px; background:var(--panel); padding:10px 14px; min-width:150px; flex:1 1 150px}',
'.fb-kpi b{display:block; font-size:20px; letter-spacing:-.02em} .fb-kpi span{display:block; font-size:12.5px; color:var(--ink2); line-height:1.45} .fb-kpi em{display:block; font-style:normal; font-size:11.5px; color:var(--ink3); margin-top:2px; line-height:1.45}',
'.fb-links{display:flex; flex-wrap:wrap; gap:8px; margin:0 0 0 auto}',
'.fb-hd{padding-top:14px}',
'.fb-links a{font:inherit; font-size:13.5px; font-weight:600; min-height:38px; padding:7px 14px; border:1px solid var(--rule); border-radius:8px; background:var(--panel); color:var(--ink); text-decoration:none; display:inline-flex; align-items:center; gap:6px; box-sizing:border-box}',
'.fb-links a:hover,.fb-links a:focus-visible{border-color:var(--accent); color:var(--accent)}',
'.fb-fl{display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:6px; margin-top:10px}',
'.fb-fl button{font:inherit; font-size:13px; min-height:44px; display:grid; grid-template-columns:auto minmax(0,1fr) auto auto; gap:8px; align-items:center; padding:4px 10px; border:1px solid var(--rule); border-radius:4px; background:var(--panel); color:var(--ink); text-align:left; cursor:pointer}',
'.fb-fl button .fb-dot{margin:0}',
'.fb-fl button span{min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap}',
'.fb-fl button b{font-weight:600} .fb-fl button em{font-style:normal; color:var(--ink3); font-size:12px; min-width:2.6em; text-align:right}',
'.fb-fl button[aria-pressed="true"]{border-color:var(--ink); background:var(--bg2, var(--panel)); outline:1px solid var(--ink); outline-offset:-2px}',
'.fb-fl button:focus-visible{outline:2px solid var(--accent); outline-offset:1px}',
'#fbFl.rowset{grid-template-columns:minmax(0,1fr);gap:0} #fbFl .rc[data-r]{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:8px;padding:8px 12px;border-radius:0} #fbFl .rc span{white-space:normal;overflow:visible;overflow-wrap:anywhere} .fb-lkb.rc[data-r]{margin:0;white-space:normal}',
'@media (max-width:1100px){ .fb-fl{grid-template-columns:repeat(3,minmax(0,1fr))} }',
'@media (max-width:820px){ .fb-fl{grid-template-columns:repeat(2,minmax(0,1fr))} }',
'@media (max-width:480px){ .fb-fl{grid-template-columns:1fr} }',
'.fb-src a{color:var(--ink2)}',
'.fb-slot{margin-top:18px; padding-top:14px; border-top:1px solid var(--rule)}',
'.fb-slot h4{font-size:16px; margin:0 0 2px; display:flex; flex-wrap:wrap; gap:4px 8px; align-items:baseline}',
'.fb-slot h4 small{font-weight:400; color:var(--ink3); font-size:12.5px}',
'.fb-slot .fb-cap{font-size:12.5px; color:var(--ink2); margin:0 0 4px; line-height:1.5}',
'.fb-slot .vzstack{margin-top:6px; max-width:760px}',
'.fb-slot .fb-one{margin:8px 0 0; font-size:13px; color:var(--ink2); line-height:1.55}',
'.fb-slot .fb-one b{color:var(--ink)}',
'.fb-slot .pfoot{margin-top:10px}',
'.fb-kv{display:flex; flex-wrap:wrap; gap:4px 16px; font-size:13px; color:var(--ink2); margin:8px 0 0} .fb-kv b{color:var(--ink)}',
'@media (max-width:820px){ .fb-tmd{grid-template-columns:1fr} .fb-two{grid-template-columns:1fr} }',
'@media (max-width:640px){ .fb-dvr, .fb-dvh{grid-template-columns:5.6em minmax(0,1fr) 7.4em; font-size:12px} .fb-ql li{grid-template-columns:minmax(0,1fr) 6.8em} .fb-ql li .fb-sp{grid-column:1 / -1; order:3; height:20px} .fb-srow{grid-template-columns:minmax(5.5em,7.5em) minmax(0,1fr) 6.2em; font-size:12.5px} .fb-pick select{flex:1 1 40%; min-width:0} .fb-pick label{flex:1 1 100%} .fb-links{margin:0} }'
].join('\n'); document.head.appendChild(st); })();

/* ---------- 네모 그림(분야 → 부문) ---------- */
function squarify(items, X, Y, Wd, Ht){
  var out = [], tot = 0; items.forEach(function(it){ tot += it.v; }); if (!tot) return out;
  var sc = Wd*Ht/tot, rest = items.map(function(it){ return {it:it, a:it.v*sc}; }), x = X, y = Y, w = Wd, h = Ht;
  function worst(row, side){ var s = 0, mx = 0, mn = Infinity; row.forEach(function(r){ s += r.a; mx = Math.max(mx, r.a); mn = Math.min(mn, r.a); }); return Math.max(side*side*mx/(s*s), s*s/(side*side*mn)); }
  while (rest.length){
    var side = Math.min(w, h), row = [], best = Infinity;
    while (rest.length){ var cand = row.concat([rest[0]]), wr = worst(cand, side); if (row.length && wr > best) break; row = cand; best = wr; rest.shift(); }
    var ra = 0; row.forEach(function(r){ ra += r.a; });
    if (w >= h){ var th = ra/h, yy = y; row.forEach(function(r){ var hh = r.a/th; out.push({it:r.it, x:x, y:yy, w:th, h:hh}); yy += hh; }); x += th; w -= th; }
    else { var tw = ra/w, xx = x; row.forEach(function(r){ var ww = r.a/tw; out.push({it:r.it, x:xx, y:y, w:ww, h:tw}); xx += ww; }); y += tw; h -= tw; }
  }
  return out;
}
function sectsOf(I, Y, fcode){ return Object.keys(Y.S||{}).filter(function(s){ return I.S[s] && I.S[s][1]===fcode && Y.S[s]>0; }).map(function(s){ return {s:s, v:Y.S[s], n:I.S[s][0]}; }).sort(function(a,b){ return b.v-a.v; }); }
function drawTreemap(box, I, R, sel){
  var Y = R.y[I.base], Wd = wOf(box, 800), Ht = Math.round(Wd>640 ? Math.max(320, Math.min(420, Wd*0.36)) : Math.max(300, Math.min(420, Wd*0.95)));
  var it = I.F.map(function(f, i){ return {i:i, v:Y.F[i]||0}; }).filter(function(x){ return x.v>0; }).sort(function(a,b){ return b.v-a.v; });
  var rs = squarify(it, 0, 0, Wd, Ht), h = '';
  rs.forEach(function(r){
    var f = I.F[r.it.i], c = f[3], ink = inkOn(c), share = r.it.v/Y.T*100;
    var subs = sectsOf(I, Y, f[0]), sh = '';
    if (subs.length > 1) squarify(subs, 0, 0, r.w, r.h).forEach(function(s2, j){ if (!j) return; sh += '<i style="left:'+(s2.x/r.w*100).toFixed(2)+'%; top:'+(s2.y/r.h*100).toFixed(2)+'%; width:'+(s2.w/r.w*100).toFixed(2)+'%; height:'+(s2.h/r.h*100).toFixed(2)+'%"></i>'; });
    var big = r.w>=92 && r.h>=46, show = r.w>=58 && r.h>=24;
    var lab = show ? '<span class="fb-tl"><b>'+esc(f[1])+'</b><em>'+esc(Wsh(r.it.v))+' · '+share.toFixed(share<1?1:0)+'%</em></span>' : '';
    h += '<button type="button" class="fb-tb'+(big?'':' sm')+(ink!=='#FFFFFF'?' lt':'')+'" data-f="'+r.it.i+'" aria-pressed="'+(r.it.i===sel)+'" style="--c:'+c+'; color:'+ink+'; left:'+(r.x/Wd*100).toFixed(3)+'%; top:'+(r.y/Ht*100).toFixed(3)+'%; width:'+(r.w/Wd*100).toFixed(3)+'%; height:'+(r.h/Ht*100).toFixed(3)+'%" aria-label="'+esc(f[1]+' '+W(r.it.v)+', 전체의 '+share.toFixed(1)+'%')+'" title="'+esc(f[2]+' '+W(r.it.v)+' ('+share.toFixed(1)+'%)')+'">'+sh+lab+'</button>';
  });
  box.style.height = Ht+'px'; box.innerHTML = h;
}
function fieldList(I, R, sel){
  var Y = R.y[I.base], rows = I.F.map(function(f, i){ return i; }).filter(function(i){ return Y.F[i]>0; }).sort(function(a, b){ return Y.F[b]-Y.F[a]; });
  return '<div class="fb-fl rowset" data-density="inset" id="fbFl" role="group" aria-label="분야 고르기(네모 그림과 같은 선택)">'+rows.map(function(i){ var f = I.F[i], v = Y.F[i], sh = v/Y.T*100;
    return '<button class="rc" data-r="inset" type="button" data-f="'+i+'" aria-pressed="'+(i===sel)+'" aria-label="'+esc(f[1]+' '+W(v)+', 전체의 '+sh.toFixed(1)+'%')+'"><i class="fb-dot" style="background:'+f[3]+'"></i><span>'+esc(f[1])+'</span><b class="tn">'+esc(Wsh(v))+'</b><em class="tn">'+(sh<0.1 ? '0.1% 미만' : sh.toFixed(sh<1?1:0)+'%')+'</em></button>'; }).join('')+'</div>';
}
function selectF(i){
  var c = FB.cur; if (!c) return; c.sel = i;
  document.querySelectorAll('#fbTm [data-f], #fbFl [data-f]').forEach(function(x){ x.setAttribute('aria-pressed', String(+x.dataset.f===i)); });
  drawTmDetail(document.getElementById('fbTmD'), c.I, c.R, i);
}
function drawTmDetail(el, I, R, i){
  var Y = R.y[I.base], f = I.F[i], v = Y.F[i]||0, Y22 = R.y[I.cmp], v22 = Y22 ? Y22.F[i] : null;
  var subs = sectsOf(I, Y, f[0]), mx = subs.length ? subs[0].v : 1;
  var ch = v22 ? (v/v22-1)*100 : null;
  var h = '<div><h5><span><i class="fb-dot" style="background:'+f[3]+'"></i>'+esc(f[1])+' <span class="tn">'+esc(W(v))+'</span></span><small>전체 '+esc(W(Y.T))+'의 '+(v/Y.T*100).toFixed(1)+'%'+(ch!=null && isFinite(ch) ? ' · '+I.cmp+'년 본예산보다 '+sgn(ch)+'%' : '')+'</small></h5>';
  if (f[0]==='900') h += TGS(['분류상 기타']);
  h += subs.length ? subs.map(function(s){ return '<div class="fb-srow" style="--c:'+f[3]+'"><span>'+esc(s.n)+'</span><span class="bar"><i style="width:'+(s.v/mx*100).toFixed(1)+'%"></i></span><b class="tn">'+esc(Wsh(s.v))+' <span class="muted">'+(s.v/v*100).toFixed(s.v/v<0.01?1:0)+'%</span></b></div>'; }).join('') : '<p class="muted">부문 자료 없음</p>';
  h += META('부문 비율의 분모 · '+esc(f[1])+' '+esc(W(v)))+'</div>';
  h += '<div><h5><small>'+esc(f[1])+' 분야 본예산, '+I.years[0]+'-'+I.base+'년</small></h5><div class="fb-tmc"></div></div>';
  el.innerHTML = h;
  drawCols(el.querySelector('.fb-tmc'), I.years.map(function(y){ var o = R.y[y]; return [y, o ? o.F[i] : null]; }), {fmt:Wsh, color:f[3], h:150, label:f[1]+' 분야 본예산 추이'});
}

/* ---------- 해마다 추이(쌓은 막대 + 결산 점) ---------- */
function drawTrend(el, I, R){
  var Wd = wOf(el, 640), Ht = Wd < 480 ? 210 : 240, L = Wd<480?34:46, Rr = 8, T = 14, B = 22, yrs = I.years;
  var last = R.y[I.base]; if (!last){ el.innerHTML = '<p class="muted">자료 없음</p>'; return; }
  var order = I.F.map(function(f, i){ return i; }).filter(function(i){ return I.F[i][0]!=='900' && I.F[i][0]!=='160'; }).sort(function(a,b){ return (last.F[b]||0)-(last.F[a]||0); });
  var top = order.slice(0, 5), restC = '#CFC9BF';
  var mx = 0; yrs.forEach(function(y){ var o = R.y[y]; if (o) mx = Math.max(mx, o.T); var s = R.stl[y]; if (s) mx = Math.max(mx, s.exp); });
  mx = mx*1.08 || 1;
  var gw = (Wd-L-Rr)/yrs.length, bw = Math.min(42, gw*0.62), Yp = function(v){ return T + (Ht-T-B)*(1-v/mx); };
  var s = '<svg class="fb-svg" viewBox="0 0 '+Wd+' '+Ht+'" role="img" aria-label="'+esc(R.s+' 본예산 해마다 추이와 결산')+'">';
  var stp = nice(mx/1.08/3), ticks = []; for (var tv = stp; tv < mx; tv += stp) ticks.push(tv);
  ticks.forEach(function(v){ var yy = Yp(v); s += '<line class="grid" x1="'+L+'" x2="'+(Wd-Rr)+'" y1="'+yy.toFixed(1)+'" y2="'+yy.toFixed(1)+'"/><text x="'+(L-4)+'" y="'+(yy+4).toFixed(1)+'" text-anchor="end">'+esc(Wsh(v))+'</text>'; });
  s += '<line class="grid" x1="'+L+'" x2="'+(Wd-Rr)+'" y1="'+(Ht-B)+'" y2="'+(Ht-B)+'"/>';
  yrs.forEach(function(y, k){
    var o = R.y[y], cx = L + gw*(k+0.5); if (!o) return;
    var acc = 0, segs = top.map(function(i){ return [o.F[i]||0, I.F[i][3], I.F[i][1]]; }), others = o.T; segs.forEach(function(z){ others -= z[0]; }); segs.push([others, restC, '그 밖']);
    segs.forEach(function(z){ if (z[0]<=0) return; var y0 = Yp(acc), y1 = Yp(acc+z[0]); s += '<rect x="'+(cx-bw/2).toFixed(1)+'" y="'+y1.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+Math.max(0.5, y0-y1).toFixed(1)+'" fill="'+z[1]+'"><title>'+esc(y+'년 '+z[2]+' '+W(z[0]))+'</title></rect>'; acc += z[0]; });
    var st = R.stl[y];
    if (k===0 || k===yrs.length-1 || (Wd>=560 && k===4)) s += '<text class="v" x="'+cx.toFixed(1)+'" y="'+(Yp(Math.max(o.T, st ? st.exp : 0))-7).toFixed(1)+'" text-anchor="middle">'+esc(Wsh(o.T))+'</text>'; if (st){ var sy = Yp(st.exp); s += '<line x1="'+(cx-bw/2-3).toFixed(1)+'" x2="'+(cx+bw/2+3).toFixed(1)+'" y1="'+sy.toFixed(1)+'" y2="'+sy.toFixed(1)+'" stroke="var(--ink)" stroke-width="2.4"><title>'+esc(y+'년 결산(실제로 쓴 돈) '+W(st.exp))+'</title></line>'; }
    s += '<text x="'+cx.toFixed(1)+'" y="'+(Ht-6)+'" text-anchor="middle"'+(y===I.base?' class="hl"':'')+'>'+(Wd<480 ? String(y).slice(2) : y)+'</text>';
  });
  s += '</svg>';
  s += '<div class="fb-leg">'+top.map(function(i){ return '<span><i class="fb-dot" style="background:'+I.F[i][3]+'"></i>'+esc(I.F[i][1])+'</span>'; }).join('')+'<span><i class="fb-dot" style="background:'+restC+'"></i>그 밖(인건비·운영비 포함)</span><span><i class="fb-dot" style="background:var(--ink); height:3px; width:14px"></i>결산(실제로 쓴 돈)</span></div>';
  el.innerHTML = s;
}

/* ---------- 늘어난 분야 / 줄어든 분야 ---------- */
function drawDiverge(el, I, R){
  var a = R.y[I.base], b = R.y[I.cmp]; if (!a || !b){ el.innerHTML = '<p class="muted">자료 없음</p>'; return; }
  var rows = I.F.map(function(f, i){ return {i:i, d:(a.F[i]||0)-(b.F[i]||0), p:b.F[i] ? ((a.F[i]||0)/b.F[i]-1)*100 : null}; }).filter(function(r){ return Math.abs(r.d) >= 0.5 && I.F[r.i][0]!=='160'; }).sort(function(x,y){ return y.d-x.d; });
  if (!rows.length){ el.innerHTML = '<p class="muted">달라진 분야가 없어요.</p>'; return; }
  var mx = Math.max.apply(null, rows.map(function(r){ return Math.abs(r.d); })) || 1;
  var h = '<div class="fb-dv" role="img" aria-label="'+esc(I.cmp+'년보다 늘어나거나 줄어든 분야')+'"><div class="fb-dvh"><span></span><span><span>← 줄었어요</span><span>늘었어요 →</span></span><span></span></div>';
  rows.forEach(function(r){ var f = I.F[r.i], w = Math.abs(r.d)/mx*50;
    h += '<div class="fb-dvr"><span>'+esc(f[1])+'</span><span class="ax"><i style="'+(r.d>=0 ? 'left:50%' : 'right:50%')+'; width:'+w.toFixed(2)+'%; background:'+(r.d>=0 ? 'var(--accent)' : 'var(--ink3)')+'" title="'+esc(f[1]+' '+(r.d>=0?'+':'')+W(r.d))+'"></i></span><span class="tn">'+(r.d>=0?'+':'')+esc(Wsh(r.d))+(r.p!=null && isFinite(r.p) ? ' <span class="muted">'+sgn(r.p,0)+'%</span>' : '')+'</span></div>'; });
  el.innerHTML = h+'</div>';
}

/* ---------- 같은 유형 사이 위치(점 그림 + 중앙값) ---------- */
function peerVals(I, k, fi){
  var me = I.R[k], out = [];
  Object.keys(I.R).forEach(function(k2){ var r = I.R[k2]; if (r.x || r.t!==me.t || !r.p) return; var v = fi<0 ? r.T[r.T.length-1] : r.F[fi]; if (v==null) return; out.push({k:k2, v:v*1e6/r.p, n:r.s}); });
  return out;
}
function drawStrip(el, I, k, fi, fmt, label){
  var me = I.R[k], vals = fi==='sur' ? surVals(I, k) : peerVals(I, k, fi), mine = null;
  vals.forEach(function(x){ if (x.k===k) mine = x; });
  if (!vals.length){ el.innerHTML = '<p class="muted">자료 없음</p>'; return; }
  var Wd = wOf(el, 560), Ht = 92, L = 10, Rr = 10, base = 64, arr = vals.map(function(x){ return x.v; });
  var md = median(arr), lo = Math.min(0, q(arr, 0)), hi = q(arr, 0.97)*1.08; if (mine && mine.v > hi) hi = mine.v*1.04; if (hi<=lo) hi = lo+1;
  var X = function(v){ return L + (Wd-L-Rr)*Math.min(1, (v-lo)/(hi-lo)); };
  var sorted = vals.slice().sort(function(a,b){ return a.v-b.v; }), lv = [], s = '<svg class="fb-svg" viewBox="0 0 '+Wd+' '+Ht+'" role="img" aria-label="'+esc(label)+'">';
  s += '<line class="grid" x1="'+L+'" x2="'+(Wd-Rr)+'" y1="'+(base+6)+'" y2="'+(base+6)+'"/>';
  sorted.forEach(function(x){ var px = X(x.v), lvl = 0; while (lv[lvl]!=null && px-lv[lvl] < 5.6 && lvl < 9) lvl++; lv[lvl] = px; x.px = px; x.py = base - lvl*5.4; });
  sorted.forEach(function(x){ if (x.k===k) return; s += '<circle cx="'+x.px.toFixed(1)+'" cy="'+x.py.toFixed(1)+'" r="2.5" fill="var(--vz-all, var(--ink3))" opacity="'+(x.v>hi?1:0.85)+'"><title>'+esc(x.n+' '+fmt(x.v))+'</title></circle>'; });
  var mx2 = X(md); s += '<line x1="'+mx2.toFixed(1)+'" x2="'+mx2.toFixed(1)+'" y1="10" y2="'+(base+10)+'" stroke="var(--ink)" stroke-width="1.4" stroke-dasharray="3 2"/><text x="'+mx2.toFixed(1)+'" y="'+(Ht-4)+'" text-anchor="middle">중앙값 '+esc(fmt(md))+'</text>';
  if (mine){ var dx = mine.px, dy = mine.py, dr = 6.5; s += '<polygon points="'+dx.toFixed(1)+','+(dy-dr).toFixed(1)+' '+(dx+dr).toFixed(1)+','+dy.toFixed(1)+' '+dx.toFixed(1)+','+(dy+dr).toFixed(1)+' '+(dx-dr).toFixed(1)+','+dy.toFixed(1)+'" fill="var(--vz-me, var(--accent))" stroke="var(--panel)" stroke-width="1.5"><title>'+esc(mine.n+' '+fmt(mine.v))+'</title></polygon><text style="fill:var(--ink); font-weight:700" x="'+Math.min(Wd-Rr, Math.max(L, mine.px)).toFixed(1)+'" y="10" text-anchor="'+(mine.px > Wd*0.8 ? 'end' : mine.px < Wd*0.2 ? 'start' : 'middle')+'">'+esc(me.s)+'</text>'; }
  s += '</svg>';
  el.innerHTML = s;
  return {mine:mine, md:md, n:vals.length};
}
function surVals(I, k){
  var me = I.R[k], out = [], j = I.stlYears.length-1;
  Object.keys(I.R).forEach(function(k2){ var r = I.R[k2]; if (r.x || r.t!==me.t) return; var su = r.su[j], se = r.se[j]; if (su==null || !se) return; out.push({k:k2, v:su/se*100, n:r.s}); });
  return out;
}

/* ---------- 해마다 값(세로 막대, 넓이에 맞춰) ---------- */
function drawCols(el, pts, o){
  o = o||{}; var Wd = wOf(el, 520), Ht = o.h||170, L = 6, Rr = 6, T = 18, B = 22, n = pts.length;
  var vs = pts.map(function(p){ return p[1]; }).filter(function(v){ return v!=null; }); if (!vs.length){ el.innerHTML = '<p class="muted">자료 없음</p>'; return; }
  var mx = Math.max.apply(null, vs.map(Math.abs)) || 1, gw = (Wd-L-Rr)/n, bw = Math.min(40, gw*0.6), zero = Ht-B;
  var s = '<svg class="fb-svg" viewBox="0 0 '+Wd+' '+Ht+'" role="img" aria-label="'+esc(o.label||'해마다 값')+'"><line class="grid" x1="'+L+'" x2="'+(Wd-Rr)+'" y1="'+zero+'" y2="'+zero+'"/>';
  pts.forEach(function(p, i){ var cx = L + gw*(i+0.5); if (p[1]!=null){ var hh = Math.max(1.5, Math.abs(p[1])/mx*(Ht-T-B)), y = p[1]>=0 ? zero-hh : zero;
      s += '<rect x="'+(cx-bw/2).toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+hh.toFixed(1)+'" rx="2" fill="'+(p[1]<0?'var(--ink3)':(o.color||'var(--accent)'))+'" opacity="'+(p[2]?0.5:1)+'"><title>'+esc(p[0]+' '+(o.fmt?o.fmt(p[1]):p[1]))+'</title></rect>';
      if (Wd>=420 || i===0 || i===n-1 || i===n-2) s += '<text class="v" x="'+cx.toFixed(1)+'" y="'+(p[1]>=0 ? y-4 : y+hh+11).toFixed(1)+'" text-anchor="middle">'+esc(o.fmt?o.fmt(p[1]):p[1])+'</text>'; }
    s += '<text x="'+cx.toFixed(1)+'" y="'+(Ht-6)+'" text-anchor="middle">'+esc(Wd<420 ? String(p[0]).slice(2) : p[0])+'</text>'; });
  el.innerHTML = s+'</svg>';
}

/* ---------- 세부사업 찾기 ---------- */
function bizVals(B, i){ var c = B.cv[i]; if (c) return c; var a = (B.c[i]||'').split(','), out = []; for (var j = 0; j < B.years.length; j++) out.push(a[j] ? +a[j] : 0); return B.cv[i] = out; }
function fldOfSectIdx(I, si){ var sc = si>=0 ? I.SL[si] : null; return sc && I.S[sc] ? I.S[sc][1] : null; }
function sectName(I, si){ var sc = si>=0 ? I.SL[si] : null; return sc && I.S[sc] ? I.S[sc][0] : ''; }
function spark(vals){ var mx = Math.max.apply(null, vals) || 1; return '<span class="fb-sp" aria-hidden="true">'+vals.map(function(v){ return '<i'+(v?'':' class="z"')+' style="height:'+(v ? Math.max(6, v/mx*100) : 6).toFixed(0)+'%"></i>'; }).join('')+'</span>'; }
function bizRow(I, B, i, last){
  var v = bizVals(B, i), cur = v[last], ep = B.e[i] ? +B.e[i] : 0, c25 = v[B.years.indexOf(B.epYear)];
  var run = ep && c25 ? Math.round(ep/c25*100) : null;
  var yrs = []; v.forEach(function(x, j){ if (x) yrs.push(B.years[j]); });
  var span = yrs.length ? (yrs[0]===yrs[yrs.length-1] ? yrs[0]+'년' : yrs[0]+'-'+yrs[yrs.length-1]+'년 중 '+yrs.length+'해') : '';
  return '<li><span class="nm"><b>'+esc(B.n[i])+'</b>'+(B.fd[i]?'<i class="fb-tag fd" title="기금에서 쓰는 사업">기금</i>':'')+'<small>'+esc(sectName(I, B.s[i]))+(span?' · '+span:'')+' · <button type="button" class="fb-lkb rc" data-r="link" data-foi="'+esc(B.n[i])+'">청구 문안</button></small></span>'+spark(v)+'<span class="amt tn">'+(cur ? esc(W(cur)) : '<span class="muted">'+B.years[last]+'년 없음</span>')+(run!=null ? '<small>'+B.epYear+'년 '+run+'% 집행</small>' : '')+'</span></li>';
}
function runSearch(box, I, R, B, qs, fsel){
  var last = B.years.length-1, qn = qs.replace(/\s+/g,'').toLowerCase(), hits = [];
  for (var i = 0; i < B.n.length; i++){ if (B.nn[i].indexOf(qn)<0) continue; if (fsel && fldOfSectIdx(I, B.s[i])!==fsel) continue; hits.push(i); }
  var out = box.querySelector('#fbQr');
  if (!hits.length){ out.innerHTML = '<p class="fb-qsum">\''+esc(qs)+'\'가 들어간 세부사업이 없어요.</p><p class="muted">다른 낱말로 찾아보세요.</p>'; return; }
  var sums = B.years.map(function(){ return 0; }), cnt = B.years.map(function(){ return 0; });
  hits.forEach(function(i){ bizVals(B, i).forEach(function(x, j){ if (x){ sums[j] += x; cnt[j]++; } }); });
  hits.sort(function(a, b){ var va = bizVals(B, a), vb = bizVals(B, b); return (vb[last]-va[last]) || (vb[last-1]-va[last-1]) || B.n[a].localeCompare(B.n[b], 'ko'); });
  var h = '<p class="fb-qsum">\''+esc(qs)+'\'가 들어간 세부사업 <b class="tn">'+hits.length.toLocaleString()+'개</b>, '+B.years[last]+'년 <b class="tn">'+esc(W(sums[last]))+'</b> <span class="muted">('+cnt[last]+'개 사업, '+esc(fmtYmd(B.ymd[B.years[last]]))+' 기준)</span></p>';
  h += '<div id="fbQc"></div>'+META('최종 편성액(추경 포함) 합 · 12월 31일 기준, '+B.years[last]+'년은 '+esc(fmtYmd(B.ymd[B.years[last]])));
  h += '<ul class="fb-ql">'+hits.slice(0, 40).map(function(i){ return bizRow(I, B, i, last); }).join('')+'</ul>'+(hits.length>40 ? '<p class="muted">외 '+(hits.length-40).toLocaleString()+'개. 낱말을 더 좁혀 보세요.</p>' : '');
  out.innerHTML = h;
  drawCols(out.querySelector('#fbQc'), B.years.map(function(y, j){ return [y, sums[j] || null, y===B.years[last]]; }), {fmt:Wsh, label:'\''+qs+'\' 세부사업 예산 해마다', h:150});
}
function fmtYmd(s){ return s ? (+s.slice(4,6))+'월 '+(+s.slice(6,8))+'일' : ''; }
function bizDefault(I, R){
  var li = function(arr, withPrev){ return '<ul class="fb-ql">'+arr.map(function(x){ var sn = I.S[x[1]] ? I.S[x[1]][0] : '';
    var ch = withPrev && x[3] ? ((x[2]/x[3]-1)*100) : null;
    return '<li style="grid-template-columns:minmax(0,1fr) 7.5em"><span class="nm"><b>'+esc(x[0])+'</b><small>'+esc(sn)+(withPrev ? (x[3] ? ' · 2025년 '+esc(Wsh(x[3]))+' ('+sgn(ch,0)+'%)' : ' · 2025년 같은 이름 없음') : '')+' · <button type="button" class="fb-lkb rc" data-r="link" data-foi="'+esc(x[0])+'">청구 문안</button></small></span><span class="amt tn">'+esc(W(x[2]))+'</span></li>'; }).join('')+'</ul>'; };
  var h = '<div class="fb-two">';
  h += '<div><h5>'+I.base+'년 가장 큰 세부사업</h5>'+META('편성액 큰 순 8개 · 기금 사업 제외')+(R.big && R.big.length ? li(R.big.slice(0, 8), true) : '<p class="muted">자료 없음</p>')+'</div>';
  h += '<div><h5>'+I.base+'년에 새로 보이는 사업</h5>'+TGS(['이름 기준'])+META('2024·2025년에 같은 이름 없음 · 큰 순 8개')+(R.fresh && R.fresh.length ? li(R.fresh.slice(0, 8), false) : '<p class="muted">자료 없음</p>')+'</div>';
  return h+'</div>';
}

/* ---------- 정보공개청구 문안 ---------- */
function foiText(k, R, kind, biz){
  var org = orgName(k), y = FB.idx.base, yp = y-1, inc = (k==='2811000'||k==='2812000'||k==='2818000') ? '\n(2026년 7월 행정체제 개편으로 자료를 넘겨받은 구청에 청구해요.)' : '';
  var head = '청구 기관: '+org+inc+'\n공개 방법: 전자파일(엑셀 등 편집할 수 있는 형식)\n수령 방법: 정보통신망(정보공개포털)\n\n';
  if (kind==='sur') return head+'제목: '+yp+'회계연도 결산 순세계잉여금과 사용계획 공개 청구\n\n청구 내용:\n'+org+'의 '+yp+'회계연도 세입·세출 결산 자료 가운데 아래 항목을 회계별(일반회계, 특별회계)로 공개해 주시기 바랍니다.\n1. 세입결산액, 세출결산액, 세계잉여금(결산상 잉여금)\n2. 다음 연도 이월액(명시이월, 사고이월, 계속비이월)\n3. 국고보조금·시도비 보조금 집행잔액(반납금)\n4. 순세계잉여금 금액\n5. 순세계잉여금 사용계획(채무 상환, 통합재정안정화기금 적립, 다음 연도 세입 편성 등)과 그 금액\n\n가능하면 최근 5년('+(yp-4)+'-'+yp+'회계연도) 자료를 함께 부탁드립니다.';
  if (kind==='biz' && biz) return head+'제목: \''+biz+'\' 사업 연도별 예산·집행 내역 공개 청구\n\n청구 내용:\n'+org+'의 \''+biz+'\' 세부사업(이름이 비슷하게 바뀐 같은 사업 포함)에 대해 아래 항목을 공개해 주시기 바랍니다.\n1. 2018년부터 '+y+'년까지 연도별 본예산액, 최종예산액(추경 포함), 집행액\n2. 재원별 내역(국비, 시도비, 시군구비, 기타)\n3. 담당 부서와 사업 내용(예산서 사업설명 또는 사업계획서)\n4. 주요 지출 내역(지출 항목별 금액, 계약 상대방이 있으면 계약명과 금액)\n\n개인정보는 가리고 공개해 주셔도 됩니다.';
  return head+'제목: '+y+'년도 세출예산 세부사업별 명세 공개 청구\n\n청구 내용:\n'+org+'의 '+y+'년도 세출예산(본예산과 추가경정예산)을 세부사업 단위로 아래 항목이 들어간 전자파일로 공개해 주시기 바랍니다.\n1. 회계(일반회계, 특별회계, 기금)\n2. 분야, 부문, 담당 실·과(부서)\n3. 정책사업, 단위사업, 세부사업 이름과 신규·계속 구분\n4. 세부사업별 예산액과 재원별 내역(국비, 시도비, 시군구비, 기타)\n5. 전년도('+yp+'년) 같은 세부사업 예산액\n\n예산서 PDF가 아니라 편집할 수 있는 형식(엑셀 등)으로 부탁드립니다.';
}
function bindFoi(box, k, R){
  var st = {kind:'list', biz:null}, ta = box.querySelector('#fbFoiT'), segs = box.querySelectorAll('[data-foik]');
  function upd(){ ta.value = foiText(k, R, st.kind, st.biz); segs.forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.foik===st.kind)); b.disabled = b.dataset.foik==='biz' && !st.biz; }); var bl = box.querySelector('[data-foik="biz"]'); if (bl) bl.textContent = st.biz ? '찾은 사업: '+(st.biz.length>14 ? st.biz.slice(0,13)+'…' : st.biz) : '찾은 사업(검색에서 고르기)'; }
  segs.forEach(function(b){ b.addEventListener('click', function(){ if (b.disabled) return; st.kind = b.dataset.foik; upd(); }); });
  box.querySelector('#fbFoiC').addEventListener('click', function(){ var t = ta.value, msg = box.querySelector('#fbFoiM');
    var ok = function(){ msg.textContent = '복사했어요. \'청구 내용\' 칸에 붙여 넣으세요.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function(){ ta.select(); try{ document.execCommand('copy'); ok(); }catch(e){ msg.textContent = '복사하지 못했어요. 글을 직접 골라 복사해 주세요.'; } });
    else { ta.select(); try{ document.execCommand('copy'); ok(); }catch(e){} } });
  FB.setFoiBiz = function(n){ st.biz = n; st.kind = 'biz'; upd(); var sec = document.getElementById('fbFoi'); if (sec) sec.scrollIntoView({behavior:'smooth', block:'start'}); ta.focus({preventScroll:true}); };
  upd();
}

/* ---------- 화면 ---------- */
function pickerHtml(I, k, withLink, defMode){
  var me = I.R[k], sd = me.sido;
  var sidoOpts = RP_SIDO.map(function(s){ return '<option value="'+s+'"'+(s===sd?' selected':'')+'>'+esc(SIDO_LONG[s])+'</option>'; }).join('') + '<option value="전남광주"'+(k==='전남광주'?' selected':'')+'>전남광주 (광주+전남 합산)</option>';
  var list = Object.keys(D.basic).filter(function(c){ return D.basic[c].sido===sd && I.R[c]; }).sort(function(a, b){ return D.basic[a].name.localeCompare(D.basic[b].name, 'ko'); });
  var guOpts = k==='전남광주' ? '<option value="전남광주" selected>광주·전남 본청 두 곳 합산</option>' : '<option value="'+esc(sd)+'"'+(k===sd?' selected':'')+'>'+esc(SIDO_LONG[sd])+' 본청 (시·도 살림)</option>' + list.map(function(c){ return '<option value="'+c+'"'+(c===k?' selected':'')+'>'+esc(D.basic[c].name)+'</option>'; }).join('');
  return '<div class="fb-pick"><label for="fbSd">지역</label><select id="fbSd" aria-label="시·도 고르기">'+sidoOpts+'</select><select id="fbGu" aria-label="시·군·구 고르기">'+guOpts+'</select>'+(defMode ? '<span class="fb-hdm" style="margin:0">'+TGS([defMode==='my' ? '내 동네' : '기본 지역 서울'])+IB('fbPick', '지역 고르기')+'</span>' : '')+(withLink ? '<span class="fb-links"><a href="#/의회/'+encodeURIComponent(k)+'">같은 지역 의회 살림</a></span>' : '')+'</div>';
}
/* 대표 그림: 분야 구성 띠(굵게, 고정 3개 + 그 밖) + 분야 표(비중 막대) */
function budVizHtml(I, Y, place){
  if (typeof vzStackMini!=='function') return '';
  var code = I.F.map(function(f){ return f[0]; }), tot = (Y.F||[]).reduce(function(a, v){ return a+(v||0); }, 0); if (!tot) return '';
  var parts = ['080','120','070'].map(function(c){ var i = code.indexOf(c); return {k:I.F[i][1], v:Y.F[i]||0, c:I.F[i][3]}; }); var fx = parts.reduce(function(a, p){ return a+p.v; }, 0); parts.push({k:'그 밖 분야', v:Math.max(0, tot-fx)});
  var sz = UI.vizSize('stackBig'), ord = I.F.map(function(f, i){ return i; }).filter(function(i){ return Y.F[i]; }).sort(function(a, c){ return (Y.F[c]||0)-(Y.F[a]||0); });
  var row1 = function(i){ var v = Y.F[i]||0; return '<div class="vz-bh" role="listitem"><span class="vz-bhk">'+esc(I.F[i][1])+'</span><span class="vz-bht"><i style="width:'+(v/tot*100).toFixed(1)+'%;background:'+I.F[i][3]+'"></i></span><b class="vz-bhv">'+esc(W(v))+' · '+(Math.round(v/tot*1000)/10)+'%</b></div>'; };
  var tbl = '<div class="vz-barsh" style="margin-top:12px" role="list" aria-label="금액이 큰 분야 3개">'+ord.slice(0,3).map(row1).join('')+'</div><details class="vz-tbl"><summary>표로 보기 · 분야 '+ord.length+'개 모두</summary><div class="vz-barsh" style="margin-top:6px" role="list" aria-label="분야별 금액과 비중">'+ord.map(function(i){ var v = Y.F[i]||0; return '<div class="vz-bh" role="listitem"><span class="vz-bhk">'+esc(I.F[i][1])+'</span><span class="vz-bht"><i style="width:'+(v/tot*100).toFixed(1)+'%;background:'+I.F[i][3]+'"></i></span><b class="vz-bhv">'+esc(W(v))+' · '+(Math.round(v/tot*1000)/10)+'%</b></div>'; }).join('')+'</div></details>';
  return '<div class="pg-viz">'+vzCard({title:'어디에 쓰나요', big:esc(W(tot)), body:vzStackMini(parts, {top:4, h:sz.h, total:tot, fmt:function(v){ return W(v); }, label:place+' '+I.base+'년 본예산 분야 구성: '+parts.map(function(p){ return p.k+' '+Math.round(p.v/tot*100)+'%'; }).join(', ')})+tbl, info:'fbF'})+'</div>';
}
/* 설명(ⓘ) 등록: 지역을 바꿀 때마다 숫자를 새로 넣어 다시 등록해요(같은 key 덮어쓰기) */
function bizTag(k){ return k==='2818000' ? '서해구+검단구' : (k==='2811000'||k==='2812000') ? '2026년 사업 없음' : (k==='광주'||k==='전남') ? '사업코드로 나눔' : k==='전남광주' ? '광주+전남 합산' : null; }
function regNotes(I, k, R){
  var Y = R.y[I.base], pop = R.pop[I.base], me = I.R[k], B = I.base, C = I.cmp, PR = prior(I) ? [priorTxt(I)] : [];
  N('fbBud26', B+'년 예산', {basis:['일반회계와 특별회계를 더한 '+B+'년 본예산(처음 세운 예산) 세출 총계예요.', '기금 '+W(Y.fund)+'은 포함하지 않았어요(별도).'], caution:PR});
  N('fbPick', '지역 고르기', {how:['고른 우리 동네를 먼저 보여 드려요. 우리 동네를 아직 고르지 않았으면 서울특별시를 먼저 보여 드려요.', '위에서 다른 지역을 고를 수 있어요.'], src:false});
  N('fbMerge', '광주·전남 자료', {basis:['2026년 7월 전남광주통합특별시가 출범했지만 '+B+'년 예산은 통합 전 광주광역시와 전라남도가 따로 세웠어요.', '전남광주 화면은 두 본청 예산을 더한 값이에요.', '합산 화면은 다른 시·도와 견주지 않아요. 광주나 전남 화면에서 17개 시·도 사이 위치를 볼 수 있어요.']});
  N('fbF', '어디에 쓰나요', {basis:['단위 원 · '+B+'년 본예산, 분모는 같은 해 분야 합계 '+W(Y.T)+'예요(기금 제외).', '분야 이름은 지방재정 공식 분류 그대로예요. \'인건비·운영비\'는 공식 분류의 \'기타\'예요.']});
  N('fbTree', '분야별로 나눠 보면', {how:['네모 크기가 돈의 크기예요.', '네모나 아래 목록에서 분야를 고르면 그 안의 부문과 해마다 바뀐 모습이 나와요.', '옅은 선은 부문 경계예요.'],
    basis:['비율의 분모는 '+B+'년 본예산 세출 총계 '+W(Y.T)+'이에요. 부문 비율의 분모는 고른 분야의 예산이에요.', '\'인건비·운영비\' 칸은 지방재정365 분류상 \'기타\'예요. 공무원 인건비와 사무실 운영비 같은 행정운영경비가 대부분이에요.']});
  N('fbKind', '쓰임새 성격별', {basis:[B+'년 본예산 '+W(Y.T)+'을 쓰임새의 성격으로 나눴어요. 분모는 본예산 세출 총계예요.', '정책사업은 사업에 쓰는 돈, 행정운영경비는 인건비·기관 운영, 재무활동은 회계 간 이동·빚 갚기·적립이에요.', '회계별 막대의 분모는 일반·특별회계와 기금을 모두 더한 '+W(Y.gen+Y.spc+Y.fund)+'이에요.'], caution:['기금은 세출 총계 밖에 따로 있어요.']});
  N('fbYear', '해마다 예산과 실제로 쓴 돈', {how:['막대는 그해 본예산, 검은 가로선은 결산(일반·특별회계 세출결산, 실제로 쓴 돈)이에요.', '막대 색은 '+B+'년에 큰 분야 5개이고, 나머지는 회색으로 묶었어요.'], basis:['본예산 '+I.years[0]+'-'+B+'년, 결산 '+I.stlYears[0]+'-'+I.stlYears[I.stlYears.length-1]+'년이에요.', '추경과 이월로 결산이 본예산보다 큰 해가 많아요.'], caution:['금액은 물가를 반영하지 않았어요.']});
  N('fbDiff', C+'년보다 늘어난 분야, 줄어든 분야', {basis:[B+'년 본예산과 '+C+'년 본예산(4년 전)을 견줬어요. 둘 다 처음 세운 예산이라 같은 기준이에요.', '예비비는 뺐어요.'], caution:PR.concat(['금액은 물가를 반영하지 않았어요.'])});
  N('fbPc', '주민 1명당 예산', {how:['점 하나가 지자체 한 곳, 점선은 중앙값, 마름모가 '+me.s+'예요. 오른쪽 끝에 몰린 점은 그보다 큰 곳이에요.', '위 단추로 견줄 분야를 바꿔요.'],
    basis:['주민 1명당 = '+B+'년 본예산 일반+특별회계 총계 ÷ 인구'+(pop ? '('+pop.toLocaleString()+'명, 지방재정365 기준)' : '')+'.', '지방재정365 공식 \'주민1인당 세출예산액\'은 일반회계 기준이라 값이 다를 수 있어요'+(pop ? '(이 지역 '+man(Y.gen*1e6/pop)+')' : '')+'.'],
    caution:['순위가 아니라 분포예요.', '인구가 적은 곳일수록 1명당 금액이 커지는 경향이 있어요.']});
  N('fbBiz', '사업 이름으로 찾기', {how:['사업 이름에서 낱말을 찾아, 해마다 예산이 어떻게 바뀌었는지 더해 보여 줘요.', '\'청구 문안\'을 누르면 그 사업의 정보공개청구 문안을 만들어요.'],
    basis:['해마다 이름이 맞는 세부사업의 최종 편성액(추경 포함)을 더했어요. 그해 12월 31일 기준이고 '+B+'년만 '+fmtYmd(I.bizYmd[B])+' 기준이에요. 사업 이름은 지자체가 붙인 그대로예요.'].concat(R.bizNote ? [R.bizNote] : []),
    caution:['사업 이름이 바뀌면 다른 사업으로 잡혀요.', '새로 보이는 사업은 2024·2025년에 같은 이름이 없던 사업 중 큰 것이에요. 이름만 바뀐 사업일 수 있어요.']});
  N('fbSur', '결산하고 남은 돈', {basis:['세계잉여금 = 그해 들어온 돈(세입결산) - 쓴 돈(세출결산). 일반·특별회계 기준이에요. %는 쓴 돈(세출결산)에 대한 비율이에요.', '지방재정365 재정데이터셋에는 지자체별 순세계잉여금이 따로 없어서 이 그림은 세계잉여금을 보여 줘요. 순세계잉여금은 지자체 결산서에 나오고, 아래 \'정보공개청구 문안\'으로 청구할 수 있어요.'],
    caution:['세계잉여금에는 다음 해로 넘겨 쓰기로 한 이월금과 국비·시도비 보조금 반납금이 들어 있어요. 순세계잉여금 = 세계잉여금 - 이월금 - 보조금 반납금이고, 이것이 정말 쓰지 않고 남은 돈이에요.']});
  N('fbFoi', '정보공개청구 문안', {how:['문안을 고쳐 쓴 뒤 복사해서 정보공개포털에 직접 청구하세요. 청구서 \'청구 내용\' 칸에 붙여 넣으면 돼요.'], basis:['여기 없는 자료(부서별 명세, 순세계잉여금, 사업 집행 내역)는 정보공개청구로 받을 수 있어요.'], caution:['이 화면은 아무것도 보내지 않아요.']});
}
function srcBody(I){
  var B = I.base, s0 = I.stlYears[0], s1 = I.stlYears[I.stlYears.length-1];
  return '<div class="ui-note"><h3>출처</h3><ul>'
    + '<li>행정안전부 <a href="https://lofin365.go.kr/portal/LF5100000.do" target="_blank" rel="noopener">지방재정365 재정데이터셋</a></li>'
    + '<li>「구조별 기능별 세출예산」 '+I.years[0]+'-'+B+'년 본예산(총계): 어디에 쓰나요, 분야별로 나눠 보면, 쓰임새 성격별, 해마다, 늘어난 분야, 주민 1명당</li>'
    + '<li>「세출예산」 '+I.years[0]+'-'+B+'년: 회계별 구성, 기금</li>'
    + '<li>「세입결산」·「세출결산」 '+s0+'-'+s1+'년(일반·공기업특별·기타특별회계): 결산선, 세계잉여금</li>'
    + '<li>「주민1인당세출예산액」의 '+B+'년 인구수</li>'
    + '<li>「세부사업별 세출현황」(집행 자료, 그해 12월 31일 기준 최종 편성액, '+B+'년은 '+esc(fmtYmd(I.bizYmd[B]))+' 기준): 사업 이름으로 찾기</li>'
    + '<li>기능은 대전참여자치시민연대 <a href="http://moni-budget.cham.or.kr/" target="_blank" rel="noopener">모니(Moni)</a>를 본떴어요.</li></ul>'
    + '<h3>계산 기준</h3><ul><li>본예산 = 일반회계 + 특별회계 세출 총계. 기금은 따로 적었어요.</li><li>주민 1명당 = 본예산 ÷ '+B+'년 인구.</li><li>세계잉여금 = 세입결산 - 세출결산(일반·특별회계).</li><li>금액은 반올림해 조·억·만 원으로 적었어요.</li></ul>'
    + '<h3>검증</h3><ul><li>분야 합계가 세출예산 총계와 맞는지 243곳 '+I.years.length+'년치를 모두 대조했어요('+esc(I.verify.fnbudVsExpbud)+' 일치).</li></ul>'
    + '<h3>주의</h3><ul><li>금액은 물가를 반영하지 않았어요.</li>'+(prior(I) ? '<li>'+priorTxt(I)+'</li>' : '')+'</ul></div>';
}
function renderPage(I, k, R){
  var me = I.R[k], Y = R.y[I.base], pop = R.pop[I.base], isComb = k==='전남광주', tt = TYPE_TXT[me.t] || me.t;
  if (!Y){ APP.innerHTML = '<div class="crumb"><a href="#">홈</a> › <a href="#/예산">예산 한눈에</a> › '+esc(me.n)+'</div>'+pickerHtml(I, k)+'<p class="muted">'+I.base+'년 예산 자료가 없어요.</p>'; bindPicker(I); return; }
  document.title = '예산 한눈에 · '+me.n+' · 정치인 도감';
  var sel = FB.cur && FB.cur.k===k ? FB.cur.sel : I.F.map(function(f, i){ return i; }).sort(function(a, b){ return (Y.F[b]||0)-(Y.F[a]||0); })[0];
  var stripF = FB.cur && FB.cur.k===k ? FB.cur.stripF : -1;
  FB.cur = {k:k, I:I, R:R, sel:sel, stripF:stripF};
  regNotes(I, k, R);
  var h = '<div class="crumb"><a href="#">홈</a> › <a href="#/예산">예산 한눈에</a> › '+esc(me.n)+'</div>';
  var place = isComb ? '광주·전남 합산' : me.t==='광역' ? SIDO_LONG[k] : me.s;
  h += '<section class="pg" data-pg="bud"><header class="pg-hd">'+pickerHtml(I, k, true, FB.defMode)+'<h1 class="ui-h1">'+I.base+'년 '+esc(place)+' 예산 <span class="tn">'+esc(W(Y.T))+'</span></h1>'
    + '<div class="fb-hdm"><span class="tn">본예산 · 기금 '+esc(W(Y.fund))+' 별도</span>'+TGS([prior(I) ? '취임 전 편성' : null])+IB('fbBud26', I.base+'년 예산')+'</div>';
  if (isComb) h += '<div class="fb-hdm">'+TGS(['광주+전남 합산'])+IB('fbMerge', '광주·전남 자료')+'<a class="lk" href="#/예산/광주">광주만</a> · <a class="lk" href="#/예산/전남">전남만</a></div>';
  else if (k==='광주' || k==='전남') h += '<div class="fb-hdm">'+TGS(['통합 전 자료'])+IB('fbMerge', '광주·전남 자료')+'<a class="lk" href="#/예산/전남광주">두 곳 합산 보기</a></div>';
  h += '</header>';
  h += budVizHtml(I, Y, place);
  h += '<div class="pg-list">';
  h += '<section class="pghd fb-hd">';
  var ly0 = I.stlYears[I.stlYears.length-1], S0 = R.stl[ly0];
  h += '<div class="fb-kpis">'
    + '<div class="fb-kpi"><span>'+I.base+'년 본예산</span><b class="tn">'+esc(W(Y.T))+'</b><em>일반+특별회계 · 기금 '+esc(W(Y.fund))+' 별도</em></div>'
    + '<div class="fb-kpi"><span>주민 1명당</span><b class="tn">'+(pop ? esc(man(Y.T*1e6/pop)) : '자료 없음')+'</b><em>일반+특별회계 ÷ 인구'+(pop ? ' '+pop.toLocaleString()+'명' : '')+'</em></div>'
    + '<div class="fb-kpi"><span>실제로 쓴 돈(결산)</span><b class="tn">'+(S0 ? esc(W(S0.exp)) : '자료 없음')+'</b><em>'+ly0+'년 결산 · 일반+특별회계</em></div>'
    + '<div class="fb-kpi"><span>세계잉여금</span><b class="tn">'+(S0 ? esc(W(S0.sur)) : '자료 없음')+'</b><em>'+ly0+'년 결산 · 이월금 포함 · 쓴 돈의 '+(S0 ? (S0.sur/S0.exp*100).toFixed(1) : '-')+'%</em></div></div></section>';
  h += '<div class="vzgrid fb-pg">';
  h += '<div class="vz vzfull"><h4>분야별로 나눠 보면 '+IB('fbTree', '분야별로 나눠 보면')+'</h4>'+LEG([['box', '네모 크기 = 금액']])+'<div class="fb-tm" id="fbTm" role="group" aria-label="'+esc(I.base+'년 분야별 예산 네모 그림. 네모 크기가 돈의 크기, 비율의 분모는 본예산 세출 총계 '+W(Y.T))+'"></div>'+fieldList(I, R, sel)+'<div class="fb-tmd" id="fbTmD" aria-live="polite"></div>';
  h += '<details class="fb-det"><summary>표로 보기</summary>'+tableHtml(I, R)+'</details></div>';
  var sp = [{k:'사업에 쓰는 돈(정책사업)', v:Y.biz*1e6, c:'var(--accent)'}, {k:'인건비·기관 운영(행정운영경비)', v:Y.adm*1e6, c:'#8A8580'}, {k:'회계 간 이동·빚 갚기·적립(재무활동)', v:Y.fin*1e6, c:'#CFC9BF'}];
  h += '<div class="vz"><h4>쓰임새 성격별 '+IB('fbKind', '쓰임새 성격별')+'</h4>'+fbStack(sp, {label:'예산 성격별 구성'})+META('분모 · 본예산 세출 총계 '+esc(W(Y.T)));
  h += '<h5 class="fb-sub">어느 회계에서 나가나'+TGS(['기금 별도'])+'</h5>'+fbStack([{k:'일반회계', v:Y.gen*1e6, c:'var(--accent)'}, {k:'특별회계', v:Y.spc*1e6, c:'#8A8580'}, {k:'기금(별도)', v:Y.fund*1e6, c:'#B98A2E'}], {label:'회계별 구성'})+META('합계 '+esc(W(Y.gen+Y.spc+Y.fund))+'(기금 포함)')+FOOT('fbKind')+'</div>';
  h += '<div class="vz vzw"><h4>해마다 예산과 실제로 쓴 돈 '+IB('fbYear', '해마다 예산과 실제로 쓴 돈')+'</h4>'+TGS(['물가 미반영'])+'<div id="fbTr"></div>'+META('본예산 '+I.years[0]+'-'+I.base+' · 결산 '+I.stlYears[0]+'-'+I.stlYears[I.stlYears.length-1])+FOOT('fbYear')+'</div>';
  h += '<div class="vz"><h4>'+I.cmp+'년보다 늘어난 분야, 줄어든 분야 '+IB('fbDiff', I.cmp+'년보다 늘어난 분야')+'</h4>'+TGS([prior(I) ? '취임 전 편성' : null])+'<div id="fbDv"></div>'+META(I.cmp+' → '+I.base+' 본예산 · 예비비 제외')+FOOT('fbDiff')+'</div>';
  if (!isComb){
    var chips = [-1].concat(I.F.map(function(f, i){ return i; }).filter(function(i){ return I.F[i][0]!=='160' && I.F[i][0]!=='150'; }).sort(function(a, b){ return (Y.F[b]||0)-(Y.F[a]||0); }).slice(0, 8));
    h += '<div class="vz vzw"><h4>같은 '+esc(tt)+' '+peerVals(I, k, -1).length+'곳 사이에서 '+IB('fbPc', '주민 1명당 예산')+'</h4>'+TGS(['순위 아님'])+'<div class="fb-chips" role="group" aria-label="견줄 분야">'+chips.map(function(i){ return '<button type="button" data-sf="'+i+'" aria-pressed="'+(i===stripF)+'">'+esc(i<0 ? '전체' : I.F[i][1])+'</button>'; }).join('')+'</div><div class="fb-stleg">'+LEG([['dot', '지자체 한 곳'], ['bar', '중앙값'], ['dia', esc(me.s)]])+'</div><div id="fbSt"></div>'+META('', 'fbStT')+FOOT('fbPc')+'</div>';
  } else h += '<div class="vz vzw"><h4>다른 시·도와 견주기 '+IB('fbMerge', '광주·전남 자료')+'</h4>'+TGS(['합산 화면'])+'<p class="vz-meta">견주기는 각 화면에서: <a class="lk" href="#/예산/광주">광주</a> · <a class="lk" href="#/예산/전남">전남</a></p></div>';
  h += '<div class="vz vzfull" id="fbBiz"><h4>사업 이름으로 찾기 '+IB('fbBiz', '사업 이름으로 찾기')+'</h4>'+TGS([bizTag(k)])+META('세부사업 '+(R.bizN ? R.bizN.toLocaleString()+'개 · ' : '')+I.years[0]+'-'+I.base+' · 기금 포함');
  h += '<div class="fb-qbar"><input type="search" id="fbQ" placeholder="사업 이름 낱말 (예: 축제, 청년)" aria-label="세부사업 이름 검색" autocomplete="off"><select id="fbQf" aria-label="분야로 좁히기"><option value="">모든 분야</option>'+I.F.filter(function(f){ return f[0]!=='160'; }).map(function(f){ return '<option value="'+f[0]+'">'+esc(f[1])+'</option>'; }).join('')+'</select></div>';
  h += '<div class="fb-chips" role="group" aria-label="자주 찾는 낱말">'+SUG.map(function(s){ return '<button type="button" data-sug="'+s+'" aria-pressed="false">'+s+'</button>'; }).join('')+'</div><div id="fbQr" aria-live="polite">'+bizDefault(I, R)+'</div>'+FOOT('fbBiz')+'</div>';
  h += '<div class="vz"><h4>결산하고 남은 돈(세계잉여금, 이월금 포함) '+IB('fbSur', '결산하고 남은 돈')+'</h4><div id="fbSu"></div><div id="fbSuT"></div>'+FOOT('fbSur')+'</div>';
  h += '<div class="vz fb-w2 fb-foi" id="fbFoi"><h4>정보공개청구 문안 만들기 '+IB('fbFoi', '정보공개청구 문안')+'</h4>'+TGS(['전송 없음'])+'<p class="vz-meta" style="margin:0 0 8px">여기 없는 자료를 청구할 문안을 만들어요</p>';
  h += '<div class="seg2" role="group" aria-label="청구할 자료"><button type="button" data-foik="list" aria-pressed="true">세부사업별 예산 명세</button><button type="button" data-foik="sur" aria-pressed="false">순세계잉여금·사용계획</button><button type="button" data-foik="biz" aria-pressed="false">찾은 사업(검색에서 고르기)</button></div>';
  h += '<p class="muted" style="margin:8px 0 6px">청구 기관: <b>'+esc(orgName(k))+'</b></p><textarea id="fbFoiT" aria-label="정보공개청구 문안" spellcheck="false"></textarea><div class="fb-act"><button type="button" class="chip" id="fbFoiC">문안 복사</button><a class="chip" href="https://www.open.go.kr/" target="_blank" rel="noopener">정보공개포털 열기↗</a><span class="muted" id="fbFoiM" role="status"></span></div>'+FOOT('fbFoi')+'</div>';
  h += '</div>';
  h += SRC(srcBody(I), '출처 · 계산 기준 · 검증');
  h += '</div><div class="pg-detail" data-empty="1"></div></section>';
  APP.innerHTML = h;
  bindPicker(I);
  drawAll();
  bindPage(I, k, R);
}
function tableHtml(I, R){
  var Y = R.y[I.base], Y2 = R.y[I.cmp];
  var rows = I.F.map(function(f, i){ return i; }).filter(function(i){ return Y.F[i]>0; }).sort(function(a, b){ return Y.F[b]-Y.F[a]; });
  return '<table class="fb-tbl"><thead><tr><th>분야</th><th>'+I.base+'년</th><th>비율</th><th>'+I.cmp+'년</th><th>증감</th></tr></thead><tbody>'+rows.map(function(i){ var a = Y.F[i], b = Y2 ? Y2.F[i] : null; return '<tr><td><i class="fb-dot" style="background:'+I.F[i][3]+'"></i>'+esc(I.F[i][1])+'</td><td class="tn">'+esc(Wsh(a))+'</td><td class="tn">'+(a/Y.T*100).toFixed(1)+'%</td><td class="tn">'+(b!=null?esc(Wsh(b)):'자료 없음')+'</td><td class="tn">'+(b ? sgn((a/b-1)*100, 0)+'%' : '')+'</td></tr>'; }).join('')+'<tr><td><b>합계</b></td><td class="tn"><b>'+esc(Wsh(Y.T))+'</b></td><td class="tn">100%</td><td class="tn">'+(Y2?esc(Wsh(Y2.T)):'')+'</td><td class="tn">'+(Y2?sgn((Y.T/Y2.T-1)*100,0)+'%':'')+'</td></tr></tbody></table>'+META('단위 억 원 · 본예산 일반·특별회계 세출 총계 · 비율 분모 '+I.base+'년 합계');
}
function drawAll(){
  var c = FB.cur; if (!c) return; var I = c.I, R = c.R, k = c.k;
  var tm = document.getElementById('fbTm'); if (!tm) return;
  drawTreemap(tm, I, R, c.sel); drawTmDetail(document.getElementById('fbTmD'), I, R, c.sel);
  drawTrend(document.getElementById('fbTr'), I, R);
  drawDiverge(document.getElementById('fbDv'), I, R);
  var st = document.getElementById('fbSt');
  if (st){
    var fi = c.stripF, me = I.R[k], fname = fi<0 ? '전체 예산' : I.F[fi][1]+' 분야';
    var res = drawStrip(st, I, k, fi, man, '같은 유형 지자체의 주민 1명당 '+fname);
    var t = document.getElementById('fbStT');
    if (res && res.mine) t.innerHTML = esc(me.s)+' '+esc(fi<0 ? '전체' : I.F[fi][1])+' <b class="tn">'+esc(man(res.mine.v))+'</b> · 같은 '+esc(TYPE_TXT[me.t]||me.t)+' '+res.n+'곳 중앙값 <b class="tn">'+esc(man(res.md))+'</b>';
    else if (t) t.innerHTML = '이 지역 인구 자료 없음';
  }
  var su = document.getElementById('fbSu');
  if (su){
    drawCols(su, I.stlYears.map(function(y){ var s = R.stl[y]; return [y, s ? s.sur : null]; }), {fmt:Wsh, label:'세계잉여금 해마다', color:'#B98A2E', h:150});
    var ly = I.stlYears[I.stlYears.length-1], s0 = R.stl[ly], tx = '';
    if (s0){
      tx += META(I.stlYears[0]+'-'+ly+' 결산 · 일반·특별회계')+'<div class="fb-kv"><span>'+ly+'년 들어온 돈 <b class="tn">'+esc(Wsh(s0.rev))+'</b></span><span>쓴 돈 <b class="tn">'+esc(Wsh(s0.exp))+'</b></span><span>세계잉여금 <b class="tn">'+esc(Wsh(s0.sur))+'</b> <span class="muted">(쓴 돈의 '+(s0.sur/s0.exp*100).toFixed(1)+'%)</span></span></div>';
      if (k!=='전남광주'){ var sv = surVals(I, k), md = median(sv.map(function(x){ return x.v; })); if (md!=null) tx += META('같은 '+esc(TYPE_TXT[I.R[k].t]||'')+' '+sv.length+'곳 '+ly+'년 중앙값 · 쓴 돈의 '+md.toFixed(1)+'%'); }
    }
    /* '순세계잉여금과 무엇이 달라요?' 접기는 ⓘ fbSur 안으로 옮겼어요 */
    document.getElementById('fbSuT').innerHTML = tx;
  }
}
function bindPicker(I){
  var sd = document.getElementById('fbSd'), gu = document.getElementById('fbGu');
  if (sd) sd.addEventListener('change', function(){ location.hash = '#/예산/'+encodeURIComponent(sd.value); });
  if (gu) gu.addEventListener('change', function(){ location.hash = '#/예산/'+encodeURIComponent(gu.value); });
}
function bindPage(I, k, R){
  var tm = document.getElementById('fbTm');
  [tm, document.getElementById('fbFl')].forEach(function(box){ if (box) box.addEventListener('click', function(e){ var b = e.target.closest('[data-f]'); if (b) selectF(+b.dataset.f); }); });
  APP.querySelectorAll('[data-sf]').forEach(function(b){ b.addEventListener('click', function(){ FB.cur.stripF = +b.dataset.sf; APP.querySelectorAll('[data-sf]').forEach(function(x){ x.setAttribute('aria-pressed', String(x===b)); }); drawAll(); }); });
  var box = document.getElementById('fbBiz'), inp = document.getElementById('fbQ'), fs = document.getElementById('fbQf'), tmr = null;
  function go(){
    var qs = inp.value.trim(); box.querySelectorAll('[data-sug]').forEach(function(x){ x.setAttribute('aria-pressed', String(x.dataset.sug===qs)); });
    var out = document.getElementById('fbQr');
    if (!qs){ out.innerHTML = bizDefault(I, R); return; }
    out.innerHTML = '<p class="muted">세부사업 목록을 불러오는 중이에요…</p>';
    fbBiz(k).then(function(B){ if (inp.value.trim()!==qs || !document.getElementById('fbQr')) return; runSearch(box, I, R, B, qs, fs.value); }).catch(function(){ out.innerHTML = '<p class="muted">세부사업 자료가 없어요.</p>'; });
  }
  inp.addEventListener('input', function(){ clearTimeout(tmr); tmr = setTimeout(go, 260); });
  inp.addEventListener('keydown', function(e){ if (e.key==='Enter'){ clearTimeout(tmr); go(); } });
  fs.addEventListener('change', go);
  box.querySelectorAll('[data-sug]').forEach(function(b){ b.addEventListener('click', function(){ inp.value = b.dataset.sug; go(); }); });
  box.addEventListener('click', function(e){ var b = e.target.closest('[data-foi]'); if (b && FB.setFoiBiz) FB.setFoiBiz(b.dataset.foi); });
  bindFoi(document.getElementById('fbFoi'), k, R);
}
var rsT = null, rsW = 0;
window.addEventListener('resize', function(){ clearTimeout(rsT); rsT = setTimeout(function(){ var w = innerWidth; if (Math.abs(w-rsW) < 30) return; rsW = w; if (FB.cur && document.getElementById('fbTm') && stillOn(/^#\/예산/)) drawAll(); }, 180); });

FX.page.budget = function(arg){
  var k = fbKey(arg);
  if (arg && !k){ APP.innerHTML = '<div class="crumb"><a href="#">홈</a> › <a href="#/예산">예산 한눈에</a></div><p class="muted" style="margin-top:20px">\''+esc(arg)+'\' 지역을 찾지 못했어요. <a class="lk" href="#/예산">지역 다시 고르기</a></p>'; return; }
  var fromDefault = !k; if (!k) k = fbDefaultKey() || '서울';
  FB.defMode = fromDefault ? (fbDefaultKey() ? 'my' : 'seoul') : null;
  APP.innerHTML = '<div class="skel">예산 자료를 불러오는 중이에요…</div>';
  rsW = innerWidth;
  Promise.all([fbIdx(), fbReg(k)]).then(function(a){
    if (!stillOn(/^#\/예산/)) return;
    var I = a[0]; if (!I.R[k]){ APP.innerHTML = '<p class="muted">이 지역 예산 자료가 없어요.</p>'; return; }
    renderPage(I, k, a[1]);
  }).catch(function(){ if (stillOn(/^#\/예산/)) APP.innerHTML = '<div class="skel">예산 자료를 불러오지 못했어요.</div>'; });
};

FX.slot.budget = function(el, data){
  var k = fbKey(data && (data.cd || data.sido)); if (!k){ el.remove(); return; }
  fbIdx().then(function(I){
    var r = I.R[k], j = I.years.indexOf(I.base); if (!r || !r.T[j]){ el.remove(); return; }
    var T = r.T[j], order = I.F.map(function(f, i){ return i; }).filter(function(i){ return r.F[i]>0; }).sort(function(a, b){ return r.F[b]-r.F[a]; });
    var top = order.slice(0, 5), rest = T; top.forEach(function(i){ rest -= r.F[i]; });
    var parts = top.map(function(i){ return {k:I.F[i][1], v:r.F[i]*1e6, c:I.F[i][3]}; }); if (rest > 0) parts.push({k:'그 밖', v:rest*1e6, c:'var(--rule)'});
    var best = null; I.F.forEach(function(f, i){ if (f[0]==='160' || f[0]==='900') return; var d = (r.F[i]||0)-(r.F22[i]||0); if (!best || d > best.d) best = {i:i, d:d, p:r.F22[i] ? ((r.F[i]/r.F22[i])-1)*100 : null}; });
    N('fbSlot', '예산 한눈에', {basis:['본예산 일반·특별회계 세출 총계(기금 제외)를 분야별로 나눴어요. 비율의 분모는 이 총계예요.', '가장 많이 늘어난 분야는 '+I.cmp+'년 본예산과 견준 값이에요. 예비비와 인건비·운영비는 뺐어요.', '전남광주는 통합 전 광주광역시와 전라남도 본예산을 더한 값이에요.', '출처: 행정안전부 지방재정365 재정데이터셋 「구조별 기능별 세출예산」('+I.base+'년 본예산, '+I.cmp+'년과 비교)'], caution:prior(I) ? [priorTxt(I)] : []});
    var h = '<div class="fb-slot"><h4>예산 한눈에 '+IB('fbSlot', '예산 한눈에')+'<small>'+I.base+'년 본예산 '+esc(W(T))+' · 기금 제외</small></h4>'+TGS([prior(I) ? '취임 전 편성' : null, k==='전남광주' ? '광주+전남 합산' : null])+fbStack(parts, {label:'분야별 예산 구성'});
    if (best && best.d > 0) h += META('가장 많이 는 분야('+I.cmp+'→'+I.base+') · '+esc(I.F[best.i][1])+' +'+esc(W(best.d))+(best.p!=null && isFinite(best.p) ? '('+sgn(best.p, 0)+'%)' : ''));
    h += '<div class="pfoot rowset"><a class="rc" data-r="compact" href="#/예산/'+encodeURIComponent(k)+'">예산 한눈에 자세히 →</a></div>'+FOOT('fbSlot')+'</div>';
    el.innerHTML = h;
  }).catch(function(){ el.remove(); });
};
})();
