/* 정치인 도감: 웹 전용 레이아웃과 조작. 공통 슬롯·라우트·렌더러를 유지한다. */
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const web = () => UI.mode() === 'web';
  const root = document.documentElement;
  const hash = (value = location.hash) => { try { const path=decodeURIComponent(UI.personUrl(value).path); return /^#\/(의원|단체장)\//.test(path) ? path : decodeURIComponent(value); } catch { return value; } };
  const memberRoute = /^#\/의원\/([^/?]+)$/;
  const leaderRoute = /^#\/단체장\/(?:시도\/([^/?]+)|([^/?]+)(?:\/(\d+))?)(\/전체(?:\/([^/?]+))?)?$/;
  const leaderSummaryRoute = route => route.replace(/\/전체(?:\/[^/?]+)?$/,'');
  const isLeaderRecord = route => !!route.match(leaderRoute)?.[4];
  const rowQ = '[data-act="open-member"],[data-act="open-head"],[data-act="open-gov"],.mcard[data-cd]';
  const css = document.createElement('style');
  css.id = 'uiWebCss';
  css.textContent = `
html[data-ui="web"]{--web-width:min(calc(100% - 80px),1200px);--web-gap:24px;--web-pad:24px;--web-radius:16px;--web-surface:var(--panel);--web-sticky:calc(var(--navH,108px) + 20px)}
html[data-ui="web"] :is(header.top>.wrap,nav.tabs>.wrap,#app,#foot.wrap){width:var(--web-width);max-width:none;padding-inline:0}
html[data-ui="web"] header.top{background:var(--bg);z-index:41}
html[data-ui="web"] header.top>.wrap{height:63px;padding-block:0;gap:16px}
html[data-ui="web"] header.top .brand{display:flex!important;flex:none;font-size:19px;gap:8px;white-space:nowrap}
html[data-ui="web"] header.top :is(.bsub,#uiBack){display:none!important}
html[data-ui="web"] .webnav{display:flex;align-items:stretch;align-self:stretch;gap:clamp(8px,1.8vw,26px);min-width:0;margin-left:18px}
html[data-ui="web"] .webnav a{display:flex;align-items:center;position:relative;color:var(--ink2);font-size:15px;font-weight:650;white-space:nowrap;text-decoration:none;padding-inline:3px}
html[data-ui="web"] .webnav a:is(:hover,[aria-current]){color:var(--ink)}
html[data-ui="web"] .webnav a[aria-current]::after{content:'';position:absolute;height:3px;inset:auto 1px 0;background:var(--accent);border-radius:3px 3px 0 0}
html[data-ui="web"] #themeBtn{margin:0;flex:none}
html[data-ui="web"] .websearch{position:relative;min-width:0;flex:0 1 230px;margin-left:auto}
html[data-ui="web"] .websearch input{width:100%;height:38px;border:1px solid var(--rule);border-radius:8px;padding:0 32px 0 32px;background:var(--bg2);color:var(--ink);font:inherit;font-size:13px;text-overflow:ellipsis}
html[data-ui="web"] .websearch svg{position:absolute;top:11px;left:10px;pointer-events:none;color:var(--ink2)}
html[data-ui="web"] .websearch kbd{position:absolute;right:9px;top:8px;border:1px solid var(--rule);padding:0 5px;border-radius:4px;color:var(--ink2);pointer-events:none}
html[data-ui="web"] .websearch .sugg{position:absolute;z-index:2;top:calc(100% + 7px);min-width:280px;left:auto;right:0;border:1px solid var(--rule);background:var(--panel);border-radius:10px;max-height:50vh;overflow:auto}
html[data-ui="web"] .websearch .sugg:not([hidden]){display:block}
html[data-ui="web"] .websearch .sugg h2{font-size:12px;color:var(--ink2);background:var(--bg2);margin:0;padding:7px 13px}
html[data-ui="web"] nav.tabs>.wrap:not(.subnav){display:none!important}
html[data-ui="web"] nav.tabs{position:sticky;top:64px!important}
html[data-ui="web"] nav.tabs:has(.subnav[hidden]){border:0}
html[data-ui="web"] nav.tabs .subnav:not([hidden]){display:flex!important;min-height:43px;padding-block:0;align-items:stretch;gap:20px;border:0;background:var(--bg)}
html[data-ui="web"] nav.tabs .subnav a{margin:0;padding:0 4px;min-height:43px;border:0;border-bottom:2px solid transparent;border-radius:0;background:none;color:var(--ink2)}
html[data-ui="web"] nav.tabs .subnav a:is(:hover,.on){background:none;color:var(--ink);border-color:var(--accent)}
html[data-ui="web"] :is(#app,#foot){overflow-wrap:anywhere;word-break:keep-all}
html[data-ui="web"] #app{overflow-x:visible;padding-block:24px 48px}
html[data-ui="web"] #app :is(.ui-person,.ui-list,.ui-seg,.ui-hint,.ui-accs,.ui-cnt,.ui-fchips,#homeMine,.ui-more,.mxwrap){max-width:none}
html[data-ui="web"] #app :is(.pg,.web-person){display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--web-gap);align-items:start;grid-template-areas:'hd hd hd hd hd hd hd hd hd hd hd hd' 'viz viz viz viz viz viz viz viz viz viz viz viz' 'list list list list list list list list list list list list' 'side side side side side side side side side side side side' 'detail detail detail detail detail detail detail detail detail detail detail detail' 'act act act act act act act act act act act act'}
html[data-ui="web"] .pg-c{display:contents}
html[data-ui="web"] :is(.pg,.pg>.pg-c,.web-person)>.pg-hd{grid-area:hd;min-width:0}
html[data-ui="web"] :is(.pg,.pg>.pg-c,.web-person)>.pg-viz{grid-area:viz;min-width:0}
html[data-ui="web"] :is(.pg,.pg>.pg-c,.web-person)>.pg-list{grid-area:list;min-width:0}
html[data-ui="web"] :is(.pg,.pg>.pg-c,.web-person)>.pg-side{grid-area:side;min-width:0}
html[data-ui="web"] :is(.pg,.pg>.pg-c)>.pg-detail{grid-area:detail;min-width:0}
html[data-ui="web"] :is(.pg,.web-person)>:is(.pg-act,.ui-cta){grid-area:act;min-width:0}
html[data-ui="web"] #app .pg .ui-h1{font-size:clamp(25px,2.4vw,34px);letter-spacing:-.045em;line-height:1.22}
html[data-ui="web"] #app .pg .ui-h2{font-size:20px;letter-spacing:-.035em}
html[data-ui="web"] .pg:is([data-pg="asm"],[data-pg="head"]) .pg-list .rc[data-r="compact"]{--rh:56px}
html[data-ui="web"] #dgCmpBar{position:static;transform:none;max-width:100%;flex-wrap:wrap;margin:8px 0}
html[data-ui="web"] #dgCmpBar:not(.on){display:none}
html[data-ui="web"] #dgCmpBar .go{color:var(--bg);background:var(--ink2)}
html[data-ui="web"] .pg .vz-card:not([data-surface=editorial]){border-radius:var(--web-radius);padding:var(--web-pad);margin:0 0 16px;background:var(--web-surface)}
html[data-ui="web"] .pg .vz-cap{margin-bottom:16px;gap:6px;align-items:flex-start}
html[data-ui="web"] .pg .vz-title{font-size:18px;line-height:1.35}
html[data-ui="web"] .pg .vz-bignum{font-size:clamp(21px,2.1vw,30px);letter-spacing:-.04em}
html[data-ui="web"] .pg .vz-note{margin-top:12px;line-height:1.55}
html[data-ui="web"] .pg .vz-tbl{overflow:auto}
html[data-ui="web"] #app .pg[data-pg="home"]{grid-template-areas:'hd hd hd hd hd viz viz viz viz viz viz viz' 'list list list list list viz viz viz viz viz viz viz' 'side side side side side side side side side side side side';grid-template-rows:auto 1fr auto;row-gap:14px}
html[data-ui="web"] [data-pg="home"]>.pg-hd .searchbox{margin-top:0!important}
html[data-ui="web"] [data-pg="home"]>.pg-side{margin-top:10px}
html[data-ui="web"] [data-pg="home"]>.pg-side>.ui-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;border:0}
html[data-ui="web"] [data-pg="home"] .homemine{margin-top:0}
html[data-ui="web"] [data-pg="home"] .pg-hd .web-home-title{margin:0 0 14px;font-weight:800}
html[data-ui="web"] #app .pg:is([data-pg="asm"],[data-pg="head"]){grid-template-columns:minmax(0,400px) minmax(0,1fr);grid-template-areas:'hd viz' 'list viz' 'side viz';grid-template-rows:auto auto 1fr}
html[data-ui="web"] #app .pg:is([data-pg="asm"],[data-pg="head"]):has(>.pg-detail[data-empty="0"]){grid-template-areas:'hd detail' 'list detail' 'side detail'}
html[data-ui="web"] #app .pg:is([data-pg="asm"],[data-pg="head"])>.pg-detail[data-empty="1"]{display:block;grid-area:viz;width:0;height:0;overflow:hidden;pointer-events:none}
html[data-ui="web"] .pg:is([data-pg="asm"],[data-pg="head"]):has(>.pg-detail[data-empty="0"]) :is(.pg-viz#msViz,.pg-viz#hlViz){display:none}
html[data-ui="web"] .pg:is([data-pg="asm"],[data-pg="head"]) :is(#msViz,#hlViz){position:sticky;top:var(--web-sticky)}
html[data-ui="web"] .pg:is([data-pg="asm"],[data-pg="head"]) :is(#msViz,#hlViz) .vz-card:not([data-surface=editorial]){padding:clamp(16px,2.35vw,32px)}
html[data-ui="web"] #msViz .vz-svg{height:168px}
html[data-ui="web"] #hlViz .vz-bh{min-height:45px}
html[data-ui="web"] #app .pg .mgrid{grid-template-columns:minmax(0,1fr)}
html[data-ui="web"] :is([data-pg="asm"],[data-pg="head"]) [data-web-excluded]{display:none!important}
html[data-ui="web"] #app>.pg:is([data-pg="asm"],[data-pg="head"])>.pg-detail[data-empty="0"]{position:sticky;top:var(--web-sticky);max-height:calc(100dvh - var(--web-sticky) - 14px);overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;border:1px solid var(--rule);border-radius:var(--web-radius);background:var(--web-surface);padding:0 var(--web-pad) var(--web-pad)}
html[data-ui="web"] .web-detail-bar{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:12px;padding:10px var(--web-pad);margin:0 calc(-1 * var(--web-pad)) 16px;background:var(--web-surface);border-bottom:1px solid var(--rule2);color:var(--ink2);font-size:13px}
html[data-ui="web"] .web-detail-bar button{padding-inline:11px;min-height:34px}
html[data-ui="web"] .web-detail-body>.crumb{display:none}
html[data-ui="web"] .web-detail-body>#memSum{position:static;overflow:visible;background:none}
html[data-ui="web"] .web-detail-body>#memSum .ms-in{margin:0;padding:0;min-height:0;max-width:none;border:0;background:transparent}
html[data-ui="web"] .web-detail-body>#memSum .ms-top{display:none}
html[data-ui="web"] .web-detail-body{container-type:inline-size}
html[data-ui="web"] #app .web-detail-body .pg[data-pg="person"]:has(>.ps-records){grid-template-areas:"hd hd hd hd hd hd hd act act act act act" "records records records records records records records records records records records records"}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.ps-records{grid-area:records}
html[data-ui="web"] .ps-summary{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:12px;align-items:start}
html[data-ui="web"] .ps-summary>.pg-src{grid-column:1/-1}
html[data-ui="web"] .ps-summary>.pg-stat>.ui-3{grid-template-columns:minmax(0,1fr);margin:0}
html[data-ui="web"] .ps-summary>.pg-viz>.vz-card{margin:0}
html[data-ui="web"] .ps-summary>.pg-stat>.ui-3>div{min-width:0;border-inline:0;border-bottom:1px solid var(--rule2);text-align:start}
@container(max-width:540px){html[data-ui="web"] #app .web-detail-body .pg[data-pg="person"]:has(>.ps-records){grid-template-areas:"hd" "act" "records"}html[data-ui="web"] .ps-summary{grid-template-columns:minmax(0,1fr)}}
html[data-ui="web"] #app .web-detail-body .pg[data-pg="person"]{grid-template-columns:repeat(12,minmax(0,1fr));grid-template-areas:'hd hd hd hd hd hd hd act act act act act' 'list list list list list list list list list list list list' 'viz viz viz viz viz viz viz stat stat stat stat stat' 'src src src src src src src src src src src src';gap:14px 12px}
html[data-ui="web"] #app .web-detail-body .pg[data-pg="person"]>.pg-act{position:static;inset:auto;justify-self:end;align-self:start;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;padding:0;margin:0;background:none;border:0}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-act .ui-btn{min-height:36px;white-space:nowrap;padding-inline:10px}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-act .ui-btn.sq{width:38px;padding:0;flex:none}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-hd .ps-sub{margin-bottom:0}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-stat{grid-area:stat;min-width:0}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-stat>.ui-3{grid-template-columns:minmax(0,1fr);margin:0}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-stat>.ui-3>div{border-inline:0;min-width:0;text-align:start;padding:9px 13px}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-stat>.ui-3>div+div{border-top:1px solid var(--rule2)}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-stat>.ui-minis{display:grid;gap:5px;margin:8px 0 0}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-stat>.ui-minis>span{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-viz{margin-top:0}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-viz>.vz-card:not([data-surface=editorial]){margin:0;padding:16px}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-list>.ui-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;border:0}
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-src{grid-area:src;min-width:0}
@container(max-width:540px){
html[data-ui="web"] #app .web-detail-body .pg[data-pg="person"]{grid-template-columns:minmax(0,1fr);grid-template-areas:'hd' 'act' 'list' 'viz' 'stat' 'src'}
html[data-ui="web"] #app .web-detail-body .pg[data-pg="person"]>.pg-act{justify-self:start}
}
@container(max-width:487px){
html[data-ui="web"] .web-detail-body [data-pg="person"]>.pg-list>.ui-list{grid-template-columns:minmax(0,1fr)}
}
html[data-ui="web"] #app :is(.pg[data-pg="mem"],.web-detail-body .pg:is([data-pg="hd"],[data-pg="gov"])){grid-template-columns:minmax(0,1fr);grid-template-areas:'hd' 'act' 'viz' 'list' 'side' 'detail'}
html[data-ui="web"] #app .pg:is([data-pg="hd"],[data-pg="gov"]){grid-template-areas:'hd hd hd hd viz viz viz viz viz viz viz viz' 'act act act act viz viz viz viz viz viz viz viz' 'act act act act list list list list list list list list' 'side side side side side side side side side side side side';grid-template-rows:auto auto 1fr auto}
html[data-ui="web"] #app .pg[data-pg="dn"]{grid-template-areas:'hd hd hd hd hd viz viz viz viz viz viz viz' 'list list list list list viz viz viz viz viz viz viz' 'list list list list list side side side side side side side';grid-template-rows:auto auto 1fr;row-gap:8px}
html[data-ui="web"] .pg :is(.ms-cta,.ui-cta){position:static;max-width:none;background:none;flex-wrap:wrap;margin:6px 0 16px;padding:0;border:0}
html[data-ui="web"] .pg :is(.ui-cta-pad,.pg-act:empty,.pg-side:empty){display:none}
html[data-ui="web"] #app .pg[data-pg="map"] .umwrap{grid-template-columns:minmax(0,1fr) minmax(0,360px);gap:var(--web-gap)}
html[data-ui="web"] #app .pg[data-pg="map"] :is(#map-wrap,#upanel){border-radius:var(--web-radius);border:1px solid var(--rule);background:var(--web-surface)}
html[data-ui="web"] #app .pg[data-pg="map"] #upanel{padding:var(--web-pad)}
html[data-ui="web"] #app .pg[data-pg="map"] .web-map-clear{position:static;float:right;width:auto;height:28px;padding:0 6px}
html[data-ui="web"] .pg[data-pg="map"] #map{height:clamp(420px,calc(100dvh - 210px),650px)!important}
html[data-ui="web"] #app .pg[data-pg="map"] .map-jump{flex-wrap:wrap}
html[data-ui="web"] .pg[data-pg="match"]>.mxwrap{display:contents}
html[data-ui="web"] .pg[data-pg="match"] .mxreshd{display:contents}
html[data-ui="web"] #app .pg[data-pg="match"]{grid-template-areas:'hd hd hd hd hd hd hd hd hd hd hd hd' 'list list list list viz viz viz viz viz viz viz viz' 'list list list list results results results results results results results results' 'side side side side results results results results results results results results' 'foot foot foot foot foot foot foot foot foot foot foot foot';grid-template-rows:auto auto auto 1fr auto;row-gap:12px}
html[data-ui="web"] .pg[data-pg="match"] :is(.web-answers,#mxq){grid-area:list}
html[data-ui="web"] .pg[data-pg="match"] .mxreshd>.pg-viz{grid-area:viz;min-width:0}
html[data-ui="web"] .pg[data-pg="match"] .mxres2{grid-area:results;min-width:0}
html[data-ui="web"] .pg[data-pg="match"] .mxwrap>:is(.ui-accs,.mxmine,.mxsub,.rule-card:not(#mxq),.mxlast){grid-column:1/-1}
html[data-ui="web"] .pg[data-pg="match"] .mxreshd>:is(.mxtop,.ui-sub){grid-column:5/-1;margin:0!important}
html[data-ui="web"] .pg[data-pg="match"] .mxreshd>.mxtop{grid-row:1;justify-self:end;z-index:1;margin:0 0 0 18px!important}
html[data-ui="web"] .pg[data-pg="match"] .mxreshd>.ui-sub{display:none}
html[data-ui="web"] .pg[data-pg="match"] .mxreshd>:is(h2,.ui-fine,.muted){grid-column:1/5;grid-row:2;visibility:hidden;height:0;overflow:hidden}
html[data-ui="web"] .pg[data-pg="match"]:not(:has(.mxres2)) .mxreshd>:is(h2,.ui-fine,.muted){grid-column:1/-1;grid-row:auto;visibility:visible;height:auto}
html[data-ui="web"] .pg[data-pg="match"] .web-answers{border:1px solid var(--rule);padding:20px;border-radius:var(--web-radius);background:var(--web-surface);min-width:0}
html[data-ui="web"] .web-answers h2{margin:0 0 12px}
html[data-ui="web"] .web-answers ol{margin:0;padding-left:20px}
html[data-ui="web"] .web-answers li{margin-block:8px}
html[data-ui="web"] .web-answers small{display:block;color:var(--ink2)}
html[data-ui="web"] .pg[data-pg="match"] #mxq{grid-column:1/9}
html[data-ui="web"] .pg[data-pg="match"] .mxlast{grid-column:1/9}
html[data-ui="web"] .pg:is([data-pg="rep"],[data-pg="bud"]) :is(.pg-viz,.pg-list){width:100%;max-width:none}
html[data-ui="web"] .pg:is([data-pg="rep"],[data-pg="bud"]) .vz-svg{height:clamp(124px,13vw,170px)}
html[data-ui="web"] .pg[data-pg="rep"] .pg-viz{margin-block:16px}
html[data-ui="web"] .pg[data-pg="bud"]>.pg-viz{margin-top:16px}
html[data-ui="web"] .pg[data-pg="pick"] .rpick.web-picker{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--web-gap);margin-top:14px}
html[data-ui="web"] .web-picker .web-pick-column{min-width:0;min-height:224px;padding:18px;border:1px solid var(--rule);border-radius:var(--web-radius);background:var(--web-surface)}
html[data-ui="web"] .web-picker .web-pick-column h2{margin:0 0 14px}
html[data-ui="web"] .web-picker .vz-tile{min-width:0;min-height:36px;padding:0 2px}
html[data-ui="web"] .web-picker .rpgrid{grid-template-columns:repeat(2,minmax(0,1fr))!important;max-height:370px;overflow:auto;padding:2px}
html[data-ui="web"] .web-picker .rchgrid{display:block}
html[data-ui="web"] .web-picker .web-dongs{display:flex;gap:6px;flex-wrap:wrap;max-height:370px;overflow:auto;padding:2px}
html[data-ui="web"] .web-picker .web-dongs a{padding:7px 9px;border:1px solid var(--rule);border-radius:7px;background:var(--bg2);color:var(--ink)}
html[data-ui="web"] .web-picker .vz-tile[aria-current], html[data-ui="web"] .web-picker .rpb[aria-current]{border-color:var(--accent);background:var(--accent-soft);color:var(--ink)}
html[data-ui="web"] .web-picker .web-pick-empty{font-size:14px;color:var(--ink2);line-height:1.6}
html[data-ui="web"] .ui-sheet{top:0;bottom:0;left:auto;right:0;width:min(420px,100vw);max-height:none;border-radius:0;transform:translateX(100%);opacity:0}
html[data-ui="web"] .ui-sheet.on{transform:none;opacity:1}
html[data-ui="web"] .ui-sheet.web-pop{top:var(--web-pop-y);left:var(--web-pop-x);right:auto;bottom:auto;width:320px;max-height:min(560px,calc(100dvh - var(--web-pop-y) - 12px));border-radius:12px;transform:none}
html[data-ui="web"] .ui-dim.web-pop{background:transparent}
html[data-ui="web"] .ui-sheet .ui-grip{display:none}
html[data-ui="web"] .ui-sheet .ui-shd h2{font-size:19px}
html[data-ui="web"] .web-tip{position:fixed;z-index:130;pointer-events:none;max-width:240px;padding:7px 9px;color:var(--ink);background:var(--panel);border:1px solid var(--rule);border-radius:6px;font-size:13px;line-height:1.35}
html[data-ui="web"] .web-filter{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;color:var(--ink2)}
html[data-ui="web"] .pg :is([data-bin][role="button"],.vz-bh[role="button"]){cursor:pointer}
html[data-ui="web"] .pg :is([data-bin],.vz-bh)[aria-pressed="true"]{filter:drop-shadow(0 0 1px var(--accent));background:var(--accent-soft)}
html[data-ui="web"] .pg [data-bin][aria-pressed="true"]>rect{fill:var(--accent)}
html[data-ui="web"] :where(a,button,input,summary,[tabindex]):focus-visible{outline:2px solid var(--accent);outline-offset:2px;scroll-margin-top:calc(var(--navH,108px) + 12px)}
@media(min-width:1360px){html[data-ui="web"]{--web-width:min(calc(100% - 96px),1320px)}}
@media(max-width:824px){
html[data-ui="web"] [data-pg="home"]>.pg-side>.ui-list{grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}
}
@media(max-width:1023px){
html[data-ui="web"]{--web-width:min(calc(100% - 48px),720px);--web-gap:16px;--web-pad:18px}
html[data-ui="web"] header.top>.wrap{gap:9px}
html[data-ui="web"] .webnav{margin-left:0;gap:8px}
html[data-ui="web"] .webnav a{font-size:13px}
html[data-ui="web"] .websearch{flex-basis:160px}
html[data-ui="web"] #app .pg:is([data-pg="home"],[data-pg="asm"],[data-pg="head"],[data-pg="hd"],[data-pg="gov"],[data-pg="dn"],[data-pg="match"],[data-pg="asm"]:has(>.pg-detail[data-empty="0"]),[data-pg="head"]:has(>.pg-detail[data-empty="0"])){grid-template-columns:minmax(0,1fr);grid-template-areas:'hd' 'act' 'viz' 'detail' 'list' 'results' 'side' 'foot';grid-template-rows:none;row-gap:8px}
html[data-ui="web"] #app .pg:is([data-pg="asm"],[data-pg="head"])>.pg-detail[data-empty="0"]{position:static;max-height:none}
html[data-ui="web"] .pg:is([data-pg="asm"],[data-pg="head"]) :is(#msViz,#hlViz){position:static}
html[data-ui="web"] #app .pg[data-pg="map"] .umwrap{grid-template-columns:minmax(0,1fr)}
html[data-ui="web"] .pg[data-pg="home"]>.pg-side>.ui-list{grid-template-columns:repeat(2,minmax(0,1fr))}
html[data-ui="web"] .pg[data-pg="match"] .mxreshd>.mxtop{grid-row:5;grid-column:1;margin:0!important;justify-self:start}
html[data-ui="web"] .pg[data-pg="match"] :is(#mxq,.mxlast,.mxreshd>.ui-sub,.mxreshd>h2,.mxreshd>.ui-fine,.mxreshd>.muted){grid-column:1}
html[data-ui="web"] .pg[data-pg="match"]>.pg-hd{padding-right:0}
html[data-ui="web"] .pg .vz-fig:not(.vz-bh){max-width:480px}
html[data-ui="web"] .pg[data-pg="pick"] .rpick.web-picker{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:620px){
html[data-ui="web"]{--web-width:calc(100% - 28px);--web-gap:12px;--web-pad:14px;scroll-padding-bottom:0}
html[data-ui="web"] body{padding-bottom:0!important}
html[data-ui="web"] header.top>.wrap{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:51px 44px;column-gap:10px;row-gap:0;height:95px}
html[data-ui="web"] header.top .brand{font-size:16px;grid-area:1/1}
html[data-ui="web"] header.top .brand .dmark{width:24px;height:24px}
html[data-ui="web"] .websearch{grid-area:1/2;width:100%;margin:0}
html[data-ui="web"] .websearch input{padding-right:12px}
html[data-ui="web"] .websearch kbd{display:none}
html[data-ui="web"] .websearch .sugg{width:min(280px,calc(100vw - 32px));min-width:0;right:-34px}
html[data-ui="web"] #themeBtn{grid-area:1/3}
html[data-ui="web"] .webnav{grid-area:2/1/3/4;justify-content:space-between;gap:4px}
html[data-ui="web"] .webnav a{padding-inline:3px}
html[data-ui="web"] nav.tabs{top:96px!important}
html[data-ui="web"] nav.tabs .subnav:not([hidden]){gap:12px}
html[data-ui="web"] .pg[data-pg="home"]>.pg-side>.ui-list{grid-template-columns:minmax(0,1fr)}
html[data-ui="web"] .ui-sheet.web-pop{width:min(320px,calc(100vw - 24px))}
}
`;
  document.head.append(css);

  const app = $('#app');
  const top = $('header.top>.wrap');
  const primary = $('nav.tabs>.wrap:not(.subnav)');
  const nav = document.createElement('nav');
  nav.className = 'webnav';
  nav.setAttribute('aria-label', '주요 메뉴');
  const search = document.createElement('div');
  search.className = 'websearch';
  search.innerHTML = '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="m13.5 13.5 4.5 4.5"/></svg><input id="webSearch" type="search" placeholder="인물·동네 검색" aria-label="인물·동네 통합 검색" aria-keyshortcuts="/" aria-controls="webSearchResults" aria-expanded="false" autocomplete="off"><kbd aria-hidden="true">/</kbd><div id="webSearchResults" class="suggest sugg" hidden></div>';
  const searchInput = $('input', search);
  const results = $('.sugg', search);
  function syncTabs() {
    $$('a[data-tab]', primary).forEach((a, i) => {
      const href = a.getAttribute('href');
      let copy = nav.children[i];
      if (!copy) { copy = document.createElement('a'); nav.append(copy); }
      copy.setAttribute('href', href);
      copy.textContent = a.textContent;
      if (a.classList.contains('on')) copy.setAttribute('aria-current', 'page');
      else copy.removeAttribute('aria-current');
    });
  }
  new MutationObserver(syncTabs).observe(primary, {subtree:true, attributes:true, attributeFilter:['class','href','aria-current']});
  let searchItems = [];
  let searchLoaded = false;
  function closeSearch() { results.hidden = true; searchInput.setAttribute('aria-expanded', 'false'); }
  function drawSearch() {
    const q = searchInput.value.trim();
    if (!q) return closeSearch();
    const hits = searchItems.filter(x => (x.k || x.t).includes(q));
    const people = hits.filter(x => x.person).slice(0, 6);
    const places = hits.filter(x => !x.person).slice(0, 10 - people.length);
    const group = (label, rows) => rows.length ? `<h2>${label}</h2>` + rows.map(x => `<a href="${UI.e(x.href)}"><span>${UI.e(x.t)}</span><span class="muted">${UI.e(x.s)}</span></a>`).join('') : '';
    results.innerHTML = group('정치인',people) + group('지역·동네',places) || '<p class="ui-fine" style="padding:0 12px">검색 결과가 없어요</p>';
    results.hidden = false;
    searchInput.setAttribute('aria-expanded', 'true');
  }
  searchInput.addEventListener('focus', () => {
    if (!searchLoaded && typeof localSearchItems === 'function') {
      searchLoaded = true;
      searchItems = Object.entries(D.basic).map(([cd,b]) => ({t:`${b.sido} ${b.name}`, s:'지역 살림', href:`#/gu/${cd}`}));
      localSearchItems(items => { searchItems.push(...items); if (search.contains(document.activeElement)) drawSearch(); });
    }
    drawSearch();
  });
  searchInput.addEventListener('input', drawSearch);
  search.addEventListener('keydown', e => {
    const items = $$('a', results);
    if (e.key === 'Escape') { searchInput.value = ''; closeSearch(); searchInput.focus(); closeSearch(); e.preventDefault(); return; }
    if (results.hidden || !items.length) return;
    if (e.key === 'Enter' && e.target === searchInput) { items[0].click(); e.preventDefault(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const index = items.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1);
      (items[index] || searchInput).focus(); e.preventDefault();
    }
  });
  search.addEventListener('focusout', e => { if (!search.contains(e.relatedTarget)) closeSearch(); });
  results.addEventListener('click', e => { if (e.target.closest('a')) { searchInput.value = ''; closeSearch(); } });

  let active = null;
  let returnList = null;
  let fromRow = null;
  let lastHash = hash();
  const localSummary = () => typeof memSumRemove === 'function' && memSumRemove();
  function rowFor(pg, route) {
    route = leaderSummaryRoute(route);
    const member = route.match(memberRoute);
    const code = member && typeof memFind === 'function' ? memFind(member[1])?.cd : null;
    return $$(rowQ, pg).find(a => a.closest('.pg') === pg && (hash(a.getAttribute('href') || '') === route || (code && a.dataset.cd === code)));
  }
  function updateSelected() {
    if (!active) return;
    $$('[data-web-current]', active.pg).forEach(a => { a.removeAttribute('data-web-current'); a.removeAttribute('aria-current'); });
    const row = rowFor(active.pg, active.route);
    if (row) { row.dataset.webCurrent = '1'; row.setAttribute('aria-current', 'true'); }
  }
  function clearDetail(restoreFocus = false) {
    const old = active;
    if (!old) return;
    active = null;
    if ($('#memSum', old.el)) localSummary();
    old.el.replaceChildren(); old.el.dataset.empty = '1';
    $$('[data-web-current]', old.pg).forEach(a => { a.removeAttribute('data-web-current'); a.removeAttribute('aria-current'); });
    if (restoreFocus) {
      document.title = old.listTitle;
      const isUsable = el => el?.isConnected && el.getClientRects().length;
      const selected = isUsable(old.row) ? old.row : rowFor(old.pg, old.route);
      (isUsable(selected) ? selected : $('.pg-hd input', old.pg))?.focus();
    }
  }
  function backDetail() {
    if (!active) return;
    if (isLeaderRecord(active.route)) {
      const summary = leaderSummaryRoute(active.route);
      if (history.state?.webLeaderSummary === summary) history.back();
      else {
        const state = {...history.state};
        if (active.pushed) state.uiDetail = summary;
        else delete state.uiDetail;
        delete state.webLeaderSummary;
        history.replaceState(state, '', encodeURI(summary));
        switchLeaderDetail(summary);
      }
      return;
    }
    if (returnList && active.pushed) history.back();
    else {
      const base = active.pg.dataset.pg === 'head' ? '#/단체장' : '#/의원';
      history.replaceState(null, '', base);
      lastHash = base;
      clearDetail(true);
      setTabs(base);
    }
  }
  async function embedSummary(route, stage, focus = {}) {
    const name = route.match(memberRoute)[1];
    if (typeof renderMemberSummary !== 'function') {
      memSummary(name, {ret:active.base, viaLink:false, focusEl:active.row});
      const wrap = $('#memSum');
      if (wrap) embedLegacySummary(wrap,stage);
      return;
    }
    if (!$(':scope>.pg[data-pg="person"]',stage)) {
      await renderMemberSummary(name,stage,{
        onClose:backDetail,
        onFull(cd,tab,button) {
          if (active?.stage !== stage) return;
          const opener = button || (stage.contains(sheetAnchor) ? sheetAnchor : stage.contains(document.activeElement) ? document.activeElement : $('#msFull',stage));
          ENG.retSum = {name,ret:active.base,via:false,focusId:opener?.id,tab,opener,detailUrl:location.hash,scrollTop:active.el.scrollTop};
          openSheet(cd,tab,{replace:false,ret:active.base});
        },
      });
    }
    if (active?.stage !== stage || (!focus.focusId && !focus.focusTab && !focus.focusEl)) return;
    const id = focus.focusId && document.getElementById(focus.focusId);
    const tab = $$('[data-mtab]',stage).find(a => a.dataset.mtab === focus.focusTab);
    (stage.contains(focus.focusEl) ? focus.focusEl : stage.contains(id) ? id : tab || $('#msFull',stage))?.focus({preventScroll:true});
    if(focus.scrollTop)active.el.scrollTop=focus.scrollTop;
  }
  async function renderLeader(route, stage) {
    const m = route.match(leaderRoute);
    const kind = m[1] ? 'gov' : 'head', key = m[1] || m[2], idx = m[3] == null ? null : +m[3];
    try {
      if (m[4] && typeof renderLeaderFull === 'function') {
        await renderLeaderFull(kind,key,idx,null,stage);
        if (m[5] && active?.stage === stage) scrollLeaderSection(stage,m[5]);
        return;
      }
      if (!m[4] && typeof renderLeaderSummary === 'function') {
        await renderLeaderSummary(kind,key,idx,stage,{onFull:route => openLeaderRecord(route,stage)});
        return;
      }
      // 버전이 다른 조립본에서도 이전 단체장 기록을 잃지 않는다.
      const L = await loadLocal();
      if (!stage.isConnected || !web()) return;
      const cd = !m[1] ? key : ['세종','제주'].includes(key) ? `#${key}` : Object.keys(D.basic).find(id => govKeyOf(D.basic[id].sido) === key && L.index[id]);
      if (!cd || !L.index[cd]) throw new Error('지역 자료 없음');
      // drawMy는 동기 렌더. 기존 목록 DOM에 손대지 않고 같은 렌더를 상세 칸에 실행한다.
      const previous = APP;
      APP = stage;
      try { drawMy(L, cd, null, {only:kind,idx}); }
      finally { APP = previous; }
    } catch {
      if (stage.isConnected) stage.innerHTML = UI.empty('단체장 자료를 불러오지 못했어요', '연결을 확인하고 다시 열어 주세요');
    }
  }
  function showDetail(route, el, pg, returning = false) {
    const old = active;
    if (old && $('#memSum', old.el)) localSummary();
    const base = old?.base || returnList?.base || (pg.dataset.pg === 'head' ? '#/단체장' : '#/의원');
    const row = fromRow || rowFor(pg, route);
    fromRow = null;
    const full = isLeaderRecord(route);
    el.innerHTML = '<div class="web-detail-bar"><button class="ui-btn" type="button">'+(full?'요약으로':'목록으로')+'</button><span>'+(full?'전체 기록':'선택한 사람의 기록')+'</span></div><div class="web-detail-body"></div>';
    el.dataset.empty = '0';
    el.scrollTop = 0;
    const stage = $('.web-detail-body', el);
    const back = $('.web-detail-bar button', el);
    back.onclick = backDetail;
    const pushed = !!returnList && (history.state?.uiDetail === route || !!old?.pushed);
    active = {route, pg, el, base, row, stage, pushed, listTitle:old?.pg === pg ? old.listTitle : document.title,
      leaderOpener:old && leaderSummaryRoute(old.route) === leaderSummaryRoute(route) ? old.leaderOpener : null};
    if (pushed && history.state?.webDetailBase !== base) history.replaceState({...history.state,webDetailBase:base},'',location.href);
    lastHash = route;
    updateSelected();
    if (memberRoute.test(route)) embedSummary(route,stage).catch(() => {
      if (stage.isConnected) stage.innerHTML = UI.empty('의원 자료를 불러오지 못했어요','연결을 확인하고 다시 열어 주세요');
    });
    else renderLeader(route, stage).then(() => {
      if (!full && active?.stage === stage && active.leaderOpener) {
        const {id,href} = active.leaderOpener;
        const opener = (id && document.getElementById(id)) || (href && $$('a[href]',stage).find(a => hash(a.getAttribute('href')) === href));
        if (stage.contains(opener)) opener.focus({preventScroll:true});
        active.leaderOpener = null;
      }
    });
    if (!returning) back.focus({preventScroll:true});
  }
  function switchLeaderDetail(route) {
    if (!active || active.pg.dataset.pg !== 'head' || !leaderRoute.test(route) || active.route === route || leaderSummaryRoute(active.route) !== leaderSummaryRoute(route)) return false;
    showDetail(route, active.el, active.pg);
    setTabs(route);
    return true;
  }
  function scrollLeaderSection(stage, section) {
    const selectors = {
      약속:'section.pg > .pg-list', 발언:'details[data-sec="발언"]',
      살림:'details[data-sec="살림"],#psViz', 의회:'.fxslot[data-fx="council"],details[data-sec="살림"]',
      정치인:'details[data-sec="정치인"]', 기준:'details[data-sec="기준"]',
    };
    const tabs = $$('.ps-tabs [data-sec]',stage);
    if (!tabs.length || !selectors[section]) return false;
    // 첫 선택지(예산·의회 구역)를 먼저 찾고, 없으면 기록 묶음으로 간다.
    const target = selectors[section].split(',').map(selector=>$(selector,stage)).find(Boolean);
    if (!target) return false;
    if (target.matches('details')) target.open = true;
    tabs.forEach(tab=>tab.setAttribute('aria-selected',String(tab.dataset.sec === section)));
    const pane = stage.closest('.pg-detail'), bar = $('.web-detail-bar',pane);
    const offset = target.getBoundingClientRect().top;
    if (pane.scrollHeight > pane.clientHeight && getComputedStyle(pane).overflowY === 'auto') pane.scrollTop += offset - bar.getBoundingClientRect().bottom - 12;
    else window.scrollBy(0,offset - (parseFloat(getComputedStyle(root).getPropertyValue('--navH'))||108) - 12);
    return true;
  }
  function openLeaderRecord(value, stage) {
    const route = hash(value), summary = leaderSummaryRoute(route);
    if (!active || active.stage !== stage || !isLeaderRecord(route) || summary !== leaderSummaryRoute(active.route)) return false;
    if (route === active.route) return true;
    const replace = isLeaderRecord(active.route);
    if (!replace) {
      const node = stage.contains(sheetAnchor) ? sheetAnchor : stage.contains(document.activeElement) ? document.activeElement : null;
      active.leaderOpener = node && {id:node.id,href:node.hasAttribute('href') ? hash(node.getAttribute('href')) : null};
    }
    const state = {...history.state};
    if (active.pushed) state.uiDetail = route;
    if (!replace) state.webLeaderSummary = summary;
    history[replace?'replaceState':'pushState'](state,'',encodeURI(route));
    if (replace && scrollLeaderSection(stage,route.match(leaderRoute)[5])) {
      active.route = route; lastHash = route; return true;
    }
    return switchLeaderDetail(route);
  }
  const renderer = {
    test: route => web() && ((app.firstElementChild?.dataset.pg === 'asm' && memberRoute.test(route)) || (app.firstElementChild?.dataset.pg === 'head' && leaderRoute.test(route))),
    render: showDetail,
  };
  const originalPane = UI.detailPane;
  // UI의 내부 계약 함수는 첫 section.pg를 쓰고, CSS로 나머지 슬롯을 닫아 둔다.
  function openFromList(route, row) {
    const pane = originalPane();
    if (!pane || !renderer.test(hash(route))) return false;
    if (active?.route === hash(route)) { $('.web-detail-bar button', active.el)?.focus(); return true; }
    if (!active) returnList = {base:hash(), pg:pane.pg};
    fromRow = row;
    if (active) {
      const state = {...history.state};
      delete state.webLeaderSummary;
      if (active.pushed) state.uiDetail = hash(route);
      else delete state.uiDetail;
      history.replaceState(state, '', route);
      showDetail(hash(route), pane.el, pane.pg);
    } else UI.openDetail(route);
    return true;
  }
  const leaderListHash = '#/단체장';
  const leaderListGuard = /^#\/단체장\/?$/;
  let pendingLeader = null;
  function openLeaderOnMaster(h) {
    if (active?.route === h || pendingLeader?.route === h) return;
    const requested = {route:h};
    pendingLeader = requested;
    // 처음 진입 시 공통 라우터가 시작한 단독 렌더가 끝난 뒤 목록을 만든다.
    loadLocal().then(() => {
      if (pendingLeader !== requested || !web() || hash() !== h) return;
      if (app.firstElementChild?.dataset.pg !== 'head') {
        hideEngine(); app.dataset.native = '1';
        HL.seg = h.match(leaderRoute)[1] ? 'gov' : 'gu';
        renderHeadsList();
        requested.placeholder = app.firstElementChild;
      }
      setTabs(h);
      schedule();
    }).catch(() => { if (pendingLeader === requested) pendingLeader = null; });
  }
  function finishDirectLeader() {
    const h = hash();
    if (!leaderRoute.test(h) || active?.route === h || ENG.sheet) return;
    const pg = app.firstElementChild;
    const pane = pg?.dataset.pg === 'head' && $('.pg-detail',pg);
    if (!pane) {
      if (pendingLeader?.route === h && pendingLeader.placeholder && pendingLeader.placeholder !== pg) pendingLeader = null;
      openLeaderOnMaster(h); return;
    }
    pendingLeader = null;
    returnList = history.state?.uiDetail === h ? {base:history.state.webDetailBase || leaderListHash,pg} : null;
    showDetail(h,pane,pg);
  }
  function finishDirectMember(h) {
    if (!memberRoute.test(h) || ENG.sheet || (active?.route === h && active.pg.isConnected)) return;
    let pg = !app.hidden && $(':scope>section.pg[data-pg="asm"]',app);
    if (!pg) {
      hideEngine(); app.dataset.native = '1';
      renderAssembly();
      pg = $(':scope>section.pg[data-pg="asm"]',app);
    }
    if (!pg) return;
    if ($('#memSum')?.parentNode === document.body) localSummary();
    returnList = history.state?.uiDetail === h ? {base:history.state.webDetailBase || '#/의원',pg} : null;
    showDetail(h,$('.pg-detail',pg),pg);
    setTabs(h);
  }
  let patched = false;
  function patchRouter() {
    if (patched || typeof memSummary !== 'function' || typeof route0 !== 'function') return;
    patched = true;
    const originalStillOn = stillOn;
    // 공통 목록 로더의 경로 확인만 허용한다. 주소나 다른 렌더러의 경로 판정은 바꾸지 않는다.
    stillOn = function(pattern) {
      return (web() && pendingLeader?.route === hash() && pattern.source === leaderListGuard.source) || originalStillOn(pattern);
    };
    // 첫 라우터가 시작한 단독 요약의 비동기 완료가 웹 목록을 다시 덮지 않게 한다.
    if (typeof renderLeaderSummary === 'function') {
      const summaryIn = renderLeaderSummary;
      renderLeaderSummary = function(kind,key,idx,el,opt) {
        if (web() && el === app && leaderRoute.test(hash())) {
          finishDirectLeader();
          return Promise.resolve(null);
        }
        return summaryIn(kind,key,idx,el,opt);
      };
    }
    const summary = memSummary;
    // 전체 기록 엔진에서 돌아올 때 같은 요약을 같은 패널로 복원한다.
    memSummary = function(name, options) {
      if (web() && active?.route === `#/의원/${name}` && typeof renderMemberSummary === 'function') return embedSummary(active.route,active.stage,options);
      const result = summary.call(this, name, options);
      if (web() && active?.route === `#/의원/${name}` && !$('#memSum', active.stage)) {
        const wrap = $('#memSum');
        if (wrap) {
          embedLegacySummary(wrap, active.stage);
          if (active.pushed) history.replaceState({...history.state, uiDetail:active.route},'',location.href);
        }
      }
      return result;
    };
    const routeOriginal = route0;
    route0 = function(event) {
      const h = hash();
      if (!web() || ENG.sheet) return routeOriginal.call(this, event);
      if (leaderRoute.test(h)) { setTabs(h); return finishDirectLeader(); }
      if (memberRoute.test(h)) return finishDirectMember(h);
      return routeOriginal.call(this, event);
    };
  }
  function embedLegacySummary(wrap, stage) {
    if (wrap.parentNode === stage) return;
    stage.append(wrap);
    wrap.removeAttribute('aria-modal'); wrap.setAttribute('role','region');
    document.body.classList.remove('memsum-on'); UI.inertBg(false);
    wrap.addEventListener('keydown', e => { if (e.key === 'Tab' || e.key === 'Escape') e.stopImmediatePropagation(); }, true);
    const back = $('#msBack', wrap);
    if (back) {
      back.tabIndex = -1;
      back.style.cssText = 'position:absolute;width:1px;height:1px;padding:0;opacity:0;pointer-events:none';
      $('.ms-top', wrap).after(back);
      back.addEventListener('focus', () => $('.web-detail-bar button', active?.el || stage)?.focus({preventScroll:true}));
    }
  }
  addEventListener('popstate', () => {
    if (!web() || UI.isSheet() || (typeof ENG !== 'undefined' && ENG.sheet)) return;
    const h = hash();
    if (switchLeaderDetail(h)) return;
    if (returnList?.pg?.isConnected && h === returnList.base && active) {
      lastHash = h; clearDetail(true); setTabs(h);
    } else if (active?.route !== h && history.state?.uiDetail && returnList?.pg?.isConnected && renderer.test(h)) {
      showDetail(h, $('.pg-detail', returnList.pg), returnList.pg, true);
      setTabs(h);
    }
  }, true);
  addEventListener('hashchange', e => {
    // popstate 뒤 곧바로 /를 누른 경우 이미 연 검색 결과를 닫지 않는다.
    if (!search.contains(document.activeElement)) closeSearch();
    hideTip();
    if (!web()) return;
    const h = hash();
    const previous = hash(new URL(e.oldURL).hash);
    if (h === lastHash && (active?.route === h || (returnList?.pg?.isConnected && h === returnList.base)) && previous !== h) {
      e.stopImmediatePropagation(); UI.header(); return;
    }
    if (active?.route===h && previous===h) { $('.ps-records',active.stage)?.closest('[data-pg=person]')?.personTabs?.select(UI.personUrl().key); e.stopImmediatePropagation(); return; }
    if (switchLeaderDetail(h)) { e.stopImmediatePropagation(); return; }
    if (active && active.route !== h) { clearDetail(); returnList = null; }
    if (pendingLeader?.route !== h) pendingLeader = null;
    lastHash = h;
  }, true);

  document.addEventListener('click', e => {
    if (!web() || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const opener = e.target.closest('button,[data-info],a[href],[role="button"]');
    if (opener) {
      sheetAnchor = opener;
      setTimeout(() => { if (sheetAnchor === opener) sheetAnchor = null; },0);
    }
    const record = e.target.closest('.web-detail-body a[href]');
    if (record && active && isLeaderRecord(active.route) && hash(record.getAttribute('href')) === leaderSummaryRoute(active.route)) {
      e.preventDefault(); e.stopImmediatePropagation(); backDetail(); return;
    }
    if (record && openLeaderRecord(record.getAttribute('href'),active?.stage)) {
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    const namesake = e.target.closest('.web-detail-body :is(#memSum,[data-kind="mem"]) a[href^="#/의원/"]');
    if (namesake && active && memberRoute.test(hash(namesake.getAttribute('href')))) {
      e.preventDefault(); e.stopImmediatePropagation();
      const route = hash(namesake.getAttribute('href'));
      history.replaceState({...history.state, ...(active.pushed ? {uiDetail:route} : {})},'',namesake.getAttribute('href'));
      showDetail(route, active.el, active.pg); return;
    }
    const a = e.target.closest(rowQ);
    if (a && !e.target.closest('[data-star],[data-cmp]') && a.closest('.pg')?.matches('[data-pg="asm"],[data-pg="head"]')) {
      let route = a.getAttribute('href');
      if (!route && a.dataset.cd) {
        const member = memFind(a.dataset.cd);
        route = member ? memHref(member) : `#/의원/${encodeURIComponent(a.dataset.cd)}`;
      }
      if (route && openFromList(route, a)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    }
    const item = e.target.closest('#msViz [data-bin],#hlViz .vz-bh');
    if (item) toggleFilter(item);
  }, true);

  // 공통 목록 입력의 지연 콜백이 웹 탭 전환 뒤 제거된 목록을 그리지 않도록 한다.
  let assemblySearchTimer;
  document.addEventListener('input', e => {
    const q = e.target;
    if (!web() || q.id !== 'msq') return;
    const box = q.closest('#mcards');
    if (!box?.__redraw) return;
    e.stopPropagation();
    clearTimeout(assemblySearchTimer);
    assemblySearchTimer = setTimeout(() => {
      if (!web() || !q.isConnected || !box.contains(q)) return;
      MS.q = q.value;
      MS.lim = 20;
      box.__redraw();
    },150);
  },true);

  let sheetAnchor = null;
  let modal = null;
  const focusable = 'a[href],button,input:not([type="hidden"]),select,textarea,summary,[tabindex],[contenteditable="true"]';
  const canFocus = el => el?.isConnected && !el.closest('[inert],[hidden]') && el.getClientRects().length && getComputedStyle(el).visibility === 'visible';
  function tabbables(sheet) {
    return $$(focusable,sheet).filter(el => !el.matches(':disabled') && el.tabIndex >= 0 && canFocus(el))
      .sort((a,b) => (a.tabIndex || Infinity) - (b.tabIndex || Infinity));
  }
  function restoreOpener(record) {
    if (UI.isSheet() || !web() || ENG.sheet) return;
    // 공통 close()는 memSum을 모달로 취급한다. 웹 인라인 요약은 배경을 잠그지 않는다.
    if ($('.web-detail-body #memSum')) UI.inertBg(false);
    const {opener,id,attributes,scope} = record;
    const replacement = id && document.getElementById(id);
    const equivalent = attributes.length && scope?.isConnected && $$(focusable,scope).find(el => attributes.every(([key,value]) => el.getAttribute(key) === value) && canFocus(el));
    [opener,replacement,equivalent,active && $('.web-detail-bar button',active.el)].find(canFocus)?.focus({preventScroll:true});
  }
  function registerSheet(sheet, opener) {
    if (!web() || modal?.sheet === sheet) return;
    if (modal?.sheet.contains(opener)) opener = modal.opener;
    const record = {sheet,opener,id:opener?.id,scope:opener?.closest('.pg-detail,.pg') || app,
      attributes:['data-pl','data-info','aria-label'].filter(key => opener?.hasAttribute(key)).map(key => [key,opener.getAttribute(key)])};
    modal = record;
    placeSheet(sheet,opener);
    const observer = new MutationObserver(() => {
      if (sheet.classList.contains('on') || (modal === record && UI.isSheet())) return;
      observer.disconnect();
      if (modal === record) { modal = null; restoreOpener(record); }
    });
    observer.observe(sheet,{attributes:true,attributeFilter:['class']});
  }
  const baseSheet = UI.sheet;
  UI.sheet = function(options) {
    const opener = sheetAnchor || document.activeElement;
    const sheet = baseSheet(options);
    registerSheet(sheet,opener);
    return sheet;
  };
  // data-info는 UI.sheet 공개 메서드가 아닌 공통 내부 메서드로 시트를 연다.
  const sheetInsertion = new MutationObserver(records => {
    if (!web()) return;
    if (!UI.isSheet()) {
      if (modal && !modal.sheet.isConnected) { const record = modal; modal = null; restoreOpener(record); }
      return;
    }
    for (const {addedNodes} of records) for (const sheet of addedNodes) {
      if (sheet.nodeType === 1 && sheet.matches('.ui-sheet')) registerSheet(sheet,sheetAnchor || document.activeElement);
    }
  });
  sheetInsertion.observe(document.body,{childList:true});
  document.addEventListener('focusin', e => {
    if (!web() || !modal || !UI.isSheet() || modal.sheet.contains(e.target)) return;
    ($('.ui-shd h2',modal.sheet) || modal.sheet).focus({preventScroll:true});
  },true);
  function placeSheet(sheet, opener) {
    if (!opener?.isConnected || !opener.matches('[id^="msCh"],[id^="hlCh"],[data-info],#psProf')) return;
    const r = opener.getBoundingClientRect();
    sheet.style.setProperty('--web-pop-x', `${Math.max(12, Math.min(r.left, innerWidth - 332))}px`);
    const y = r.bottom + 8;
    sheet.style.setProperty('--web-pop-y', `${y < innerHeight - 250 ? y : Math.max(12, r.top - Math.min(360, r.top - 12))}px`);
    sheet.classList.add('web-pop');
    sheet.previousElementSibling?.classList.add('web-pop');
  }

  const tip = document.createElement('div');
  tip.id = 'webVizTip'; tip.className = 'web-tip'; tip.hidden = true;
  tip.setAttribute('role','tooltip');
  let tipTarget = null;
  const marks = '#app .pg :is([data-web-mark],[data-bin],.vz-bh,.vz-fig [data-tip],.vz-stk i[title],.vz-units li[title],svg rect:has(>title),svg circle:has(>title),svg path:has(>title),svg polygon:has(>title))';
  function labelFor(el) {
    if (el.matches('.vz-bh')) return `${$('.vz-bhk',el)?.textContent} · ${$('.vz-bhv',el)?.textContent}`;
    return el.dataset.webTip || el.dataset.tip || $(':scope>title', el)?.textContent || el.getAttribute('title') || '';
  }
  function showTip(el, x, y) {
    const text = labelFor(el);
    if (!text) return;
    if (tipTarget !== el) hideTip();
    tipTarget = el; tip.textContent = text; tip.hidden = false;
    el.setAttribute('aria-describedby', tip.id);
    const r = el.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const px = x ?? (r.left+r.width/2), py = y ?? r.top;
    tip.style.left = `${Math.max(8,Math.min(px+10, innerWidth-w-8))}px`;
    tip.style.top = `${py-h-10 > 4 ? py-h-10 : Math.min(innerHeight-h-6, py+14)}px`;
  }
  function hideTip() {
    if (tipTarget?.getAttribute('aria-describedby') === tip.id) tipTarget.removeAttribute('aria-describedby');
    tipTarget = null; tip.hidden = true;
  }
  document.addEventListener('pointerover', e => { if (web()) { const el=e.target.closest(marks); if (el) showTip(el,e.clientX,e.clientY); } });
  document.addEventListener('pointerout', e => { if (tipTarget && !tipTarget.contains(e.relatedTarget) && document.activeElement !== tipTarget) hideTip(); });
  document.addEventListener('focusin', e => { if (web()) { const el=e.target.closest(marks); if (el) showTip(el); } });
  document.addEventListener('focusout', e => { if (tipTarget === e.target) hideTip(); });
  addEventListener('scroll', () => {
    if (!tipTarget) return;
    if (document.activeElement === tipTarget) showTip(tipTarget);
    else hideTip();
  }, {capture:true,passive:true});

  const memberMeasure = {
    prop: [m=>m.pn,false], rate:[m=>m.pn ? (m.pr||0) : null,true],
    speech:[m=>m.sp,false], ptt:[m=>m.pt,false], news:[m=>m.nw,false],
    defect:[m=>m.cdn>=20 ? (m.cdef||0) : null,true],
    part:[m=>m.tot ? m.part : null,true],
  };
  let filter = null;
  function signature(kind) {
    return kind === 'asm' ? JSON.stringify([MS.sort,MS.q,MS.party,MS.sido,MS.star,MS.big]) : JSON.stringify([HL.seg,HL.q,HL.party,HL.sido]);
  }
  function clearFilter() {
    if (!filter) return;
    const old = filter; filter = null;
    $$('[data-web-excluded]', old.pg).forEach(row => row.removeAttribute('data-web-excluded'));
    $('.web-filter', old.pg)?.remove();
    if (old.kind === 'asm' && MS.lim === 10000) {
      MS.lim = old.limit;
      if (old.pg.isConnected) $('#mcards',old.pg)?.__redraw?.();
    }
    if (old.kind === 'head' && old.pg.isConnected && HL.more !== old.limit && signature('head') === old.sig) {
      $(`[data-hseg="${HL.seg}"]`,old.pg)?.click();
      for (let i=0, more; i<old.limit && (more=$('#hlMore',old.pg)); i++) more.click();
    }
  }
  async function toggleFilter(item) {
    const pg = item.closest('.pg');
    const kind = pg.dataset.pg;
    const key = item.dataset.bin ?? $('.vz-bhk',item)?.textContent;
    if (filter?.key === key && filter.pg === pg) { clearFilter(); return; }
    const before = filter?.pg === pg ? filter.limit : null;
    clearFilter();
    const state = {pg, kind, key, label:labelFor(item).split(' · ')[0], sig:signature(kind), limit:before ?? (kind === 'asm' ? MS.lim : HL.more), pass:null};
    filter = state;
    if (kind === 'asm') {
      const M = await loadMembers();
      if (filter !== state || !pg.isConnected) return;
      const [get,pct] = memberMeasure[MS.sort.replace(/_a$/,'')] || memberMeasure.part;
      const max = pct ? 100 : Math.max(1,...M.list.map(get).filter(Number.isFinite));
      state.pass = new Set(M.list.filter(m => Number.isFinite(get(m)) && Math.max(0,Math.min(9,Math.floor(get(m)/max*10))) === +key).flatMap(m => [hash(memHref(m)),m.cd]));
      MS.lim = 10000; $('#mcards', pg)?.__redraw?.();
    } else {
      const L = await loadLocal();
      if (filter !== state || !pg.isConnected) return;
      const pass = HL.seg === 'gov'
        ? (D.govs||[]).filter(g => (g.pledges||[]).some(p => (PL_MAP[p.cat]||p.cat) === key)).map(g => hash(govHref(g.key)))
        : headUniq(L).filter(z => (z.x.pledges||[]).some(p => plCats(p.t).includes(key))).map(z => hash(headHref(z.cd,z.i)));
      state.pass = new Set(pass);
      for (let i=0, more; i<20 && (more=$('#hlMore',pg)); i++) more.click();
    }
    applyFilter();
    const current = $$(kind === 'asm' ? '#msViz [data-bin]' : '#hlViz .vz-bh', pg).find(x => (x.dataset.bin ?? $('.vz-bhk',x)?.textContent) === key);
    if (current && item !== current) current.focus({preventScroll:true});
  }
  function applyFilter() {
    if (!filter) return;
    const s = filter;
    if (!s.pg.isConnected || signature(s.kind) !== s.sig) return clearFilter();
    if (!s.pass) return;
    const items = $$(s.kind === 'asm' ? '#msList :is([data-act="open-member"],.mcard[data-cd])' : '#hlout [data-act]', s.pg);
    let count = 0;
    for (const row of items) {
      const on = s.pass.has(hash(row.getAttribute('href') || row.dataset.cd || ''));
      row.toggleAttribute('data-web-excluded', !on);
      if (on) count++;
    }
    let status = $('.web-filter',s.pg);
    if (!status) {
      status = document.createElement('p'); status.className = 'web-filter';
      status.innerHTML = '<span aria-live="polite"></span><button class="ui-tbtn" type="button">그림 필터 해제</button>';
      $('button',status).onclick = clearFilter;
      $(s.kind==='asm' ? '#msCnt' : '#hlCnt',s.pg)?.after(status);
    }
    const text = `${s.label} · 선택 결과 ${count}명`;
    if ($('span',status).textContent !== text) $('span',status).textContent = text;
    $$(s.kind==='asm' ? '#msViz [data-bin]' : '#hlViz .vz-bh',s.pg).forEach(item => item.setAttribute('aria-pressed', String((item.dataset.bin ?? $('.vz-bhk',item)?.textContent) === s.key)));
  }
  function decorateMarks() {
    for (const el of $$(marks)) {
      if (el.dataset.webMark || !labelFor(el)) continue;
      el.dataset.webMark = '1';
      const native = $(':scope>title',el);
      el.dataset.webTip = labelFor(el);
      if (native) native.remove();
      if (el.hasAttribute('title')) el.removeAttribute('title');
      el.setAttribute('aria-label',el.dataset.webTip);
      el.setAttribute('tabindex','0');
      if (el.closest('#hlViz,#msViz')) { el.setAttribute('role','button'); el.setAttribute('aria-pressed','false'); }
    }
  }
  const pickRuns = new WeakSet();
  async function buildPicker(box) {
    if (pickRuns.has(box)) return;
    pickRuns.add(box);
    const L = await loadLocal();
    if (!box.isConnected || !web()) return;
    const q = new URLSearchParams(location.hash.split('?')[1] || '');
    const sido = RP_SIDO.includes(q.get('sido')) ? q.get('sido') : '';
    const cd = D.basic[q.get('cd')]?.sido === sido ? q.get('cd') : '';
    const regions = sido ? Object.keys(D.basic).filter(k => D.basic[k].sido === sido && L.index[k]).sort((a,b)=>D.basic[a].name.localeCompare(D.basic[b].name,'ko')) : [];
    const regionURL = sd => ['세종','제주'].includes(sd) ? myHref(`#${sd}`) : `#/my?sido=${encodeURIComponent(sd)}`;
    const districtURL = id => `${regionURL(sido)}&cd=${encodeURIComponent(id)}`;
    const tiles = vzTiles(RP_SIDO.map(s => ({key:s,name:s,col:RP_TILE[s]?.[0] ?? 0,row:RP_TILE[s]?.[1] ?? 5,on:s===sido})),{label:'시·도 고르기, 지도처럼 놓은 칸'});
    const districts = regions.map(id => {
      const b = D.basic[id], n = L.index[id].length, g = b.report?.grade;
      return `<button class="rpb rc" data-r="inset" type="button" data-web-district="${UI.e(id)}" ${id===cd?'aria-current="true"':''} aria-label="${UI.e(b.name)}"><b>${UI.e(b.name)}</b><span class="muted">지역구 ${n}곳</span>${g?`<i class="rpg" title="세금 성적표 ${UI.e(g)}등급" style="background:${GRADE_FILL[g]}"></i>`:''}</button>`;
    }).join('');
    const dongs = cd ? [...new Set(L.index[cd].flatMap(d=>d.dongs))].sort((a,b)=>a.localeCompare(b,'ko')) : [];
    const dongHtml = dongs.map(d=>`<a href="${UI.e(myHref(cd,d))}">${UI.e(d)}</a>`).join('');
    const column = (index,title,html) => `<section class="web-pick-column"><h2 class="ui-h2">${index} · ${title}</h2>${html}</section>`;
    const empty = message => `<p class="web-pick-empty">${message}</p>`;
    const pick = document.createElement('div'); pick.className = 'rpick web-picker';
    // 원래 선택기를 남겨 모드가 바뀌면 그대로 사용한다.
    pick.innerHTML = column(1,'시·도',`${tiles}<p class="vz-note">칸은 위치만 보여 줘요. 면적이나 인구를 뜻하지 않아요.</p>`)
      + column(2,'시·군·구',districts ? `<div class="rpgrid">${districts}</div>` : empty('먼저 시·도를 골라 주세요.'))
      + column(3,'동',dongHtml ? `<div class="web-dongs">${dongHtml}</div>` : empty('시·군·구를 고르면 동이 나와요.'));
    $('.web-picker',box)?.remove();
    box.append(pick);
    if (sido) $$('.vz-tile',pick).find(b=>b.dataset.tile===sido)?.setAttribute('aria-current','true');
    pick.addEventListener('click', e => {
      const b=e.target.closest('[data-tile],[data-web-district]');
      if (!b) return;
      location.hash = b.dataset.tile ? regionURL(b.dataset.tile) : districtURL(b.dataset.webDistrict);
    });
    if (sido && document.activeElement === document.body) ($('[aria-current]',pick) || $('.vz-tile',pick))?.focus({preventScroll:true});
  }
  const matchRuns = new WeakSet();
  async function matchAnswers(pg) {
    if (matchRuns.has(pg)) return;
    matchRuns.add(pg);
    const [data,state] = await Promise.all([loadMatch(),Promise.resolve(mState())]);
    if (!pg.isConnected || !web()) return;
    const by = new Map(data.bills.map(b=>[b.id,b]));
    const list = state.order.filter(id=>by.has(id)).map(id => `<li>${UI.e(by.get(id).title || by.get(id).name)}<small>내 답: ${state.ans[id]===1?'찬성':state.ans[id]===-1?'반대':'모르겠어요'}</small></li>`);
    const side = document.createElement('aside'); side.className = 'web-answers';
    side.innerHTML = `<h2 class="ui-h2">내가 답한 법안 ${list.length}건</h2><ol>${list.join('')}</ol>`;
    pg.append(side);
  }

  document.addEventListener('keydown', e => {
    if (!web() || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target;
    if (modal && UI.isSheet()) {
      const sheet = modal.sheet;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); UI.close(); }
      if (e.key === 'Tab') {
        const nodes = tabbables(sheet), first = nodes[0], last = nodes.at(-1);
        const current = document.activeElement;
        if (!nodes.includes(current) || (e.shiftKey ? current === first : current === last)) {
          e.preventDefault(); e.stopImmediatePropagation();
          ((e.shiftKey ? last : first) || $('.ui-shd h2',sheet) || sheet).focus();
        }
      }
      return;
    }
    const typing = target.matches('input,textarea,select,[contenteditable="true"]');
    if (e.key === '/' && !typing && !UI.isSheet() && !(typeof ENG !== 'undefined' && ENG.sheet)) {
      e.preventDefault(); searchInput.focus(); return;
    }
    if (e.key === 'Escape' && !UI.isSheet() && !(typeof ENG !== 'undefined' && ENG.sheet)) {
      if (tipTarget) hideTip();
      if (search.contains(target)) return;
      if (active) { e.preventDefault(); e.stopImmediatePropagation(); backDetail(); return; }
    }
    if (typing) return;
    const pg = target.closest('section.pg');
    if ((e.key === 'Enter' || e.key === ' ') && target.matches('#msViz [data-bin],#hlViz .vz-bh')) {
      e.preventDefault(); toggleFilter(target); return;
    }
    if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && pg?.matches('[data-pg="asm"],[data-pg="head"]') && !target.closest('.pg-detail')) {
      if (!target.closest('.pg-list')) return;
      const rows = $$(rowQ,pg).filter(row=>row.closest('.pg-list') && row.getClientRects().length && !row.closest('.pg-detail'));
      const ix = rows.indexOf(target.closest(rowQ));
      const next = rows[ix < 0 ? 0 : Math.min(rows.length-1,Math.max(0,ix + (e.key==='ArrowDown' ? 1 : -1)))];
      if (next) { e.preventDefault(); next.focus(); }
    }
    if (e.key === 'Tab' && !e.shiftKey && pg && active?.pg===pg && target.closest(rowQ)?.getAttribute('aria-current')==='true') {
      e.preventDefault(); $('.web-detail-bar button',active.el)?.focus();
    }
    if ((e.key==='ArrowLeft'||e.key==='ArrowRight') && target.matches('.ui-seg button,[role="tab"]') && !target.closest('.ps-chips') && target.parentElement) {
      const buttons = $$('button',target.parentElement);
      if (buttons.length>1) {
        const index = (buttons.indexOf(target)+buttons.length+(e.key==='ArrowRight'?1:-1))%buttons.length;
        e.preventDefault(); buttons[index].click();
        const replacement = target.isConnected ? buttons[index] : pg && $$('.ui-seg button',pg)[index];
        replacement?.focus();
      }
    }
    if (/^[123]$/.test(e.key) && !e.repeat && !UI.isSheet() && !(typeof ENG !== 'undefined' && ENG.sheet)) {
      const answer = $(`#app [data-pg="match"] .mxb[data-a="${[1,-1,0][+e.key-1]}"]`);
      if (answer) { e.preventDefault(); answer.click(); }
    }
    if (pg?.dataset.pg==='map') {
      if (e.key==='Escape' && $('.web-map-clear',pg)) { e.preventDefault(); $('.web-map-clear',pg).click(); }
      if (!target.closest('#map,#mjump')) return;
      if (['+','=','-','−'].includes(e.key)) { e.preventDefault(); $(`#mjump [data-zm="${e.key==='-'||e.key==='−'?'out':'in'}"]`)?.click(); }
      const directions={ArrowLeft:[56,0],ArrowRight:[-56,0],ArrowUp:[0,56],ArrowDown:[0,-56]};
      const delta=directions[e.key];
      if (delta) {
        e.preventDefault();
        const map=$('#map',pg), r=map.getBoundingClientRect();
        const x=r.left+r.width/2, y=r.top+r.height/2;
        [['pointerdown',x,y],['pointermove',x+delta[0],y+delta[1]],['pointerup',x+delta[0],y+delta[1]]].forEach(([type,clientX,clientY]) => map.dispatchEvent(new PointerEvent(type,{clientX,clientY,pointerId:1,pointerType:'mouse'})));
      }
    }
  }, true);

  let frame = 0;
  function schedule() {
    if (!web() || frame) return;
    frame = requestAnimationFrame(() => {
      frame=0;
      if (!web()) return;
      patchRouter();
      if (active && !active.pg.isConnected) { clearDetail(); returnList=null; }
      if (patched) {
        finishDirectLeader();
        finishDirectMember(hash());
      }
      decorateMarks(); applyFilter(); updateSelected();
      const master = app.firstElementChild;
      if (master?.matches('[data-pg="asm"],[data-pg="head"]')) {
        const chart = $('#msViz,#hlViz',master);
        const list = chart?.parentElement.querySelector(':scope>.pg-list');
        if (list && chart.nextElementSibling === list) list.after(chart);
        const compare = $('#dgCmpBar');
        const header = $('#mcards>.pg-hd',master);
        if (compare && header && compare.parentNode !== header) header.append(compare);
      }
      const panel = $('#upanel',app);
      if (panel && $('#selL>*',app) && !$('.ump-x',panel)) {
        const clear=document.createElement('button'); clear.type='button'; clear.className='ui-tbtn ump-x web-map-clear'; clear.textContent='선택 풀기'; panel.prepend(clear);
      }
      const box = $('#pickBox:has(.rpick:not(.web-picker)):not(:has(.web-picker))',app);
      if (box) buildPicker(box).catch(()=>pickRuns.delete(box));
      const match = $('section.pg[data-pg="match"]:has(.mxres2)',app);
      if (match) matchAnswers(match).catch(()=>matchRuns.delete(match));
      const home = $('[data-pg="home"]>.pg-hd',app);
      if (home && !$('.web-home-title',home)) {
        const title=document.createElement('p'); title.className='ui-h1 web-home-title'; title.textContent='우리를 대표하는 사람들'; home.prepend(title);
      }
    });
  }
  new MutationObserver(schedule).observe(app,{childList:true,subtree:true});
  new MutationObserver(schedule).observe(document.body,{childList:true});
  css.sheet.insertRule('html[data-ui="web"] .pg[data-pg="pick"] .rpick:not(.web-picker):has(~.web-picker){display:none}',css.sheet.cssRules.length);
  css.sheet.insertRule('html[data-ui="web"] .pg[data-pg="pick"] .web-picker{display:grid}',css.sheet.cssRules.length);
  function modeChanged() {
    if (web()) {
      if (!nav.isConnected) {
        top.insertBefore(nav,$('#themeBtn',top)); top.insertBefore(search,$('#themeBtn',top));
        document.body.append(tip);
      }
      if (!UI.detailRenderers.includes(renderer)) UI.detailRenderers.push(renderer);
      syncTabs(); schedule();
      if (typeof navMeasure==='function') navMeasure();
      return;
    }
    nav.remove(); search.remove(); tip.remove();
    const i=UI.detailRenderers.indexOf(renderer);
    if (i>=0) UI.detailRenderers.splice(i,1);
    if (active || filter || $('.web-picker,.web-home-title,.web-answers,[data-web-mark]',app)) {
      clearDetail(); clearFilter(); returnList=null;
      if (typeof route==='function') route();
    }
  }
  new MutationObserver(modeChanged).observe(root,{attributes:true,attributeFilter:['data-ui']});
  // app.js comes later in the ordered loader, but the first render resolves data asynchronously.
  modeChanged();
  addEventListener('load', () => { if (web()) { patchRouter(); schedule(); } },{once:true});
})();
