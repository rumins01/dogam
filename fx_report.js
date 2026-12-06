/* fx_report.js — 국회의원 의정 활동표 (2026-12-04, 2026-12-04 검수 반영, 2026-12-05 글 줄이기: 설명은 ⓘ·자료와 기준으로)
   #/성적표            의원 고르기 (관심 의원 · 우리 지역구 의원 먼저)
   #/성적표/{의원코드}  한 장 활동표 (?g=견줄 무리 &vs=비교 의원코드)  · 주소는 그대로 두고 화면 이름만 '의정 활동표'
   FX.slot.report      동네 한 장 국회의원 칸의 요약 (분포 3개)
   자료: local/report.json (scripts/build_report.mjs). 점수·순위는 만들지 않는다. 위치는 분포 + 중앙값으로만 보인다. */
(function(){
var RV = 2;
var R = null, R_P = null;
var ST = {g:'all', vs:null};

/* ---------- 스타일 (index.html 캐시와 무관하게 이 파일과 함께 배포) ---------- */
(function(){ if (document.getElementById('fxreportcss')) return; var st = document.createElement('style'); st.id = 'fxreportcss'; st.textContent = [
':root{--fr-c2:#B4570B}',
':root[data-theme="dark"]{--fr-c2:#F0A04B}',
'@media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){--fr-c2:#F0A04B} }',
'.fr-wrap{padding:14px 0 40px}',
'.fr-tool{display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin:4px 0 12px}',
'.fr-btn{font:inherit; font-size:13.5px; font-weight:600; min-height:38px; padding:7px 13px; border:1px solid var(--rule); border-radius:4px; background:var(--panel); color:var(--ink); cursor:pointer; display:inline-flex; align-items:center; gap:6px; text-decoration:none}',
'.fr-btn:hover{border-color:var(--accent); color:var(--accent)}',
'.fr-btn:focus-visible,.fr-seg button:focus-visible,.fr-res a:not(.rc):focus-visible,.fr-res button:not(.rc):focus-visible,.fr-search input:focus-visible,.fr-lnk:focus-visible{outline:2px solid var(--accent); outline-offset:2px}',
'.fr-search{position:relative; flex:1 1 260px; max-width:420px}',
'.fr-search input{width:100%; font:inherit; font-size:14px; min-height:40px; padding:8px 12px; border:1px solid var(--rule); border-radius:4px; background:var(--panel); color:var(--ink)}',
'.fr-search input::placeholder{color:var(--ink3)}',
'.fr-res{list-style:none; margin:4px 0 0; padding:0; border:1px solid var(--rule); border-radius:8px; background:var(--panel); max-height:340px; overflow:auto}',
'.fr-cmpbox .fr-res{position:absolute; left:0; right:0; top:100%; z-index:30}',
'.fr-res li+li{border-top:1px solid var(--rule2)}',
'.fr-res a:not(.rc),.fr-res button:not(.rc){display:flex; gap:10px; align-items:center; width:100%; min-height:44px; padding:6px 10px; font:inherit; font-size:14px; color:var(--ink); background:none; border:0; text-align:left; cursor:pointer; text-decoration:none}',
'.fr-res a:not(.rc):hover,.fr-res button:not(.rc):hover{background:var(--bg2)}',
'.fr-res img,.fr-res .fr-noimg{width:28px; height:35px; border-radius:3px; object-fit:cover; flex:none; background:var(--bg2)}',
'.fr-res small{color:var(--ink3); font-size:12.5px}',
'.fr-res .fr-empty{padding:10px 12px; font-size:13px; color:var(--ink3)}',
'.fr-vs{display:inline-flex; align-items:center; gap:8px; font-size:13.5px; flex-wrap:wrap}',
'.fr-vs b{color:var(--fr-c2)}',
'.fr-hd{display:grid; grid-template-columns:auto 1fr; gap:16px; align-items:start; padding:16px; border:1px solid var(--rule); border-radius:8px; background:var(--panel)}',
'.fr-ph{width:72px; height:90px; object-fit:cover; border-radius:4px; background:var(--bg2); display:block}',
'.fr-noimg{display:flex; align-items:center; justify-content:center; font-weight:700; color:var(--ink3)}',
'.fr-hd h1{font-size:clamp(24px,3vw,32px); line-height:1.2; letter-spacing:-.03em; display:flex; flex-wrap:wrap; gap:4px 10px; align-items:center}',
'.fr-hd h1 small{font-size:14px; font-weight:600; color:var(--ink3); letter-spacing:-.01em}',
'.fr-meta{color:var(--ink2); font-size:14px; margin-top:4px}',
'.fr-cms{display:flex; flex-wrap:wrap; gap:4px; margin-top:8px}',
'.fr-cms span{font-size:12px; border:1px solid var(--rule); border-radius:4px; padding:1px 7px; color:var(--ink2); max-width:100%; overflow-wrap:anywhere}',
'.fr-per{font-size:12px; color:var(--ink3); margin-top:8px; line-height:1.55}',
'.fr-note{font-size:13px; border-left:3px solid var(--warn); padding:6px 10px; margin-top:10px; background:var(--bg2); color:var(--ink2); border-radius:0 4px 4px 0}',
'.fr-c2line{font-size:13.5px; margin-top:8px; color:var(--ink2)} .fr-c2line b{color:var(--fr-c2)}',
'.fr-sec{margin:28px 0 0}',
'.fr-sec>h2{font-size:18px; margin-bottom:2px; letter-spacing:-.02em}',
'.fr-sub{font-size:13px; color:var(--ink3); margin-bottom:10px; line-height:1.55}',
'.fr-seg{display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px}',
'.fr-seg button{font:inherit; font-size:13px; font-weight:600; min-height:38px; padding:6px 12px; border:1px solid var(--rule); border-radius:4px; background:var(--panel); color:var(--ink2); cursor:pointer}',
'.fr-seg button[aria-pressed="true"]{background:var(--ink); color:var(--bg); border-color:var(--ink)}',
'.fr-seg button[disabled]{opacity:.45; cursor:default}',
'.fr-seg small{font-weight:400; margin-left:4px}',
'.fr-grid{display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px}',
'.fr-trg{display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px}',
'.fr-card{border:1px solid var(--rule); border-radius:8px; background:var(--panel); padding:14px 16px; min-width:0}',
'.fr-card h3{font-size:15px; display:flex; justify-content:space-between; gap:8px; align-items:baseline; letter-spacing:-.02em}',
'.fr-ref{font-size:11px; font-weight:600; color:var(--ink3); border:1px solid var(--rule); border-radius:4px; padding:0 5px; white-space:nowrap}',
'.fr-val{display:flex; align-items:baseline; gap:4px 12px; flex-wrap:wrap; margin:4px 0 0}',
'.fr-val b{font-size:26px; letter-spacing:-.03em; line-height:1.2}',
'.fr-val .c2{color:var(--fr-c2); font-size:18px}',
'.fr-val .na{font-size:16px; color:var(--ink3)}',
'.fr-num{font-size:12.5px; color:var(--ink2)}',
'.fr-strip{position:relative; height:64px; margin:14px 4px 2px; border-bottom:1px solid var(--ink3); cursor:default; --d:5px}',
'.fr-strip.sm{margin-top:10px}',
'.fr-strip i{position:absolute; width:var(--d); height:var(--d); margin-left:calc(var(--d) / -2); border-radius:50%; background:var(--ink3); opacity:.3}',
'.fr-strip i.g{background:var(--ink2); opacity:.85}',
'.fr-strip u{position:absolute; top:0; bottom:0; width:0; border-left:1.5px solid var(--ink); pointer-events:none}',
'.fr-strip u.p{border-left-style:dashed}',
'.fr-strip u.c{border-left:2px dotted var(--ink)}',
'.fr-strip u.s{border-left:1.5px dashed var(--ink3)}',
'.fr-strip b{position:absolute; top:-8px; bottom:-5px; width:0; border-left:2.5px solid var(--accent); margin-left:-1.25px; pointer-events:none}',
'.fr-strip b::before{content:""; position:absolute; top:-3px; left:-6.25px; width:10px; height:10px; border-radius:50%; background:var(--accent); box-sizing:border-box; border:2px solid var(--panel)}',
'.fr-strip b.c2{border-left-color:var(--fr-c2)} .fr-strip b.c2::before{background:var(--fr-c2); border-radius:2px}',
'.fr-ax{display:flex; justify-content:space-between; font-size:11px; color:var(--ink3); margin:0 4px}',
'.fr-leg{display:flex; flex-wrap:wrap; gap:2px 12px; font-size:12px; color:var(--ink2); margin-top:6px}',
'.fr-leg span{display:inline-flex; align-items:center; gap:5px}',
'.fr-leg em{display:inline-block; width:0; height:12px; border-left:1.5px solid var(--ink)}',
'.fr-leg em.p{border-left-style:dashed} .fr-leg em.c{border-left:2px dotted var(--ink)} .fr-leg em.s{border-left:1.5px dashed var(--ink3)}',
'.fr-leg em.me{border-left:2.5px solid var(--accent)} .fr-leg em.c2{border-left:2.5px solid var(--fr-c2)}',
'.fr-pos{font-size:13px; margin-top:8px; line-height:1.55}',
'.fr-pos .tn{font-weight:700}',
'.fr-def{font-size:12px; color:var(--ink3); margin-top:6px; line-height:1.55}',
'.fr-pick{font-size:12.5px; margin-top:6px; display:flex; flex-wrap:wrap; gap:4px 10px; align-items:center}',
'.fr-pick:empty{display:none}',
'.fr-pick button{font:inherit; font-size:12.5px; min-height:32px; padding:3px 10px; border:1px solid var(--rule); border-radius:4px; background:var(--panel); color:var(--ink); cursor:pointer}',
'.fr-lnk{color:var(--accent); text-decoration:underline; text-underline-offset:2px}',
'.fr-tr{display:flex; align-items:flex-end; gap:2px; height:96px; border-bottom:1px solid var(--ink3); margin-top:12px}',
'.fr-tr>span{flex:1; height:100%; position:relative; display:flex; align-items:flex-end; justify-content:center; gap:1px; min-width:0}',
'.fr-tr em{display:block; flex:1; max-width:14px; background:var(--accent); border-radius:2px 2px 0 0; min-height:0}',
'.fr-tr em.c2{background:var(--fr-c2)}',
'.fr-tr em.z{background:none; border:1px dashed var(--rule); border-bottom:0}',
'.fr-tr s{position:absolute; left:-1px; right:-1px; height:0; border-top:2px solid var(--ink); text-decoration:none; pointer-events:none}',
'.fr-trx{display:flex; justify-content:space-between; font-size:11px; color:var(--ink3); margin-top:3px}',
'.fr-tbl{margin-top:8px; font-size:12.5px}',
'.fr-tbl summary{cursor:pointer; color:var(--ink2); min-height:36px; display:flex; align-items:center}',
'.fr-tbl table{border-collapse:collapse; width:100%; margin-top:4px}',
'.fr-tbl th,.fr-tbl td{border-top:1px solid var(--rule2); padding:3px 4px; text-align:right; font-weight:400}',
'.fr-tbl th:first-child,.fr-tbl td:first-child{text-align:left}',
'.fr-tbl thead th{color:var(--ink3); font-size:11.5px}',
'.fr-rub{width:100%; border-collapse:collapse; font-size:13px; background:var(--panel); border:1px solid var(--rule); border-radius:8px}',
'.fr-rub th,.fr-rub td{border-top:1px solid var(--rule); padding:7px 10px; text-align:left; vertical-align:top; font-weight:400}',
'.fr-mdl{display:none}',
'.fr-rub thead th{font-size:12px; color:var(--ink3); font-weight:600; border-top:0; padding-top:8px; padding-bottom:6px}',
'.fr-rub td.t{font-weight:700; white-space:nowrap}',
'.fr-rub td.v b{font-weight:700}',
'.fr-rub td.v small{display:block; color:var(--ink3); font-size:12px}',
'.fr-rub .na{color:var(--ink3); font-weight:700}',
'.fr-rub ul{list-style:none; margin:0; padding:0} .fr-rub li{line-height:1.5} .fr-rub li+li{margin-top:2px}',
'.fr-rub li i{font-style:normal; color:var(--ink3); font-size:12px}',
'.fr-rub .x{color:var(--ink3)}',
'.fr-src{font-size:12px; color:var(--ink3); margin-top:8px; line-height:1.6}',
'.fr-src a{color:var(--ink2); text-decoration:underline; text-underline-offset:2px}',
'.fr-foot{display:flex; flex-wrap:wrap; gap:8px; align-items:center}',
'.fr-fine{font-size:12px; color:var(--ink3); line-height:1.6; margin-top:10px}',
'.fr-ponly{display:none}',
'.fr-sum{display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; margin-top:10px}',
'.fr-kpi{border:1px solid var(--rule); border-radius:8px; background:var(--panel); padding:10px 12px; min-width:0}',
'.fr-kpi .k{display:block; font-size:12.5px; font-weight:700; color:var(--ink2)}',
'.fr-kpi>b{display:block; font-size:24px; letter-spacing:-.03em; line-height:1.25; margin:2px 0 1px}',
'.fr-kpi>b .na{font-size:15px; color:var(--ink3)}',
'.fr-kpi small{display:block; font-size:12px; color:var(--ink3); line-height:1.45}',
'.fr-kpi small b{color:var(--ink); font-weight:700}',
'.fr-kpi small.c2{color:var(--fr-c2); font-weight:600}',
'.fr-sumcap{font-size:12px; color:var(--ink3); margin-top:6px}',
'.fr-cmprow{margin:12px 0 0}',
'.fr-dlbar{display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin:6px 0}',
'.fr-dlbar input{flex:1 1 160px; font:inherit; font-size:13px; min-height:36px; padding:6px 10px; border:1px solid var(--rule); border-radius:4px; background:var(--panel); color:var(--ink)}',
'.fr-dlbar .fr-seg{margin:0}',
'.fr-dlbar .fr-seg button{min-height:36px; font-size:12.5px; padding:4px 10px}',
'.fr-dlwrap{max-height:300px; overflow:auto; border:1px solid var(--rule2); border-radius:4px}',
'.fr-dlwrap:focus-visible,.fr-dlbar input:focus-visible,.fr-tbl summary:focus-visible{outline:2px solid var(--accent); outline-offset:2px}',
'.fr-dlwrap caption{text-align:left; font-size:12px; color:var(--ink3); padding:4px 6px}',
'.fr-dlwrap th[scope=row]{text-align:left; font-weight:400}',
'.fr-dlwrap td:nth-child(2),.fr-dlwrap thead th:nth-child(2){text-align:left}',
'.fr-dlwrap tbody tr:hover{background:var(--bg2)}',
'.fr-dlwrap thead th{position:sticky; top:0; background:var(--panel)}',
'.fr-dlwrap tr.me th,.fr-dlwrap tr.me td{font-weight:700; color:var(--accent)}',
'.fr-dlwrap tr.c2 th,.fr-dlwrap tr.c2 td{font-weight:700; color:var(--fr-c2)}',
'.fr-dlwrap em{font-style:normal; font-size:11px; border:1px solid currentColor; border-radius:3px; padding:0 4px}',
'.fr-dlwrap .fr-lnk{display:inline-flex; align-items:center; min-height:32px}',
'.fr-quick{display:flex; flex-wrap:wrap; gap:8px; margin:12px 0}',
'.fr-qc:not(.rc){display:flex; gap:10px; align-items:center; padding:8px 12px; border:1px solid var(--rule); border-radius:8px; background:var(--panel); text-decoration:none; color:var(--ink); min-height:44px}',
'.fr-qc:hover:not(.rc){border-color:var(--accent)} .fr-qc:focus-visible{outline:2px solid var(--accent); outline-offset:2px}',
'.fr-qc img,.fr-qc .fr-noimg{width:30px; height:38px; border-radius:3px; object-fit:cover; background:var(--bg2)}',
'.fr-qc em{display:block; font-style:normal; font-size:11.5px; color:var(--ink3)} .fr-qc small{color:var(--ink3); font-size:12.5px}',
'.fr-list{display:grid; grid-template-columns:repeat(auto-fill,minmax(210px,1fr)); gap:6px; margin-top:10px}',
'.fr-list .fr-qc:not(.rc){min-height:44px}',
'.fr-divider{border:0; border-top:1px solid var(--rule); margin:22px 0 4px}',
'.fr-lab{font-size:12.5px; font-weight:700; color:var(--accent); margin-top:14px}',
'.fr-slot{margin-top:14px; padding:14px 16px; border:1px solid var(--rule); border-radius:8px; background:var(--panel)}',
'.fr-slot h4{font-size:15px; margin:0}',
'.fr-slot .fr-row{margin-top:12px}',
'.fr-slot .fr-rt{display:flex; justify-content:space-between; align-items:baseline; gap:8px; font-size:13px}',
'.fr-slot .fr-rt b{font-size:15px}',
'.fr-slot .fr-more{display:inline-flex; align-items:center; min-height:36px; margin-top:8px; font-weight:600; color:var(--accent)}',
'.fr-tags{margin:8px 0 0; align-items:center}',
'.fr-card .fr-tags,.fr-sec>.fr-tags{margin:4px 0 6px}',
'.pghd .fr-tags{margin:6px 0 4px}',
'.fr-card h3{align-items:center}',
'.fr-vm{font-size:12.5px; color:var(--ink2); margin:6px 0 0; font-variant-numeric:tabular-nums}',
'.fr-pos2{display:block; color:var(--ink3)}',
'.fr-ldot{display:inline-block; width:6px; height:6px; border-radius:50%; background:var(--ink2)}',
'.fr-sleg{margin:4px 0 10px}',
'.fr-trw{display:flex; gap:4px; margin-top:12px}',
'.fr-trw .fr-tr{flex:1; margin-top:0; min-width:0}',
'.fr-tay{width:34px; flex:none; height:96px; display:flex; flex-direction:column; justify-content:space-between; align-items:flex-end; font-size:10.5px; color:var(--ink3); line-height:1}',
'.fr-trw+.fr-trx{margin-left:38px}',
'.fr-src2{margin-top:24px}',
'.fr-srcb h3{font-size:13px; font-weight:700; color:var(--ink2); margin:14px 0 4px} .fr-srcb h3:first-child{margin-top:2px}',
'.fr-srcb ul{margin:0; padding:0 0 0 18px} .fr-srcb li{font-size:13.5px; line-height:1.6; color:var(--ink2); margin:2px 0}',
'.fr-srcb a{color:var(--accent); text-decoration:underline; text-underline-offset:2px}',
'@media screen{ :root.fr-on .vz-foot{display:none !important} }',
'@media (max-width:640px){ .fr-srcb a{padding:9px 0; margin:-9px 0} }',
'@media print{ details#pgSrc::details-content{content-visibility:visible} }',
'@media (max-width:860px){ .fr-trg{grid-template-columns:1fr} }',
'@media (max-width:640px){ .fr-sum{grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px} .fr-kpi{padding:8px 10px} .fr-kpi>b{font-size:21px} .fr-hd .fr-per{font-size:11.5px; line-height:1.45} .fr-grid{grid-template-columns:1fr} .fr-hd{gap:12px; padding:12px} .fr-ph{width:56px; height:70px} .fr-search{flex-basis:100%; max-width:none} .fr-rub thead{display:none} .fr-rub,.fr-rub tbody,.fr-rub tr,.fr-rub td{display:block} .fr-rub tr{border-top:1px solid var(--rule); padding:8px 10px} .fr-rub tr:first-child{border-top:0} .fr-rub td{border:0; padding:1px 0} .fr-rub td.t{white-space:normal} .fr-rub td.md{display:flex; gap:6px; align-items:baseline; font-size:12.5px} .fr-rub td.md small{display:inline} .fr-mdl{display:inline; color:var(--ink3)} .fr-val b{font-size:23px} .fr-src a{display:inline-flex; align-items:center; min-height:36px} }',
/* 인쇄: 활동표 화면에서만 (html.fr-on) A4 한 장, 밝은 색 */
'@media print{',
' @page{size:A4 portrait; margin:7mm 8mm}',
' :root.fr-on,:root.fr-on[data-theme="dark"],:root.fr-on:not([data-theme="light"]){--ink:#111 !important; --ink2:#3a3d44 !important; --ink3:#73777f !important; --bg:#fff !important; --bg2:#f4f5f7 !important; --panel:#fff !important; --rule:#cfd3da !important; --rule2:#e3e6ea !important; --accent:#1F4B99 !important; --warn:#B26B00 !important; --fr-c2:#B4570B !important}',
' :root.fr-on body{background:#fff !important; color:#111; font-size:9px; line-height:1.4; -webkit-print-color-adjust:exact; print-color-adjust:exact}',
' :root.fr-on header.top,:root.fr-on nav.tabs,:root.fr-on footer,:root.fr-on .fr-noprint,:root.fr-on #gtip,:root.fr-on #dgToast,:root.fr-on #dotPop,:root.fr-on .fr-tbl,:root.fr-on .fr-pick{display:none !important}',
' :root.fr-on main#app{max-width:none; padding:0; margin:0}',
' :root.fr-on .fr-wrap{padding:0}',
' :root.fr-on .fr-ponly{display:block}',
' :root.fr-on .fr-ptop{display:flex; justify-content:space-between; font-size:8.5px; color:#555; border-bottom:1.5px solid #111; padding-bottom:3px; margin-bottom:5px}',
' :root.fr-on .fr-hd{padding:6px 8px; gap:10px; grid-template-columns:auto 1fr; border-radius:4px}',
' :root.fr-on .fr-ph{width:44px; height:55px}',
' :root.fr-on .fr-hd h1{font-size:17px}',
' :root.fr-on .fr-hd h1 small,:root.fr-on .fr-meta{font-size:10px}',
' :root.fr-on .fr-meta .tag{font-size:9px; padding:0 5px; line-height:1.5}',
' :root.fr-on .fr-meta{margin-top:1px} :root.fr-on .fr-cms{margin-top:3px} :root.fr-on .fr-cms span{font-size:8.5px; padding:0 4px}',
' :root.fr-on .fr-per,:root.fr-on .fr-note,:root.fr-on .fr-c2line{font-size:8.5px; margin-top:3px; padding-top:2px; padding-bottom:2px}',
' :root.fr-on .fr-sec{margin:4px 0 0 !important; break-inside:auto}',
' :root.fr-on .fr-sum,:root.fr-on .fr-sumcap{display:none !important}',   /* 인쇄에서는 아래 '공개 평가에 쓰이는 지표' 표가 같은 값과 중앙값을 담는다 */
' :root.fr-on .fr-trg .fr-sub{font-size:7.5px; line-height:1.3}',
' :root.fr-on .fr-sec>h2{font-size:11px; margin-bottom:1px}',
' :root.fr-on .fr-sub{font-size:8.5px; margin-bottom:3px}',
' :root.fr-on .fr-rub{font-size:8.5px; border-radius:4px}',
' :root.fr-on .fr-rub th,:root.fr-on .fr-rub td{padding:1px 5px}',
' :root.fr-on .fr-rub thead th{font-size:8px; padding-top:2px; padding-bottom:1px}',
' :root.fr-on .fr-rub td.v small,:root.fr-on .fr-rub li i{font-size:8px}',
' :root.fr-on .fr-rub li+li{margin-top:0}',
' :root.fr-on .fr-src{font-size:7.5px; margin-top:2px; line-height:1.35}',
' :root.fr-on .fr-grid{grid-template-columns:repeat(3,minmax(0,1fr)); gap:4px}',
' :root.fr-on .fr-trg{grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px}',
' :root.fr-on .fr-card{padding:4px 6px; border-radius:4px; break-inside:avoid}',
' :root.fr-on .fr-card h3{font-size:9.5px}',
' :root.fr-on .fr-ref{font-size:7px}',
' :root.fr-on .fr-val{margin-top:1px} :root.fr-on .fr-val b{font-size:15px} :root.fr-on .fr-val .c2{font-size:11px}',
' :root.fr-on .fr-num{font-size:8px}',
' :root.fr-on .fr-strip{height:26px !important; margin:6px 2px 1px; --d:2.2px !important}',
' :root.fr-on .fr-strip b::before{width:7px; height:7px; left:-4.75px; top:-2px; border-width:1px}',
' :root.fr-on .fr-ax{font-size:7.5px}',
' :root.fr-on .fr-leg{font-size:7.5px; margin-top:1px; gap:0 6px} :root.fr-on .fr-leg em{height:8px}',
' :root.fr-on .fr-pos{font-size:8px; margin-top:2px; line-height:1.35}',
' :root.fr-on .fr-def{font-size:7.5px; margin-top:1px; line-height:1.35}',
' :root.fr-on .fr-tr{height:30px; margin-top:3px}',
' :root.fr-on .fr-trx{font-size:7.5px}',
' :root.fr-on .fr-fine{font-size:7.5px; margin-top:4px; line-height:1.35}',
' :root.fr-on .ui-info{display:none !important}',
' :root.fr-on .ui-tags{margin:2px 0 0; gap:3px} :root.fr-on .ui-tag{font-size:7.5px; padding:0 3px; line-height:1.4}',
' :root.fr-on .vz-foot{display:block !important; font-size:7.5px; line-height:1.3; margin:2px 0 0; color:#3a3d44}',
' :root.fr-on .fr-vm{font-size:7.5px; margin-top:1px}',
' :root.fr-on .fr-pos2{display:inline; margin-left:4px}',
' :root.fr-on .fr-tay{height:30px; width:22px; font-size:7px} :root.fr-on .fr-trw{margin-top:3px} :root.fr-on .fr-trw+.fr-trx{margin-left:26px}',
' :root.fr-on .fr-sleg{margin:1px 0 2px}',
' :root.fr-on .fr-src2{margin-top:5px}',
' :root.fr-on #pgSrc{border:0} :root.fr-on #pgSrc>summary{min-height:0; padding:2px 0; border-top:1px solid #999} :root.fr-on #pgSrc>summary .ui-t{font-size:9px; font-weight:700} :root.fr-on #pgSrc>summary .ui-s,:root.fr-on #pgSrc>summary svg{display:none}',
' :root.fr-on #pgSrc>.ui-accb{display:block; padding:0}',
' :root.fr-on .fr-srcb{columns:3; column-gap:8px} :root.fr-on .fr-srcb h3{font-size:7px; margin:1px 0 0; break-after:avoid} :root.fr-on .fr-srcb ul{padding-left:9px} :root.fr-on .fr-srcb li{font-size:6.4px; line-height:1.28; margin:0} :root.fr-on .fr-srcb .fr-ponly{display:inline}',
' :root.fr-on .fr-rub li{display:inline} :root.fr-on .fr-rub li+li::before{content:" · "; color:#888}',
' :root.fr-on .fr-rub td.v small{display:inline; margin-left:4px}',
' :root.fr-on .fr-sec>h2{display:inline-block; margin-right:6px} :root.fr-on .fr-sec>.fr-tags{display:inline-flex; vertical-align:2px; margin:0}',
' :root.fr-on .fr-hd .fr-per,:root.fr-on .fr-hd .vz-foot{display:inline-block !important; margin-right:8px}',
' :root.fr-on .fr-divider,:root.fr-on .fr-lab{display:none}',
'}'
].join('\n'); document.head.appendChild(st); })();

/* ---------- 자료 ---------- */
function load(){
  if (R) return Promise.resolve(R);
  if (R_P) return R_P;
  return R_P = fetch('local/report.json?v='+RV).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }).then(function(j){ prep(j); R = j; return j; }).catch(function(e){ R_P = null; throw e; });
}
var GRP_CM = function(c){ return !/국정조사|특별위원회/.test(c) || c==='예산결산특별위원회'; };
function prep(j){
  j.by = {}; j.cmN = {}; j.ptN = {}; j.sdN = {};
  j.m.forEach(function(m){
    m.cms = m.cm.map(function(i){ return j.meta.cm[i]; });
    m.gc = m.cms.filter(GRP_CM).sort(function(x, y){ return (/특별위원회/.test(x)?1:0) - (/특별위원회/.test(y)?1:0); });   /* 상임위를 앞에 (예결특위는 뒤) */
    m.cho = typeof choStr==='function' ? choStr(m.nm) : '';
    j.by[m.cd] = m;
    m.gc.forEach(function(c){ j.cmN[c] = (j.cmN[c]||0)+1; });
    j.ptN[m.pt] = (j.ptN[m.pt]||0)+1;
    if (m.sd) j.sdN[m.sd] = (j.sdN[m.sd]||0)+1;
  });
  /* 분포·중앙값의 분모: 표결 수집 공백 15명(2026 재보궐·승계)은 뺀다 */
  j.pool = j.m.filter(function(x){ return !x.gap; }); j.gapN = j.m.length - j.pool.length;
  j.sessIdx = []; j.meta.sess.forEach(function(s, i){ if (s.n >= 10) j.sessIdx.push(i); });
  j.sessSmall = j.meta.sess.filter(function(s){ return s.n < 10; });
  j.full = function(m){ return m.f === 0; };
}
function nf(v){ return Math.round(v||0).toLocaleString('ko-KR'); }
function med(a){ if (!a.length) return null; var s = a.slice().sort(function(x,y){ return x-y; }); return s[Math.floor(s.length/2)]; }   /* 사이트 다른 화면과 같은 규칙: 줄 세운 뒤 가운데(짝수면 가운데 둘 중 뒤) */
function ymd(d){ var p = String(d||'').split('-'); return p.length===3 ? p[0]+'년 '+(+p[1])+'월 '+(+p[2])+'일' : d; }
function dshort(d){ var p = String(d||'').split('-'); return p.length===3 ? p[0].slice(2)+'.'+(+p[1])+'.'+(+p[2]) : d; }
function ph(m, cls, w, h){ return m.ph ? '<img class="'+cls+'" src="local/'+esc(m.ph)+'" alt="" width="'+w+'" height="'+h+'" loading="lazy">' : '<span class="'+cls+' fr-noimg" style="width:'+w+'px; height:'+h+'px" aria-hidden="true">'+esc(m.nm.charAt(0))+'</span>'; }
function where(m){ return m.ds ? m.ds : (m.pt+' 비례대표'); }
function gapText(m){ if (!m || !m.gap) return ''; return m.gap.k==='succ' ? (m.nm==='이소희' ? '2026년 1월 12일 비례대표 의원직을 이어받았어요(1월 15일 본회의 선서).' : ymd(m.gap.d)+' 본회의에서 선서하고 비례대표 의원직을 이어받았어요.')+' 그 뒤 표결 기록은 아직 모으지 못했어요(수집 공백). 표결 기록이 없어 비교에서 뺐어요.' : '2026년 6월 재보궐선거로 들어온 의원이에요. 그 뒤 표결 기록은 아직 모으지 못했어요(수집 공백).'; }
function memLink(m){ return '#/의원/'+encodeURIComponent(m.same ? m.cd : m.nm); }
function sheetHref(cd, g, vs){ var q = []; if (g && g!=='all') q.push('g='+encodeURIComponent(g)); if (vs) q.push('vs='+encodeURIComponent(vs)); return '#/성적표/'+encodeURIComponent(cd)+(q.length?'?'+q.join('&'):''); }
/* ---------- 글 줄이기(2026-12-05): 설명은 ⓘ(UI.note)로, 화면에는 값 줄·꼬리표·범례만 ---------- */
function hasUI(){ return typeof UI!=='undefined' && UI && typeof UI.note==='function'; }
function ib(key, label){ return hasUI() ? UI.infoBtn(key, label) : ''; }
function tg(t){ return '<span class="ui-tag">'+esc(t)+'</span>'; }
function tagRow(a, extra){ a = (a||[]).filter(Boolean); return (a.length || extra) ? '<div class="ui-tags fr-tags">'+a.map(tg).join('')+(extra||'')+'</div>' : ''; }
function nt(key, title, o){ if (hasUI()) UI.note(key, title, o); }
function ft(key){ return hasUI() && UI.foot ? UI.foot(key) : ''; }
function span2(a, b){ return dshort(a)+'-'+dshort(b); }
function perLine(P){ var a = [P.vote.from, P.bill.termFrom, P.sp.from].sort()[0], b = [P.vote.to, P.bill.to, P.sp.to].sort().pop(); return '기록 '+span2(a, b); }
var RUB_NM = {dp:'민주당 현역 평가(21대)', cc:'경실련 공천배제 기준(2024)', gl:'법률소비자연맹 헌정대상(22대 전반기)'};
function aboutNote(j){
  nt('frAbout', '의정 활동표', {
    how:['같은 정당·같은 상임위·같은 시·도와 견줄 수 있어요.', '비교할 의원 1명을 더하면 같은 그림에 주황색으로 함께 보여요.', '한 장으로 인쇄할 수 있어요.'],
    basis:['국회의원 한 명의 표결·발의·발언 기록이 '+j.m.length+'명 가운데 어디쯤인지 분포로 보여 줘요.', '같은 기간·같은 계산법으로 센 숫자가 국회의원 '+j.m.length+'명 사이에서 어디쯤인지 보여 줄 뿐이에요.'],
    caution:['이 화면은 점수나 순위를 매기지 않아요.']});
}

/* ---------- 지표 ---------- */
function mets(j){
  var P = j.meta.per;
  var pc = function(v){ return v.toFixed(1)+'%'; }, cnt = function(u){ return function(v){ return nf(v)+u; }; };
  var cap = function(vals, mult){ var s = vals.map(function(o){ return o.v; }).sort(function(a,b){ return a-b; }); var p97 = s[Math.floor(s.length*0.97)], mx = s[s.length-1]; return mx > p97*mult ? {lo:0, hi:p97, cap:true} : {lo:0, hi:mx, cap:false}; };
  return [
    {k:'part', t:'본회의 표결 참여율', ik:'frPart', tag:['출석률 아님'], key:function(v){ return Math.round(v*10); }, get:function(m){ return m.vt ? m.vp/m.vt*100 : null; }, fmt:pc,
      dom:function(vals){ var mn = Math.min.apply(null, vals.map(function(o){ return o.v; })); return {lo:Math.floor(mn/10)*10, hi:100}; },
      num:function(m){ return '찬성·반대·기권 '+nf(m.vp)+'건 / 기록 '+nf(m.vt)+'건'; },
      meta:function(){ return '전체 '+nf(P.vote.n)+'건 · '+span2(P.vote.from, P.vote.to); },
      na:function(m){ return m.gap ? '자료 없음 · 표결 수집 공백' : '자료 없음 · 표결 기록 없음'; },
      note:function(m){ return {
        basis:['본회의 기명표결에서 찬성·반대·기권 중 하나로 표를 던진 비율이에요(출석률과 달라요).', '분모는 이 의원 이름으로 기록된 표결 수예요. 전체 '+nf(P.vote.n)+'건, '+dshort(P.vote.from)+'부터 '+dshort(P.vote.to)+'까지.']
          .concat(m && !m.vt ? [esc(gapText(m) || '수집 기간('+dshort(P.vote.from)+'부터 '+dshort(P.vote.to)+'까지)에 이 의원 이름으로 된 본회의 표결 기록이 없어요.')] : []),
        caution:['출석률이 아니라 표를 던진 비율이에요.']}; }},
    {k:'pn', t:'대표발의 법안', ik:'frProp', key:function(v){ return v; }, get:function(m){ return m.pn; }, fmt:cnt('건'),
      dom:function(vals){ return cap(vals, 1.6); },
      num:function(m){ return j.full(m) ? '1년 평균 '+(m.pn/P.bill.years).toFixed(1)+'건 ('+P.bill.years.toFixed(1)+'년 기준)' : '1년 평균 없음 · '+(m.gap ? dshort(m.gap.d)+' 합류' : m.f > 0 ? j.meta.sess[m.f].s+'부터 기록' : '기간 모름'); },
      meta:function(){ return span2(P.bill.termFrom, P.bill.to); },
      na:function(){ return '자료 없음'; },
      note:function(m){ return {
        basis:['혼자 대표발의한 법률안 수예요. 여러 의원이 함께 대표발의한 법안과 공동발의는 빼요.', dshort(P.bill.termFrom)+'부터 '+dshort(P.bill.to)+'까지.', '1년 평균은 처음부터 표결 기록이 있는 의원만 내요.']
          .concat(m && !j.full(m) ? [esc(m.gap ? dshort(m.gap.d)+'에 들어와 1년 평균은 내지 않았어요.' : (m.f > 0 ? '표결 기록이 '+j.meta.sess[m.f].s+'부터라' : '표결 기록이 없어 기간을 알 수 없어')+' 1년 평균은 내지 않았어요.')] : [])}; }},
    {k:'pass', t:'대표발의 중 가결·대안반영', ik:'frPass', key:function(v){ return Math.round(v*10); }, get:function(m){ return m.pn >= 10 ? (m.pg+m.pa)/m.pn*100 : null; }, fmt:pc,
      dom:function(vals){ var mx = Math.max.apply(null, vals.map(function(o){ return o.v; })); return {lo:0, hi:Math.ceil(mx/10)*10}; },
      num:function(m){ return '가결 '+nf(m.pg)+'건 · 대안반영 '+nf(m.pa)+'건 / 대표발의 '+nf(m.pn)+'건'; },
      meta:function(){ return '대표발의 10건 이상만 견줌'; },
      na:function(m){ return '대표발의 '+nf(m.pn)+'건 · 10건 미만 · 가결 '+m.pg+' · 대안반영 '+m.pa; },
      note:function(m){ return {
        basis:['대표발의 법안 중 본회의에서 원안·수정 가결됐거나 위원회 대안에 내용이 들어간(대안반영폐기) 비율이에요.', '대표발의 10건 이상인 의원만 견줘요.']
          .concat(m && m.pn < 10 ? ['대표발의가 '+nf(m.pn)+'건으로 10건이 안 돼 비율을 내지 않았어요(가결 '+m.pg+'건 · 대안반영 '+m.pa+'건).'] : []),
        caution:['아직 계류 중인 법안도 분모에 들어가요.']}; }},
    {k:'sp', t:'회의 발언 (위원으로)', ik:'frSp', tag:['구간 수'], key:function(v){ return v; }, get:function(m){ return m.sp; }, fmt:cnt('구간'),
      dom:function(vals){ return cap(vals, 1.6); },
      num:function(m){ return '위원 '+nf(m.sp)+' · 회의 진행 '+nf(m.spc||0)+(m.spo ? ' · 다른 자리 '+nf(m.spo) : '')+'구간'; },
      meta:function(){ return span2(P.sp.from, P.sp.to); },
      na:function(){ return '자료 없음 · 동명이인'; },
      note:function(m){ return {
        basis:['국회 영상회의록 발언 목록에서 이 의원이 위원·의원 자격으로 첫 발언자에 올라 있는 구간 수예요.', '위원장·의장으로 회의를 진행한 구간과 장관 등 다른 자리로 나온 구간은 따로 세고 분포에서 뺐어요.', '본회의·위원회·국정감사·특위 전부, '+dshort(P.sp.from)+'부터 '+dshort(P.sp.to)+'까지.']
          .concat(m && m.sp==null ? ['같은 이름의 의원이 둘이라 영상회의록 발언자를 이름만으로 가를 수 없어 비워 뒀어요.'] : []),
        caution:['발언 시간이 아니라 구간 수예요.']}; }},
    {k:'cdef', t:'같은 당 다수와 다르게 투표', ik:'frCdef', tag:['참고 지표', '도감 계산값'], key:function(v){ return Math.round(v*10); }, get:function(m){ return m.cdn >= 20 ? m.cdd/m.cdn*100 : null; }, fmt:pc,
      dom:function(vals){ var mx = Math.max.apply(null, vals.map(function(o){ return o.v; })); return {lo:0, hi:Math.ceil(mx/5)*5}; },
      num:function(m){ return '쟁점 표결 '+nf(m.cdn)+'건 중 '+nf(m.cdd)+'건'; },
      meta:function(){ return '쟁점 표결 20건 이상만'; },
      na:function(m){ return '쟁점 표결 '+nf(m.cdn)+'건 · 20건 미만'; },
      note:function(m){ return {
        basis:['반대가 10표 이상 나온 쟁점 의안에서 같은 당 의원 다수와 찬반을 달리한 비율이에요.', '견줄 쟁점 표결이 20건 이상인 의원만 셌어요.']
          .concat(m && m.cdn < 20 ? ['같은 당과 견줄 수 있는 쟁점 표결이 '+nf(m.cdn)+'건으로 20건이 안 돼요.'] : []),
        caution:['공식 당론 자료가 아니라 정치인 도감이 계산한 값이에요.']}; }}
  ];
}

/* ---------- 견줄 무리 ---------- */
function groups(j, m){
  var g = [{k:'all', l:'전체', n:j.m.length}];
  g.push({k:'party', l:m.pt==='무소속' ? '무소속끼리' : '같은 정당', sub:m.pt==='무소속' ? null : m.pt, n:j.ptN[m.pt]||0});
  m.gc.forEach(function(c){ g.push({k:'c:'+c, l:c, n:j.cmN[c]||0}); });
  g.push({k:'sido', l:'같은 시·도', sub:m.sd ? m.sd+' 지역구' : null, n:m.sd ? (j.sdN[m.sd]||0) : 0, off:!m.sd, why:'비례대표라 시·도가 없어요'});
  return g;
}
function gfn(m, g){
  if (g==='party') return function(x){ return x.pt===m.pt; };
  if (g==='sido') return m.sd ? function(x){ return x.sd===m.sd; } : function(){ return true; };
  if (g && g.indexOf('c:')===0){ var c = g.slice(2); return function(x){ return x.gc.indexOf(c)>=0; }; }
  return function(){ return true; };
}
function glabel(j, m, g){
  if (g==='party') return m.pt==='무소속' ? '무소속 의원' : m.pt;
  if (g==='sido') return m.sd+' 지역구';
  if (g && g.indexOf('c:')===0) return g.slice(2);
  return '국회의원 전체';
}
function validG(j, m, g){ return groups(j, m).some(function(x){ return x.k===g && !x.off; }) ? g : 'all'; }
function ceil10(p){ return Math.min(100, Math.max(10, Math.ceil(p*10-1e-9)*10)); }
/* 무리 안 위치: 더 큰 값·같은 값·더 작은 값 의원 수 (분모 명시). 순위는 만들지 않는다 */
function posText(j, met, m, inG, label){
  var me = met.get(m); if (me==null) return '';
  if (m.gap) return '<div class="fr-pos muted">분포 비교에서 뺌 · 표결 수집 공백</div>';
  var vals = j.pool.filter(inG).map(function(x){ return met.get(x); }).filter(function(v){ return v!=null; });
  var N = vals.length; if (N < 3) return '<div class="fr-pos muted">'+esc(label)+' '+N+'명뿐 · 견주지 않음</div>';
  var k = met.key(me), a = 0, s = 0;
  vals.forEach(function(v){ var kv = met.key(v); if (kv > k) a++; else if (kv === k) s++; });
  s -= 1; var b = N - 1 - a - s;
  var top = (a+s+1)/N, bot = (b+s+1)/N;
  var where2 = top <= bot ? '큰 쪽에서 '+ceil10(top)+'% 안' : '작은 쪽에서 '+ceil10(bot)+'% 안';
  var md = med(vals), km = met.key(md);
  var cmpMd = k > km ? '중앙값 '+met.fmt(md)+'보다 큼' : k < km ? '중앙값 '+met.fmt(md)+'보다 작음' : '중앙값('+met.fmt(md)+')과 같음';
  return '<div class="fr-pos"><span>'+esc(label)+' <span class="tn">'+N+'명</span> 중 이 의원보다 큼 <span class="tn">'+a+'</span> · 같음 <span class="tn">'+s+'</span> · 작음 <span class="tn">'+b+'명</span></span><span class="fr-pos2">'+cmpMd+' · '+where2+'</span></div>';
}

/* ---------- 분포 띠 (점 하나 = 의원 한 명) ---------- */
function strip(j, met, m, c2, g, small){
  var inG = gfn(m, g);
  var vals = j.pool.map(function(x){ return {x:x, v:met.get(x)}; }).filter(function(o){ return o.v!=null; });
  if (!vals.length) return '';
  var D = met.dom(vals), span = (D.hi - D.lo) || 1;
  var X = function(v){ return Math.max(0, Math.min(100, (Math.min(v, D.hi) - D.lo)/span*100)); };
  /* 칸 수와 점 크기는 화면 폭에 맞춘다: 점이 옆으로 겹치지 않게, 쌓인 높이는 띠 높이에 맞게 */
  var vw = Math.min(window.innerWidth, 1180), cw = small ? (vw < 640 ? vw-72 : Math.min(vw-140, 1100)) : (vw < 640 ? vw-76 : (vw-100)/2-40);
  var DOT = vw < 640 ? 4 : 5, NB = Math.max(30, Math.min(110, Math.floor(cw/(DOT+0.6)))), bins = [];
  for (var i=0;i<NB;i++) bins.push([]);
  vals.forEach(function(o){ var b = Math.max(0, Math.min(NB-1, Math.floor((Math.min(o.v, D.hi)-D.lo)/span*NB))); if (o.v >= D.hi) b = NB-1; bins[b].push(o); });
  var maxS = Math.max.apply(null, bins.map(function(b){ return b.length; })) || 1, HMAX = small ? 52 : 92, dy = DOT+0.8;
  var H = Math.max(small ? 30 : 44, Math.min(HMAX, Math.ceil(maxS*dy+4))); if (maxS*dy+4 > HMAX) dy = (HMAX-4)/maxS;
  var h = '<div class="fr-strip'+(small?' sm':'')+'" style="height:'+H+'px; --d:'+DOT+'px" role="img" aria-label="'+esc(met.t+' 분포: 기록이 있는 의원 '+vals.length+'명, 전체 중앙값 '+met.fmt(med(vals.map(function(o){ return o.v; })))+(met.get(m)!=null ? ', 이 의원 '+met.fmt(met.get(m)) : ''))+'">';
  bins.forEach(function(b, bi){
    b.sort(function(p, q){ return (inG(q.x)?1:0) - (inG(p.x)?1:0) || p.v - q.v; });
    b.forEach(function(o, k){ h += '<i'+(g==='all' || inG(o.x) ? ' class="g"' : '')+' style="left:'+((bi+0.5)/NB*100).toFixed(2)+'%; bottom:'+((1+k*dy)/H*100).toFixed(2)+'%" data-cd="'+o.x.cd+'" data-tip="'+esc(o.x.nm+' · '+o.x.pt+' · '+met.fmt(o.v))+'"></i>'; });
  });
  /* 중앙값 선: 전체 · 같은 정당 · 상임위(고른 위원회 또는 첫 위원회) · 시·도(고른 경우) */
  var mk = mkLines(j, met, m, g, small);
  mk.forEach(function(x){ h += '<u class="'+x.c+'" style="left:'+X(x.v).toFixed(2)+'%"></u>'; });
  var c2v = c2 ? met.get(c2) : null; if (c2v!=null) h += '<b class="c2" style="left:'+X(c2v).toFixed(2)+'%"></b>';
  var mv = met.get(m); if (mv!=null) h += '<b style="left:'+X(mv).toFixed(2)+'%"></b>';
  h += '</div><div class="fr-ax"><span>'+met.fmt(D.lo)+'</span><span>'+met.fmt(D.hi)+(D.cap?' 이상':'')+'</span></div>';
  if (!small){
    h += '<div class="fr-leg">';
    if (mv!=null) h += '<span><em class="me"></em>이 의원</span>';
    if (c2v!=null) h += '<span><em class="c2"></em>'+esc(c2.nm)+'</span>';
    mk.forEach(function(x){ h += '<span><em class="'+x.c+'"></em>'+esc(x.l)+' 중앙값 <b class="tn">'+met.fmt(x.v)+'</b></span>'; });
    h += '</div>';
  }
  return h;
}
function mkLines(j, met, m, g, small){
  var out = [], md = function(f){ var v = j.pool.filter(f).map(function(x){ return met.get(x); }).filter(function(v){ return v!=null; }); return v.length >= 3 ? med(v) : null; };
  var a = md(function(){ return true; }); if (a!=null) out.push({c:'a', l:'전체', v:a});
  var p = md(function(x){ return x.pt===m.pt; }); if (p!=null) out.push({c:'p', l:m.pt==='무소속'?'무소속':m.pt, v:p});
  if (small) return out;
  var cm = g && g.indexOf('c:')===0 ? g.slice(2) : m.gc[0];
  if (cm){ var c = md(function(x){ return x.gc.indexOf(cm)>=0; }); if (c!=null) out.push({c:'c', l:cm, v:c}); }
  if (g==='sido' && m.sd){ var s = md(function(x){ return x.sd===m.sd; }); if (s!=null) out.push({c:'s', l:m.sd+' 지역구', v:s}); }
  return out;
}
function metCard(j, met, m, c2, g){
  var v = met.get(m), v2 = c2 ? met.get(c2) : null;
  var h = '<div class="fr-card" data-k="'+met.k+'"><h3><span>'+esc(met.t)+'</span>'+ib(met.ik, met.t)+'</h3>'+tagRow(met.tag);
  h += '<div class="fr-val">'+(v!=null ? '<b class="tn">'+met.fmt(v)+'</b>' : '<b class="na">자료 없음</b>')+(c2 ? '<span class="c2 tn" title="'+esc(c2.nm)+'">'+esc(c2.nm)+' '+(v2!=null ? met.fmt(v2) : '자료 없음')+'</span>' : '')+'</div>';
  h += '<div class="fr-num">'+esc(v!=null ? met.num(m) : met.na(m))+'</div>';
  h += strip(j, met, m, c2, g);
  h += '<p class="fr-vm">'+esc(met.meta())+'</p>';
  if (v!=null) h += posText(j, met, m, gfn(m, g), glabel(j, m, g));
  h += '<div class="fr-pick" aria-live="polite"></div>';
  h += '<details class="fr-tbl fr-dl rc-acc"><summary class="rc" data-r="compact">표로 보기 (이름과 값)</summary><div class="fr-dlbox"></div></details>';
  h += ft(met.ik);
  return h+'</div>';
}

/* ---------- 시간에 따른 변화 ---------- */
function trendCard(j, kind, m, c2, g){
  var P = j.meta.per, inG = gfn(m, g), gl = glabel(j, m, g), cols = [], title, unit, fmt;
  var G = j.pool.filter(inG);
  if (kind==='sess'){
    title = '회기별 표결 참여율'; unit = '%'; fmt = function(v){ return v.toFixed(1)+'%'; };
    j.sessIdx.forEach(function(i){
      var s = j.meta.sess[i], r = function(x){ var d = x.sv[2*i+1]; return d ? x.sv[2*i]/d*100 : null; };
      var gv = G.map(r).filter(function(v){ return v!=null; });
      cols.push({l:s.s.replace(/[^0-9]/g,''), full:s.s+' ('+dshort(s.bg)+'부터 '+dshort(s.ed)+'까지 · 표결 '+s.n+'건)', a:r(m), b:c2 ? r(c2) : null, md:gv.length>=3 ? med(gv) : null, ad:m.sv[2*i+1]});
    });
  } else {
    var key = kind==='bill' ? 'bq' : 'sq';
    title = kind==='bill' ? '분기별 대표발의' : '분기별 회의 발언 (위원으로)'; unit = kind==='bill' ? '건' : '구간'; fmt = function(v){ return nf(v)+unit; };
    if (kind==='sp' && m.sp==null) return '<div class="fr-card"><h3><span>'+title+'</span></h3><p class="fr-num" style="margin-top:8px">자료 없음 · 동명이인</p></div>';
    j.meta.q.forEach(function(l, i){
      var gv = G.map(function(x){ return x[key] ? x[key][i] : null; }).filter(function(v){ return v!=null; });
      cols.push({l:l, full:l+(i===0 ? (kind==='bill' ? ' (5월 30일부터)' : ' (6월 5일부터)') : i===j.meta.q.length-1 ? ' ('+(+P.bill.to.slice(5,7))+'월 '+(+P.bill.to.slice(8,10))+'일까지)' : ''), a:m[key] ? m[key][i] : null, b:c2 && c2[key] ? c2[key][i] : null, md:gv.length>=3 ? med(gv) : null, ad:1});
    });
  }
  var mx = kind==='sess' ? 100 : Math.max(1, Math.max.apply(null, cols.map(function(c){ return Math.max(c.a||0, c.b||0, c.md||0); })));
  var top = kind==='sess' ? '100%' : fmt(mx);
  var h = '<div class="fr-card"><h3><span>'+title+'</span></h3>'+(kind==='sp' ? tagRow(['4분기 국감']) : '');
  h += '<div class="fr-trw"><div class="fr-tay" aria-hidden="true"><span>'+esc(top)+'</span><span>0</span></div><div class="fr-tr" role="img" aria-label="'+esc(title+' (세로 0부터 '+top+'까지): '+cols.map(function(c){ return c.l+' '+(c.a!=null ? fmt(c.a) : '기록 없음'); }).join(', '))+'">';
  cols.forEach(function(c){
    var tip = c.full+' · 이 의원 '+(c.a!=null ? fmt(c.a) : '기록 없음')+(c2 ? ' · '+c2.nm+' '+(c.b!=null ? fmt(c.b) : '기록 없음') : '')+(c.md!=null ? ' · '+gl+' 중앙값 '+fmt(c.md) : '');
    h += '<span data-tip="'+esc(tip)+'">';
    h += c.a!=null ? '<em style="height:'+(c.a/mx*100).toFixed(1)+'%"></em>' : '<em class="z" style="height:100%"></em>';
    if (c2) h += c.b!=null ? '<em class="c2" style="height:'+(c.b/mx*100).toFixed(1)+'%"></em>' : '<em class="z c2" style="height:100%"></em>';
    if (c.md!=null) h += '<s style="bottom:'+(c.md/mx*100).toFixed(1)+'%"></s>';
    h += '</span>';
  });
  h += '</div></div><div class="fr-trx"><span>'+esc(kind==='sess' ? '제'+cols[0].l+'회' : cols[0].l)+'</span><span>'+esc(kind==='sess' ? '제'+cols[cols.length-1].l+'회' : cols[cols.length-1].l)+'</span></div>';
  h += '<div class="fr-leg"><span><em class="me"></em>이 의원</span>'+(c2?'<span><em class="c2"></em>'+esc(c2.nm)+'</span>':'')+'<span><em style="height:0; width:12px; border-left:0; border-top:2px solid var(--ink)"></em>'+esc(gl)+' 중앙값</span></div>';
  h += '<details class="fr-tbl rc-acc"><summary class="rc" data-r="compact">표로 보기</summary><table><thead><tr><th>'+(kind==='sess'?'회기':'분기')+'</th><th>이 의원</th>'+(c2?'<th>'+esc(c2.nm)+'</th>':'')+'<th>중앙값</th></tr></thead><tbody>'+cols.map(function(c){ return '<tr><td>'+esc(kind==='sess' ? '제'+c.l+'회' : c.l)+'</td><td class="tn">'+(c.a!=null ? fmt(c.a) : '-')+'</td>'+(c2?'<td class="tn">'+(c.b!=null ? fmt(c.b) : '-')+'</td>':'')+'<td class="tn">'+(c.md!=null ? fmt(c.md) : '-')+'</td></tr>'; }).join('')+'</tbody></table></details>';
  return h+'</div>';
}

/* ---------- 첫 화면 요약: 핵심 4개 값 + 분모 + 전체 중앙값 ---------- */
function summaryRow(j, m, c2){
  var M = {}; mets(j).forEach(function(x){ M[x.k] = x; });
  var mdv = function(met){ var v = j.pool.map(met.get).filter(function(x){ return x!=null; }); return {md:med(v), n:v.length}; };
  var T = [
    ['part', '표결 참여', function(){ return m.vt ? nf(m.vp)+' / '+nf(m.vt)+'건' : (m.gap ? '수집 공백' : '기록 없음'); }],
    ['pn', '대표발의', function(){ return '혼자 대표발의한 법안'; }],
    ['pass', '가결·대안반영', function(){ return nf(m.pg+m.pa)+' / '+nf(m.pn)+'건'+(m.pn < 10 ? ' (10건 미만)' : ''); }],
    ['sp', '위원으로 발언', function(){ return m.sp!=null ? (m.spc ? '회의 진행 '+nf(m.spc)+'구간은 따로' : '회의 진행 구간 없음') : '동명이인'; }]
  ];
  var h = '<div class="fr-sum" role="group" aria-label="핵심 지표 요약">';
  T.forEach(function(t){
    var met = M[t[0]], v = met.get(m), x = mdv(met), v2 = c2 ? met.get(c2) : null;
    h += '<div class="fr-kpi"><span class="k">'+t[1]+'</span><b class="tn">'+(v!=null ? met.fmt(v) : '<span class="na">자료 없음</span>')+'</b>';
    h += '<small>'+esc(t[2]())+'</small><small>중앙값 <b class="tn">'+(x.md!=null ? met.fmt(x.md) : '-')+'</b> · '+x.n+'명</small>';
    if (c2) h += '<small class="c2">'+esc(c2.nm)+' '+(v2!=null ? met.fmt(v2) : '자료 없음')+'</small>';
    h += '</div>';
  });
  return h + '</div><p class="fr-sumcap">중앙값 = '+j.pool.length+'명 기준'+ib('frSum', '핵심 지표 중앙값')+'</p>';
}
/* ---------- 분포의 표 대안: 이름·값 목록 (검색 · 가나다순/값 순) ---------- */
function dlRender(box, j, met, m, c2, g, st){
  var inG = gfn(m, g), q = (st.q||'').trim();
  var rows = j.pool.filter(inG).map(function(x){ return {x:x, v:met.get(x)}; }).filter(function(o){ return o.v!=null; });
  var N = rows.length;
  if (q) rows = rows.filter(function(o){ return o.x.nm.indexOf(q)>=0 || o.x.pt.indexOf(q)>=0 || (o.x.ds||'').indexOf(q)>=0 || (/^[ㄱ-ㅎ]+$/.test(q) && o.x.cho.indexOf(q)>=0); });
  rows.sort(st.sort==='v' ? function(a, b){ return b.v - a.v || a.x.nm.localeCompare(b.x.nm, 'ko'); } : function(a, b){ return a.x.nm.localeCompare(b.x.nm, 'ko'); });
  var lb = glabel(j, m, g);
  var h = '<div class="fr-dlbar"><input type="search" class="fr-dlq" value="'+esc(st.q||'')+'" placeholder="이름·정당·지역구로 찾기" aria-label="'+esc(met.t)+' 목록에서 찾기"><div class="fr-seg" role="group" aria-label="정렬"><button type="button" data-sort="nm" aria-pressed="'+(st.sort!=='v')+'">가나다순</button><button type="button" data-sort="v" aria-pressed="'+(st.sort==='v')+'">값 순</button></div></div>';
  h += '<div class="fr-dlwrap" tabindex="0" role="region" aria-label="'+esc(met.t)+' 의원 목록"><table><caption>'+esc(lb)+' '+N+'명의 '+esc(met.t)+(q ? ' · 찾은 의원 '+rows.length+'명' : '')+'</caption><thead><tr><th scope="col">의원</th><th scope="col">정당 · 지역</th><th scope="col">'+esc(met.t)+'</th></tr></thead><tbody>';
  h += rows.length ? rows.map(function(o){ var me = o.x.cd===m.cd, cc = c2 && o.x.cd===c2.cd; return '<tr'+(me ? ' class="me"' : cc ? ' class="c2"' : '')+'><th scope="row"><a class="fr-lnk" href="'+sheetHref(o.x.cd)+'">'+esc(o.x.nm)+'</a>'+(me ? ' <em>이 의원</em>' : cc ? ' <em>비교</em>' : '')+'</th><td>'+esc(o.x.pt)+' · '+esc(o.x.sd || '비례')+'</td><td class="tn">'+met.fmt(o.v)+'</td></tr>'; }).join('') : '<tr><td colspan="3">맞는 의원이 없어요.</td></tr>';
  h += '</tbody></table></div>';
  box.innerHTML = h;
  var inp = box.querySelector('.fr-dlq');
  inp.addEventListener('input', function(){ st.q = inp.value; var pos = inp.selectionStart; dlRender(box, j, met, m, c2, g, st); var ni = box.querySelector('.fr-dlq'); ni.focus(); try{ ni.setSelectionRange(pos, pos); }catch(e){} });
  box.querySelectorAll('[data-sort]').forEach(function(b){ b.addEventListener('click', function(){ st.sort = b.dataset.sort; dlRender(box, j, met, m, c2, g, st); var nb = box.querySelector('[data-sort="'+st.sort+'"]'); if (nb) nb.focus(); }); });
}

/* ---------- 공개 평가에 쓰이는 지표 ---------- */
function rubricBlock(j, m){
  var P = j.meta.per;
  var part = m.vt ? (m.vp/m.vt*100).toFixed(1)+'%' : null, MS = {};
  mets(j).forEach(function(met){ var v = j.pool.map(met.get).filter(function(x){ return x!=null; }); MS[met.k] = {md:med(v), n:v.length, f:met.fmt}; });
  var mdc = function(k){ var x = MS[k]; return x && x.md!=null ? '<b class="tn">'+x.f(x.md)+'</b><small>'+x.n+'명 기준</small>' : '<span class="x">-</span>'; };
  var rows = [
    ['본회의 표결 참여', part ? '<b class="tn">'+part+'</b><small>'+nf(m.vp)+' / '+nf(m.vt)+'건</small>' : '<span class="na">자료 없음</span>', [['gl','법안표결 참여 18점 (표결참여율×18)']], null, 'part'],
    ['대표발의 법안 수', '<b class="tn">'+nf(m.pn)+'건</b><small>'+(j.full(m) ? '1년 평균 '+(m.pn/P.bill.years).toFixed(1)+'건' : '1년 평균 내지 않음')+'</small>', [['dp','대표발의 법안 수'],['cc','대표발의 건수 (연평균, 5건 미만 공천배제 요구)'],['gl','대표발의 최대 20점 (가결 1건 4점 · 대안반영폐기 1건 2점)']], null, 'pn'],
    ['가결·대안반영', '<b class="tn">가결 '+nf(m.pg)+' · 대안반영 '+nf(m.pa)+'건</b><small>대표발의 '+nf(m.pn)+'건 중'+(m.pn ? ' '+((m.pg+m.pa)/m.pn*100).toFixed(1)+'%' : '')+'</small>', [['dp','입법 완료(본회의 의결) 건수'],['gl','대표법안 통과율 10점 (가결 기준)']], null, 'pass'],
    ['본회의 출석', '<span class="na">수집 안 함</span>', [['cc','본회의 결석률'],['gl','본회의 재석 12점']]],
    ['상임위원회 출석', '<span class="na">수집 안 함</span>', [['dp','상임위원회 출석률'],['cc','상임위 결석률'],['gl','상임위원회 출석 10점']]],
    ['회의 발언', m.sp!=null ? '<b class="tn">위원으로 발언 '+nf(m.sp)+'구간</b><small>'+(m.spc ? '회의 진행 '+nf(m.spc)+'구간' : '회의 진행 없음')+(m.spo ? ' · 다른 자리(장관 등) '+nf(m.spo)+'구간' : '')+(m.spc || m.spo ? ' 별도' : '')+'</small>' : '<span class="na">자료 없음</span><small>동명이인</small>', null, '평가 항목 없음', 'sp']
  ];
  var h = '<section class="fr-sec"><h2>공개 평가에 쓰이는 지표'+ib('frRub', '공개 평가에 쓰이는 지표')+'</h2>'+tagRow(['점수 없음'])+'<p class="fr-sub">기관마다 기간·계산법이 달라요</p>';
  h += '<table class="fr-rub"><thead><tr><th scope="col">지표</th><th scope="col">이 의원 (이 사이트 집계)</th><th scope="col">국회의원 전체 중앙값</th><th scope="col">쓰는 곳</th></tr></thead><tbody>';
  rows.forEach(function(r){
    h += '<tr><td class="t">'+r[0]+'</td><td class="v">'+r[1]+'</td><td class="v md"><span class="fr-mdl">전체 중앙값 </span>'+(r[4] ? mdc(r[4]) : '<span class="x">-</span>')+'</td><td>'+(r[2] ? '<ul>'+r[2].map(function(u){ return '<li>'+esc(RUB_NM[u[0]])+' <i>'+esc(u[1])+'</i></li>'; }).join('')+'</ul>' : '<span class="x">'+esc(r[3]||'')+'</span>')+'</td></tr>';
  });
  h += '</tbody></table>'+ft('frRub')+'</section>';
  return h;
}

/* 대표 그림: 회기별 본회의 표결 참여 막대 + 같은 회기 중앙값 눈금 (2차 개편) */
function sessViz(j, m){
  if (typeof vzCells!=='function' || typeof UI==='undefined') return '';
  var all = j.sessIdx, idx = UI.mode()==='web' ? all : all.slice(-8), sz = UI.vizSize('cells');
  var labels = idx.map(function(i){ return j.meta.sess[i].s; });
  var pairs = idx.map(function(i){ var t = m.sv ? m.sv[2*i+1] : null; return t ? [m.sv[2*i], t] : null; });
  var meds = idx.map(function(i){ var v = j.pool.map(function(x){ var t = x.sv && x.sv[2*i+1]; return t ? x.sv[2*i]/t*100 : null; }).filter(function(v){ return v!=null; }); return v.length >= 3 ? med(v) : null; });
  var lastI = -1; pairs.forEach(function(p, k){ if (p) lastI = k; });
  var why = m.gap ? '표결 수집 공백' : (lastI < 0 ? '표결 기록 없음' : '');
  var lab = lastI >= 0 ? '최근 '+labels[lastI]+' · '+pairs[lastI][0]+'/'+pairs[lastI][1]+'건' : why;
  nt('frSess', '회기별 본회의 표결 참여율', {
    how:['막대가 이 의원, 짧은 가로선이 같은 회기 의원들의 중앙값이에요.'],
    basis:['표결 10건 이상인 회기만, 실제 회기 번호로 놓았어요.', '기간 전체 참여율은 회기별 평균이 아니라 합한 참여/기록이에요.'].concat(m.gap ? ['표결 수집 공백이라 막대를 그리지 않았어요.'] : (lastI < 0 ? ['표결 기록이 없어요.'] : [])),
    caution:['출석률이 아니라 표를 던진 비율이에요.']});
  return '<div class="pg-viz fr-noprint">'+vzCard({title:'회기별 본회의 표결 참여율', big:m.vt ? (Math.round(m.vp/m.vt*1000)/10)+'%' : '', tag:'출석률 아님', info:'frSess', legend:[['box','이 의원'],['line','회기 중앙값']], meta:esc(lab),
    body:vzCells(pairs, {bars:true, w:sz.w, h:sz.h, median:meds, labels:labels, label:m.nm+' 의원 회기별 표결 참여율 '+labels[0]+'~'+labels[labels.length-1]}),
    table:vzTable('회기별 표결 참여', ['회기','참여/기록','같은 회기 중앙값'], idx.map(function(i, k){ var p = pairs[k]; return [labels[k], p ? p[0]+'/'+p[1]+'건' : '기록 없음', meds[k]!=null ? (Math.round(meds[k]*10)/10)+'%' : '-']; }))})+'</div>';
}
/* 화면에서 옮긴 설명: 그릴 때마다 다시 등록한다 (같은 key 덮어쓰기) */
function regNotes(j, m, c2, g){
  var gl = glabel(j, m, g), sm = j.sessSmall.map(function(s){ return s.s; }).join('·');
  aboutNote(j);
  if (m.gap) nt('frJoin', '표결 수집 공백', {basis:[esc(gapText(m))], caution:['들어온 지 얼마 안 돼 아래 분포와 중앙값 비교에서는 뺐어요.']});
  else if (m.f > 0){ var fs = j.meta.sess[m.f]; nt('frJoin', '임기 중간 합류', {basis:['표결 기록이 '+fs.s+'('+dshort(fs.bg)+' 시작)부터 있어요.'], caution:['기간이 짧아 발의·발언 같은 건수는 다른 의원보다 적게 보일 수 있어요.']}); }
  else if (m.f < 0) nt('frJoin', '표결 기록 없음', {basis:['수집한 본회의 표결 기록('+dshort(j.meta.per.vote.to)+'까지)에 이 의원 이름이 없어요.']});
  nt('frSum', '핵심 지표 중앙값', {
    how:['아래에서 분포와 공개 평가 항목을 볼 수 있어요.'],
    basis:['중앙값은 국회의원 '+j.pool.length+'명'+(j.gapN ? '(표결 수집 공백 '+j.gapN+'명 제외)' : '')+' 가운데 값이 있는 의원 기준이에요.', '지표마다 값이 있는 의원 수가 달라 칸마다 몇 명 기준인지 적었어요.']});
  nt('frRub', '공개 평가에 쓰이는 지표', {
    basis:['정당·시민단체가 의원 의정활동을 볼 때 쓰는 항목과, 이 사이트에 있는 같거나 가까운 숫자를 맞춰 봤어요.', '기관마다 기간·계산법이 달라 숫자가 다를 수 있어요.',
      '본회의 출석: 국회 본회의 출결현황을 모으지 않았어요. 표결 참여율과 다른 숫자예요.', '상임위원회 출석: 위원회 출결현황을 모으지 않았어요.',
      '회의 발언: 같은 이름의 평가 항목은 없어요. 헌정대상은 국정감사 우수의원(17점)·대정부질문(가점)을 따로 봐요. 중앙값은 위원으로 발언한 구간 기준이에요. 회의 진행·다른 자리(장관 등) 구간은 따로 셌어요.',
      '기관별 배점 원문과 기사 링크는 맨 아래 「자료와 기준」에 있어요.'],
    caution:['이 사이트는 점수를 매기지 않아요.']});
  nt('frDots', '분포 그림', {
    how:['점 하나가 의원 한 명이에요. 파란 세로선이 이 의원'+(c2 ? ', 주황 세로선이 '+esc(c2.nm)+' 의원' : '')+'이고, 검은 선들은 무리별 중앙값(줄 세웠을 때 가운데 값)이에요.', '무리를 고르면 그 의원들 점이 진해지고, 카드 아래 위치 줄이 그 무리 기준으로 바뀌어요.', '카드 아래 위치 줄은 고른 무리에서 이 의원보다 값이 큰·같은·작은 의원 수예요.', '점을 누르면 그 의원이 누구인지 보여요.'],
    basis:[j.gapN ? '2026년 재보궐선거·비례대표 승계로 들어와 표결 기록을 아직 모으지 못한 '+j.gapN+'명은 모든 분포와 중앙값의 분모에서 뺐어요(기준 '+j.pool.length+'명).' : '임기 중간에 들어온 의원(2026년 6월 재보궐 14명, 1월 비례대표 승계 1명)은 들어온 뒤의 표결만 세요.', '지금 견주는 무리: '+esc(gl)+'.'],
    caution:['위치는 점수나 순위가 아니라 분포 속 자리예요.'].concat(j.gapN ? [] : ['임기 중간에 들어온 의원(2026년 6월 재보궐 14명, 1월 비례대표 승계 1명)은 들어온 뒤의 표결만 세요.'])});
  nt('frTime', '시간에 따른 변화', {
    how:['막대 하나가 회기 하나(세로 0부터 100%까지) 또는 3개월(세로 0부터 그림 왼쪽 위 숫자까지)이에요.', '가로 눈금은 '+esc(gl)+' 중앙값이에요.'],
    basis:['표결이 10건 안 된 회기 '+j.sessSmall.length+'곳('+sm+')은 뺐어요.', '첫 분기와 마지막 분기는 기간이 짧아요.'],
    caution:['10월이 든 4분기에는 국정감사 발언이 몰려요.']});
}
/* 화면 맨 아래 "자료와 기준" (출처 · 공개 평가 기준 원문 · 계산 기준 · 주의) */
function srcBody(j, m){
  var P = j.meta.per, sm = j.sessSmall.map(function(s){ return s.s; }).join('·');
  var li = function(a){ return '<ul>'+a.map(function(x){ return '<li>'+x+'</li>'; }).join('')+'</ul>'; };
  var h = '<div class="fr-srcb">';
  h += '<h3>출처</h3>'+li(['원자료: 열린국회정보 OpenAPI(의원 인적사항·발의 법률안·표결 의안·의원별 찬반·영상회의록 발언 목록, 공공누리 제1유형) · 정치인 도감 수집본 '+esc(j.meta.gen)+'.', '기간: 본회의 표결 '+dshort(P.vote.from)+'부터 '+dshort(P.vote.to)+'까지 '+nf(P.vote.n)+'건 · 법안 '+dshort(P.bill.termFrom)+'부터 '+dshort(P.bill.to)+'까지 · 회의 발언 '+dshort(P.sp.from)+'부터 '+dshort(P.sp.to)+'까지.']);
  h += '<h3>공개 평가 기준</h3>'+li(j.meta.rubrics.map(function(r){ return '<span class="fr-noprint"><b>'+esc(RUB_NM[r.id])+'</b>: '+esc(r.org)+' 「'+esc(r.doc)+'」('+esc(r.when)+'). '+esc(r.note)+' 출처 '+r.src.map(function(s){ return '<a href="'+esc(s.u)+'" target="_blank" rel="noopener">'+esc(s.t)+'</a>'; }).join(', ')+'</span><span class="fr-ponly"><b>'+esc(RUB_NM[r.id])+'</b>: '+esc(r.org)+' 「'+esc(r.doc)+'」('+esc(r.when)+'). 배점과 기사 링크는 화면의 「자료와 기준」에 있어요.</span>'; }));
  h += '<h3>계산 기준</h3>'+li(mets(j).map(function(x){ var n = x.note(null); return '<b>'+esc(x.t)+'</b>: '+n.basis.join(' ')+(n.caution ? ' '+n.caution.join(' ') : ''); }).concat(['<b>중앙값</b>: 줄 세웠을 때 가운데 값이에요(짝수면 가운데 둘 중 뒤).', '<b>회기·분기 그림</b>: 표결이 10건 안 된 회기 '+j.sessSmall.length+'곳('+sm+')은 뺐어요. 첫 분기와 마지막 분기는 기간이 짧아요.']));
  h += '<h3>주의</h3>'+li(['이 화면은 점수나 순위를 매기지 않아요. 같은 기간·같은 계산법으로 센 숫자가 국회의원 '+j.m.length+'명 사이에서 어디쯤인지 보여 줄 뿐이에요.', '표결 참여율은 출석률이 아니고, 발의·발언 건수는 법안의 무게나 발언의 질을 담지 않아요.']);
  return h+'</div>';
}
/* ---------- 한 장 활동표 ---------- */
function sheetHTML(j, m, embed){
  var c2 = ST.vs && ST.vs!==m.cd ? j.by[ST.vs] || null : null, g = ST.g, P = j.meta.per, M = mets(j);
  regNotes(j, m, c2, g); M.forEach(function(x){ nt(x.ik, x.t, x.note(m)); });
  var h = '<div class="fr-wrap" id="frSheet">';
  h += '<div class="fr-ponly fr-ptop"><span>정치인 도감 · 의정 활동표</span><span>'+esc(location.origin+location.pathname+sheetHref(m.cd, g, c2 && c2.cd))+' · 자료 생성 '+esc(j.meta.gen)+'</span></div>';
  h += '<div class="fr-tool fr-noprint">'+(embed ? '' : '<a class="fr-btn rc" data-r="link" href="#/성적표">다른 의원 고르기</a>');
  h += '<button class="fr-btn" data-act="print">한 장으로 인쇄</button><button class="fr-btn" data-act="copy">링크 복사</button></div>';
  var cmpRow = '<div class="fr-tool fr-noprint fr-cmprow">'+(c2 ? '<span class="fr-vs">비교: <b>'+esc(c2.nm)+'</b> <span class="muted">'+esc(c2.pt)+'</span><button class="fr-btn" data-act="unvs">비교 빼기</button></span>'
          : '<div class="fr-search fr-cmpbox"><input id="frCmpQ" type="search" placeholder="비교할 의원 1명 (이름·지역구)" aria-label="비교할 의원 찾기" autocomplete="off" aria-controls="frCmpRes"><ul class="fr-res rowset" data-density="inset" id="frCmpRes" hidden></ul></div>')+'</div>';
  /* 머리 */
  var jt = m.gap ? '수집 공백' : m.f > 0 ? '중간 합류' : m.f < 0 ? '표결 기록 없음' : '';
  h += '<header class="fr-hd">'+ph(m, 'fr-ph', 72, 90)+'<div><h1>'+esc(m.nm)+' <small>의정 활동표</small></h1>';
  h += '<div class="ui-tags fr-tags">'+tg('점수·순위 없음')+ib('frAbout', '의정 활동표')+(jt ? tg(jt)+ib('frJoin', jt) : '')+'</div>';
  h += '<div class="fr-meta">'+partyTag(m.pt)+' '+esc(where(m))+(m.re ? ' · '+esc(m.re) : '')+'</div>';
  if (m.cms.length) h += '<div class="fr-cms" aria-label="소속 위원회">'+m.cms.map(function(c){ return '<span>'+esc(c)+'</span>'; }).join('')+'</div>';
  h += '<div class="fr-per">'+perLine(P)+(m.f > 0 ? ' · 표결 '+esc(j.meta.sess[m.f].s)+'부터' : '')+'</div>';
  if (c2) h += '<div class="fr-c2line">비교 의원 <b>'+esc(c2.nm)+'</b> '+esc(c2.pt)+' · '+esc(where(c2))+(c2.gap ? ' <span class="muted">('+esc(c2.gap.k==='succ' ? dshort(c2.gap.d)+' 승계' : '2026년 6월 재보궐')+' · 표결 수집 공백)</span>' : c2.f > 0 ? ' <span class="muted">(표결 기록 '+esc(j.meta.sess[c2.f].s)+'부터)</span>' : c2.f < 0 ? ' <span class="muted">(표결 기록 없음)</span>' : '')+'</div>';
  h += ft('frAbout')+(jt ? ft('frJoin') : '')+'</div></header>';
  h += sessViz(j, m) + summaryRow(j, m, c2) + cmpRow;
  h += rubricBlock(j, m);
  /* 분포 */
  var GS = groups(j, m), gl = glabel(j, m, g);
  h += '<section class="fr-sec"><h2>국회의원 '+j.m.length+'명 가운데 어디쯤일까'+ib('frDots', '분포 그림')+'</h2>';
  h += '<div class="fr-leg fr-sleg"><span><i class="fr-ldot"></i>의원 한 명</span><span><em class="me"></em>이 의원</span>'+(c2 ? '<span><em class="c2"></em>'+esc(c2.nm)+'</span>' : '')+'<span><em class="a"></em>무리 중앙값</span>'+(g!=='all' ? '<span>진한 점 · '+esc(gl)+'</span>' : '')+'</div>';
  h += '<div class="fr-seg fr-noprint" role="group" aria-label="견줄 무리">'+GS.map(function(x){ return '<button type="button" data-g="'+esc(x.k)+'" aria-pressed="'+(x.k===g)+'"'+(x.off ? ' disabled title="'+esc(x.why)+'"' : '')+'>'+esc(x.l)+(x.sub && x.l!==x.sub ? ' <small>'+esc(x.sub)+'</small>' : '')+(x.off ? '' : ' <small>'+x.n+'명</small>')+'</button>'; }).join('')+'</div>';
  h += '<p class="fr-ponly fr-sub">견준 무리: '+esc(gl)+'</p>';
  h += '<div class="fr-grid">'+M.map(function(met){ return metCard(j, met, m, c2, g); }).join('')+'</div>'+ft('frDots')+'</section>';
  /* 추이 */
  h += '<section class="fr-sec"><h2>시간에 따라 어떻게 바뀌었을까'+ib('frTime', '시간에 따른 변화')+'</h2><div class="fr-trg">'+trendCard(j, 'sess', m, c2, g)+trendCard(j, 'bill', m, c2, g)+trendCard(j, 'sp', m, c2, g)+'</div>'+ft('frTime')+'</section>';
  /* 끝 */
  h += '<section class="fr-sec fr-noprint"><div class="fr-foot"><a class="fr-btn rc" data-r="link" href="'+memLink(m)+'">'+esc(m.nm)+' 의원 상세 기록</a>'+(c2 ? '<a class="fr-btn rc" data-r="link" href="'+sheetHref(c2.cd)+'">'+esc(c2.nm)+' 의원 활동표 →</a>' : '')+'</div></section>';
  h += '<div class="fr-src2">'+(hasUI() && UI.src ? UI.src(srcBody(j, m), '출처 · 계산 기준 · 주의') : '<details class="ui-acc" id="pgSrc"><summary>자료와 기준</summary><div class="ui-accb">'+srcBody(j, m)+'</div></details>')+'</div>';
  return h+'</div>';
}
function bindSheet(root, j, m, embed){
  var redraw = function(focusSel){
    var y = window.scrollY, box = root;
    box.innerHTML = sheetHTML(j, m, embed); bindSheet(box, j, m, embed);
    if (!embed) try{ history.replaceState(history.state, '', sheetHref(m.cd, ST.g, ST.vs)); }catch(e){}
    window.scrollTo(0, y);
    if (focusSel){ var f = box.querySelector(focusSel); if (f) f.focus(); }
    var tip = document.getElementById('gtip'); if (tip) tip.style.display = 'none';
  };
  root.querySelectorAll('.fr-seg [data-g]').forEach(function(b){ b.addEventListener('click', function(){ if (b.disabled) return; ST.g = b.dataset.g; redraw('.fr-seg [data-g="'+b.dataset.g.replace(/"/g,'\\"')+'"]'); }); });
  root.querySelectorAll('[data-act]').forEach(function(b){ b.addEventListener('click', function(){
    var a = b.dataset.act;
    if (a==='print'){ document.documentElement.classList.add('fr-on'); srcOpen(); window.print(); }
    else if (a==='copy'){ var u = location.origin+location.pathname+sheetHref(m.cd, ST.g, ST.vs); copy(u); }
    else if (a==='unvs'){ ST.vs = null; redraw('#frCmpQ'); }
  }); });
  /* 점 누르기: 그 의원이 누구인지 + 활동표 링크 + 비교에 넣기 */
  root.querySelectorAll('.fr-card[data-k]').forEach(function(card){
    var met = mets(j).filter(function(x){ return x.k===card.dataset.k; })[0], line = card.querySelector('.fr-pick');
    card.querySelector('.fr-strip') && card.querySelector('.fr-strip').addEventListener('click', function(e){
      var d = e.target.closest('i[data-cd]'); if (!d) return; var x = j.by[d.dataset.cd]; if (!x || !line) return;
      line.innerHTML = '<span>고른 점: <b>'+esc(x.nm)+'</b> '+esc(x.pt)+' · '+esc(where(x))+' · '+met.fmt(met.get(x))+'</span>'+(x.cd!==m.cd ? '<a class="fr-lnk" href="'+sheetHref(x.cd)+'">활동표 보기</a><button type="button" data-vs="'+x.cd+'">비교에 넣기</button>' : '<span class="muted">이 의원이에요</span>');
      var vb = line.querySelector('[data-vs]'); if (vb) vb.addEventListener('click', function(){ ST.vs = vb.dataset.vs; redraw('[data-act="unvs"]'); });
    });
  });
  root.querySelectorAll('.fr-card[data-k] .fr-dl').forEach(function(d){
    var k = d.closest('.fr-card').dataset.k, met = mets(j).filter(function(x){ return x.k===k; })[0], c2 = ST.vs && ST.vs!==m.cd ? j.by[ST.vs] : null, st = {q:'', sort:'nm'};
    d.addEventListener('toggle', function(){ if (d.open && !d._r){ d._r = 1; dlRender(d.querySelector('.fr-dlbox'), j, met, m, c2, ST.g, st); } });
  });
  var q = root.querySelector('#frCmpQ'), res = root.querySelector('#frCmpRes');
  if (q && res) searchBox(q, res, j, function(x){ return x.cd!==m.cd; }, function(x){ ST.vs = x.cd; redraw('[data-act="unvs"]'); });
  if (typeof bindTips==='function') bindTips(root);
}
function copy(u){
  var ok = function(){ if (typeof dgToast==='function') dgToast('링크를 복사했어요'); };
  var fb = function(){ var t = document.createElement('textarea'); t.value = u; t.setAttribute('readonly',''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try{ document.execCommand('copy'); ok(); }catch(e){ if (typeof dgToast==='function') dgToast('복사하지 못했어요. 주소창의 주소를 써 주세요'); } t.remove(); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(u).then(ok, fb); else fb();
}

/* ---------- 의원 찾기 (이름·초성·지역구·정당·위원회) ---------- */
function findM(j, v, keep){
  v = String(v||'').trim(); if (!v) return [];
  var isCho = /^[ㄱ-ㅎ]+$/.test(v);
  return j.m.filter(function(x){ if (keep && !keep(x)) return false; if (isCho) return x.cho.indexOf(v)===0 || x.cho.indexOf(v)>=0; return x.nm.indexOf(v)>=0 || (x.ds||'').replace(/\s/g,'').indexOf(v.replace(/\s/g,''))>=0 || x.pt.indexOf(v)>=0 || x.cms.some(function(c){ return c.indexOf(v)>=0; }); })
    .sort(function(a, b){ var sa = a.nm.indexOf(v)===0 ? 0 : 1, sb = b.nm.indexOf(v)===0 ? 0 : 1; return sa-sb || a.nm.localeCompare(b.nm, 'ko'); }).slice(0, 30);
}
function resItem(x, asLink){ return '<li>'+UI.row({href:asLink?sheetHref(x.cd):null,btn:!asLink,attrs:!asLink?' data-cd="'+esc(x.cd)+'"':'',variant:'inset',noChev:!asLink,ph:UI.ph(x.ph?'local/'+x.ph:null,x.nm,x.pt),t:esc(x.nm),s:esc(x.pt)+' · '+esc(where(x))})+'</li>'; }
function searchBox(inp, res, j, keep, pick){
  var draw = function(){
    var L = findM(j, inp.value, keep);
    if (!inp.value.trim()){ res.hidden = true; res.innerHTML = ''; return; }
    res.hidden = false;
    res.innerHTML = L.length ? L.map(function(x){ return resItem(x, !pick); }).join('') : '<li class="fr-empty">맞는 의원이 없어요.</li>';
    if (pick) res.querySelectorAll('button[data-cd]').forEach(function(b){ b.addEventListener('click', function(){ pick(j.by[b.dataset.cd]); }); });
  };
  inp.addEventListener('input', draw);
  inp.addEventListener('keydown', function(e){
    if (e.key==='Escape'){ inp.value = ''; draw(); }
    else if (e.key==='ArrowDown'){ var f = res.querySelector('a,button'); if (f){ e.preventDefault(); f.focus(); } }
    else if (e.key==='Enter'){ var f2 = res.querySelector('a,button'); if (f2){ e.preventDefault(); f2.click(); } }
  });
  res.addEventListener('keydown', function(e){
    var items = [].slice.call(res.querySelectorAll('a,button')), i = items.indexOf(document.activeElement);
    if (e.key==='ArrowDown' && i < items.length-1){ e.preventDefault(); items[i+1].focus(); }
    else if (e.key==='ArrowUp'){ e.preventDefault(); if (i > 0) items[i-1].focus(); else inp.focus(); }
    else if (e.key==='Escape'){ inp.focus(); inp.value = ''; draw(); }
  });
}

/* ---------- 화면 ---------- */
function parseQS(){ var h = location.hash||'', i = h.indexOf('?'), o = {}; if (i < 0) return o; h.slice(i+1).split('&').forEach(function(p){ var kv = p.split('='); if (kv[0]) try{ o[kv[0]] = decodeURIComponent(kv[1]||''); }catch(e){ o[kv[0]] = kv[1]; } }); return o; }
function myRepCd(){
  var sg = null; try{ sg = localStorage.getItem('dg_my_sg'); }catch(e){}
  if (!sg || typeof loadLocal!=='function') return Promise.resolve(null);
  return loadLocal().then(function(L){ var r = L.reps && L.reps[sg]; return r && !r.vacant && r.cd ? r.cd : null; }).catch(function(){ return null; });
}
function stars(){ try{ return JSON.parse(localStorage.getItem('dogam.star.v1')||'[]')||[]; }catch(e){ return []; } }
function qcard(x, role){ return UI.row({href:sheetHref(x.cd),cls:'fr-qc',variant:'compact',ph:UI.ph(x.ph?'local/'+x.ph:null,x.nm,x.pt),t:esc(x.nm),s:esc(x.pt)+' · '+esc(where(x)),s2:esc(role)}); }
var LIST_SD = 'all';
function pickPage(j, my){
  var st = stars().filter(function(cd){ return j.by[cd]; }), def = my ? j.by[my] : (st[0] ? j.by[st[0]] : null);
  aboutNote(j);
  nt('frPick', '의원 고르기', {how:['관심 의원(별표)이나 우리 동네를 정해 두면 이 화면에서 그 의원 활동표가 먼저 보여요.'], basis:['이름은 가나다순이에요.'], src:false});
  var h = '<section class="pghd fr-noprint"><h1>의정 활동표</h1><div class="ui-tags fr-tags">'+tg('점수·순위 없음')+ib('frAbout', '의정 활동표')+'</div><p class="lead">'+j.m.length+'명 가운데 어디쯤인지 분포로 봐요</p></section>';
  h += '<div class="fr-tool fr-noprint" style="margin-top:14px"><div class="fr-search"><input id="frQ" type="search" placeholder="의원 이름·지역구·정당·위원회 (초성도 돼요)" aria-label="의원 찾기" autocomplete="off" aria-controls="frRes"><ul class="fr-res rowset" data-density="inset" id="frRes" hidden></ul></div></div>';
  if (my || st.length){
    h += '<div class="fr-quick fr-noprint">';
    if (my && j.by[my]) h += qcard(j.by[my], '우리 지역구 의원');
    st.filter(function(cd){ return cd!==my; }).slice(0, 8).forEach(function(cd){ h += qcard(j.by[cd], '관심 의원'); });
    h += '</div>';
  }
  if (def){
    h += '<hr class="fr-divider fr-noprint"><p class="fr-lab fr-noprint">'+(my ? '우리 지역구 의원이라 먼저 보여 드려요' : '관심 의원이라 먼저 보여 드려요')+'</p><div id="frDef"></div>';
  } else {
    var SD = ['all'].concat((typeof RP_SIDO!=='undefined' ? RP_SIDO : ['서울','경기','인천','부산','대구','광주','대전','울산','세종','강원','충북','충남','전북','전남','경북','경남','제주']), ['비례']);
    h += '<section class="fr-sec fr-noprint"><h2>시·도에서 고르기'+ib('frPick', '의원 고르기')+'</h2>'+tagRow(['가나다순']);
    h += '<div class="fr-seg" role="group" aria-label="시·도">'+SD.map(function(s){ return '<button type="button" data-sd="'+s+'" aria-pressed="'+(s===LIST_SD)+'">'+(s==='all'?'전체':s==='비례'?'비례대표':s)+'</button>'; }).join('')+'</div><div class="fr-list" id="frList"></div></section>';
  }
  return {h:h, def:def};
}
function drawList(j){
  var el = document.getElementById('frList'); if (!el) return;
  var L = j.m.filter(function(x){ return LIST_SD==='all' ? true : LIST_SD==='비례' ? !x.sd : x.sd===LIST_SD; });
  el.innerHTML = L.map(function(x){ return qcard(x, x.sd ? x.sd : '비례대표'); }).join('');
}
FX.page.report = function(arg){
  APP.innerHTML = '<div class="skel" style="padding:30px 0">의정 활동표를 불러오는 중이에요…</div>';
  var qs = parseQS();
  Promise.all([load(), arg ? Promise.resolve(null) : myRepCd()]).then(function(a){
    if (!stillOn(/^#\/성적표/)) return;
    var j = a[0];
    document.documentElement.classList.add('fr-on');
    if (arg){
      var m = j.by[arg] || j.m.filter(function(x){ return x.nm===arg; })[0];
      if (!m){ APP.innerHTML = '<section class="pghd"><h1>의정 활동표</h1><p class="lead">'+esc(arg)+'에 맞는 의원을 찾지 못했어요.</p></section><p><a class="fr-btn rc" data-r="link" href="#/성적표">의원 고르기</a></p>'; return; }
      ST.vs = qs.vs && j.by[qs.vs] && qs.vs!==m.cd ? qs.vs : null;
      ST.g = validG(j, m, qs.g || 'all');
      document.title = m.nm+' 의원 의정 활동표 · 정치인 도감';
      APP.innerHTML = '<section class="pg" data-pg="rep"><div class="pg-list" id="frRoot"></div><div class="pg-detail" data-empty="1"></div></section>';
      var root = document.getElementById('frRoot'); root.innerHTML = sheetHTML(j, m, false); bindSheet(root, j, m, false);
      return;
    }
    document.title = '의정 활동표 · 정치인 도감';
    var P = pickPage(j, a[1]);
    APP.innerHTML = '<section class="pg" data-pg="rep"><div class="pg-list">'+P.h+'</div><div class="pg-detail" data-empty="1"></div></section>';
    var q = document.getElementById('frQ'), res = document.getElementById('frRes');
    if (q && res) searchBox(q, res, j, null, null);
    if (P.def){ ST.vs = null; ST.g = 'all'; var box = document.getElementById('frDef'); box.innerHTML = sheetHTML(j, P.def, true); bindSheet(box, j, P.def, true); }
    else {
      drawList(j);
      APP.querySelectorAll('[data-sd]').forEach(function(b){ b.addEventListener('click', function(){ LIST_SD = b.dataset.sd; APP.querySelectorAll('[data-sd]').forEach(function(x){ x.setAttribute('aria-pressed', String(x===b)); }); drawList(j); }); });
    }
  }).catch(function(e){ if (!stillOn(/^#\/성적표/)) return; APP.innerHTML = '<div class="skel">의정 활동표 자료를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</div>'; try{ console.error('fx_report', e); }catch(x){} });
};
window.addEventListener('hashchange', function(){ if (!stillOn(/^#\/성적표/)) document.documentElement.classList.remove('fr-on'); });
window.addEventListener('afterprint', function(){ if (!stillOn(/^#\/성적표/)) document.documentElement.classList.remove('fr-on'); });

/* 인쇄: "자료와 기준" 접기를 펼쳐 찍고(중립 문구·출처가 빠지지 않게) 끝나면 되돌린다 */
var SRC_OPEN = null;
function srcOpen(){ if (!stillOn(/^#\/성적표/)) return; var d = document.getElementById('pgSrc'); if (!d) return; if (SRC_OPEN===null) SRC_OPEN = d.open; d.open = true; }
function srcRestore(){ var d = document.getElementById('pgSrc'); if (d && SRC_OPEN!==null) d.open = SRC_OPEN; SRC_OPEN = null; }
window.addEventListener('beforeprint', srcOpen);
window.addEventListener('afterprint', srcRestore);

/* ---------- 동네 한 장 칸: 분포 3개 + 자세히 ---------- */
FX.slot.report = function(el, d){
  var cd = d && d.mcd; if (!cd){ el.remove(); return; }
  load().then(function(j){
    var m = j.by[cd]; if (!el.isConnected) return; if (!m){ el.remove(); return; }
    var M = mets(j).filter(function(x){ return x.k==='part' || x.k==='pn' || x.k==='sp'; }), pn = m.pt==='무소속' ? '무소속' : m.pt;
    nt('frSlot', '국회의원 속 위치', {
      how:['점 하나가 의원 한 명, 파란 선이 '+esc(m.nm)+' 의원, 검은 선이 전체 중앙값, 점선이 '+esc(pn)+' 중앙값이에요.', '그림 아래 줄은 이 의원보다 값이 큰·같은·작은 의원 수예요.'],
      basis:M.map(function(x){ return '<b>'+esc(x.t)+'</b>: '+x.note(m).basis.join(' '); }),
      caution:['출석률이 아니라 표를 던진 비율이에요.', '점수나 순위는 매기지 않아요.'], src:false});
    var h = '<div class="fr-slot"><h4>국회의원 '+j.pool.length+'명 속 위치를 분포로 보면'+ib('frSlot', '국회의원 속 위치')+'</h4>';
    h += '<div class="fr-leg"><span><i class="fr-ldot"></i>의원 한 명</span><span><em class="me"></em>'+esc(m.nm)+'</span><span><em class="a"></em>전체 중앙값</span><span><em class="p"></em>'+esc(pn)+' 중앙값</span></div>';
    M.forEach(function(met){
      var v = met.get(m);
      h += '<div class="fr-row"><div class="fr-rt"><span>'+esc(met.t)+(met.tag ? ' '+met.tag.map(tg).join(' ') : '')+'</span><b class="tn">'+(v!=null ? met.fmt(v) : '자료 없음')+'</b></div>';
      h += v!=null ? strip(j, met, m, null, 'all', true) : '<p class="fr-vm">'+esc(met.na(m))+'</p>';
      if (v!=null) h += posText(j, met, m, function(){ return true; }, '국회의원 전체');
      h += '</div>';
    });
    h += '<a class="fr-more" href="'+sheetHref(m.cd)+'">의정 활동표 자세히</a></div>';
    el.innerHTML = h;
    if (typeof bindTips==='function') bindTips(el);
  }).catch(function(){ el.remove(); });
};
})();
