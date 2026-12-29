/* 정치인 도감 앱 층 (휴대폰·폴드·터치 태블릿) · 2차 개편
   - 모든 선택자는 html[data-ui="app"]로 시작해요. 웹 층(ui-web.js, #uiWebCss)과 겹치지 않아요.
   - 단계: app-xs(~359) / app(360~599) / app-wide(600~839, 가운데 560) / app-fold(840~ 터치, 2단: 목록 360 + 오른쪽 칸)
   - 칸 계약: section.pg[data-pg] > .pg-hd / .pg-viz / .pg-list / .pg-side / .pg-detail / .pg-act */
(function(){
var A = 'html[data-ui="app"] ';
var CSS = [
'html[data-ui="app"]{scrollbar-gutter:stable}',
'/* 지도: 지도 아래 붙은 선택 패널(높이 고정 132). 지도 위에는 범례 상자도 겹치지 않아요(범례는 패널 기본 화면에) */',
A+'#upanel:not(.geo-explorer #upanel){position:fixed;left:0;right:0;bottom:var(--tabbarH,0px);z-index:44;height:132px;min-height:0;margin:0;border-radius:12px 12px 0 0;border:0;border-top:1px solid var(--rule);background:var(--bg);padding:12px 20px;overflow:auto;box-sizing:border-box;overscroll-behavior:contain}',
A+'.umwrap{display:block}',
A+'#ulegend:not(.geo-explorer #ulegend){display:none}',
A+'section.pg[data-pg="map"]:not(:has(.geo-explorer)){padding-bottom:140px}',
A+'.ump-hd{font-size:15px;font-weight:700;margin-bottom:6px}',
A+'.ump-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12.5px;color:var(--ink2)}',
A+'.ump-leg span{display:inline-flex;align-items:center;gap:4px}',
A+'.ump-leg i{display:inline-block;width:10px;height:10px;border-radius:2px}',
A+'.ump-leg .umlh{flex-basis:100%;color:var(--ink);font-size:13px}',
A+'.ump-x{float:right;position:sticky;top:-4px;width:40px;height:40px;margin:-6px -10px 0 0;border:0;background:var(--bg);color:var(--ink2);border-radius:8px;display:flex;align-items:center;justify-content:center;cursor:pointer}',
A+'#upanel h3{font-size:17px;margin:0 0 6px!important}',
'/* 매칭 문항: 한 화면 한 문항, 찬성·반대는 아래 고정(같은 크기·같은 색), 모르겠어요는 글씨 버튼 */',
A+'section.pg[data-pg="match"] .mxq{padding:16px}',
A+'section.pg[data-pg="match"] .mxq .mxbtns{position:fixed;left:0;right:0;bottom:var(--tabbarH,0px);z-index:44;margin:0;padding:8px 20px calc(4px + env(safe-area-inset-bottom,0px));background:var(--bg);border-top:1px solid var(--rule2);grid-template-columns:1fr 1fr;gap:8px}',
A+'section.pg[data-pg="match"] .mxq .mxb.yes,'+A+'section.pg[data-pg="match"] .mxq .mxb.no{min-height:56px;font-size:17px;border:1.5px solid var(--rule);color:var(--ink);background:var(--panel)}',
A+'section.pg[data-pg="match"] .mxq .mxb.skip{grid-column:1/-1;min-height:40px;border:0;background:none;padding:4px;font-size:15px;color:var(--ink2)}',
A+'section.pg[data-pg="match"]:has(.mxq .mxbtns){padding-bottom:150px}',
A+'section.pg[data-pg="match"] .mxhero{display:none}',
A+'section.pg[data-pg="match"]:not(:has(.mxq)) .mxhero{display:block}',
'/* 사람 요약(단체장, #app 안): 행동 줄은 탭바 위 고정 */',
A+'#app section.pg[data-pg="person"] .pg-act{position:fixed;left:0;right:0;bottom:var(--tabbarH,0px);z-index:44;background:var(--bg);border-top:1px solid var(--rule2);padding:6px 20px calc(6px + env(safe-area-inset-bottom,0px));margin:0}',
/* 의원 화면은 주 단추가 없어 비교 단추가 남는 폭을 채운다 */
A+'#app .pg-act>[data-act="mem-cmp"],#memSum .pg-act>[data-act="mem-cmp"]{flex:1 1 auto!important}',
A+'#app section.pg[data-pg="person"]{padding-bottom:76px}',
'@media (min-width:840px){'+A+'section.pg[data-pg="person"]{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:28px;align-items:start}'+A+'section.pg[data-pg="person"]>.pg-hd{grid-column:1;grid-row:1}'+A+'section.pg[data-pg="person"]>.ps-records{grid-column:1/-1;grid-row:2}'+A+'section.pg[data-pg="person"]>.pg-viz{grid-column:2;grid-row:1 / span 3}'+A+'section.pg[data-pg="person"]>.pg-list{grid-column:1;grid-row:2}'+A+'section.pg[data-pg="person"]>.pg-stat{grid-column:1;grid-row:3}'+A+'section.pg[data-pg="person"]>.pg-src{grid-column:2;grid-row:3}'+A+'#app section.pg[data-pg="person"] .pg-act{left:auto;width:calc(50% - 14px)}}',
'/* 아주 좁은 폭: 행 안 위치 띠는 숨기고 값만 */',
'@media (max-width:359px){'+A+'.ui-row .ui-rv:not(:has(.vz-bandw:only-child)) .vz-bandw{display:none}'+A+'.vz-svg.vz-hist{height:56px}}',
/* 넓은 휴대폰·작은 태블릿: 본문 가운데 560 */
'@media (min-width:600px) and (max-width:839px){'+A+'#app{max-width:600px;margin-left:auto;margin-right:auto}}',
/* 폴드 펼침(840 이상 터치): 2단. 하단 탭은 그대로 */
'@media (min-width:840px){',
'  '+A+'section.pg:where(:not(.dg-home)){display:grid;grid-template-columns:minmax(0,360px) minmax(0,1fr);column-gap:28px;align-items:start}',
'  '+A+'section.pg>*{min-width:0}',
'  '+A+'section.pg>.pg-hd{grid-column:1/-1}',
'  '+A+'section.pg>.pg-list{grid-column:1;grid-row:2 / span 3}',
'  '+A+'section.pg>.pg-viz{grid-column:2;grid-row:2}',
'  '+A+'section.pg>.pg-side{grid-column:2;grid-row:3}',
'  '+A+'section.pg>.pg-detail{grid-column:2;grid-row:2 / span 3}',
'  '+A+'section.pg>.pg-detail[data-empty="0"]~.pg-viz{display:none}',
'  '+A+'section.pg>.pg-act{grid-column:2}',
/* 사람 상세: 왼쪽 신원·약속, 오른쪽 그림·묶음 */
'  '+A+'section.pg[data-pg="hd"],'+A+'section.pg[data-pg="gov"],'+A+'section.pg[data-pg="mem"]{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}',
'  '+A+'section.pg[data-pg="hd"]>.pg-hd,'+A+'section.pg[data-pg="gov"]>.pg-hd,'+A+'section.pg[data-pg="mem"]>.pg-hd{grid-column:1;grid-row:1}',
'  '+A+'section.pg[data-pg="hd"]>.pg-viz,'+A+'section.pg[data-pg="gov"]>.pg-viz,'+A+'section.pg[data-pg="mem"]>.pg-viz{grid-column:2;grid-row:1 / span 2}',
'  '+A+'section.pg[data-pg="hd"]>.pg-list,'+A+'section.pg[data-pg="gov"]>.pg-list,'+A+'section.pg[data-pg="mem"]>.pg-list{grid-column:1;grid-row:2 / span 2}',
'  '+A+'section.pg[data-pg="hd"]>.pg-side,'+A+'section.pg[data-pg="gov"]>.pg-side{grid-column:2;grid-row:3}',
/* 예산: 두 칸 같은 폭 */
'  '+A+'section.pg[data-pg="bud"]{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}',
'  '+A+'section.pg[data-pg="bud"]>.pg-viz{grid-column:1;grid-row:2}',
'  '+A+'section.pg[data-pg="bud"]>.pg-list{grid-column:2;grid-row:2 / span 2}',
/* 한 줄로 두는 화면 */
'  '+A+'section.pg[data-pg="rep"],'+A+'section.pg[data-pg="match"],'+A+'section.pg[data-pg="map"]{display:block}',
/* 바텀시트는 ui.js의 가운데 시트(721 이상), 고정 하단 버튼은 오른쪽 칸 안에만 */
'  '+A+'.ui-cta{left:auto;width:calc(50% - 14px);max-width:640px}',
'  '+A+'#memSum .ms-in{max-width:720px}',
'}'
].join('\n').replace(/section\.pg(\[data-pg="[a-z]+"\])?>/g, function(m, d){ return ':is(section.pg'+(d||'')+',section.pg'+(d||'')+'>.pg-c)>'; });
function addCss(){ if (document.getElementById('uiAppCss')) return; var s = document.createElement('style'); s.id = 'uiAppCss'; s.textContent = CSS; document.head.appendChild(s); }
addCss();
window.UIApp = {v:1};
})();
