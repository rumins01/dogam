/* 정치인 도감 그림 함수 (2026-12-05, 2차 개편 공통 층)
   - 모두 문자열(SVG·HTML)만 돌려줘요. DOM을 직접 건드리지 않아요.
   - 크기는 o.w, o.h(viewBox). 화면 폭에 맞춰 늘어나고 높이는 CSS 변수/스타일로 고정해요.
   - 색(2026-12-05 2차): 분포는 연한 잉크 블루(--vz-all), 주 계열은 잉크 블루(--vz-hi), '이 사람·이 곳·올해'는 호박색(--vz-me),
     분야(공약·예산)는 분야 고유색(p.c). 빨강/초록 좋고 나쁨, 등급색, 정당색은 쓰지 않아요.
   - 그림마다 role="img" + aria-label. 같은 내용을 글로 보려면 vzTable(...)의 "표로 보기".
   - 0과 결측(null)은 구분해요. 결측은 그리지 않아요.
   - 이름은 고정(웹 담당이 이 함수들을 그대로 써요). 인자를 더할 땐 o.* 옵션으로만. */
(function(){
function e(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function num(v){ return v!=null && v!=='' && !isNaN(v) && isFinite(v); }
function f1(v){ return (Math.round(v*10)/10).toFixed(1).replace(/\.0$/, ''); }
/* 중앙값: 사이트 공통 규칙(오름차순, 짝수면 가운데 둘 중 뒤) */
function vzMedian(a){ a = (a||[]).filter(num).map(Number); if (!a.length) return null; a.sort(function(x,y){ return x-y; }); return a[Math.floor(a.length/2)]; }
function fmtV(v, o){ if (o && o.fmt) return o.fmt(v); if (o && o.unit==='pct') return f1(v)+'%'; return Math.round(v).toLocaleString('ko-KR')+((o && o.suf)||''); }
function svgOpen(w, h, label, cls){ return '<svg class="vz-svg'+(cls?' '+cls:'')+'" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" role="img" aria-label="'+e(label)+'" focusable="false">'; }

/* 분포 막대 + 중앙값 눈금 + 내 위치(마름모) + 걸러진 몫(o.sub)
   vals: 숫자 배열(결측 제외됨). o: {w,h,bins,min,max,mine,median(null이면 생략, undefined면 계산),sub,unit,fmt,label,discrete,cats,suf,minN}
   o.discrete: 정수 범주(0..max). o.cats: 범주 라벨 배열 */
function vzHist(vals, o){
  o = o||{}; vals = (vals||[]).filter(num).map(Number);
  var W = o.w||310, H = o.h||72, AX = 14, TOP = 12, n = vals.length;
  if (!n) return '<p class="vz-na">'+e(o.empty||'자료가 없어서 그리지 않았어요')+'</p>';
  var min = o.min!=null ? o.min : (o.unit==='pct' ? 0 : Math.min(0, Math.min.apply(null, vals)));
  var max = o.max!=null ? o.max : (o.unit==='pct' ? 100 : Math.max.apply(null, vals));
  var bins, nb, idx;
  if (o.discrete){ nb = Math.round(max - min) + 1; idx = function(v){ return Math.max(0, Math.min(nb-1, Math.round(v - min))); }; }
  else { nb = o.bins || 10; var span = (max - min) || 1; idx = function(v){ var i = Math.floor((v - min)/span*nb); return Math.max(0, Math.min(nb-1, i)); }; }
  bins = []; for (var i=0;i<nb;i++) bins.push(0); vals.forEach(function(v){ bins[idx(v)]++; });
  var sub = null; if (o.sub){ sub = []; for (var k=0;k<nb;k++) sub.push(0); o.sub.filter(num).forEach(function(v){ sub[idx(+v)]++; }); }
  var mx = Math.max.apply(null, bins) || 1, gap = nb > 30 ? 1 : 2, bw = (W - gap*(nb-1))/nb, ph = H - AX - TOP;
  var mineBin = num(o.mine) ? idx(+o.mine) : -1;
  var med = o.median===undefined ? (n >= (o.minN||3) ? vzMedian(vals) : null) : o.median;
  var binLab = function(i){ if (o.cats) return o.cats[i]; if (o.discrete) return (min+i)+(o.suf||''); var a = min + (max-min)*i/nb, b = min + (max-min)*(i+1)/nb; return fmtV(a, o)+'~'+fmtV(b, o); };
  var s = svgOpen(W, H, o.label || ('분포 '+n+'개'), 'vz-hist');
  for (var j=0;j<nb;j++){
    var x = j*(bw+gap), c = bins[j], hh = c ? Math.max(2, c/mx*ph) : 0, y = TOP + ph - hh;
    var cls = j===mineBin&&!o.markOnly ? 'vz-me' : (sub ? 'vz-all dim' : 'vz-all');
    s += '<g data-bin="'+j+'"><rect class="'+cls+'" x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+hh.toFixed(1)+'" rx="1"/>';
    if (sub && sub[j] && j!==mineBin){ var sh = Math.max(2, sub[j]/mx*ph); s += '<rect class="vz-sub" x="'+x.toFixed(1)+'" y="'+(TOP+ph-sh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+sh.toFixed(1)+'" rx="1"/>'; }
    s += '<title>'+e(binLab(j))+' · '+c+(o.unitN||'명')+(sub?' (조건에 맞는 '+sub[j]+(o.unitN||'명')+')':'')+'</title></g>';
  }
  s += '<line class="vz-base" x1="0" x2="'+W+'" y1="'+(TOP+ph+0.5)+'" y2="'+(TOP+ph+0.5)+'"/>';
  var pos = function(v){ if (o.discrete) return (idx(v)+0.5)*(bw+gap) - gap/2; return Math.max(0, Math.min(W, (v - min)/((max-min)||1)*W)); };
  if (num(med)){ var mxp = pos(med); s += '<line class="vz-med" x1="'+mxp.toFixed(1)+'" x2="'+mxp.toFixed(1)+'" y1="'+(TOP-2)+'" y2="'+(TOP+ph)+'"/>'; }
  if (num(o.mine)){ var dx = pos(+o.mine), dy = TOP + ph + 6; s += '<path class="vz-dia" d="M'+dx.toFixed(1)+' '+(dy-5)+'l5 5-5 5-5-5z"/>'; }
  s += '</svg>';
  /* 글자는 HTML로(그림을 늘려도 찌그러지지 않게) */
  var lo = o.cats ? o.cats[0] : (o.discrete ? min+(o.suf||'') : fmtV(min, o)), hi = o.cats ? o.cats[nb-1] : (o.discrete ? max+(o.suf||'') : fmtV(max, o));
  var medP = num(med) ? pos(med)/W*100 : 50, hideLo = medP < 30 ? ' style="visibility:hidden"' : '', hideHi = medP > 70 ? ' style="visibility:hidden"' : '';
  var medTxt = num(med) ? '<span class="vz-medl" style="left:'+(pos(med)/W*100).toFixed(1)+'%">중앙값 '+e(o.discrete && o.cats ? o.cats[idx(med)] : fmtV(med, o))+'</span>' : '';
  return '<div class="vz-fig vz-histw" style="--vzh:'+H+'px">'+s+'<div class="vz-ax"><span'+hideLo+'>'+e(lo)+'</span>'+medTxt+'<span'+hideHi+'>'+e(hi)+'</span></div></div>';
}

/* 축 없는 추이선. vals에 null이 있으면 끊어요. 마지막 점 진하게 */
function vzSpark(vals, o){
  o = o||{}; var W = o.w||64, H = o.h||20, P = 3; vals = vals||[];
  var ok = vals.filter(num); if (!ok.length) return '<span class="vz-na sm">자료 없음</span>';
  var mn = o.min!=null ? o.min : Math.min.apply(null, ok), mx = o.max!=null ? o.max : Math.max.apply(null, ok); if (mx===mn){ mx = mn + 1; mn = mn - 1; }
  var n = vals.length, X = function(i){ return n===1 ? W/2 : P + (W-2*P)*i/(n-1); }, Y = function(v){ return H - P - (v-mn)/(mx-mn)*(H-2*P); };
  var s = svgOpen(W, H, o.label || '추이', 'vz-spark'), seg = '', last = -1;
  vals.forEach(function(v, i){ if (!num(v)){ if (seg) s += '<polyline class="vz-line" points="'+seg+'"/>'; seg = ''; return; } seg += X(i).toFixed(1)+','+Y(v).toFixed(1)+' '; last = i; });
  if (seg) s += '<polyline class="vz-line" points="'+seg+'"/>';
  if (last >= 0) s += '<circle class="vz-dot" cx="'+X(last).toFixed(1)+'" cy="'+Y(vals[last]).toFixed(1)+'" r="2.2"/>';
  return '<span class="vz-fig vz-sparkw" style="--vzw:'+W+'px;--vzh:'+H+'px">'+s+'</svg></span>';
}

/* 축 없는 작은 세로 막대 */
function vzTicks(vals, o){
  o = o||{}; var W = o.w||64, H = o.h||20; vals = vals||[]; var ok = vals.filter(num); if (!ok.length) return '<span class="vz-na sm">자료 없음</span>';
  var mx = Math.max.apply(null, ok) || 1, n = vals.length, g = 1.5, bw = (W - g*(n-1))/n;
  var s = svgOpen(W, H, o.label || '작은 막대', 'vz-ticks');
  vals.forEach(function(v, i){ if (!num(v)) return; var hh = v ? Math.max(1.5, v/mx*(H-1)) : 0; s += '<rect class="'+(i===n-1?'vz-me':'vz-all')+'" x="'+(i*(bw+g)).toFixed(1)+'" y="'+(H-hh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+hh.toFixed(1)+'"><title>'+e((o.labels&&o.labels[i])||'')+' '+v+'</title></rect>'; });
  return '<span class="vz-fig vz-ticksw" style="--vzw:'+W+'px;--vzh:'+H+'px">'+s+'</svg></span>';
}

/* 회기별: pairs=[[참여, 전체]...]. o.bars면 세로 막대(0~100%) + o.median(회기별 중앙값 배열, 짧은 가로 눈금)
   분모 0/결측은 비워요. o.labels: 회기 라벨 */
function vzCells(pairs, o){
  o = o||{}; var W = o.w||310, H = o.h||56; pairs = pairs||[]; var n = pairs.length; if (!n) return '<p class="vz-na">자료 없음</p>';
  var g = 2, bw = (W - g*(n-1))/n, AX = o.bars ? 12 : 0, ph = H - AX;
  var s = svgOpen(W, H, o.label || '회기별 기록', 'vz-cells');
  pairs.forEach(function(p, i){
    var x = i*(bw+g), lab = (o.labels && o.labels[i]) || ('#'+(i+1));
    if (!p || !num(p[1]) || !p[1]){ s += '<rect class="vz-gap" x="'+x.toFixed(1)+'" y="'+(o.bars?ph-1:0)+'" width="'+bw.toFixed(1)+'" height="'+(o.bars?1:ph)+'"><title>'+e(lab)+' · 기록 없음</title></rect>'; return; }
    var r = p[0]/p[1];
    if (o.bars){ var hh = Math.max(r ? 1.5 : 0, r*ph); s += '<rect class="vz-pri" x="'+x.toFixed(1)+'" y="'+(ph-hh).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+hh.toFixed(1)+'"><title>'+e(lab)+' · 참여 '+p[0]+'/'+p[1]+'건 ('+f1(r*100)+'%)</title></rect>';
      var md = o.median && o.median[i]; if (num(md)){ var my = ph - md/100*ph; s += '<line class="vz-medt" x1="'+(x-1).toFixed(1)+'" x2="'+(x+bw+1).toFixed(1)+'" y1="'+my.toFixed(1)+'" y2="'+my.toFixed(1)+'"/>'; } }
    else s += '<rect class="vz-pri" x="'+x.toFixed(1)+'" y="0" width="'+bw.toFixed(1)+'" height="'+ph+'" opacity="'+(0.15+0.85*r).toFixed(2)+'"><title>'+e(lab)+' · '+p[0]+'/'+p[1]+'</title></rect>';
  });
  if (o.bars) s += '<line class="vz-base" x1="0" x2="'+W+'" y1="'+(ph+0.5)+'" y2="'+(ph+0.5)+'"/>';
  s += '</svg>';
  var ax = o.bars && o.labels ? '<div class="vz-ax"><span>'+e(o.labels[0])+'</span><span>'+e(o.labels[n-1])+'</span></div>' : '';
  return '<div class="vz-fig vz-cellsw" style="--vzh:'+H+'px">'+s+ax+'</div>';
}

/* 네모 표식 줄. arr: 'same'|'diff'|'none' 또는 {s, t(풍선)} */
function vzMarks(arr, o){
  o = o||{}; var sz = o.size||8, g = o.gap||3; arr = arr||[]; if (!arr.length) return '';
  var W = arr.length*(sz+g)-g, s = svgOpen(W, sz, o.label || '표식', 'vz-marks');
  arr.forEach(function(a, i){ var st = typeof a==='string' ? a : (a && a.s) || 'none', t = a && a.t; s += '<rect class="vz-m-'+e(st)+'" x="'+(i*(sz+g))+'" y="0" width="'+sz+'" height="'+sz+'" rx="1.5">'+(t?'<title>'+e(t)+'</title>':'')+'</rect>'; });
  return '<span class="vz-fig vz-marksw" style="--vzw:'+W+'px;--vzh:'+sz+'px">'+s+'</svg></span>';
}

/* 행 안 위치 띠: pos, med 0~100 */
function vzBand(pos, med, o){
  o = o||{}; var W = o.w||64, H = o.h||6; if (!num(pos)) return '<span class="vz-na sm">기록 없음</span>';
  var cl = function(v){ return Math.max(0, Math.min(100, +v)); };
  var s = svgOpen(W, H+4, o.label || ('위치 '+f1(pos)), 'vz-band') + '<rect class="vz-track" x="0" y="2" width="'+W+'" height="'+H+'" rx="'+(H/2)+'"/>';
  if (num(med)) s += '<rect class="vz-medb" x="'+(cl(med)/100*W-0.75).toFixed(1)+'" y="0" width="1.5" height="'+(H+4)+'"/>';
  s += '<circle class="vz-dot" cx="'+Math.max(H/2, Math.min(W-H/2, cl(pos)/100*W)).toFixed(1)+'" cy="'+(H/2+2)+'" r="'+(H/2+0.5)+'"/>';
  return '<span class="vz-fig vz-bandw" style="--vzw:'+W+'px;--vzh:'+(H+4)+'px">'+s+'</svg></span>';
}

/* 가로 막대 목록: parts=[{k, v, sub}], 같은 척도(o.max). 정렬하지 않아요(넘겨준 순서 그대로) */
function vzBarsH(parts, o){
  o = o||{}; parts = parts||[]; if (!parts.length) return '<p class="vz-na">자료 없음</p>';
  var mx = o.max || Math.max.apply(null, parts.map(function(p){ return p.v||0; })) || 1;
  return '<div class="vz-fig vz-barsh" role="img" aria-label="'+e(o.label || parts.map(function(p){ return p.k+' '+fmtV(p.v||0, o); }).join(', '))+'">'+parts.map(function(p){ var w = Math.max(p.v ? 0.6 : 0, (p.v||0)/mx*100); return '<div class="vz-bh"><span class="vz-bhk">'+e(p.k)+'</span><span class="vz-bht"><i style="width:'+w.toFixed(1)+'%'+(p.c?';background:'+e(p.c):'')+'"></i></span><b class="vz-bhv">'+e(fmtV(p.v||0, o))+'</b></div>'; }).join('')+'</div>';
}

/* 시·도 칸 지도: items=[{key, name, col, row, sub, on}] → 버튼 격자 (그 자체가 입력) */
function vzTiles(items, o){
  o = o||{}; items = items||[]; var cols = Math.max.apply(null, items.map(function(t){ return t.col; })) + 1, rows = Math.max.apply(null, items.map(function(t){ return t.row; })) + 1;
  return '<div class="vz-tiles" role="group" aria-label="'+e(o.label||'시·도 고르기')+'" style="grid-template-columns:repeat('+cols+',1fr);grid-template-rows:repeat('+rows+',auto)">'+items.map(function(t){ return '<button type="button" class="vz-tile'+(t.on?' on':'')+'" data-tile="'+e(t.key)+'" style="grid-column:'+(t.col+1)+';grid-row:'+(t.row+1)+'"'+(t.aria?' aria-label="'+e(t.aria)+'"':'')+'><b>'+e(t.name)+'</b>'+(t.sub?'<span>'+e(t.sub)+'</span>':'')+'</button>'; }).join('')+'</div>';
}

/* 구성 띠(작게): parts=[{k, v}], o: {top(앞에서 n개 그대로, 나머지 "그 밖"), h, unit, fmt, label, total}
   색은 잉크 블루 명도 단계 + 회색. 범례는 한 줄씩 금액과 % */
function vzStackMini(parts, o){
  o = o||{}; parts = (parts||[]).filter(function(p){ return num(p.v) && p.v > 0; }); var t = o.total || parts.reduce(function(a,p){ return a+p.v; }, 0); if (!t) return '<p class="vz-na">자료 없음</p>';
  var top = o.top || 3, head = parts.slice(0, top), rest = parts.slice(top).reduce(function(a,p){ return a+p.v; }, 0);
  if (rest > 0) head.push({k:o.restLabel||'그 밖', v:rest, rest:1});
  var PAL = ['#3F6FC4','#C2577A','#2E8B6E','#D07A3E','#7A62B8','#3A9AA8'], isRest = function(p){ return p.rest || /^그 ?밖/.test(p.k||''); }, col = function(p, i){ return isRest(p) ? '' : (p.c || PAL[i % PAL.length]); }, sty = function(p, i){ var c = col(p, i); return c ? 'background:'+e(c)+';' : ''; };
  var H = o.h || 12;
  var bar = '<div class="vz-stk" role="img" aria-label="'+e(o.label || head.map(function(p){ return p.k+' '+Math.round(p.v/t*100)+'%'; }).join(', '))+'" style="height:'+H+'px">'+head.map(function(p, i){ return '<i class="'+(isRest(p)?'vz-srest':'vz-sc')+'" style="'+sty(p, i)+'width:'+(p.v/t*100).toFixed(2)+'%" title="'+e(p.k)+' '+Math.round(p.v/t*100)+'%"></i>'; }).join('')+'</div>';
  var leg = o.legend===false ? '' : '<div class="vz-stkleg">'+head.map(function(p, i){ return '<span><i class="'+(isRest(p)?'vz-srest':'vz-sc')+'" style="'+sty(p, i)+'"></i>'+e(p.k)+' <b>'+e(o.fmt ? o.fmt(p.v) : fmtV(p.v, o))+'</b> <em>'+Math.round(p.v/t*100)+'%</em></span>'; }).join('')+'</div>';
  return '<div class="vz-fig vz-stkw">'+bar+leg+'</div>';
}

/* 표로 보기: 그림과 같은 내용 */
function vzTable(caption, head, rows, o){
  o = o||{};
  return '<details class="vz-tbl"'+(o.open?' open':'')+'><summary>표로 보기</summary><table><caption>'+e(caption)+'</caption><thead><tr>'+head.map(function(h){ return '<th scope="col">'+e(h)+'</th>'; }).join('')+'</tr></thead><tbody>'+rows.map(function(r){ return '<tr>'+r.map(function(c, i){ return i ? '<td>'+e(c)+'</td>' : '<th scope="row">'+e(c)+'</th>'; }).join('')+'</tr>'; }).join('')+'</tbody></table></details>';
}
/* 히스토그램 표: vzHist와 같은 구간으로 */
function vzHistRows(vals, o){
  o = o||{}; vals = (vals||[]).filter(num).map(Number); var min = o.min!=null?o.min:(o.unit==='pct'?0:0), max = o.max!=null?o.max:(o.unit==='pct'?100:Math.max.apply(null, vals.concat([1])));
  var nb = o.discrete ? Math.round(max-min)+1 : (o.bins||10), c = []; for (var i=0;i<nb;i++) c.push(0);
  vals.forEach(function(v){ var k = o.discrete ? Math.round(v-min) : Math.floor((v-min)/((max-min)||1)*nb); c[Math.max(0, Math.min(nb-1, k))]++; });
  return c.map(function(n, i){ var lab = o.cats ? o.cats[i] : o.discrete ? (min+i)+(o.suf||'') : fmtV(min+(max-min)*i/nb, o)+' ~ '+fmtV(min+(max-min)*(i+1)/nb, o); return [lab, n+(o.unitN||'명')]; });
}

/* 그림 카드: 제목(링크 가능) + 그림 + 한 줄 글 + 표로 보기 */
/* o.info(설명 키 → 제목 옆 ⓘ), o.tag(10자 이하 꼬리표, 문자열 또는 배열), o.legend([[모양, 글]] 모양: dia|bar|dot|box|all|me|line), o.meta(값 줄 40자 이하)
   o.note는 예전 호환용(새로 쓰지 않아요). 인쇄 각주는 UI.foot(o.info) */
var LG = {dia:1, bar:1, dot:1, box:1, all:1, me:1, line:1};
function vzLegend(a){ return a && a.length ? '<div class="vz-leg">'+a.map(function(x){ return '<span><i class="lg-'+(LG[x[0]]?x[0]:'box')+'" aria-hidden="true"></i>'+x[1]+'</span>'; }).join('')+'</div>' : ''; }
function vzCard(o){
  var tt = o.title.replace ? String(o.title).replace(/<[^>]*>/g,'') : '';
  var ib = o.info && window.UI && UI.infoBtn ? UI.infoBtn(o.info, tt) : '';
  var tags = o.tag ? [].concat(o.tag).filter(Boolean) : [];
  return '<figure class="vz-card" data-surface="editorial"'+(o.attrs||'')+'><figcaption class="vz-cap"><span class="vz-tt">'+(o.href?'<a class="vz-title" href="'+e(o.href)+'"'+(o.act?' data-act="'+e(o.act)+'"':'')+'>'+o.title+'</a>':'<span class="vz-title">'+o.title+'</span>')+ib+'</span>'+(o.big?'<b class="vz-bignum">'+o.big+'</b>':'')+'</figcaption>'
    + (tags.length ? '<div class="ui-tags" data-purpose="context">'+tags.map(function(x){ return '<span class="ui-tag">'+x+'</span>'; }).join('')+'</div>' : '')
    + vzLegend(o.legend) + o.body + (o.meta?'<p class="vz-meta">'+o.meta+'</p>':'') + (o.note?'<p class="vz-note">'+o.note+'</p>':'') + (o.table||'') + (o.info && window.UI && UI.foot ? UI.foot(o.info) : '') + '</figure>';
}

window.vzMedian = vzMedian; window.vzHist = vzHist; window.vzSpark = vzSpark; window.vzTicks = vzTicks; window.vzCells = vzCells; window.vzMarks = vzMarks; window.vzBand = vzBand; window.vzBarsH = vzBarsH; window.vzTiles = vzTiles; window.vzStackMini = vzStackMini; window.vzTable = vzTable; window.vzHistRows = vzHistRows; window.vzCard = vzCard; window.vzLegend = vzLegend;
})();
