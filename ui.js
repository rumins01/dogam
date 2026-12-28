/* 정치인 도감 공통 UI (2026-12-05 사용성 개편)
   리스트 행 · 큰 숫자 카드 · 바텀시트 · 세그먼트 · 필터 칩 · 빈 상태 · 고정 하단 버튼 · 아코디언 · 토스트
   그리고 모바일(탭바 모드) 머리말의 뒤로 + 화면 제목, 허브 아래 "더 살펴보기" 목차.
   CSS는 index.html 캐시와 무관하게 이 파일이 <style id="uicss">로 넣는다. */
(function(){
var CSS = [
/* 글자 5단계 34/24·22/17/15/13 */
'.ui-h1{font-size:22px;font-weight:800;letter-spacing:-.03em;line-height:1.35;margin:18px 0 12px}',
'.ui-q{font-size:24px;font-weight:800;letter-spacing:-.035em;line-height:1.35;margin:18px 0 6px}',
'.ui-h2{font-size:17px;font-weight:700;letter-spacing:-.02em;margin:26px 0 4px;display:flex;align-items:baseline;justify-content:space-between;gap:8px}',
'.ui-h2 small{font-size:13px;font-weight:500;color:var(--ink3)}',
'.ui-sub{font-size:15px;color:var(--ink2);margin:0 0 10px;line-height:1.5}',
'.ui-fine{font-size:13px;color:var(--ink2);line-height:1.5;margin:6px 0}',
/* 공통 검색 결과 */
`.finder-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.finder-list{overscroll-behavior:contain;overflow-wrap:anywhere;text-align:start;color:var(--ink)}
.finder-list[hidden]{display:none!important}
.finder-list .finder-label{padding:10px 14px 6px;background:var(--bg2);color:var(--ink2);font-size:12px;line-height:18px;font-weight:650}
.finder-list .finder-note{margin:0;padding:14px;color:var(--ink2);font-size:14px;line-height:1.6}
html[data-ui] :is(#sg,#iaSearchHits,#webSearchResults).finder-list a{display:flex;align-items:center;flex-wrap:nowrap;gap:11px;min-height:46px;padding:9px 14px;text-decoration:none;font-size:15px;line-height:1.4;color:var(--ink);border-bottom:none;word-break:keep-all;text-align:start}
.finder-list a+a{border-top:1px solid var(--rule2)}
.finder-list a>span{min-width:0}
.finder-list strong{display:block;font-size:inherit;font-weight:620;color:inherit}
.finder-list small{display:block;margin-top:3px;font-size:13px;line-height:1.5;color:var(--ink2)}
.finder-list img{flex:none;object-fit:cover;object-position:50% 18%;border-radius:6px;background:var(--bg2)}
.finder-list a:hover{background:var(--bg2)}
.finder-list a[aria-selected=true]{outline:2px solid var(--accent);outline-offset:-2px;background:var(--accent-soft)}
.finder-sheet .finder-field{position:sticky;top:0;background:var(--bg);padding:2px 2px 8px;z-index:1}
.finder-sheet #iaSearchInput{min-height:48px;font-size:16px}
.finder-sheet #iaSearchHits{margin-top:0;scroll-margin-top:58px}
.finder-sheet .ui-sbd{scroll-padding-block-start:58px}
@media(max-width:720px){.ui-sheet.finder-sheet{height:min(78dvh,var(--finder-height,78dvh));bottom:var(--finder-bottom,0px)}}`,
/* F-1 리스트 행 */
'.ui-list{margin:6px 0 0}.ui-list:not(.rowset){border-top:1px solid var(--rule2)}',
'.ui-row{display:flex;align-items:center;gap:12px;min-height:72px;padding:10px 4px;border-bottom:1px solid var(--rule2);color:var(--ink);text-decoration:none;background:none;width:100%;text-align:left;font:inherit;cursor:pointer;border-left:0;border-right:0;border-top:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent;transition:background .1s}',
'.ui-row:not(.rc).sm{min-height:56px}',
'.ui-row:not(.rc):hover{background:var(--bg2)}',
'.ui-row:not(.rc):active{background:var(--rule2)}',
'.ui-row:not(.rc):focus-visible{outline:2px solid var(--accent);outline-offset:-2px}',
'.ui-row.static{cursor:default}.ui-row.static:hover,.ui-row.static:active{background:none}',
'.ui-ph{flex:none;width:48px;height:48px;border-radius:8px;overflow:hidden;background:var(--bg2);display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--ink2);font-size:18px;position:relative}',
'.ui-ph img{width:100%;height:100%;object-fit:cover;object-position:50% 18%;display:block}',
'.ui-ph.big{width:72px;height:72px;font-size:26px}',
'.ui-ph i.ui-pbar{position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--pc,transparent)}',
'.ui-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}',
'.ui-t{font-size:17px;font-weight:600;letter-spacing:-.02em;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'.ui-s{font-size:15px;color:var(--ink2);line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'.ui-s .psq,.ui-psq{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px;vertical-align:1px;background:var(--pc,var(--ink3))}',
'.ui-v{flex:none;font-size:15px;color:var(--ink2);font-variant-numeric:tabular-nums;text-align:right;max-width:40%}',
'.ui-chev{flex:none;width:20px;height:20px;color:var(--ink3)}',
'.ui-num{flex:none;width:22px;font-size:15px;font-weight:700;color:var(--ink3);text-align:center;font-variant-numeric:tabular-nums}',
/* F-2 큰 숫자 카드 */
'.ui-big{border:1px solid var(--rule);border-radius:8px;padding:18px 20px;margin:12px 0;background:var(--panel);position:relative}',
'.ui-big .ui-bl{font-size:15px;color:var(--ink2)}',
'.ui-big .ui-bn{font-size:34px;font-weight:800;letter-spacing:-.03em;line-height:1.2;margin:2px 0 4px;font-variant-numeric:tabular-nums}',
'.ui-big .ui-bn.ac{color:var(--accent)}',
'.ui-big .ui-bn.none{font-size:17px;color:var(--ink3);font-weight:600}',
'.ui-big .ui-bc{font-size:13px;color:var(--ink2)}',
'.ui-band{position:relative;height:8px;border-radius:4px;background:var(--rule2);margin:10px 0 6px}',
'.ui-band b{position:absolute;top:50%;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:var(--ink)}',
'.ui-band u{position:absolute;top:-3px;bottom:-3px;width:2px;margin-left:-1px;background:var(--ink3)}',
'.ui-info{position:absolute;right:6px;top:6px;width:44px;height:44px;border:0;background:none;color:var(--ink3);cursor:pointer;display:flex;align-items:center;justify-content:center;border-radius:8px}',
'.ui-info:hover{color:var(--ink)}',
'.ui-info.inl{position:static;display:inline-flex;vertical-align:middle;width:36px;height:36px;margin:-8px -6px -8px 0;flex:none}',
'@media (pointer:coarse){.ui-info.inl{width:44px;height:44px;margin:-12px -10px -12px -4px}}',
'.ui-tag{display:inline-flex;align-items:center;font-size:13px;line-height:1.3;color:var(--ink2);border:1px solid var(--rule);border-radius:4px;padding:1px 6px;white-space:nowrap;font-weight:500;font-style:normal}',
'.ui-tags{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}',
'.ui-note h3{font-size:13px;font-weight:700;color:var(--ink2);margin:14px 0 4px}.ui-note h3:first-child{margin-top:2px}',
'.ui-note ul{margin:0;padding:0 0 0 18px}.ui-note li{font-size:15px;line-height:1.55;margin:2px 0}',
'.ui-note-src{display:inline-flex;align-items:center;min-height:40px;margin-top:10px;font-size:14px;font-weight:600;color:var(--accent);background:none;border:0;padding:0;cursor:pointer;font-family:inherit}',
'.vz-tt{display:inline-flex;align-items:center;gap:2px;min-width:0}',
'.vz-leg{display:flex;flex-wrap:wrap;gap:4px 14px;margin:0 0 6px;font-size:13px;color:var(--ink2)}.vz-leg span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}',
'.vz-leg i{display:inline-block;flex:none;width:10px;height:10px}.vz-leg i.lg-dia{width:9px;height:9px;background:var(--vz-me);transform:rotate(45deg)}.vz-leg i.lg-bar{width:2px;height:13px;background:var(--ink)}.vz-leg i.lg-dot{border-radius:50%;background:var(--vz-hi)}.vz-leg i.lg-box{border-radius:2px;background:var(--vz-hi)}.vz-leg i.lg-all{border-radius:2px;background:var(--vz-all)}.vz-leg i.lg-me{border-radius:2px;background:var(--vz-me)}.vz-leg i.lg-line{width:12px;height:2px;background:var(--ink)}',
'.vz-meta{font-size:13px;color:var(--ink2);margin:6px 0 0;line-height:1.45;font-variant-numeric:tabular-nums}',
'.vz-foot{display:none}@media print{.vz-foot{display:block;font-size:11px;color:var(--ink2);margin:4px 0 0}}',
'@media print{details#pgSrc>.ui-accb{display:block}}',
'details#pgSrc{scroll-margin-top:84px}html[data-ui="web"] details#pgSrc{scroll-margin-top:150px}',
'.ui-3{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid var(--rule);border-radius:8px;margin:12px 0;background:var(--panel)}',
'.ui-3>div{padding:12px 10px;min-height:56px;border-left:1px solid var(--rule2)}.ui-3>div:first-child{border-left:0}',
'.ui-3 em{display:block;font-style:normal;font-size:13px;color:var(--ink2)}',
'.ui-3 b{display:block;font-size:22px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums;margin-top:2px}',
'.ui-3 b.none{font-size:15px;color:var(--ink3);font-weight:600}',
/* F-3 바텀시트 */
'.ui-dim{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:120;opacity:0;transition:opacity .2s}',
'.ui-dim.on{opacity:1}',
'.ui-sheet{position:fixed;left:0;right:0;bottom:0;z-index:121;max-height:85vh;max-height:85dvh;display:flex;flex-direction:column;background:var(--bg);border-top:1px solid var(--rule);border-radius:12px 12px 0 0;transform:translateY(100%);transition:transform .2s ease;margin:0 auto;max-width:640px;outline:none}',
'.ui-sheet.on{transform:none}',
'.ui-sheet .ui-grip{width:36px;height:4px;border-radius:2px;background:var(--rule);margin:8px auto 0;flex:none}',
'.ui-sheet .ui-shd{display:flex;align-items:center;justify-content:space-between;min-height:56px;padding:0 8px 0 20px;flex:none}',
'.ui-sheet .ui-shd h2{font-size:20px;font-weight:800;letter-spacing:-.03em;margin:0;outline:none}',
'.ui-x{width:44px;height:44px;border:0;background:none;color:var(--ink2);cursor:pointer;border-radius:8px;display:flex;align-items:center;justify-content:center}',
'.ui-sheet .ui-sbd{overflow:auto;padding:0 20px 16px;flex:1;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}',
'.ui-sheet .ui-sft{flex:none;display:flex;gap:8px;padding:12px 20px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--rule2)}',
'.ui-opt{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:48px;padding:6px 4px;border:0;border-bottom:1px solid var(--rule2);background:none;font:inherit;font-size:16px;color:var(--ink);cursor:pointer;text-align:left}',
'.ui-opt span.c{font-size:15px;color:var(--ink3);font-variant-numeric:tabular-nums}',
'.ui-opt[aria-checked="true"]{color:var(--accent);font-weight:700}',
'.ui-opt[aria-checked="true"]::after{content:"";width:8px;height:8px;border-radius:50%;background:var(--accent);flex:none}',
'.ui-optgrp{font-size:13px;color:var(--ink3);margin:14px 0 2px}',
'.ui-sw{display:flex;align-items:center;justify-content:space-between;min-height:48px;border-bottom:1px solid var(--rule2);font-size:16px;cursor:pointer}',
'.ui-sw input{width:20px;height:20px;accent-color:var(--accent)}',
'@media (min-width:721px){.ui-sheet{bottom:auto;top:50%;left:50%;right:auto;width:520px;transform:translate(-50%,-46%);opacity:0;border-radius:12px;border:1px solid var(--rule);transition:transform .2s ease,opacity .2s}.ui-sheet.on{transform:translate(-50%,-50%);opacity:1}.ui-sheet .ui-grip{display:none}}',
'@media (prefers-reduced-motion:reduce){.ui-sheet,.ui-dim{transition:none}}',
/* 버튼 */
'.ui-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:52px;padding:0 18px;border-radius:8px;font:inherit;font-size:17px;font-weight:600;letter-spacing:-.02em;cursor:pointer;text-decoration:none;border:1px solid var(--rule);background:var(--panel);color:var(--ink);box-sizing:border-box}',
'.ui-btn.pri{background:var(--accent);border-color:var(--accent);color:#fff}',
'.ui-btn.pri:hover{filter:brightness(.94)}',
'.ui-btn[aria-disabled="true"],.ui-btn:disabled{background:var(--rule2);border-color:var(--rule2);color:var(--ink2);cursor:not-allowed}',
'.ui-btn.full{width:100%}',
'.ui-btn.sm{min-height:44px;font-size:15px;padding:0 14px}',
'.ui-tbtn{border:0;background:none;color:var(--accent);font:inherit;font-size:15px;font-weight:600;cursor:pointer;padding:10px 4px;min-height:44px;text-decoration:none;display:inline-flex;align-items:center}',
/* F-4 세그먼트 */
'.ui-seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;border:1px solid var(--rule);border-radius:8px;overflow:hidden;margin:10px 0}',
'.ui-seg button,.ui-seg a{min-height:40px;border:0;background:var(--panel);color:var(--ink2);font:inherit;font-size:15px;font-weight:600;cursor:pointer;border-left:1px solid var(--rule);display:flex;align-items:center;justify-content:center;text-decoration:none}',
'.ui-seg>:first-child{border-left:0}',
'.ui-seg [aria-selected="true"]{background:var(--ink);color:var(--bg)}',
/* F-5 필터 칩 */
'.ui-fchips{display:flex;gap:8px;margin:10px 0 6px;flex-wrap:wrap}',
'.ui-fchip{display:inline-flex;align-items:center;gap:4px;min-height:36px;padding:0 10px 0 12px;border:1px solid var(--rule);border-radius:8px;background:var(--panel);color:var(--ink);font:inherit;font-size:15px;cursor:pointer;max-width:100%;white-space:nowrap}',
'.ui-fchip svg{width:16px;height:16px;color:var(--ink3);flex:none}',
'.ui-fchip.on{border-color:var(--accent);color:var(--accent);font-weight:600}',
'.ui-fchip.on svg{color:var(--accent)}',
'.ui-cnt{font-size:13px;color:var(--ink2);margin:8px 0 0}',
/* F-7 빈 상태 */
'.ui-empty{padding:48px 0;text-align:left}.ui-empty b{display:block;font-size:17px}.ui-empty p{font-size:15px;color:var(--ink2);margin:4px 0 8px}',
/* F-9 고정 하단 버튼 */
'.ui-cta{position:fixed;left:0;right:0;bottom:var(--tabbarH,0px);z-index:45;background:var(--bg);border-top:1px solid var(--rule2);padding:6px 20px;display:flex;gap:8px}',
'.ui-cta .ui-btn{flex:1}.ui-cta .ui-btn.sq{flex:none;width:52px;padding:0}',
'.ui-cta-pad{height:72px}',
'@media (min-width:721px) and (pointer:fine){.ui-cta{position:static;border:0;padding:6px 0;background:none;max-width:520px}.ui-cta-pad{display:none}}',
/* F-10 아코디언 */
'details.ui-acc{border-bottom:1px solid var(--rule2)}',
'details.ui-acc>summary{list-style:none;display:flex;align-items:center;gap:10px;min-height:64px;padding:8px 4px;cursor:pointer}',
'details.ui-acc>summary::-webkit-details-marker{display:none}',
'details.ui-acc>summary .ui-tx{flex:1}',
'details.ui-acc>summary .ui-chev{transform:rotate(90deg);transition:transform .15s}',
'details.ui-acc[open]>summary .ui-chev{transform:rotate(-90deg)}',
'details.ui-acc>.ui-accb{padding:4px 0 18px}',
'.ui-list+details.ui-acc,.ui-accs{border-top:1px solid var(--rule2)}',
/* 한 줄 안내 */
'.ui-hint{display:flex;align-items:center;gap:8px;min-height:48px;border-bottom:1px solid var(--rule2)}',
'.ui-hint a{flex:1;color:var(--accent);font-weight:600;font-size:15px;text-decoration:none;display:flex;align-items:center;justify-content:space-between;min-height:44px}',
/* 모바일 머리말: 뒤로 + 제목 */
'#uiBack{display:none}',
'html[data-ui="app"] body.ui-sub-on header.top .brand{display:none}',
'html[data-ui="app"] body.ui-sub-on #uiBack{display:flex}',
'html[data-ui="app"] #uiBack{align-items:center;gap:2px;flex:1;min-width:0;border:0;background:none;font:inherit;color:var(--ink);cursor:pointer;padding:0;margin-left:-10px;min-height:44px;text-align:left}',
'html[data-ui="app"] #uiBack svg{flex:none;width:44px;height:44px;padding:12px;box-sizing:border-box}',
'html[data-ui="app"] #uiBack span{font-size:17px;font-weight:700;letter-spacing:-.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'html[data-ui="app"] nav.tabs .subnav{display:none!important}',
'html[data-ui="app"] #app .crumb{display:none}',
"/* 사람 요약 카드 (동네 한 장) */",
".ui-pcards{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin:14px 0}",".ui-pcards>*{min-width:0}",
"@media (min-width:900px){.ui-pcards{grid-template-columns:repeat(3,1fr)}}",
".ui-pcard{display:flex;flex-direction:column;gap:6px;border:1px solid var(--rule);border-radius:8px;padding:14px 14px 14px 16px;background:var(--panel);color:var(--ink);text-decoration:none;font:inherit;text-align:left;cursor:pointer;width:100%;box-sizing:border-box}",
".ui-pcard:hover{border-color:var(--ink3)}",
".ui-pcard:focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
".ui-pch{display:flex;align-items:center;gap:12px}",
".ui-pcl{font-size:15px;color:var(--ink);line-height:1.45;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}",
".ui-pcl em{font-style:normal;color:var(--ink2);font-size:13px;margin-right:6px}",
".ui-choices{display:grid;gap:10px;margin:14px 0 6px}",".ui-row:not(.rc).choice{border:1px solid var(--rule);border-radius:8px;min-height:80px;padding:12px 16px;background:var(--panel)}",".ui-row:not(.rc).choice:hover{border-color:var(--ink3)}",".ui-phd{display:flex;gap:16px;align-items:center;margin-top:16px}",".ui-phd .ui-tx{gap:4px}",".ui-prof .prole{font-size:13px;color:var(--ink2)}",".ui-prof h2{font-size:20px;margin:2px 0 6px}","/* 의원 요약 한 장 */",
"#memSum{position:fixed;left:0;right:0;top:0;bottom:var(--tabbarH,0px);z-index:55;background:var(--bg);overflow:auto;overscroll-behavior:contain}",
"#memSum .ms-in{max-width:640px;margin:0 auto;padding:0 20px 8px;min-height:100%;box-sizing:border-box;background:var(--bg);display:flex;flex-direction:column}",
"#memSum .ms-top{position:sticky;top:0;z-index:2;background:var(--bg);display:flex;align-items:center;gap:2px;min-height:56px;margin:0 -10px;border-bottom:1px solid var(--rule2)}",
"#memSum .ms-top b{font-size:17px;letter-spacing:-.02em}",
"#memSum .ms-bd{flex:1}",
"#memSum .ms-cta{position:sticky;bottom:0;background:var(--bg);display:flex;gap:8px;padding:8px 0 calc(8px + env(safe-area-inset-bottom,0px));margin-top:16px;border-top:1px solid var(--rule2)}",
"#memSum .ms-cta .ui-btn.pri{flex:1}#memSum .ms-cta .ui-btn.sq{width:52px;padding:0;flex:none}#memSum .ms-cta .ui-btn.on{color:var(--accent);border-color:var(--accent)}",
"body.memsum-on{overflow:hidden}",
"@media (min-width:721px) and (pointer:fine){#memSum{background:rgba(0,0,0,.4);bottom:0}#memSum .ms-in{margin:40px auto;min-height:0;border-radius:12px;border:1px solid var(--rule);max-width:560px}}",
"section.mxhero{padding-top:4px!important;padding-bottom:0!important;margin-bottom:0!important}","section.mxhero .ui-h1{font-size:22px}","@media (min-width:721px){#app .ui-list,#app .ui-seg,#app .ui-hint,#app>.searchbox,#mcards .searchbox,#app>.searchbox+section .ui-big,#app .ui-accs,#app .ui-person,#app .ui-cnt,#app .ui-fchips,#app #homeMine,#app .ui-more,#app>.ui-h2{max-width:760px}#app .ui-pcards{max-width:1100px}}",":root[data-theme=\"dark\"] .ui-btn.pri{color:#0E0F12}","@media (prefers-color-scheme:dark){:root:not([data-theme=\"light\"]) .ui-btn.pri{color:#0E0F12}}",".rpgrid.ui-g3{grid-template-columns:repeat(3,1fr)!important;gap:10px}",
".rpgrid.ui-g3 .rpb{min-height:56px;padding:8px;justify-content:center;align-items:center;text-align:center}",
".ui-row .ui-t small{font-size:13px}",
"/* ---- 그림 공통 (viz.js) ---- */",
":root{--vz-all:color-mix(in srgb,var(--accent) 48%,var(--panel));--vz-hi:var(--accent);--vz-me:#D97706;--vz-track:var(--rule2);--vz-h-hist:72px;--vz-h-cells:56px}",
"@media (prefers-color-scheme: dark){:root:not([data-theme=\"light\"]){--vz-me:#F5A524;--vz-all:color-mix(in srgb,var(--accent) 68%,var(--panel))}}:root[data-theme=\"dark\"]{--vz-me:#F5A524;--vz-all:color-mix(in srgb,var(--accent) 68%,var(--panel))}",
".vz-svg{display:block;width:100%;height:var(--vzh,72px);overflow:visible}",
".vz-fig{display:block;min-width:0}",
".vz-sparkw,.vz-ticksw,.vz-bandw,.vz-marksw{display:inline-block;vertical-align:middle;width:var(--vzw);height:var(--vzh)}",
".vz-sparkw .vz-svg,.vz-ticksw .vz-svg,.vz-bandw .vz-svg,.vz-marksw .vz-svg{width:var(--vzw);height:var(--vzh)}",
".vz-all{fill:var(--vz-all)}.vz-all.dim{fill:color-mix(in srgb,var(--accent) 20%,var(--panel))}",
".vz-sub{fill:var(--vz-hi)}",
".vz-me{fill:var(--vz-me)}.vz-pri{fill:var(--vz-hi)}",
".vz-gap{fill:var(--rule)}",
".vz-base{stroke:var(--rule);stroke-width:1}",
".vz-med,.vz-medt{stroke:var(--ink);stroke-width:2;vector-effect:non-scaling-stroke}",
".vz-medt{stroke-width:2}",
".vz-dia{fill:var(--vz-me);stroke:var(--bg);stroke-width:1}",
".vz-line{fill:none;stroke:var(--vz-hi);stroke-width:1.6;vector-effect:non-scaling-stroke}",
".vz-dot{fill:var(--vz-me)}",
".vz-track{fill:var(--vz-track)}.vz-medb{fill:var(--ink2)}",
".vz-m-same{fill:var(--vz-hi)}.vz-m-diff{fill:none;stroke:var(--ink2);stroke-width:1.2}.vz-m-none{fill:var(--rule)}.vz-m-cat{fill:var(--ink2)}",
".vz-ax{position:relative;display:flex;justify-content:space-between;font-size:12px;color:var(--ink2);margin-top:3px;min-height:16px;font-variant-numeric:tabular-nums}",
".vz-medl{position:absolute;top:0;transform:translateX(-50%);white-space:nowrap;color:var(--ink);font-weight:600;background:var(--panel);padding:0 3px}",
".vz-na{font-size:13px;color:var(--ink2);margin:6px 0}.vz-na.sm{font-size:12px;margin:0}",
".vz-barsh{display:grid;gap:6px}",
".vz-bh{display:grid;grid-template-columns:minmax(72px,auto) 1fr auto;align-items:center;gap:8px;font-size:13px}",
".vz-bhk{color:var(--ink2);white-space:nowrap}",
".vz-bht{display:block;height:10px;background:var(--vz-track);border-radius:3px;overflow:hidden}.vz-bht i{display:block;height:100%;background:var(--vz-hi);border-radius:0 3px 3px 0}",
".vz-bhv{font-variant-numeric:tabular-nums;font-size:13px}",
".vz-stk{display:flex;border-radius:3px;overflow:hidden;background:var(--vz-track)}.vz-stk i{display:block;height:100%}",
".vz-srest{background:color-mix(in srgb,var(--ink3) 45%,var(--panel))}",".vz-stk i+i{box-shadow:inset 2px 0 0 var(--panel)}",".mmix .vy,.mleg .vy{background:color-mix(in srgb,var(--ink) 80%,var(--bg))}.mmix .vn,.mleg .vn{background:color-mix(in srgb,var(--ink) 45%,var(--bg))}.mmix .va,.mleg .va{background:color-mix(in srgb,var(--ink) 22%,var(--bg))}.marow em.pos,.marow em.neg{color:var(--ink2)}","@media (hover:hover){.mxb.yes:hover,.mxb.no:hover{border-color:var(--accent)!important;color:var(--accent)!important}}","@media (hover:none){.mxb.yes:hover,.mxb.no:hover{border-color:var(--rule)!important;color:var(--ink)!important}}",
".vz-stkleg{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:3px 12px;margin-top:8px;font-size:13px;color:var(--ink2)}",
".vz-stkleg span{display:flex;align-items:center;gap:5px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
".vz-stkleg i{flex:none;width:10px;height:10px;border-radius:2px}.vz-stkleg b{color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}.vz-stkleg em{font-style:normal}",
".vz-tiles{display:grid;gap:8px}",
".vz-tile{min-height:48px;border:1px solid var(--rule);border-radius:8px;background:var(--panel);color:var(--ink);font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px 2px}",
".vz-tile b{font-size:15px;font-weight:700}.vz-tile span{font-size:11px;color:var(--ink2)}",
".vz-tile:hover{border-color:var(--ink3)}.vz-tile.on{border-color:var(--vz-hi);color:var(--vz-hi);background:color-mix(in srgb,var(--vz-hi) 12%,var(--panel))}",
".vz-tile:focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
".vz-card{margin:12px 0 0;border:1px solid var(--rule);border-radius:8px;padding:14px 16px 10px;background:var(--panel);min-width:0}",
".vz-cap{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:8px}",
".vz-title{font-size:15px;font-weight:700;color:var(--ink);text-decoration:none;letter-spacing:-.02em}",
"a.vz-title::after{content:\"\";display:inline-block;width:6px;height:6px;border-right:1.6px solid var(--ink3);border-top:1.6px solid var(--ink3);transform:rotate(45deg);margin-left:6px;vertical-align:2px}",
".vz-bignum{font-size:20px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap}",
".vz-note{font-size:13px;color:var(--ink2);margin:6px 0 0;line-height:1.45}",
"details.vz-tbl{margin-top:4px}details.vz-tbl>summary{font-size:13px;color:var(--ink2);cursor:pointer;min-height:32px;display:flex;align-items:center;list-style:none}",
"details.vz-tbl>summary::-webkit-details-marker{display:none}",
"details.vz-tbl table{width:100%;border-collapse:collapse;font-size:13px;margin-top:4px}",
"details.vz-tbl caption{text-align:left;color:var(--ink2);font-size:12px;padding-bottom:4px}",
"details.vz-tbl th,details.vz-tbl td{text-align:left;padding:4px 6px;border-bottom:1px solid var(--rule2);font-weight:400;font-variant-numeric:tabular-nums}",
"details.vz-tbl td{text-align:right}",
".ui-row .vz-bandw,.ui-row .vz-marksw,.ui-row .vz-sparkw{margin-left:6px}",
".ui-row .ui-rv{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:13px;color:var(--ink2);font-variant-numeric:tabular-nums}",
"/* 칸 계약 (공통 기본: 세로 흐름) */",
"section.pg{display:block}",
"section.pg>.pg-detail[data-empty=\"1\"]{display:none}",".pg-c{display:contents}",
".vz-units{display:grid;grid-template-columns:repeat(auto-fit,minmax(56px,1fr));gap:4px;list-style:none;margin:0;padding:0}",
".vz-units li{border:1px solid var(--rule);border-radius:6px;padding:6px 4px;text-align:center;min-height:44px;display:flex;flex-direction:column;justify-content:center;gap:2px}",
".vz-units b{font-size:15px;color:var(--accent)}",
".vz-units span{font-size:11.5px;color:var(--ink2);line-height:1.2}",
".mx-same{color:var(--accent);font-weight:700}",
".mxtop{margin:12px 0 4px}",
"section.pg>.pg-viz{margin-top:4px}",
"section.pg>.pg-viz .vz-card{margin-top:12px}",
".ui-3s{display:block;font-size:12.5px;color:var(--ink2);margin-top:2px;font-variant-numeric:tabular-nums}",
".ui-3 em .ui-info.inl{vertical-align:-6px}",
".ui-3 .ui-tags{margin-top:4px}",
"section.pg[data-pg=\"person\"] .ps-sub{margin:10px 0 0}",
"section.pg[data-pg=\"person\"] .ps-act{display:flex;gap:8px}",
"section.pg[data-pg=\"person\"] .ps-act .ui-btn.pri{flex:1}",
"section.pg[data-pg=\"person\"] .ps-act .ui-btn.sq{width:52px;padding:0;flex:none}",
"section.pg[data-pg=\"person\"] .ps-act .ui-btn.on{color:var(--accent);border-color:var(--accent)}",
"#memSum .ps-act{position:sticky;bottom:0;z-index:2;background:var(--bg);padding:8px 0 calc(8px + env(safe-area-inset-bottom,0px));margin-top:16px;border-top:1px solid var(--rule2)}",
"#memSum section.pg[data-pg=\"person\"] .pg-src{margin-top:8px}",
"section.pg[data-pg=\"person\"] .pg-list .ui-list{margin-top:8px}",
".ps-chips{display:flex;gap:8px;margin:14px 0 2px;overflow-x:auto;scrollbar-width:none;padding:2px 2px 4px;scroll-padding-inline:2px}.ps-chips::-webkit-scrollbar{display:none}",
".ps-chip{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border:1px solid var(--rule);border-radius:999px;background:var(--panel);color:var(--ink);font:inherit;font-size:15px;text-decoration:none;white-space:nowrap;cursor:pointer;transition:border-color .12s,background-color .12s}",
".ps-chip b{font-weight:650}.ps-chip em{font-style:normal;font-size:13px;color:var(--ink2);font-variant-numeric:tabular-nums}.ps-chip span{font-size:13px;color:var(--ink3)}",
".ps-records{grid-column:1/-1;min-width:0}.ps-records .ps-chip{min-height:44px}.ps-records .ps-chip[aria-selected=true]{color:var(--accent);border-color:var(--accent);box-shadow:inset 0 -2px var(--accent);font-weight:700}.ps-panel{min-width:0;margin-top:12px}.ps-panel[hidden]{display:none!important}.ps-panel iframe{width:100%;border:0;display:block}.ps-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.ps-external{display:inline-flex;align-items:center;min-height:44px}.ps-tab-error{padding:12px 0}.ps-panel:focus-visible{outline:2px solid var(--accent);outline-offset:2px}@media(forced-colors:active){.ps-chip[aria-selected=true]{border-bottom:3px solid Highlight}}",
".ps-chip:active{background:var(--bg2)}.ps-chip:focus-visible{outline:2px solid var(--accent);outline-offset:2px}@media (hover:hover) and (pointer:fine){.ps-chip:hover{border-color:var(--accent);color:var(--accent)}}",
"@media (pointer:coarse){.ps-chip{min-height:44px}}",
"html[data-ui=\"web\"] .ps-chips{flex-wrap:wrap;overflow:visible}",
"section.pg[data-pg=\"person\"] .pg-src{margin-top:14px}",
".ps-tabs{position:sticky;top:var(--navH,0px);z-index:5;margin:12px 0 4px;overflow-x:auto;grid-auto-columns:max-content}",
".ps-tabs a{padding:0 12px;white-space:nowrap}",
'.ui-more{margin-top:34px}',
'.ui-more .ui-h2{margin-top:0}',
'@media print{.ui-cta,.ui-sheet,.ui-dim,.ui-more{display:none!important}}'
].join('\n');
function addCss(){ if (document.getElementById('uicss')) return; var s = document.createElement('style'); s.id = 'uicss'; s.textContent = CSS; document.head.appendChild(s); }
addCss();
var rowCss=document.createElement('style'); rowCss.id='uiRowCss'; rowCss.textContent=`:root{--rc-s:#fff;--rc-t:#242621;--rc-m:#545a53;--rc-e:#d8dad4;--rc-h:#f4f6fa;--rc-p:#e7edf7;--rc-on:#edf2fa;--rc-i:#1f4b99;--rc-tag:#eff0eb;--rc-sh:0 2px 6px rgb(32 35 30/.07),0 1px 2px rgb(32 35 30/.04)}
:root[data-theme=dark]{--rc-s:#252725;--rc-t:#f3f3ed;--rc-m:#bdc2bb;--rc-e:#555b54;--rc-h:#303631;--rc-p:#303b47;--rc-on:#293645;--rc-i:#7fa9e8;--rc-tag:#353a35;--rc-sh:none}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--rc-s:#252725;--rc-t:#f3f3ed;--rc-m:#bdc2bb;--rc-e:#555b54;--rc-h:#303631;--rc-p:#303b47;--rc-on:#293645;--rc-i:#7fa9e8;--rc-tag:#353a35;--rc-sh:none}}
.rowset{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;border:0;min-width:0}.rowset[data-density=card]{gap:12px}.rowset[data-density=inset]{gap:0;padding:3px;border:1px solid var(--rc-e);border-radius:12px;background:var(--rc-s)}
.rc[data-r]{--rh:64px;--py:8px;--px:12px;--rr:12px;display:flex;align-items:center;gap:10px;min-width:0;width:100%;min-height:var(--rh);box-sizing:border-box;margin:0;padding:var(--py) var(--px);color:var(--rc-t);background:var(--rc-s);border:1px solid var(--rc-e);border-radius:var(--rr);box-shadow:none;text-decoration:none;text-align:start;font:inherit;cursor:pointer;transition:background-color .12s,border-color .12s,transform .12s}
.rc[data-r=card]{--rh:80px;--rr:16px;--py:14px;--px:16px;box-shadow:var(--rc-sh)}.rc[data-r=inset]{--rh:52px;--rr:0px;border:0;background:transparent}.rowset[data-density=inset]>:not([hidden])~:not([hidden]){border-block-start:1px solid var(--rc-e)}.rc[data-r=link]{--rh:44px;--rr:8px;--py:6px;--px:10px;width:auto;display:inline-flex;color:var(--rc-i);font-size:15px}
.rc .ui-tx{min-width:0;flex:1}.rc .ui-t,.rc .ui-s{white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;word-break:keep-all}.rc .ui-t{font-size:17px;line-height:24px;font-weight:650}.rc .ui-s{font-size:15px;line-height:21px;color:var(--rc-m)}.rc:not([data-r=card]) .ui-s{font-size:13px;line-height:19px}.rc-lead{flex:none;min-width:40px;font:700 24px/28px system-ui;color:var(--rc-i);font-variant-numeric:tabular-nums}.rc-lead small{font-size:13px;margin-inline-start:2px}.rc-icon{width:24px;height:24px;flex:none;display:grid;place-items:center;border-radius:0;color:var(--ink2);background:transparent}.rc-icon svg{width:22px;height:22px}.rc .ui-ph{width:40px;height:40px}.rc[data-r=card] .ui-ph{width:48px;height:48px}.rc .ui-v{max-width:32%;overflow-wrap:anywhere}.rc .ui-chev{width:18px;height:18px;color:var(--rc-m)}.rc-badge{align-self:flex-start;background:var(--rc-tag);color:var(--rc-m);padding:1px 6px;border-radius:4px;font:600 13px/19px system-ui}
@media(hover:hover) and (pointer:fine){:where(html[data-ui=web]) .rc[data-r]:where(:not(:disabled,[aria-disabled=true])):hover{background:var(--rc-h);border-color:var(--rc-i)}}
.rc[data-r]:is([data-web-current],[aria-current=true],[aria-current=page],[aria-checked=true],[aria-pressed=true],:has(input:checked)){border-color:var(--rc-i);background:var(--rc-on);box-shadow:none}.rc[data-r]:not(:disabled,[aria-disabled=true]):active{background:var(--rc-p);transform:translateY(1px)}.rc[data-r]:focus-visible,.rc[data-r]:has(input:focus-visible){outline:3px solid var(--rc-i);outline-offset:2px}.rc[data-r]:is(:disabled,[aria-disabled=true]){background:var(--rc-tag);color:var(--rc-m);box-shadow:none;cursor:default}.rc[hidden],.rowset[hidden]{display:none!important}
.rc-acc{background:var(--rc-s);border:1px solid var(--rc-e);border-radius:12px}.rc-acc>summary.rc{border:0;list-style:none}.rc-acc>summary::-webkit-details-marker{display:none}.rc-acc>summary .ui-chev{transform:rotate(90deg)}.rc-acc[open]>summary .ui-chev{transform:rotate(-90deg)}.rc-acc[open]>summary{border-end-start-radius:0;border-end-end-radius:0}.rc-acc>.ui-accb{padding:8px 12px 12px}
@media(max-width:359px){.rc[data-r]{gap:8px;--px:10px}.rc-lead{font-size:22px}.rc .ui-v{max-width:26%}}
@media(prefers-reduced-motion:reduce){.rc[data-r],.rc .ui-chev{transition:none}.rc[data-r]:not(:disabled,[aria-disabled=true]):active{transform:none}}
@media(forced-colors:active){.rc[data-r]{border:1px solid ButtonText}.rc:focus-visible{outline:3px solid Highlight}}
@media print{.rc[data-r],.rc-acc{box-shadow:none}.rc .ui-chev{display:none}}
.rc[data-r=link]{min-width:44px}.rc[data-r=link] .rc-icon{width:28px;height:28px;background:none}.rc[data-r=link] .ui-t{font-size:15px}.rc .ui-ph{position:relative}.ui-ph img{position:absolute;inset:0}.rowset .ui-row.static{border:0}.ui-acc.rc-acc+details.rc-acc{margin-top:6px}.ui-accs:has(>.rc-acc){border-top:0}.ui-acc.rc-acc>summary.rc{gap:10px;padding:8px 12px}.rc .rc-check{margin-inline-start:auto}.rc[data-r][data-web-current] .ui-chev{color:var(--rc-i);stroke-width:3}.pfoot.rowset{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:6px}.rowset .rc .ui-t:has(.rc-badge){line-height:1.55}.rc[data-r] .rc-badge{display:inline-block;vertical-align:middle}.qc .qc-art.rc{display:grid;gap:2px}.qc .qc-who.rc{gap:5px}.qc .qc-ft .rc{flex:none}.qc .qc-tg{min-width:0}.qc .qc-tx.rc{background:var(--rc-h);border-radius:8px;padding:8px 12px}.qc .qc-tx.rc:hover{background:var(--rc-on)}.rowset .rpb.rc{background:var(--rc-s);flex-direction:column;align-items:start}.rowset .rpb.rc[aria-current=true]{background:var(--rc-on)}.rc[data-r][aria-disabled=true]{pointer-events:none}
@media print{.rc[data-r]{border-color:transparent}.rc[data-r] .rc-icon{background:none}}
.rc[aria-current=page] .rc-check{color:var(--rc-i)}.rc-lead[hidden]{display:none}.rc[data-r=inset] .ui-s{text-align:start}.ui-sbd .rowset[data-density=inset]{margin:4px}.rc img{flex:none}.rowset>.ui-hint{margin:2px 0}
@media(max-width:359px){.rc .ui-rv{white-space:normal;align-items:flex-end;text-align:end}.rc .ui-ph{flex:0 0 40px}.rc .ui-v{white-space:normal}.rc[data-r=link]{--px:8px}}
`; document.head.appendChild(rowCss);

function e(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
var CHEV = '<svg class="ui-chev" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 5 5 5-5 5"/></svg>';
var DOWN = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>';
var INFO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5" stroke-linecap="round"/></svg>';
var XI = '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>';

/* 받침에 따라 조사 고르기: UI.j('부천시','이에요','예요') = '부천시예요' */
function j(w, a, b){ w = String(w==null?'':w); var c = w.charCodeAt(w.length-1); if (c>=0xAC00 && c<=0xD7A3) return w + (((c-0xAC00)%28) ? a : b); if (/[0-9]$/.test(w)) return w + ('013678'.indexOf(w.slice(-1))>=0 ? a : b); return w + a; }

/* 인물 식별: 이름과 같은 컨테이너에서 사진은 중복 낭독하지 않는다. */
function ph(src, name, party, big){
  return src ? '<span class="ui-ph'+(big?' big':'')+'"><img class="fact-portrait" src="'+e(src)+'" alt="" loading="'+(big?'eager':'lazy')+'" decoding="async" width="'+(big?64:40)+'" height="'+(big?80:48)+'" onerror="this.parentElement.remove()"></span>' : '';
}
/* 발언 카드 머리: 말한 사람의 사진, 이름, 직책. w = {name, line, party, photo, href, jump}, show는 찾은 글자 강조.
   그 사람 화면 안처럼 옮겨 갈 곳이 없으면 href 없이 글자로만 둔다. 사진이 없거나 못 받으면 이름 첫 글자를 쓴다. */
function speaker(w, show){
  show = show || e;
  const face = w.photo ? '<img src="'+e(w.photo)+'" alt="" width="40" height="48" loading="lazy" decoding="async">' : '<span aria-hidden="true">'+e(w.name.slice(0,1))+'</span>';
  const body = '<span class="sp-face">'+face+'</span><span><b>'+show(w.name)+'</b><small>'+show(w.line)+(w.party ? ' · '+e(w.party) : '')+'</small></span>';
  return w.href ? '<a class="sp-by" href="'+e(w.href)+'"'+(w.jump ? ' data-hqjump="'+e(w.jump)+'"' : '')+'>'+body+'</a>' : '<div class="sp-by">'+body+'</div>';
}
document.addEventListener('error', ev => {
  const img = ev.target, face = img.tagName==='IMG' && img.closest('.sp-face'); if (!face) return;
  face.innerHTML = '<span aria-hidden="true">'+e(face.closest('.sp-by').querySelector('b').textContent.slice(0,1))+'</span>';
}, true);
function psq(){ return ''; }
function metaLine(items){ return items.filter(x=>x!=null&&x!=='').map(e).join(' · '); }
const factSido = new Set(['서울','부산','대구','인천','광주','대전','울산','세종','경기','강원','충북','충남','전북','전남','경북','경남','제주']);
function factRegion(id,size='header',historic=''){
  const key=String(id||'').replace(/^#/,''), b=window.__URI__?.basic?.[key];
  if(factSido.has(key)||key==='전남광주')return factMedia({kind:'sido',id:key,label:key==='전남광주'?'통합 전 광주·전남의 위치':'전국에서 '+key+'의 위치',size,historic:key==='전남광주'?'통합 전 경계':historic});
  return b ? factMedia({kind:'gu',id:key,label:b.sido+'에서 '+b.name+'의 위치',size,historic}) : '';
}
function factMedia({kind,id='',label='',size='header',dong='',seat='',seatName='',area='',historic=''}){
  if(kind==='portrait')return ph(id,label,null,size==='header');
  if(!['kr','gu','sido','district','area'].includes(kind)||!/^[\d가-힣-]*$/.test(id))return '';
  const key=kind+(id?'-'+id:''), box='<span class="fact-shape" aria-hidden="true"></span>';
  if(size==='row')return '<span class="fact-locator" data-fact="'+e(key)+'" data-size="row" data-label="'+e(label)+'">'+box+'</span>';
  const attrs=' data-fact="'+e(key)+'" data-size="'+e(size)+'" data-dong="'+e(dong)+'" data-label="'+e(label)+'" data-seat="'+e(seat)+'" data-area="'+e(area)+'"';
  if(size!=='neighborhood')return '<figure class="fact-locator"'+attrs+'>'+box+'<figcaption>'+e(historic)+'</figcaption></figure>';
  return '<figure class="fact-locator geo-loc" data-preset="my"'+attrs+'><div class="geo-interior">'+box+'<div class="geo-copy"><strong>'+e(label)+'</strong><p class="geo-dot-label" hidden></p>'+(seatName?'<p>국회의원 선거구: '+e(seatName)+'</p>':'')+'<div class="geo-actions" hidden></div><p class="geo-state" role="status"></p></div></div><figcaption><details><summary>경계·출처</summary><p>2024-04-01 행정동 경계: 통계청 SGIS(공공누리 제1유형), vuski/admdongkor(CC BY 4.0). 제22대 선거구: 오마이뉴스(MIT). 투영과 단순화를 적용했어요. 대표점은 동 안쪽의 기준점이며 기기의 현재 위치가 아닙니다. <a href="local/media/credits.json">지도 출처 원장</a></p></details></figcaption></figure>';
}
const mapScenes=new Map();let mapAvailability, factUid=0;
function mapJSON(url){return fetch(url).then(r=>{if(!r.ok)throw Error('map media');return r.json();});}
function getManifest(){return (mapAvailability ||= mapJSON('local/media/geometry-v2/manifest.json').then(m=>({...m,ids:new Set(m.ids)})).catch(e=>{mapAvailability=null;throw e;}));}
function getScene(key){
  return getManifest().then(m=>{
    if(m.v!==2||!m.ids.has(key))return null;
    const keyVersion=m.version+'/'+key;
    if(!mapScenes.has(keyVersion))mapScenes.set(keyVersion,mapJSON('local/media/geometry-v2/'+encodeURIComponent(key)+'.json?v='+m.version).then(data=>{if(data.v!==2||data.id!==key)throw Error('map version');return data;}).catch(e=>{mapScenes.delete(keyVersion);throw e;}));
    return mapScenes.get(keyVersion);
  });
}
function mediaPath(encoded){
  const bytes=atob(encoded);let i=0, path='';
  function read(){let x=0,m=1,b;do{if(i>=bytes.length||m>2**28)throw Error('Invalid arc encoding');b=bytes.charCodeAt(i++);x+=(b&127)*m;m*=128;}while(b&128);return x%2?-(x+1)/2:x/2;}
  while(i<bytes.length){const len=read();if(len<3||len>bytes.length)throw Error('Invalid ring');let x=0,y=0;for(let j=0;j<len;j++){x+=read();y+=read();path+=(j?' ':'M')+x/8+' '+y/8;}path+='Z';}
  return path;
}
const MapRenderer={
  loadAtlas(layer){
    if(!['index','district','tax'].includes(layer))return Promise.reject(Error('Unknown map layer'));
    return getManifest().then(m=>{
      const key=m.version+'/atlas-'+layer;
      if(!mapScenes.has(key))mapScenes.set(key,mapJSON('local/media/geometry-v2/atlas-'+layer+'.json?v='+m.version).catch(e=>{mapScenes.delete(key);throw e;}));
      return mapScenes.get(key);
    });
  },
  screen(svg,x,y){const m=svg.getScreenCTM();return m?new DOMPoint(x,y).matrixTransform(m.inverse()):null;},
  mount(el,{scene,marker,titleText,main,overview}){
    const ns='http://www.w3.org/2000/svg', make=tag=>document.createElementNS(ns,tag), svg=make('svg'), title=make('title');
    title.id='geo-title-'+(++factUid);title.textContent=titleText;
    svg.classList.add('geo-drawing');svg.setAttribute('viewBox',scene.view.join(' '));svg.setAttribute('role','img');svg.setAttribute('aria-labelledby',title.id);svg.append(title);
    if(el.dataset.size==='row')svg.setAttribute('aria-hidden','true');
    scene.layers.forEach(layer=>{const p=make('path');p.setAttribute('class',layer.role);p.setAttribute('d',mediaPath(layer.arcs));p.setAttribute('fill-rule','evenodd');svg.append(p);});
    const point=marker?marker.slice(1,3):scene.pin;
    if(point){const group=make('g'), dot=make('circle');group.classList.add('geo-marker');dot.setAttribute('r','4');group.append(dot);
      if(marker){const text=make('text');text.textContent=marker[0];group.append(text);}
      svg.append(group);
      const place=()=>{if(!svg.isConnected)return;const m=svg.getScreenCTM();if(!m?.a)return;group.setAttribute('transform','translate('+point.join(' ')+') scale('+1/m.a+')');const text=group.querySelector('text');if(text){const room=(scene.view[2]-point[0])*m.a;const right=room>Math.min(marker[0].length*13+14,170);const bottom=(scene.view[3]-point[1])*m.a>=22;text.setAttribute('x',right?'9':'-9');text.setAttribute('y',bottom?'16':'-8');text.setAttribute('text-anchor',right?'start':'end');}};
      const ro=new ResizeObserver(place);ro.observe(svg);svg.geoDispose=()=>ro.disconnect();requestAnimationFrame(place);
    }
    if(overview){const sm=make('svg');sm.setAttribute('viewBox',overview.view.join(' '));sm.setAttribute('x','155');sm.setAttribute('y','5');sm.setAttribute('width','56');sm.setAttribute('height','40');sm.classList.add('geo-inset');sm.setAttribute('aria-hidden','true');
      const bg=make('rect');bg.setAttribute('width',overview.view[2]);bg.setAttribute('height',overview.view[3]);sm.append(bg);
      overview.layers.forEach(l=>{const p=make('path');p.setAttribute('class',l.role);p.setAttribute('d',mediaPath(l.arcs));p.setAttribute('fill-rule','evenodd');sm.append(p);});
      if(main){const pt=make('circle');pt.setAttribute('cx',main[1]);pt.setAttribute('cy',main[2]);pt.setAttribute('r','6');pt.setAttribute('class','geo-inset-dot');sm.append(pt);}svg.append(sm);
    }
    const prev=el.querySelector('.geo-drawing,.fact-shape');prev?.geoDispose?.();prev?.replaceWith(svg);
  }
};
window.MapRenderer=MapRenderer;
async function drawFact(el,mode='default',again){
  const ticket=(el.geoToken||0)+1;el.geoToken=ticket;
  const fresh=()=>el.isConnected&&el.geoToken===ticket, geo=el.matches('.geo-loc'), state=el.querySelector('.geo-state');
  if(state)state.textContent='';
  try{
    const base=await getScene(el.dataset.fact);if(!fresh())return;
    if(!base)throw Error('Missing geographic coverage');
    const baseMark=base.markers.find(m=>m[0]===el.dataset.dong);
    const near=baseMark?.[3];const selecting=mode==='seat'?'seat-'+el.dataset.seat:mode==='default'?near:'';
    const active=selecting ? await getScene(selecting) : base;if(!fresh())return;
    if(!active)throw Error('Missing geographic scene');
    const dot=mode==='seat'?null:active.markers.find(m=>m[0]===el.dataset.dong);
    const title=mode==='seat'?'제22대 국회의원 선거구 윤곽':el.dataset.label+(dot?' · 읍·면·동 대표점, 기기의 현재 위치가 아닙니다.':'');
    MapRenderer.mount(el,{scene:active,marker:dot,titleText:title,overview:near&&selecting===near?base:null,main:baseMark});
    if(geo){
      const line=el.querySelector('.geo-dot-label');line.hidden=false;
      line.textContent=mode==='seat'?'제22대 선거구 전체 윤곽':dot?'● 읍·면·동 대표점'+(near&&selecting===near?' · 우측 전체도는 별도 축척':''):el.dataset.dong?'확인된 대표점 자료 없음':'2024년 행정구역 경계';
      const actions=el.querySelector('.geo-actions');actions.hidden=false;actions.replaceChildren();
      const button=(label,target,pressed)=>{const b=document.createElement('button');b.type='button';b.className='ui-tbtn';b.textContent=label;b.setAttribute('aria-pressed',String(pressed));b.addEventListener('click',()=>drawFact(el,target,true));actions.append(b);};
      if(el.dataset.seat)button(mode==='seat'?(el.dataset.area||'동네')+' 보기':'선거구 보기',mode==='seat'?'default':'seat',mode==='seat');
      if(near&&mode!=='seat')button(mode==='all'?'대표점 일대 확대':'전체 관할 보기',mode==='all'?'default':'all',mode==='all');
      if(again)actions.querySelector('button')?.focus({preventScroll:true});
    }else{
      const cap=el.querySelector('figcaption');if(cap&&!cap.textContent)cap.textContent=el.dataset.fact.startsWith('district-')?'제22대 선거구':active.pin?'2024년 기준 위치':'2024년 경계';
    }
  }catch(e){
    if(!fresh())return;
    const placeholder=el.querySelector('.fact-shape');if(placeholder)placeholder.classList.add('geo-unavailable');
    if(state){state.textContent='지도 자료를 표시할 수 없어요. ';const b=document.createElement('button');b.type='button';b.className='ui-tbtn';b.textContent='다시 시도';b.onclick=()=>drawFact(el,mode,true);state.append(b);}
    else if(el.dataset.size==='row')el.remove();
    else {const cap=el.querySelector('figcaption');if(cap&&!cap.textContent)cap.textContent='지도 자료 없음';}
  }
}
const factObserver=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{if(isIntersecting){factObserver.unobserve(target);drawFact(target);}}),{rootMargin:'100px'});
new MutationObserver(records=>records.forEach(record=>{
  for(const n of record.addedNodes){if(n.nodeType!==1)continue;if(n.matches('.fact-locator'))factObserver.observe(n);n.querySelectorAll('.fact-locator').forEach(x=>factObserver.observe(x));}
  for(const n of record.removedNodes){if(n.nodeType!==1)continue;if(n.matches('.fact-locator')&&!n.isConnected)factObserver.unobserve(n);n.querySelectorAll('.fact-locator').forEach(x=>{if(!x.isConnected){factObserver.unobserve(x);x.querySelector('.geo-drawing')?.geoDispose?.();}});if(!n.isConnected&&n.matches('.fact-locator'))n.querySelector('.geo-drawing')?.geoDispose?.();}
})).observe(document.body,{childList:true,subtree:true});

/* F-1 리스트 행. o: {href|btn, ph(html), t, s, s2, v, attrs, cls, num, static} */
function rowBase(o){
  var tag = o.href ? 'a' : (o.static ? 'div' : 'button');
  var at = o.href ? ' href="'+e(o.href)+'"' : (o.static ? '' : ' type="button"');
  return '<'+tag+' class="ui-row'+(o.cls?' '+o.cls:'')+(o.static?' static':'')+'"'+at+(o.attrs||'')+'>'+(o.num!=null?'<span class="ui-num">'+o.num+'</span>':'')+(o.ph||'')+'<span class="ui-tx"><span class="ui-t">'+o.t+'</span>'+(o.s?'<span class="ui-s">'+o.s+'</span>':'')+(o.s2?'<span class="ui-s">'+o.s2+'</span>':'')+'</span>'+(o.v!=null&&o.v!==''?'<span class="ui-v">'+o.v+'</span>':'')+(o.static||o.noChev?'':'<span class="fact-current" aria-hidden="true">✓</span>'+CHEV)+'</'+tag+'>';
}
const RPATH=Object.freeze({district:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16',map:'M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12z M12 7a2 2 0 1 0 .01 0',record:'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4'});
function row(o){
  if(o.static)return rowBase(o);
  const r=['card','compact','inset','link'].includes(o.variant)?o.variant:(o.ph||o.num!=null||/(^|\s)sm(\s|$)/.test(o.cls||'')?'compact':'card');
  const a={...o,cls:(o.cls||'')+' rc',attrs:' data-r="'+r+'"'+(o.attrs||'')};
  if(o.disabled){delete a.href;a.attrs=' data-r="'+r+'" disabled';a.noChev=true;}
  const n=o.lead?.value;
  if(r==='link')a.noChev=true;
  if(!o.ph&&o.num==null){if(Number.isSafeInteger(n)&&n>=0)a.ph='<span class="rc-lead">'+e(n.toLocaleString('ko-KR'))+'<small>'+e(o.lead.unit||'')+'</small></span>';
    else if(Object.hasOwn(RPATH,o.icon))a.ph=rowIcon(o.icon);
    if(o.lead?.id)a.ph=(a.ph||'')+'<span class="rc-lead" id="'+e(o.lead.id)+'" hidden><span></span><small>'+e(o.lead.unit||'')+'</small></span>';}
  // 기존 타이틀 끝(우측 값 앞)의 텍스트 슬롯 안에서만 상태 배지를 표시한다.
  if(o.badge)a.t=o.t+' <span class="rc-badge">'+e(String(o.badge))+'</span>';
  return rowBase(a);
}
function rowIcon(key){ return Object.hasOwn(RPATH,key) ? '<span class="rc-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="'+RPATH[key]+'"/></svg></span>' : ''; }
function rowLead(id,value){ var el=document.getElementById(id); if(!el||!Number.isSafeInteger(value)||value<0) return; el.firstElementChild.textContent=value.toLocaleString('ko-KR'); el.hidden=false; var icon=el.previousElementSibling; if(icon&&icon.classList.contains('rc-icon')) icon.remove(); }
/* F-2 큰 숫자 카드. o: {label, num, none, ac, band:{pos,med}(0~100), cmp, info(키)} */
function big(o){
  var h = '<div class="ui-big">'+(o.info?'<button class="ui-info" type="button" data-info="'+e(o.info)+'" aria-label="'+e(String(o.label||'기준과 출처').replace(/<[^>]*>/g,''))+' 설명 보기">'+INFO+'</button>':'');
  h += '<div class="ui-bl">'+o.label+'</div>';
  h += o.num==null ? '<div class="ui-bn none">기록 없음</div>' : '<div class="ui-bn'+(o.ac?' ac':'')+'">'+o.num+'</div>';
  if (o.band && o.num!=null) h += '<div class="ui-band" aria-hidden="true">'+(o.band.med!=null?'<u style="left:'+Math.max(0,Math.min(100,o.band.med))+'%"></u>':'')+'<b style="left:'+Math.max(0,Math.min(100,o.band.pos))+'%"></b></div>';
  if (o.cmp) h += '<div class="ui-bc">'+o.cmp+'</div>';
  return h+'</div>';
}
function three(cells){ return '<div class="ui-3">'+cells.map(function(c){ return '<div><em>'+c[0]+'</em>'+(c[1]==null?'<b class="none">기록 없음</b>':'<b>'+c[1]+'</b>')+'</div>'; }).join('')+'</div>'; }
function chip(id, label, on){ return '<button class="ui-fchip'+(on?' on':'')+'" type="button" id="'+id+'" aria-haspopup="dialog">'+label+DOWN+'</button>'; }
function seg(items, cur, attr){ return '<div class="ui-seg" role="tablist">'+items.map(function(x){ var on = x[0]===cur; return x[2] ? '<a role="tab" href="'+e(x[2])+'" aria-selected="'+on+'">'+x[1]+'</a>' : '<button role="tab" type="button" '+(attr||'data-seg')+'="'+e(x[0])+'" aria-selected="'+on+'">'+x[1]+'</button>'; }).join('')+'</div>'; }
function empty(t, s, btn){ return '<div class="ui-empty" role="status"><b>'+t+'</b><p>'+s+'</p>'+(btn||'')+'</div>'; }
function acc(t, s, body, open, attrs){ return '<details class="ui-acc rc-acc"'+(open?' open':'')+(attrs||'')+'><summary class="rc" data-r="compact"><span class="ui-tx"><span class="ui-t">'+t+'</span>'+(s?'<span class="ui-s">'+s+'</span>':'')+'</span>'+CHEV+'</summary><div class="ui-accb">'+body+'</div></details>'; }

/* F-3 바텀시트: 뒤로 가기로 닫힌다 (같은 주소에 기록 항목을 하나 더해서) */
var CUR = null;
function sheet(o){
  if (CUR) close(true);
  var opener = document.activeElement;
  var dim = document.createElement('div'); dim.className = 'ui-dim';
  var sh = document.createElement('div'); sh.className = 'ui-sheet'; sh.setAttribute('role','dialog'); sh.setAttribute('aria-modal','true'); sh.tabIndex = -1;
  var tid = 'uish'+Date.now(); sh.setAttribute('aria-labelledby', tid);
  sh.innerHTML = '<div class="ui-grip" aria-hidden="true"></div><div class="ui-shd"><h2 id="'+tid+'" tabindex="-1">'+o.title+'</h2><button class="ui-x" type="button" aria-label="닫기">'+XI+'</button></div><div class="ui-sbd">'+(o.body||'')+'</div>'+(o.foot?'<div class="ui-sft">'+o.foot+'</div>':'');
  document.body.appendChild(dim); document.body.appendChild(sh);
  var prevOv = document.body.style.overflow; document.body.style.overflow = 'hidden';
  CUR = {sh:sh, dim:dim, opener:opener, onClose:o.onClose, prevOv:prevOv, pushed:false};
  inertBg(true);
  try{ var st = Object.assign({}, history.state||{}, {uiSheet:1}); history.pushState(st, ''); CUR.pushed = true; }catch(x){}
  requestAnimationFrame(function(){ dim.classList.add('on'); sh.classList.add('on'); var h2 = sh.querySelector('h2'); if (h2 && !sh.contains(document.activeElement)) h2.focus({preventScroll:true}); });
  dim.addEventListener('click', function(){ close(); });
  sh.querySelector('.ui-x').addEventListener('click', function(){ close(); });
  sh.addEventListener('keydown', function(ev){
    if (ev.key==='Escape'){ ev.preventDefault(); close(); return; }
    if (ev.key==='Tab'){ var f = [].filter.call(sh.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])'), function(x){ return x.tabIndex>=0 && x.offsetParent!==null; }); if (!f.length) return; var a = f[0], z = f[f.length-1], ae = document.activeElement, inL = f.indexOf(ae) >= 0; if (ev.shiftKey && (ae===a || !inL)){ ev.preventDefault(); z.focus(); } else if (!ev.shiftKey && (ae===z || !inL)){ ev.preventDefault(); a.focus(); } }
  });
  /* 아래로 끌어 닫기 */
  var y0 = null, dy = 0, grip = sh.querySelector('.ui-shd');
  [sh.querySelector('.ui-grip'), grip].forEach(function(g){ g.addEventListener('touchstart', function(t){ y0 = t.touches[0].clientY; dy = 0; sh.style.transition = 'none'; }, {passive:true}); });
  sh.addEventListener('touchmove', function(t){ if (y0==null) return; dy = Math.max(0, t.touches[0].clientY - y0); sh.style.transform = 'translateY('+dy+'px)'; }, {passive:true});
  sh.addEventListener('touchend', function(){ if (y0==null) return; sh.style.transition = ''; sh.style.transform = ''; y0 = null; if (dy > 80) close(); });
  if (o.onOpen) try{ o.onOpen(sh.querySelector('.ui-sbd'), sh); }catch(x){ console.error(x); }
  return sh;
}
function close(silent, fromPop){
  var c = CUR; if (!c) return; CUR = null;
  c.dim.classList.remove('on'); c.sh.classList.remove('on');
  var rm = function(){ c.dim.remove(); c.sh.remove(); }; setTimeout(rm, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 160);
  document.body.style.overflow = c.prevOv || '';
  if (!document.getElementById('memSum')) inertBg(false);
  if (c.pushed && !fromPop){ IGNORE_POP = true; try{ history.back(); }catch(x){ IGNORE_POP = false; } }
  if (!silent && c.opener && c.opener.focus && document.contains(c.opener)) try{ c.opener.focus({preventScroll:true}); }catch(x){}
  if (c.onClose) try{ c.onClose(); }catch(x){}
}
var IGNORE_POP = false;
addEventListener('popstate', function(){ if (IGNORE_POP){ IGNORE_POP = false; return; } if (CUR) close(false, true); });
addEventListener('hashchange', function(){ if (CUR){ var c = CUR; c.pushed = false; close(true); } }, true);
/* 설명 시트: 카드 오른쪽 위 (i) 단추 */
var INFOS = {};
document.addEventListener('click', function(ev){ var b = ev.target.closest && ev.target.closest('[data-info]'); if (!b) return; var k = b.getAttribute('data-info'), x = INFOS[k]; if (!x){ console.warn('설명 미등록: '+k); return; } ev.preventDefault(); var src = x.src!==false && document.getElementById('pgSrc') ? '<button type="button" class="ui-note-src" data-act="open-src">자료와 기준 전체 보기</button>' : ''; sheet({title:x.title||'기준과 출처', body:x.body+src}); });
document.addEventListener('click', function(ev){ var b = ev.target.closest && ev.target.closest('[data-act="open-src"]'); if (!b) return; var d = document.getElementById('pgSrc'); if (!d) return; ev.preventDefault(); var had = !!CUR; if (CUR) close(true); d.open = true; var go = function(){ d.scrollIntoView({block:'start'}); var s = d.querySelector('summary'); if (s) try{ s.focus({preventScroll:true}); }catch(x){} }; setTimeout(go, had ? 220 : 0); if (had) setTimeout(go, 560); });
function info(key, title, body, o){ INFOS[key] = {title:title, body:body, src:o && o.src===false ? false : true}; return key; }
/* 글 줄이기(2026-12-05): 설명 본문 틀. how·basis·caution은 문자열(HTML 허용) 배열, 빈 묶음은 그리지 않아요 */
var NOTES = {};
function note(key, title, o){ o = o||{}; NOTES[key] = o; var h = '<div class="ui-note">'; [['how','읽는 법'],['basis','기준'],['caution','주의']].forEach(function(s){ var a = o[s[0]]; if (a && a.length) h += '<h3>'+s[1]+'</h3><ul>'+a.map(function(x){ return '<li>'+x+'</li>'; }).join('')+'</ul>'; }); if (o.more) h += o.more; return info(key, title, h+'</div>', o); }
function infoBtn(key, label){ return '<button class="ui-info inl" type="button" data-info="'+e(key)+'" aria-label="'+e(label||'설명')+' 설명 보기">'+INFO+'</button>'; }
/* 원문 링크 표시. 이 표시가 있는 링크는 reader.js가 오른쪽 창에 연다. t 창 제목, m 매체와 날짜 */
function read(t, m){ return ' data-rd data-rd-t="'+e(t||'')+'" data-rd-m="'+e(m||'')+'"'; }
function tag(t){ return t ? '<span class="ui-tag">'+t+'</span>' : ''; }
function src(body, sub){ return acc('자료와 기준', sub||'출처 · 계산 기준', body, false, ' id="pgSrc"'); }
/* 인쇄용 각주: note의 caution을 그대로 */
function foot(key){ var o = NOTES[key]; return o && o.caution && o.caution.length ? '<p class="vz-foot">'+o.caution.join(' ')+'</p>' : ''; }
function toast(t){ if (typeof dgToast==='function') return dgToast(t); }

/* 모바일(탭바 모드)의 머리말: 하위 화면이면 뒤로 + 제목, 허브면 로고 */
/* One destination catalog for shell ownership, links, menu and search. */
const NAV = (()=>{
  const my=()=>{const p=typeof myPlace==='function'?myPlace():null;return p?.cd&&typeof myHref==='function'?myHref(p.cd,p.dong||undefined):'#/my';};
  const area=(path,ctx)=>ctx?.cd?path+'/'+encodeURIComponent(ctx.cd):path;
  const item=(id,owner,href,title,synonyms=[],extra={})=>Object.freeze({id,owner,href,title,label:title,synonyms:Object.freeze(synonyms),...extra});
  const entries=Object.freeze([
    item('home','home','#/','홈',[],{primary:true}),
    item('president','pres','#/대통령','대통령',['대통령실','청와대','이재명','이재명 대통령'],{primary:true,aliases:['#/정부/대통령']}),
    item('assembly','asm','#/의원','국회의원',['의원','의원 299명','의원 명부','의원 비교','국회의원 비교','의원 비교함'],{primary:true}),
    item('gov','gov','#/정부','총리·장관',['정부','내각','행정부','국무위원','국무총리','총리','부총리','장관','부처'],{primary:true}),
    item('leaders','head','#/단체장','단체장',['단체장 명부','시도지사','시장 군수 구청장'],{primary:true}),
    /* 우리 동네는 탭이 아니라 홈의 첫 구역과 전체 메뉴에서 들어간다 */
    item('neighborhood','area',my,'우리 동네',['동네 고르기','동네 한 장'],{primary:true,tab:false,base:'#/my',menu:'area'}),
    item('district','area','#/지역구','지도',['지역구 지도','의원 지역구','선거구'],{label:'지역구 지도',menu:'area'}),
    item('speech','home','#/발언','발언',['발언 모아 보기','누가 뭐라고 했나','정치인 발언','말말말'],{menu:'records',web:'speech'}),
    item('presSpeech','pres','#/대통령/발언','대통령 발언',['대통령 연설','연설문','대통령 말'],{hub:true,aliases:['#/대통령발언']}),
    item('memberSpeech','asm','#/국회의원발언','국회의원 발언',['회의 발언','국회 회의 발언','국정감사 발언'],{hub:true,web:'speech'}),
    item('govSpeech','gov','#/정부/발언','총리·장관 발언',['장관 발언','총리 발언','국무총리 발언'],{hub:true,web:'speech'}),
    item('leaderQuotes','head','#/단체장발언','단체장 발언',['실린 말','단체장 언론 발언','언론 발언','시장 발언'],{hub:true,web:'speech'}),
    item('bills','asm','#/법안','법안',['법안·표결','의안','법안 검색','국회 법안'],{hub:true,menu:'records',web:'bills'}),
    item('presBills','pres','#/대통령/법안','정부 제출 법안',['정부 법안','정부안','대통령 법안'],{hub:true,aliases:['#/정부/법안']}),
    item('partyVotes','asm','#/홈/votes','정당별 표결',['표결','찬반이 갈린 표결','정당은 어떻게 투표했나'],{menu:'records',web:'bills'}),
    item('presPledges','pres','#/대통령/공약','대통령 공약',['대선 공약','10대 공약','국정과제','123대 국정과제'],{hub:true,menu:'records'}),
    item('pledges','head','#/공약','단체장 공약',['공약','공약 찾기','선거 공약'],{hub:true,menu:'records'}),
    item('matching','asm','#/매칭','내 표결과 비교',['나와 같은 의원','나와 같은 투표','같은 표결','쟁점 법안으로 의원 찾기','표결 매칭','매칭'],{menu:'tools'}),
    item('favorites','asm','#/내의원','관심 의원',['관심 의원 소식','내 의원','별표'],{menu:'tools'}),
    item('report','asm','#/성적표','의원별 활동표',['의정 활동표','성적표','활동표'],{menu:'tools'}),
    item('compare',null,'#/compare','동네 비교',['비교','비교함','비교 화면','동네 비교함'],{menu:'tools'}),
    item('budget','area',ctx=>area('#/예산',ctx),'예산',['예산 한눈에','지역 예산'],{base:'#/예산',menu:'area'}),
    item('council','area',ctx=>area('#/의회',ctx),'지방의회 경비',['의회 살림','지방의회','의회 경비'],{base:'#/의회',menu:'area'}),
    item('economy','area','#/경제','경제생활',['세금·경제 지표','지역 경제','세금·상권'],{menu:'area'}),
    item('shops','area',ctx=>area('#/spot',ctx),'동네 가게',['가게','주소별 가게 이력'],{base:'#/spot',menu:'area'}),
    item('brands','area','#/brand','브랜드',['브랜드 지도','브랜드 이야기'],{menu:'area'}),
    item('tax','area','#/tax','세금 등급 지도',['세금 지도','시·군·구 세금 등급'],{menu:'area'}),
    item('dots','asm','#/홈/dots','국회의원 기록 분포',['전국 통계','국회의원 299명은 어디쯤에 있을까'],{menu:'stats'}),
    item('pledgeStats','head','#/홈/pledge','전국 단체장 공약',['단체장이 약속한 것'],{menu:'stats'}),
    item('areaStats','area','#/홈/gu','시·군·구 살림',['전국 시군구 살림'],{menu:'stats'}),
    item('insight','home','#/홈/insight','국회와 지역 통계',['데이터 인사이트','국회 구성'],{menu:'stats'}),
    item('localEconomy','area','#/gu','지역 경제 지표',[],{aliases:['#/sido','#/biz'],search:false}),
  ]);
  const byId=new Map(entries.map(x=>[x.id,x]));
  const primary=Object.freeze(entries.filter(x=>x.primary));
  const get=id=>byId.get(id);
  function link(value,ctx){const x=typeof value==='string'?get(value):value;return !x?'#':typeof x.href==='function'?x.href(ctx):x.href;}
  function resolve(raw=location.hash){
    let hash=(raw||'#/').split('?')[0];try{hash=decodeURIComponent(hash);}catch(_){}
    hash=hash.replace(/\/$/,'');if(!hash||hash==='#')return get('home');
    let matched=null,score=-1;
    for(const x of entries)for(const base of [x.base||(typeof x.href==='string'?x.href:''),...(x.aliases||[])]){
      if(!base||base==='#/'||!(hash===base||hash.startsWith(base+'/'))||base.length<=score)continue;
      matched=x;score=base.length;
    }
    return matched||get('home');
  }
  function hub(owner){return entries.filter(x=>x.hub&&x.owner===owner);}
  function search(query){
    const q=finderKey(query);
    if (!q) return [];
    const initials=/^[ㄱ-ㅎ]+$/.test(q);
    const score=text=>{
      const t=initials?finderCho(finderKey(text)):finderKey(text);
      return t===q?3:t.startsWith(q)?2:t.includes(q)?1:0;
    };
    return entries.filter(x=>x.search!==false)
      .map(x=>({x,score:Math.max(...[x.title,x.label,...x.synonyms].map(score))}))
      .filter(r=>r.score).sort((a,b)=>b.score-a.score).map(({x})=>x);
  }
  return Object.freeze({entries,primary,get,link,resolve,hub,search});
})();

const arrows='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.5 4.5-5.5 5.5 5.5 5.5"/></svg>';
function curHash(){let hash=location.hash||'#/';try{return decodeURIComponent(hash);}catch(_){return hash;}}
/* 직책을 고르는 줄은 #/발언 한 곳에만 둔다. 직책별 화면에서는 모아 보기로 가는 링크 하나면 된다 */
const recordHome = {speech:['모든 발언 보기','#/발언'], bills:['법안 한눈에 보기','#/법안']};
const pledgeTabs = [['pres','대통령','#/대통령/공약'],['head','단체장','#/공약']];
function recordSwitch(kind,current){
  if(Object.hasOwn(recordHome,kind)){const [title,href]=recordHome[kind];return '<p class="rec-all"><a href="'+href+'">'+title+CHEV+'</a></p>';}
  return kind!=='pledges'?'':'<nav class="rec-switch" aria-label="누구의 공약">'+pledgeTabs.map(([id,title,href])=>
    '<a href="'+href+'"'+(id===current?' aria-current="page"':'')+'>'+title+'</a>').join('')+'</nav>';
}

function recordCard({kind,place,id,title}){
  const track=kind?' data-rec-kind="'+e(kind)+'" data-rec-place="'+e(place)+'"':'';
  return '<a class="rec-card'+(kind==='president'?' rec-president':'')+'" href="'+e(NAV.link(id))+'"'+track+'>'+
    '<span class="rec-card-copy"><strong>'+e(title)+'</strong><small data-rec-value></small></span>'+CHEV+'</a>';
}
function ownerLink(entry){return NAV.primary.find(x=>x.owner===entry.owner)||NAV.get('home');}
function isHub(entry,path){return entry.id==='home'||entry.primary&&entry.tab!==false&&path===(entry.base||NAV.link(entry));}
/* 웹에서 위쪽 탭으로도 쓰는 화면(발언, 법안). 그 아래 화면의 위는 앱에서도 이 화면이다 */
function isTabbed(entry){return entry.web===entry.id;}
/* 한 단계 위. 우리 동네 첫 화면의 위는 홈이다 */
function parentOf(entry){return entry.web&&(mode()==='web'||isTabbed(entry)&&curHash().startsWith(NAV.link(entry)+'/'))?NAV.get(entry.web):entry.id==='neighborhood'?(/^#\/my\/?(\?|$)/.test(curHash())?NAV.get('home'):{title:entry.title,href:'#/my'}):ownerLink(entry);}
function previousEntry(){
  if(window.navigation?.currentEntry){const index=navigation.currentEntry.index;const p=navigation.entries().find(x=>x.index===index-1);return !!p?.url&&new URL(p.url).pathname===location.pathname;}
  return !!history.state?.dgShellBack;
}
function backFromShell(){
  if(previousEntry()){history.back();return;}
  const parent=NAV.link(parentOf(NAV.resolve()));
  if(location.hash!==encodeURI(parent))location.hash=parent;
}
let menuOpen=false;
function menuRows(entries,ctx){return '<div class="rowset" data-density="inset">'+entries.map(x=>row({href:NAV.link(x,ctx),t:e(x.label),variant:'inset',attrs:' data-nav-id="'+e(x.id)+'"'})).join('')+'</div>';}
function menuContext(){const [route,cd]=curHash().slice(2).split('?')[0].split('/');return ['my','gu','예산','의회','spot','biz'].includes(route)&&window.__URI__?.basic?.[cd]?{cd}:null;}
function openMenu(){
  if(menuOpen)return;
  const ctx=menuContext();
  const groups=[['기록','records'],['우리 동네','area'],['비교','tools'],['통계','stats']].map(([title,menu])=>[title,NAV.entries.filter(x=>x.menu===menu)]);
  const body='<nav aria-label="전체 메뉴" class="ia-menu">'+groups.map(([title,items])=>'<section><h3>'+title+'</h3>'+menuRows(items,ctx)+'</section>').join('')+'</nav>';
  menuOpen=true;document.getElementById('iaMenu')?.setAttribute('aria-expanded','true');
  const sh=sheet({title:'전체 메뉴',body,onClose(){menuOpen=false;document.getElementById('iaMenu')?.setAttribute('aria-expanded','false');}});
  sh.classList.add('ia-menu-sheet');
  sh.addEventListener('click',sheetDestination);
}
function sheetDestination(ev){
  const a=ev.target.closest('a[href]');if(!a||ev.metaKey||ev.ctrlKey||ev.altKey||ev.shiftKey||ev.button)return;
  ev.preventDefault();
  if(a.hash===location.hash){close();return;}
  // Use the pushed overlay slot as the destination, so Back returns directly to the origin.
  const pushed=CUR?.pushed,target=a.getAttribute('href');
  if(pushed){const st={...history.state,dgShellBack:true};delete st.uiSheet;history.replaceState(st,'');}
  close(true,true);
  if(pushed)location.replace(target);else location.hash=target;
}
/* 홈, 상단 검색, 휴대폰 검색이 같은 색인과 우선순위를 쓴다. */
const SEARCH_ICON = '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="m13.5 13.5 4.5 4.5"/></svg>';
const finderInitials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const roleOrder = ['#/대통령','#/의원','#/정부','#/단체장'];
const roleRank = item => {const i=item.person?roleOrder.findIndex(base=>item.href.startsWith(base)):-1;return i<0?roleOrder.length:i;};
function finderKey(raw){
  return raw.normalize('NFC').toLowerCase().replace(/[\s·・.,/_-]+/g,'')
    .replace(/(서울|부산|대구|인천|대전|광주|울산)(?:특별시|광역시|시(?!장))/g,'$1')
    .replace(/세종특별자치시/g,'세종시')
    .replace(/(경기|강원|전북|제주)(?:특별자치)?도/g,'$1')
    .replace(/(충|전|경)[청라상](남|북)도/g,'$1$2');
}
function finderCho(text){
  return text.replace(/[가-힣]/g,c=>finderInitials[Math.floor((c.charCodeAt(0)-0xac00)/588)]);
}
function finderAliases(item,words){
  if (!item.person){
    // 성수1가1동, 성수2가3동 등은 '성수동'으로도 찾는다.
    return words.at(-1).replace(/제?[\d·.]+가(?:제?\d+)?동$/,'동');
  }
  const [name,job]=words, area=(item.s||'').split(' · ')[0];
  if (job==='시·도지사'){
    const short=decodeURIComponent(item.href.split('/').at(-1));
    return area+(/도$/.test(area)?'지사':'장')+' '+short+(/도$/.test(area)?'도지사':'시장');
  }
  if (job==='의원') return name+' 국회의원';
  return area.replace(/[시군구]$/,'')+job;
}
function finderIndex(items){
  const index=[], seen=new Set();
  for (const item of items){
    if (seen.has(item.href)) continue;
    seen.add(item.href);
    const words=item.t.trim().split(/\s+/);
    const name=finderKey(item.person?words[0]:words.at(-1)), title=finderKey(item.t);
    const text=[item.k||item.t,item.person?item.s||'':'',finderAliases(item,words)].map(finderKey).join(' ');
    // 초성은 이름이나 동네 이름만 검색한다. '박정 의원'은 'ㅂㅈㅇ'의 일치 항목이 아니다.
    index.push({item, normal:[name,title,text], initials:[finderCho(name),item.person?'':finderCho(title),'']});
  }
  return index;
}
function finderMatches(index,query){
  const q=finderKey(query);
  if (!q) return [];
  const initials=/^[ㄱ-ㅎ]+$/.test(q);
  const terms=query.trim().split(/\s+/).map(finderKey).filter(Boolean);
  const split=terms.length>1 && terms.every(t=>t.length>1);
  const groups=[[],[],[]];
  for (const row of index){
    const [name,title,text]=initials?row.initials:row.normal;
    const score=name===q||title===q?8:name.startsWith(q)?6:title.startsWith(q)?5:
      initials?0:title.includes(q)?4:text.includes(q)?3:
      split && terms.every(t=>text.includes(t))?2:0;
    if (score) groups[row.item.person?0:1].push({item:row.item,score});
  }
  for (const entry of NAV.search(query)){
    const exact=[entry.title,entry.label,...entry.synonyms].some(t=>(initials?finderCho(finderKey(t)):finderKey(t))===q);
    groups[2].push({item:{t:entry.label,href:NAV.link(entry)},score:exact?9:4});
  }
  return groups.map((hits,i)=>({
    label:['정치인','동네','메뉴'][i],
    hits:hits.sort((a,b)=>b.score-a.score||roleRank(a.item)-roleRank(b.item)).slice(0,i===2?5:6)
  })).filter(g=>g.hits.length).sort((a,b)=>b.hits[0].score-a.hits[0].score);
}
let finderData;
/* 총리·장관은 검색을 처음 쓸 때만 받는다. 없으면 나머지 검색은 그대로 된다 */
function govSearchItems(){
  const version=typeof LOCAL_V==='undefined'?'':'?v='+LOCAL_V;
  return fetch('local/gov.json'+version).then(r=>r.ok?r.json():{seats:[]}).then(G=>G.seats.map(s=>{
    const t=s.name+' '+s.office+(s.act?' 직무대행':'');
    return {t,s:s.act?s.act+' · 장관 공석':s.since.replaceAll('-','.')+' 임명',k:[t,s.slug,s.dpm,...(s.alias||[])].join(' '),href:'#/정부/'+s.slug,person:1,photo:s.photo};
  })).catch(()=>[]);
}
function loadFinder(){
  if (!finderData) finderData=new Promise(resolve=>{
    const data=window.__URI__;
    if (!data?.basic || typeof localSearchItems!=='function'){
      resolve({index:[],error:'local'});
      return;
    }
    const extras=Object.entries(data.basic).map(([cd,b])=>({t:b.sido+' '+b.name,s:'지역 살림',href:'#/gu/'+cd}));
    for (const gu of Object.keys(data.seoulCommerce?.byCat?.['일반음식점']?.gu||{})){
      extras.push({t:'서울 '+gu,s:'상권 이야기',href:'#/biz/'+gu});
    }
    const gov=govSearchItems();
    localSearchItems(async(items,error)=>resolve({index:finderIndex(items.concat(await gov,extras)),error}));
  });
  return finderData;
}
function bindFinder(input,results,{inSheet=false}={}){
  const host=input.parentElement;
  let data, active=-1, composing=false, started=false, slowTimer;
  const status=document.createElement('span');
  status.className='finder-live';
  status.setAttribute('role','status');
  input.after(status);
  input.setAttribute('role','combobox');
  input.setAttribute('aria-controls',results.id);
  input.setAttribute('aria-autocomplete','list');
  input.setAttribute('aria-expanded','false');
  input.setAttribute('enterkeyhint','search');
  input.spellcheck=false;
  results.classList.add('finder-list');
  results.setAttribute('role','listbox');
  results.setAttribute('aria-label','검색 결과');
  /* 로그에는 검색어를 넣지 않는다. 어디서 열었고 결과가 있었는지, 어느 묶음의 몇 번째를 골랐는지만 남긴다 */
  const logPlace=()=>inSheet?'sheet':input.closest('.dg-home')?'home':'top';
  let logTimer, logged='';
  function logUse(query,count){
    clearTimeout(logTimer);
    if(query&&data&&query!==logged)logTimer=setTimeout(()=>{logged=query;window.dgTrack?.('search_used',{place:logPlace(),found:count>0});},1200);
  }
  function reset(){
    active=-1;
    input.removeAttribute('aria-activedescendant');
    status.textContent='';
  }
  function hide(){
    reset();
    results.hidden=true;
    input.setAttribute('aria-expanded','false');
  }
  function paint(){
    const query=input.value.trim();
    if (!inSheet && !query) return hide();
    reset();
    const groups=query ? finderMatches(data?.index||[],query) : [{
      label:'기록 바로가기',
      hits:NAV.entries.filter(x=>x.menu==='records').map(x=>({item:{t:x.label,href:NAV.link(x)}}))
    }];
    const note=!query?'':!data?'인물과 동네를 불러오는 중이에요.':
      data.error==='members'?'의원 명부를 가져오지 못했어요. 페이지를 새로고침해 주세요.':
      data.error?'인물과 동네 자료를 가져오지 못했어요. 페이지를 새로고침해 주세요.':
      !groups.length?'검색 결과가 없어요. 이름, 초성이나 동 이름을 확인해 주세요.':'';
    let count=0;
    results.innerHTML=groups.map(group=>
      '<div role="group" aria-label="'+group.label+'"><div class="finder-label" aria-hidden="true">'+group.label+'</div>'+
      group.hits.map(({item})=>{
        const portrait=item.photo?'<img src="'+e(item.photo)+'" alt="" width="34" height="40" loading="lazy">':'';
        return '<a role="option" tabindex="-1" aria-selected="false" id="'+results.id+'-'+count+++'" href="'+e(item.href)+'">'+
          portrait+'<span><strong>'+e(item.t)+'</strong>'+(item.s?'<small>'+e(item.s)+'</small>':'')+'</span></a>';
      }).join('')+'</div>'
    ).join('')+(note?'<p role="presentation" class="finder-note">'+note+'</p>':'');
    results.hidden=false;
    (inSheet?results.parentElement:results).scrollTop=0;
    input.setAttribute('aria-expanded','true');
    status.textContent=query?note||'검색 결과 '+count+'개':'';
    logUse(query,count);
  }
  function refresh(){
    if (!started){
      started=true;
      window.dgTrack?.('search_opened',{place:logPlace()});
      slowTimer=setTimeout(()=>{
        if (input.isConnected && !results.hidden && !data){
          const note=results.querySelector('.finder-note');
          if (note) note.textContent=status.textContent='명부를 불러오는 데 시간이 걸려요. 잠시만 기다려 주세요.';
        }
      },4500);
      loadFinder().then(value=>{
        clearTimeout(slowTimer);
        data=value;
        if (input.isConnected && !results.hidden && !composing) paint();
      });
    }
    paint();
  }
  input.addEventListener('focus',refresh);
  input.addEventListener('click',()=>{if (results.hidden && input.value) refresh();});
  input.addEventListener('compositionstart',()=>{composing=true;});
  input.addEventListener('compositionend',()=>{composing=false;if(document.activeElement===input)refresh();});
  input.addEventListener('input',refresh);
  input.addEventListener('keydown',ev=>{
    if (ev.isComposing || composing || ev.keyCode===229){
      if (ev.key==='Escape') ev.stopPropagation();
      return;
    }
    if (ev.ctrlKey || ev.altKey || ev.metaKey) return;
    if (ev.key==='Escape' && input.value){
      ev.preventDefault(); ev.stopPropagation();
      input.value='';
      paint();
      return;
    }
    if (results.hidden) return;
    const options=results.querySelectorAll('a');
    if (!options.length) return;
    if (ev.key==='Enter'){
      if (!input.value.trim() && active<0) return;
      ev.preventDefault();
      options[Math.max(active,0)].click();
    } else if (ev.key==='ArrowDown'||ev.key==='ArrowUp'){
      ev.preventDefault();
      options[active]?.setAttribute('aria-selected','false');
      active=ev.key==='ArrowDown'?(active+1)%options.length:active<=0?options.length-1:active-1;
      const option=options[active];
      option.setAttribute('aria-selected','true');
      input.setAttribute('aria-activedescendant',option.id);
      option.scrollIntoView({block:'nearest'});
    }
  });
  results.addEventListener('error',ev=>{if (ev.target.matches('img')) ev.target.remove();},true);
  results.addEventListener('click',ev=>{
    const a=ev.target.closest('a[role="option"]');if(!a)return;
    const group={정치인:'person',동네:'area'}[a.parentElement.getAttribute('aria-label')]||'menu';
    const query=input.value.trim();
    if(query&&query!==logged){clearTimeout(logTimer);logged=query;window.dgTrack?.('search_used',{place:logPlace(),found:true});}
    window.dgTrack?.('search_picked',{place:logPlace(),group,rank:[...results.querySelectorAll('a')].indexOf(a)+1});
  },true);
  results.addEventListener('mousedown',ev=>{if (ev.target.closest('a') && ev.button===0) ev.preventDefault();});
  if (!inSheet){
    host.addEventListener('focusout',ev=>{if (!host.contains(ev.relatedTarget)) hide();});
    results.addEventListener('click',ev=>{
      if (ev.target.closest('a')&&!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey&&!ev.altKey){
        input.value='';
        hide();
        input.blur();
      }
    });
  }
  return hide;
}
function openAppSearch(){
  const viewport=window.visualViewport;
  const resize=()=>{
    if (viewport && viewport.scale===1){
      sh.style.setProperty('--finder-height',viewport.height+'px');
      sh.style.setProperty('--finder-bottom',Math.max(0,innerHeight-viewport.height-viewport.offsetTop)+'px');
    }
  };
  const sh=sheet({
    title:'검색',
    body:'<div class="finder-field"><input id="iaSearchInput" type="search" autocomplete="off" placeholder="이름, 동네, 메뉴 검색" aria-label="이름, 동네, 메뉴 검색"></div><div id="iaSearchHits"></div>',
    onClose(){ viewport?.removeEventListener('resize',resize); viewport?.removeEventListener('scroll',resize); }
  });
  sh.classList.add('finder-sheet');
  viewport?.addEventListener('resize',resize);
  viewport?.addEventListener('scroll',resize);
  resize();
  const input=sh.querySelector('input');
  bindFinder(input,sh.querySelector('#iaSearchHits'),{inSheet:true});
  sh.addEventListener('click',sheetDestination);
  // 터치로 검색을 연 순간에 포커스를 줘야 휴대폰에서 자판도 함께 열린다.
  input.focus({preventScroll:true});
}
function header(){
  const hd=document.querySelector('header.top .wrap');if(!hd)return;
  let bk=document.getElementById('uiBack');
  if(!bk){bk=document.createElement('button');bk.id='uiBack';bk.type='button';bk.innerHTML=arrows+'<span></span>';hd.prepend(bk);bk.addEventListener('click',backFromShell);}
  let menu=document.getElementById('iaMenu');
  if(!menu){menu=document.createElement('button');menu.type='button';menu.id='iaMenu';menu.className='ia-icon';menu.setAttribute('aria-label','전체 메뉴');menu.setAttribute('aria-haspopup','dialog');menu.setAttribute('aria-expanded','false');menu.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';hd.insertBefore(menu,document.getElementById('themeBtn'));menu.addEventListener('click',openMenu);}
  let hub=document.getElementById('iaHubTitle');
  if(!hub){hub=document.createElement('span');hub.id='iaHubTitle';hd.insertBefore(hub,menu);}
  let search=document.getElementById('iaAppSearch');
  if(!search){search=document.createElement('button');search.type='button';search.id='iaAppSearch';search.className='ia-icon';search.setAttribute('aria-label','검색');search.setAttribute('aria-haspopup','dialog');search.innerHTML='<svg viewBox="0 0 20 20" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="m13.5 13.5 4.5 4.5"/></svg>';hd.insertBefore(search,menu);search.addEventListener('click',openAppSearch);}
  const entry=NAV.resolve(), path=curHash().split('?')[0].replace(/\/$/,'')||'#/';
  const sub=!isHub(entry,path), home=entry.id==='home';
  document.body.classList.toggle('ui-sub-on',sub);
  document.body.classList.toggle('ia-hub-on',!sub&&!home);
  hub.textContent=entry.title;search.hidden=home;
  /* 웹에서는 발언과 법안도 위쪽 탭이다. 그 첫 화면에는 경로를 두지 않고, 그 아래 화면은 탭 이름 밑에 둔다 */
  const inside=path.startsWith((entry.base||NAV.link(entry))+'/'), webTab=mode()==='web'&&isTabbed(entry);
  const parent=parentOf(entry), person=(entry.primary||isTabbed(entry))&&inside;
  const title=person?(document.title||entry.title).split(' · ')[0]:entry.id==='report'&&path!=='#/성적표'?'의정 활동표':entry.title;
  const text=bk.querySelector('span');if(text.textContent!==title)text.textContent=title;bk.setAttribute('aria-label','뒤로 · '+title);
  let nav=document.getElementById('iaPath');
  if(!nav){nav=document.createElement('nav');nav.id='iaPath';nav.className='ia-path';nav.setAttribute('aria-label','현재 경로');document.getElementById('app').before(nav);}
  nav.hidden=!sub||webTab&&!inside;
  const markup='<button type="button" class="ui-tbtn ia-path-back">'+arrows+'뒤로</button><a href="'+e(NAV.link(parent))+'">'+e(parent.title)+'</a><span aria-hidden="true">›</span><span aria-current="page">'+e(title)+'</span>';
  if(nav.innerHTML!==markup){nav.innerHTML=markup;nav.querySelector('button').addEventListener('click',backFromShell);}
  syncPrimary(entry.owner);
  window.dgTrackScreen?.();
}
function syncPrimary(owner){
  if(owner==='area')owner='home';   /* 앱에서 우리 동네는 홈에서 들어간다 */
  document.querySelectorAll('nav.tabs a[data-tab]').forEach(a=>{
    const item=NAV.primary.find(x=>x.owner===a.dataset.tab);if(!item)return;
    const href=NAV.link(item), on=item.owner===owner;
    if(a.getAttribute('href')!==href)a.setAttribute('href',href);
    a.classList.toggle('on',on);if(on){if(a.getAttribute('aria-current')!=='page')a.setAttribute('aria-current','page');}else if(a.hasAttribute('aria-current'))a.removeAttribute('aria-current');
  });
}
try{const ttl=document.querySelector('title');if(ttl)new MutationObserver(header).observe(ttl,{childList:true,characterData:true,subtree:true});}catch(_){}
addEventListener('hashchange',e=>{
  if(e.oldURL && !history.state?.dgShellBack && !previousEntry()){
    const old=new URL(e.oldURL);if(old.pathname===location.pathname&&old.hash!==location.hash&&window.navigation?.activation?.navigationType!=='traverse')history.replaceState({...history.state,dgShellBack:true},'');
  }
  setTimeout(header,0);
});
addEventListener('popstate',()=>setTimeout(header,0));

/* ---- 기기 모드와 그림 크기 ---- */
function mode(){ return document.documentElement.getAttribute("data-ui")==="web" ? "web" : "app"; }
function stage(){ var w = innerWidth, m = mode(); if (m==="app") return w < 360 ? "app-xs" : w < 600 ? "app" : w < 840 ? "app-wide" : "app-fold"; return w < 1024 ? "web-narrow" : w < 1360 ? "web" : "web-wide"; }
var VZ = {app:{hist:[310,72],histSm:[310,56],spark:[64,20],ticks:[64,20],cells:[310,56],bars:[310,80],band:[64,6],marks:[8,8],stack:[310,12],stackBig:[310,20],tiles:[334,372]},
          web:{hist:[560,120],histSm:[360,56],spark:[96,32],ticks:[120,32],cells:[560,140],bars:[560,154],band:[64,6],marks:[10,10],stack:[560,20],stackBig:[660,28],tiles:[520,330]}};
function vizSize(kind){ var m = mode(), a = (VZ[m]||VZ.app)[kind] || VZ.app[kind] || [310,72], w = a[0], h = a[1]; if (stage()==="app-xs" && (kind==="hist"||kind==="bars")) h = Math.min(h, 56); return {w:w, h:h, mode:m, stage:stage()}; }
/* ---- 상세를 어디에 그릴지: 앱은 해시 이동, 웹(과 폴드)은 같은 해시로 바꾸되 .pg-detail에 그림 ----
   UI.detailRenderers.push({test: /^#\/의원\//, render: function(route, el, pg){ ... }}) 로 웹 담당이 채워요 */
var detailRenderers = [];
function detailPane(){ var pg = document.querySelector("#app section.pg"); var d = pg && pg.querySelector(":scope > .pg-detail"); if (!d) return null; var cs = getComputedStyle(d); return cs.display==="none" ? null : {pg:pg, el:d}; }
function openDetail(route){
  var r = route; try{ r = decodeURIComponent(route); }catch(x){}
  var pane = detailPane(), rd = pane && detailRenderers.filter(function(x){ return typeof x.test==="function" ? x.test(r) : x.test.test(r); })[0];
  if (pane && rd){ try{ history.pushState(Object.assign({}, history.state||{}, {uiDetail:r}), "", route); }catch(x){} pane.el.setAttribute("data-empty","0"); rd.render(r, pane.el, pane.pg); header(); return "pane"; }
  location.hash = route; return "hash";
}
document.addEventListener("click", function(ev){ var a = ev.target.closest && ev.target.closest("a[data-act][href^=\"#\"]"); if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return; if (!detailRenderers.length || !detailPane()) return; ev.preventDefault(); openDetail(a.getAttribute("href")); });
/* 배경 비활성: 시트·겹침 창이 열려 있는 동안 */
function inertBg(on){ ["app","foot","iaPath"].forEach(function(id){ var el = document.getElementById(id); if (el){ if (on) el.setAttribute("inert",""); else el.removeAttribute("inert"); } }); ["header.top","nav.tabs"].forEach(function(q){ var el = document.querySelector(q); if (el){ if (on) el.setAttribute("inert",""); else el.removeAttribute("inert"); } }); }

/* ---- 사람 상세 공통 틀 (계약 2, 2026-12-05) ----
   UI.person({kind:'mem'|'head'|'gov', head:{photo,name,party,line,sub,tags:[],status:{tag,meta}|null}, viz:'html',
     stats:[{label,num,sub,tag,info}], trends:[{id,label,unit,kind,periods,values,sourceState}], rows:[{t,s,href|act,attrs}], acts:[{kind:'star'|'cmp'|'link'|'main',label,act,href,on,id}], src:'html'})
   → section.pg[data-pg="person"][data-kind] > .pg-hd/.pg-viz/.pg-stat/.pg-list/.pg-act/.pg-src
   동작은 붙이지 않아요. 누름은 data-act(행·행동)와 id로 부르는 쪽이 연결해요. */
var STAR_SVG = function(on){ return '<svg viewBox="0 0 20 20" width="22" height="22" fill="'+(on?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m10 2.8 2.3 4.7 5.2.8-3.8 3.6.9 5.1L10 14.6l-4.6 2.4.9-5.1L2.5 8.3l5.2-.8z"/></svg>'; };
var LINK_SVG = '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 12a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1"/><path d="M12 8a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1"/></svg>';
let personMountId = 0;
const personTabs = {
  mem:[['votes','표결 기록'],['bills','법안'],['speech','발언'],['assets','재산'],['news','뉴스'],['report','의정 활동표']],
  leader:[['pledges','약속'],['quotes','언론 발언'],['budget','살림'],['council','의회'],['people','다른 정치인'],['sources','자료와 기준']],
};
function personUrl(raw = location.hash) {
  const split = raw.indexOf('?');
  const path = split < 0 ? raw : raw.slice(0,split);
  const query = new URLSearchParams(split < 0 ? '' : raw.slice(split+1));
  return {path,query,key:query.get('panel') || 'summary'};
}
function personRecords(o) {
  const id = 'pst'+ ++personMountId, mem = o.kind === 'mem';
  const specs = [['summary','요약'], ...personTabs[mem?'mem':'leader']];
  const pid = k => id+'-p-'+(mem && (k==='votes' || k==='bills') ? 'engine' : k);
  const tabs = specs.map(([key,label],i) => {
    const hint = i && (mem || key!=='sources') ? String((o.rows||[])[i-1]?.s||'').replace(/<[^>]*>/g,'').trim() : '';
    return `<button class="ps-chip" role="tab" type="button" id="${id}-t-${key}" data-panel="${key}" aria-controls="${pid(key)}" aria-selected="${!i}" tabindex="${i?-1:0}"${hint?' title="'+e(hint)+'" aria-label="'+e(label+' · '+hint)+'"':''}><b>${label}</b></button>`;
  }).join('');
  const shells = specs.slice(1).filter(([k]) => !mem || k!=='bills').map(([key])=>`<section class="ps-panel" role="tabpanel" id="${pid(key)}" aria-labelledby="${id}-t-${key}" tabindex="0" hidden></section>`).join('');
  return [`<div class="ps-records"><div class="ps-strip"><div class="ps-chips" role="tablist" aria-label="${e(o.head.name)} 기록">${tabs}</div></div><section class="ps-panel ps-summary" role="tabpanel" id="${pid('summary')}" aria-labelledby="${id}-t-summary" tabindex="0">`,`</section>${shells}<span class="ps-live" role="status"></span></div>`];
}
function mountPersonTabs(root, opts) {
  const records = root.querySelector('.ps-records'), strip = records.querySelector('[role=tablist]');
  const tabs = [...strip.querySelectorAll('[role=tab]')], panels = [...records.querySelectorAll(':scope > [role=tabpanel]')];
  const cache = new Map(), live = records.querySelector('.ps-live'), events = new AbortController();
  let selected, generation = 0, disposed = false;
  const rail=strip.parentElement;
  function stepButton(direction) {
    const button=document.createElement('button');
    button.className='ps-step';
    button.type='button';
    button.hidden=true;
    button.innerHTML=CHEV;
    button.setAttribute('aria-label',direction<0?'앞쪽 기록 탭 보기':'뒤쪽 기록 탭 보기');
    button.addEventListener('click',()=>{
      const bounds=strip.getBoundingClientRect();
      const next=direction<0
        ? tabs.findLast(t=>t.getBoundingClientRect().left<bounds.left-1)
        : tabs.find(t=>t.getBoundingClientRect().right>bounds.right+1);
      if (!next) return;
      const rect=next.getBoundingClientRect();
      strip.scrollLeft+=direction<0 ? rect.right-bounds.right : rect.left-bounds.left;
    },{signal:events.signal});
    return button;
  }
  const prev=stepButton(-1), next=stepButton(1);
  rail.prepend(prev); rail.append(next);
  function updateEdges() {
    prev.disabled=strip.scrollLeft<=1;
    next.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-1;
  }
  function showButton(tab) {
    const r=tab.getBoundingClientRect(), s=strip.getBoundingClientRect();
    if(r.left<s.left) strip.scrollLeft+=r.left-s.left;
    else if(r.right>s.right) strip.scrollLeft+=r.right-s.right;
    updateEdges();
  }
  function fitTabs(){
    if(disposed || !rail.clientWidth) return;
    const first=tabs[0].getBoundingClientRect(), last=tabs.at(-1).getBoundingClientRect();
    const fits=last.right-first.left<=rail.clientWidth+1;
    prev.hidden=next.hidden=fits;
    const current=tabs.includes(document.activeElement) ? document.activeElement : tabs.find(t=>t.dataset.panel===selected);
    showButton(current||tabs[0]);
  }
  const resize=typeof ResizeObserver==='function'?new ResizeObserver(fitTabs):null;
  resize?.observe(rail);
  for(const t of tabs)resize?.observe(t);
  strip.addEventListener('scroll',updateEdges,{passive:true,signal:events.signal});
  fitTabs();
  function rove(tab,focus) {
    tabs.forEach(t=>t.tabIndex=t===tab?0:-1);
    if(focus)tab.focus({preventScroll:true});
    showButton(tab);
  }
  function replace(key) {
    const {path,query}=personUrl();
    if(key==='summary')query.delete('panel');else query.set('panel',key);
    const next=path+(query.size?'?'+query:'');
    if(next!==location.hash)history.replaceState(history.state,'',next);
  }
  /* 2026-12-06 소유자 지시: 칩을 누르면 아래 내용이 맨 위부터 보이게. 칩 줄이 화면 위로 지나가 있으면 칩 줄이 고정 머리 바로 아래에 오도록 올린다 */
  function alignStrip(){ try{
    let sc=strip.parentElement; while(sc && sc!==document.body){ const oy=getComputedStyle(sc).overflowY; if((oy==='auto'||oy==='scroll') && sc.scrollHeight>sc.clientHeight+1) break; sc=sc.parentElement; }
    const win=!sc||sc===document.body;
    if(!win){ let hb=0; document.querySelectorAll('header, .top, .web-top, nav.tabs').forEach(h=>{ const cs=getComputedStyle(h); if(cs.position!=='sticky'&&cs.position!=='fixed') return; const r=h.getBoundingClientRect(); if(r.height>0&&r.height<200&&r.top<=1&&r.bottom>hb) hb=r.bottom; }); const sr=sc.getBoundingClientRect(); if(sr.top<hb-1) window.scrollBy(0, sr.top-hb-8); }
    const base=win?0:sc.getBoundingClientRect().top; let top=base;
    document.querySelectorAll('header, .top, .ms-top, .ui-hd, .web-top, .web-sub, nav.tabs, .web-detail-bar').forEach(h=>{ if(strip.contains(h)||h.contains(strip)) return; const cs=getComputedStyle(h); if(cs.position!=='sticky'&&cs.position!=='fixed') return; const r=h.getBoundingClientRect(); if(r.height>0 && r.height<200 && r.top<=base+1 && r.bottom>top) top=r.bottom; });
    const st=strip.getBoundingClientRect().top; if(st >= top-1) return;
    const dy=st-top-8;
    if(win) window.scrollBy(0,dy); else sc.scrollBy(0,dy);
  }catch(x){} }
  async function select(key,reason) {
    const tab=tabs.find(t=>t.dataset.panel===key)||tabs[0];
    key=tab.dataset.panel;
    if (disposed || !root.isConnected || (selected===key && reason!=='retry')) return;
    const seq=++generation, panel=document.getElementById(tab.getAttribute('aria-controls'));
    selected=key; replace(key);
    tabs.forEach(t=>t.setAttribute('aria-selected',String(t===tab))); rove(tab,false);
    panels.forEach(p=>p.hidden=p!==panel); panel.setAttribute('aria-labelledby',tab.id);
    live.textContent='';
    if(!reason) alignStrip();
    if(key==='summary')return;
    if(reason!=='retry')window.dgTrack?.('panel_viewed',{kind:root.dataset.kind==='mem'?'member':'leader',panel:key});
    const isCurrent=()=>!disposed && root.isConnected && seq===generation;
    const engine=opts.engine?.(key,panel);
    if(!engine && cache.has(key) && reason!=='retry'){
      panel.setAttribute('aria-busy','false');
      return;
    }
    const busy=document.createElement('p'); busy.className='ui-fine ps-loading'; busy.textContent='기록을 불러오는 중이에요…';
    if(engine){panel.querySelector('.ps-tab-error')?.remove();panel.querySelector('.ps-loading')?.remove();panel.prepend(busy);}
    else panel.replaceChildren(busy);
    panel.setAttribute('aria-busy','true'); live.textContent=busy.textContent;
    try {
      if(engine)await engine;
      else {
        const content=document.createElement('div');
        // 기존 슬롯은 연결된 루트를 요구한다. 준비된 활성 패널에만 넣는다.
        panel.append(content);
        await opts.render(content,key,isCurrent);
        if(root.isConnected && !disposed && panel.contains(content))cache.set(key,content);
      }
      busy.remove(); if(isCurrent()){panel.setAttribute('aria-busy','false');live.textContent='기록을 불러왔어요';}
      if(!reason && isCurrent()) alignStrip();
    }catch(err){
      busy.remove(); if(!isCurrent())return;
      panel.setAttribute('aria-busy','false');live.textContent='기록을 불러오지 못했어요';
      const error=document.createElement('div');error.className='ps-tab-error';error.innerHTML='<p class="ui-fine">기록을 불러오지 못했어요.</p><button type="button" class="ui-btn">다시 시도</button>';
      error.querySelector('button').onclick=()=>{opts.retry?.();select(key,'retry');};
      if (opts.openFull) {
        const full=document.createElement('button');
        full.type='button';
        full.className='ui-btn';
        full.textContent='전체 기록 열기';
        full.onclick=()=>opts.openFull(key,full);
        error.append(full);
      }
      if (engine) panel.prepend(error); else panel.replaceChildren(error);
    }
  }
  strip.addEventListener('click',ev=>{const tab=ev.target.closest('[role=tab]');if(tab)select(tab.dataset.panel);},{signal:events.signal});
  strip.addEventListener('keydown',ev=>{
    const i=tabs.indexOf(ev.target);if(i<0 || ev.altKey || ev.ctrlKey || ev.metaKey)return;
    const n=ev.key==='Home'?0:ev.key==='End'?tabs.length-1:ev.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:ev.key==='ArrowRight'?(i+1)%tabs.length:-1;
    if(n>=0){ev.preventDefault();rove(tabs[n],true);}
  },{signal:events.signal});
  strip.addEventListener('focusout',ev=>{
    if(!strip.contains(ev.relatedTarget))tabs.forEach(t=>t.tabIndex=t.dataset.panel===selected?0:-1);
  },{signal:events.signal});
  const observer=new MutationObserver(()=>{if(!root.isConnected)api.dispose();});
  observer.observe(document.body,{childList:true,subtree:true});
  const api={select,dispose(){if(disposed)return;disposed=true;events.abort();resize?.disconnect();observer.disconnect();opts.dispose?.();cache.clear();}};
  root.personTabs=api;
  select(opts.initialKey || personUrl().key);
  return api;
}

/* 사람 상세의 포인트 색 = 정당색(2026-12-06 소유자 지시). 글자·테두리용은 바탕과 대비 4.5:1이 되도록 자동으로 진하게(밝은 테마)·밝게(어두운 테마) */
function hexRgb(h){ h = String(h||'').replace('#',''); if (h.length===3) h = h.replace(/./g,'function person(o){function person(o){'); var n = parseInt(h,16); return [n>>16&255, n>>8&255, n&255]; }
function rgbHex(c){ return '#'+c.map(function(v){ v = Math.max(0, Math.min(255, Math.round(v))); return (v<16?'0':'')+v.toString(16); }).join(''); }
function relLum(c){ var a = c.map(function(v){ v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); }); return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]; }
function contrastOf(a, b){ var x = relLum(a), y = relLum(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); }
function towards(c, t, k){ return c.map(function(v, i){ return v + (t[i]-v)*k; }); }
function readable(hex, bgHex, target){ var c = hexRgb(hex), bg = hexRgb(bgHex), dark = relLum(bg) < 0.2, to = dark ? [255,255,255] : [0,0,0]; for (var k = 0; k <= 1.0001; k += 0.05){ var m = towards(c, to, k); if (contrastOf(m, bg) >= (target||4.5)) return rgbHex(m); } return rgbHex(to); }
var PA_CACHE = {};
function partyAccent(party){ if (!party) return null; if (PA_CACHE[party]) return PA_CACHE[party]; var L = window.PCL && window.PCL[party], D = window.PCD && window.PCD[party]; if (!L || !D) return null; var lt = readable(L, '#FAF8F5'), dt = readable(D, '#1D1B17'), onL = contrastOf(hexRgb(lt), [255,255,255]) >= 4.5 ? '#FFFFFF' : '#14130F', onD = contrastOf(hexRgb(dt), [20,19,15]) >= 4.5 ? '#14130F' : '#FFFFFF'; var r = {light:L, dark:D, lightText:lt, darkText:dt, style:'--pa-l:'+L+';--pa-lt:'+lt+';--pa-lon:'+onL+';--pa-d:'+D+';--pa-dt:'+dt+';--pa-don:'+onD}; PA_CACHE[party] = r; return r; }
/* 2026-12-06: 웹 목록+상세에서 지금 열린 사람의 정당색을 문서 전체 변수(--hpa-*)로 올려, 명부 위 기록 입구(법안·회의 발언 등)도 같은 색을 쓰게 해요. 사람 상세가 없으면 지워요 */
(function(){ var K = ['l','lt','lon','d','dt','don'], q = 0; function sync(){ q = 0; var s = document.querySelector('section.pg[data-pg="person"][data-pa]'), r = document.documentElement; if (s){ K.forEach(function(k){ r.style.setProperty('--hpa-'+k, s.style.getPropertyValue('--pa-'+k)); }); r.setAttribute('data-hub-pa',''); } else if (r.hasAttribute('data-hub-pa')){ r.removeAttribute('data-hub-pa'); K.forEach(function(k){ r.style.removeProperty('--hpa-'+k); }); } } function kick(){ if (!q) q = requestAnimationFrame(sync); } function boot(){ var a = document.getElementById('app') || document.body; if (typeof MutationObserver!=='undefined') new MutationObserver(kick).observe(a, {childList:true, subtree:true}); kick(); } if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot(); addEventListener('hashchange', kick); })();
/* 같은 출처 iframe(엔진) 문서에 정당 포인트 색을 넣어요. scope: ':root'(인라인 패널) 또는 '#sheet'(전체 기록) */
function partyAccentInto(doc, party, scope){ try{ if (!doc || !doc.head) return; var s = doc.getElementById('dg-pa'); var pa = partyAccent(party); if (!pa){ if (s) s.remove(); return; } if (!s){ s = doc.createElement('style'); s.id = 'dg-pa'; doc.head.appendChild(s); } var sc = scope||':root'; s.textContent = sc+'{--accent:'+pa.lightText+';--accent2:'+pa.lightText+';--on:'+pa.light+'} :root[data-theme=dark] '+sc+',html.dark '+sc+'{--accent:'+pa.darkText+';--accent2:'+pa.darkText+';--on:'+pa.dark+'} @media (prefers-color-scheme: dark){ :root:not([data-theme=light]) '+(sc===':root'?'':sc)+'{--accent:'+pa.darkText+';--accent2:'+pa.darkText+';--on:'+pa.dark+'} }'; }catch(x){} }
function trendColumns(t, vals, fmt){
  const positive=vals.filter(Number.isFinite);
  const max=Math.max(...positive), peak=vals.indexOf(max), last=vals.findLastIndex(Number.isFinite);
  const latest=t.highlight ?? last, md=Number.isFinite(t.median)?t.median:null;
  const top=Math.max(1,max,md??0), steps=10**Math.floor(Math.log10(top));
  const step=t.unit==='원'?steps/2:Math.max(1,steps/2), limit=Math.ceil(top/(step*2))*step*2;
  const asPct=v=>v/limit*100;
  const first=vals.findIndex(Number.isFinite), middle=Math.floor((last-first)/2)+first;
  const ticks=new Set([first,middle,last]);
  const short=(v)=>t.unit==='원'&&limit>=1e12?Number((v/1e12).toFixed(2)).toLocaleString('ko-KR')+'조':fmt(v);
  const axisUnit=t.unit==='원'&&limit>=1e12?'조원':t.unit==='원'&&limit>=1e8?'억원':t.unit;
  const axis=v=>t.unit==='원'&&limit>=1e12?Number((v/1e12).toFixed(2)).toLocaleString('ko-KR'):t.unit==='원'&&limit>=1e8?Number((v/1e8).toFixed(1)).toLocaleString('ko-KR'):Number(v.toFixed(1)).toLocaleString('ko-KR');
  const html=vals.slice(first,last+1).map((v,offset)=>{
    const i=offset+first, label=t.periods[i];
    if(!Number.isFinite(v))return '<span class="pt-gap" aria-hidden="true"></span>';
    const mark=i===peak||i===last;
    const hit=label+' '+fmt(v);
    const crowded=i===peak&&peak!==last&&Math.abs(last-peak)<3&&Math.abs(asPct(max)-asPct(vals[last]))<22;
    return '<div class="pt-bin" style="--pt-height:'+asPct(v)+'%"><button class="pt-hit'+(i===latest?' latest':'')+(v===0?' zero':'')+'" type="button" data-trend-value="'+e(hit)+'" aria-label="'+e(hit)+'"><i aria-hidden="true"></i></button>'+(mark?'<b aria-hidden="true" class="pt-direct'+(i===first?' first':'')+(i===last?' last':'')+(crowded?' lift':'')+'">'+e(short(v))+'</b>':'')+'</div>';
  }).join('');
  return '<div class="pt-columns"><div class="pt-axis" aria-hidden="true"><span>'+e(axis(limit))+'</span><span>'+e(axis(limit/2))+'</span><span>0</span></div><div class="pt-bars" style="--pt-bins:'+(last-first+1)+'" role="group" aria-label="'+e(t.label+' · 가로축 기간 · 세로축 '+axisUnit)+'"><i class="pt-gridline" aria-hidden="true"></i>'+html+(md===null?'':'<i class="pt-median" style="bottom:'+asPct(md)+'%" aria-hidden="true"></i>')+'</div><span class="pt-unit">'+e(axisUnit)+'</span><div class="pt-time-labels" aria-hidden="true">'+[...ticks].map(i=>'<span>'+e(t.periods[i])+'</span>').join('')+'</div></div>'+(md===null?'':'<p class="pt-legend"><i aria-hidden="true"></i>전체 의원 분기 중앙값 '+e(fmt(md))+'</p>');
}
function trend(t){
  const vals=t.periods.map((_,i)=>Number.isFinite(t.values[i])?t.values[i]:null), obs=vals.filter(Number.isFinite);
  const fmt=v=>v===null?'자료 없음':t.unit==='원'?fmtWon(v):v.toLocaleString('ko-KR')+t.unit;
  const parts=t.parts||[], byTopic=t.kind==='topics';
  const state=t.sourceState||'ready';
  let body=t.meta?'<p class="vz-meta pt-meta">'+e(t.meta)+'</p>':'';
  if(t.note)body+='<p class="vz-meta pt-note">'+e(t.note)+'</p>';
  if(state==='loading')body+='<p class="vz-na pt-empty" role="status">자료를 불러오는 중이에요</p>';
  else if(byTopic&&parts.length)body+=vzBarsH(parts.map(p=>({...p,c:'var(--vz-me)'})),{suf:t.unit,label:parts.map(p=>p.k+' '+fmt(p.v)).join(', ')});
  else if(!byTopic&&obs.length)body+=trendColumns(t,vals,fmt);
  else body+='<p class="vz-na pt-empty">'+(t.total===0?'수록된 발언이 없어요':'자료 없음')+'</p>';
  const monthRows=t.periods.map((p,i)=>[p,vals[i]===null&&t.from&&p<t.from?'수집 전':fmt(vals[i])]);
  if(byTopic&&parts.length)monthRows.unshift(...parts.map(p=>[p.k,fmt(p.v)]));
  const table=state==='loading'?'':vzTable(t.label+(byTopic&&t.periods.length?' · 분야와 달별 기록':''),[byTopic?'분야·기간':'기간','값'],monthRows.length?monthRows:[['합계',t.total===0?fmt(0):'자료 없음']]);
  const n=t.total ?? null;
  const tool=!byTopic&&obs.length?'<p class="pt-tooltip" role="tooltip" hidden></p>':'';
  return vzCard({title:e(t.label),big:n!==null?e(fmt(n)):'',tag:t.tag?e(t.tag):null,body:body+tool,table,attrs:' data-trend="'+e(t.id)+'" data-trend-state="'+e(state)+'"'});
}
function showTrendValue(ev){
  const hit=ev.target.closest?.('[data-trend-value]');if(!hit)return;
  const tip=hit.closest('[data-trend]')?.querySelector('.pt-tooltip');if(!tip)return;
  tip.textContent=hit.dataset.trendValue;tip.hidden=false;
}
['pointermove','focusin','click'].forEach(type=>document.addEventListener(type,showTrendValue));
function person(o){
  o = o||{}; var h = o.head||{};
  var tags = [].concat(h.tags||[]).filter(Boolean);
  var pa = partyAccent(h.party);
  var s = '<section class="pg" data-pg="person" aria-label="'+e(h.name||'')+' 기록" data-kind="'+e(o.kind||'mem')+'"'+(pa ? ' data-pa style="'+pa.style+'"' : '')+'>';
  s += '<header class="pg-hd"><div class="fact-head"><div class="ui-phd">'+ph(h.photo, h.name, h.party, true)+'<div class="ui-tx"><h2 class="ui-q" style="margin:0">'+e(h.name||'')+'</h2>'+(h.line?'<span class="ui-s" style="white-space:normal">'+h.line+'</span>':'')+'</div></div>'+(h.media||'')+'</div>';
  if (h.sub) s += '<p class="ui-fine ps-sub">'+h.sub+'</p>';
  if (tags.length || h.status) s += '<div class="ui-tags" data-purpose="context">'+tags.map(tag).join('')+(h.status&&h.status.tag?tag(h.status.tag):'')+'</div>';
  if (h.status && h.status.meta) s += '<p class="vz-meta">'+h.status.meta+'</p>';
  if(o.tabs && o.external) s += '<a class="ps-external ui-tbtn" href="'+e(o.external)+'" target="_blank" rel="noopener noreferrer" aria-label="나무위키 (새 창)">나무위키 ↗</a>';
  s += '</header>';
  /* 구역 바로가기: 머리 바로 아래 칩 줄 (2026-12-06 소유자 지시). 짧은 보조 글(16자 이하)은 칩 안에, 긴 것은 aria-label·title로 */
  var rs = o.rows||[];
  const records = o.tabs && personRecords(o);
  if(records)s += records[0];
  if (!records && rs.length) s += '<nav class="pg-list ps-chips" aria-label="기록 바로가기">'+rs.map(function(r){ var sub = String(r.s||'').replace(/<[^>]*>/g,'').trim(), tt = String(r.t||'').replace(/<[^>]*>/g,'').trim(), ext = /target="_blank"/.test(r.attrs||''); var inner = '<b>'+r.t+'</b>'+(sub && sub.length<=16 && sub!=='새 창' ? '<em>'+e(sub)+'</em>' : '')+(ext ? '<span aria-hidden="true">↗</span>' : ''); var lab = ' aria-label="'+e(tt+(sub?' · '+sub:''))+'" title="'+e(sub)+'"'; var da = (r.act?' data-act="'+e(r.act)+'"':'')+(r.attrs||''); return r.href ? '<a class="ps-chip" href="'+e(r.href)+'"'+lab+da+'>'+inner+'</a>' : '<button class="ps-chip" type="button"'+lab+da+'>'+inner+'</button>'; }).join('')+'</nav>';
  if (o.viz) s += '<div class="pg-viz">'+o.viz+'</div>';
  var st = o.stats||[], trends = o.trends||[];
  if (st.length){
    s += '<div class="pg-stat">';
    if (st.length) s += '<div class="ui-3">'+st.map(function(c){ return '<div><em>'+c.label+(c.info?infoBtn(c.info, String(c.label).replace(/<[^>]*>/g,'')):'')+'</em>'+(c.num==null?'<b class="none">기록 없음</b>':'<b>'+c.num+'</b>')+(c.sub?'<span class="ui-3s">'+c.sub+'</span>':'')+(c.tag?'<span class="ui-tags pt-stat-tag">'+tag(c.tag)+'</span>':'')+'</div>'; }).join('')+'</div>';
    s += '</div>';
  }
  if(trends.length) s += '<section class="person-trends" aria-label="기간별 기록">'+trends.map(trend).join('')+'</section>';
  if(records) s += (o.src?'<div class="pg-src">'+o.src+'</div>':'')+records[1];
  var ac = o.acts||[];
  if (ac.length) s += '<div class="pg-act ps-act">'+ac.map(function(a){ var id = a.id ? ' id="'+e(a.id)+'"' : '', da = a.act ? ' data-act="'+e(a.act)+'"' : '';
    if (a.kind==='star') return '<button class="ui-btn sq'+(a.on?' on':'')+'" type="button"'+id+da+' aria-pressed="'+(!!a.on)+'" aria-label="'+e(a.label||('관심 '+(a.on?'해제':'담기')))+'">'+STAR_SVG(a.on)+'</button>';
    if (a.kind==='link') return a.href ? '<a class="ui-btn sq" href="'+e(a.href)+'"'+id+da+' aria-label="'+e(a.label||'링크')+'">'+LINK_SVG+'</a>' : '<button class="ui-btn sq" type="button"'+id+da+' aria-label="'+e(a.label||'링크 복사')+'">'+LINK_SVG+'</button>';
    if (a.kind==='cmp') return '<button class="ui-btn sm" type="button"'+id+da+' aria-pressed="'+(!!a.on)+'" style="flex:none">'+e(a.label||(a.on?'비교 담김':'비교 담기'))+'</button>';
    return a.href ? '<a class="ui-btn pri" href="'+e(a.href)+'"'+id+da+'>'+e(a.label)+'</a>' : '<button class="ui-btn pri" type="button"'+id+da+'>'+e(a.label)+'</button>'; }).join('')+'</div>';
  if (!records && o.src) s += '<div class="pg-src">'+o.src+'</div>';
  return s+'</section>';
}
window.UI = {NAV:NAV, recordSwitch:recordSwitch, recordCard:recordCard, SEARCH_ICON:SEARCH_ICON, bindFinder:bindFinder, sheetDestination:sheetDestination, trend:trend, j:j, e:e, factMedia:factMedia, factRegion:factRegion, metaLine:metaLine, ph:ph, speaker:speaker, psq:psq, row:row, rowIcon:rowIcon, rowLead:rowLead, big:big, three:three, chip:chip, seg:seg, empty:empty, acc:acc, sheet:sheet, close:close, info:info, partyAccent:partyAccent, partyAccentInto:partyAccentInto, note:note, infoBtn:infoBtn, read:read, tag:tag, src:src, foot:foot, toast:toast, header:header, syncPrimary:syncPrimary, openMenu:openMenu, CHEV:CHEV, DOWN:DOWN, INFO:INFO, isSheet:function(){ return !!CUR; }, person:person, mountPersonTabs:mountPersonTabs, personUrl:personUrl, STAR_SVG:STAR_SVG, LINK_SVG:LINK_SVG, mode:mode, stage:stage, vizSize:vizSize, openDetail:openDetail, detailRenderers:detailRenderers, detailPane:detailPane, inertBg:inertBg};
})();
