/* 정치인 도감 그림 함수 (2026-12-05, 2차 개편 공통 층)
   - 그림은 문자열로 만들고, 동적 화면의 막대 조작은 문서에서 한 번만 연결해요.
   - 크기는 o.w, o.h(viewBox). 화면 폭에 맞춰 늘어나고 높이는 CSS 변수/스타일로 고정해요.
   - 분포는 --vz-all, 주 계열은 --vz-hi, 선택한 사람이나 지역은 --vz-me,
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

/* 막대, 선택한 구간의 설명, 표는 항상 같은 경계를 쓴다. */
function distribution(vals, o={}){
  const values = (vals||[]).filter(num).map(Number), pct = o.unit==='pct';
  const min = o.min ?? (pct ? 0 : Math.min(0,...values));
  const max = o.max ?? (pct ? 100 : Math.max(min,...values));
  const n = max===min ? 1 : o.discrete ? Math.round(max-min)+1 : o.bins||10;
  const index = v => Math.max(0,Math.min(n-1,o.discrete ? Math.round(v-min) : Math.floor((v-min)*n/((max-min)||1))));
  function tally(series){
    const counts = Array(n).fill(0);
    for (const v of series) if (num(v)) counts[index(+v)]++;
    return counts;
  }
  const count = tally(values), sub = o.sub ? tally(o.sub) : null;
  const integers = !pct && Number.isInteger(min) && Number.isInteger(max) && max-min>=n && values.every(Number.isInteger);
  const fmt = v => fmtV(v, o);
  function label(i){
    if (o.cats) return o.cats[i];
    if (o.discrete) return (min+i)+(o.suf||'');
    if (min===max) return fmt(min);
    const a = min+(max-min)*i/n, b = min+(max-min)*(i+1)/n;
    if (integers){
      const first = Math.ceil(a), last = i===n-1 ? max : Math.ceil(b)-1;
      return first===last ? fmt(first) : fmt(first)+'~'+fmt(last);
    }
    const edge = v => pct ? fmt(v) : v.toLocaleString('ko-KR',{maximumFractionDigits:4})+(o.suf||'');
    return edge(a)+' 이상 '+edge(b)+(i===n-1?' 이하':' 미만');
  }
  return {values,min,max,n,index,count,sub,labels:count.map((_,i)=>label(i)),fmt};
}

/* 숫자와 조작 영역은 HTML에 두어 폭이 바뀌어도 글자와 터치 높이를 유지한다.
   웹 명부의 필터가 data-bin과 data-web-tip을 사용한다. */
function probes(items, label){
  const buttons = items.map((p,i)=>{
    const attrs = p.bin==null ? '' : ' data-bin="'+p.bin+'"';
    const unit = p.unit ? '<span class="vz-peak-unit">'+e(p.unit)+'</span>' : '';
    const count = p.count==null ? '' : '<b class="vz-count" aria-hidden="true" style="bottom:'+p.height+'%">'+p.count+unit+'</b>';
    return '<button type="button" class="vz-hit"'+attrs+' data-web-mark="1" data-web-tip="'+e(p.text)+'" aria-label="'+e(p.text)+'" tabindex="'+(i?-1:0)+'">'+count+'</button>';
  }).join('');
  return '<div class="vz-probes" role="group" aria-label="'+e(label)+'" aria-description="왼쪽과 오른쪽 방향키로 구간을 이동할 수 있어요." style="--vz-size:'+items.length+'">'+buttons+'</div>';
}
function readout(key){
  return '<div class="vz-reading"><div class="vz-key">'+key+'</div><span class="vz-point" hidden></span></div>';
}

function vzHist(vals, o){
  o = o||{};
  const {values,min,max,n,index,count,sub,labels,fmt} = distribution(vals,o);
  if (!values.length) return '<p class="vz-na">'+e(o.empty||'자료가 없어서 그리지 않았어요')+'</p>';
  const W=o.w||310, H=o.h||72, unit=o.unitN||'명', step=W/n, gap=Math.min(step*.18,4);
  const mx=Math.max(...count), med=o.median===undefined ? (values.length>=(o.minN||3)?vzMedian(values):null) : o.median;
  const mine=num(o.mine)?index(+o.mine):-1;
  const pos = v => o.discrete || min===max ? (index(v)+.5)/n*100 : Math.max(0,Math.min(100,(v-min)/(max-min)*100));
  const label=o.label||('분포 '+values.length+unit);
  const shown=sub||count, peak=shown.indexOf(Math.max(...shown));
  const controls=[];
  let svg = svgOpen(W,H,label,'vz-hist');
  count.forEach((c,i)=>{
    const x = i*step + gap/2;
    const rect = (amount,cls) => {
      const h = amount ? Math.max(1,amount/mx*H) : 0;
      return '<rect class="'+cls+'" x="'+x.toFixed(2)+'" y="'+(H-h).toFixed(2)+'" width="'+(step-gap).toFixed(2)+'" height="'+h.toFixed(2)+'" rx="1.5"/>';
    };
    svg += rect(c, sub?'vz-all dim':i===mine&&!o.markOnly?'vz-me':'vz-all');
    if (sub && sub[i]) svg+=rect(sub[i],'vz-sub');
    const text = labels[i]+' · '+(sub?'선택 '+sub[i]+unit+' / 전체 ':'')+c+unit;
    controls.push({bin:i,text,count:shown[i],height:shown[i]/mx*100,unit:i===peak?unit:null});
  });
  if (num(med)){
    const x=(pos(med)*W/100).toFixed(2);
    svg += '<line class="vz-med" x1="'+x+'" x2="'+x+'" y1="0" y2="'+H+'"/>';
  }
  svg += '</svg>';
  const medianText = o.discrete && o.cats ? o.cats[index(med)] : num(med) ? fmt(med) : '';
  const key = '<span>'+(sub?'선택한 ':'')+(unit==='명'?'인원':unit==='곳'?'지역 수':'개수')+'('+e(unit)+')</span>'
    +(num(med)?'<span class="vz-reference">중앙값 <strong>'+e(medianText)+'</strong></span>':'')
    +(mine<0||o.markOnly?'':'<span class="vz-location">'+(unit==='명'?'이 의원 ':'이 지역 ')+e(fmt(o.mine))+'</span>');
  const marker = mine<0 ? '' : '<i class="vz-pin" aria-hidden="true" style="left:'+pos(o.mine)+'%"></i>';
  let ticks;
  if(o.discrete && n<=10){
    ticks = '<div class="vz-ax vz-discrete">'+labels.map(l=>'<span>'+e(l)+'</span>').join('')+'</div>';
  } else {
    const lo = o.cats || o.discrete ? labels[0] : fmt(min), hi = o.cats || o.discrete ? labels[n-1] : fmt(max);
    const mid = !o.discrete && n>1 && (o.unit==='pct'||Number.isInteger((max+min)/2)) ? '<span>'+e(fmt((min+max)/2))+'</span>' : '';
    ticks = '<div class="vz-ax"><span>'+e(lo)+'</span>'+mid+(n>1?'<span>'+e(hi)+'</span>':'')+'</div>';
  }
  return '<div class="vz-fig vz-histw'+(n>10?' vz-dense':'')+'" style="--vzh:'+H+'px">'+readout(key)
    +'<div class="vz-plot">'+svg+marker+probes(controls,label)+'</div>'+ticks+'</div>';
}

/* 한 번의 탭으로 그래프에 들어가고 방향키로 값을 읽는다. */
if (typeof document!=='undefined'){
  function inspect(hit, moveFocus){
    const fig = hit.closest('.vz-fig'), point=fig.querySelector('.vz-point');
    if (!point) return;
    const current=fig.querySelector('.vz-hit[tabindex="0"]');
    if (moveFocus && current!==hit){
      if (current) current.tabIndex=-1;
      hit.tabIndex=0;
    }
    if (document.documentElement.dataset.ui==='web' && hit.closest('#app .pg')) return;
    point.textContent=hit.dataset.webTip;
    point.hidden=false;
    fig.querySelector('.vz-key').hidden=true;
  }
  function clear(fig){
    const point=fig.querySelector('.vz-point');
    if (point) { point.hidden=true; fig.querySelector('.vz-key').hidden=false; }
  }
  ['click','focusin','pointerover'].forEach(type=>document.addEventListener(type,ev=>{
    const hit=ev.target.closest?.('.vz-hit');
    if (!hit || (type==='pointerover' && ev.pointerType!=='mouse')) return;
    // 터치 중에 설명이 늘어나면 손가락 아래의 막대가 이동한다.
    if (type==='focusin' && !hit.matches(':focus-visible')) return;
    inspect(hit,type!=='pointerover');
  }));
  document.addEventListener('pointerout',ev=>{
    const hit=ev.target.closest?.('.vz-hit');
    if (hit && ev.pointerType==='mouse' && !hit.parentNode.contains(ev.relatedTarget) && !hit.parentNode.contains(document.activeElement)) clear(hit.closest('.vz-fig'));
  });
  document.addEventListener('focusout',ev=>{
    const hit=ev.target.closest?.('.vz-hit');
    if (hit && !hit.parentNode.contains(ev.relatedTarget)) clear(hit.closest('.vz-fig'));
  });
  document.addEventListener('keydown',ev=>{
    const hit=ev.target.closest?.('.vz-hit');
    if (!hit || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key==='Escape') { clear(hit.closest('.vz-fig')); return; }
    const next={ArrowLeft:hit.previousElementSibling,ArrowRight:hit.nextElementSibling,Home:hit.parentNode.firstElementChild,End:hit.parentNode.lastElementChild}[ev.key];
    if (next) { ev.preventDefault(); next.focus({preventScroll:true}); }
  });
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
  o = o||{};
  if (!pairs?.length) return '<p class="vz-na">자료 없음</p>';
  const W=o.w||310, H=o.h||56, n=pairs.length, step=W/n, gap=Math.min(3,step*.2);
  const label=o.label||'회기별 기록', controls=[];
  let svg=svgOpen(W,H,label,'vz-cells');
  pairs.forEach((p,i)=>{
    const x=i*step+gap/2, w=step-gap, period=o.labels?.[i]||String(i+1);
    const known = p && num(p[0]) && num(p[1]) && +p[1]>0;
    const rate = known ? p[0]/p[1] : null, med = o.median?.[i];
    let text=period+' · '+(known ? p[0]+'/'+p[1]+'건 ('+f1(rate*100)+'%)' : '기록 없음');
    if (o.bars && num(med)) text+=' · 중앙값 '+f1(med)+'%';
    controls.push({text});
    if (known){
      const h=o.bars ? rate*H : H;
      svg+='<rect class="vz-pri" x="'+x.toFixed(2)+'" y="'+(H-h).toFixed(2)+'" width="'+w.toFixed(2)+'" height="'+h.toFixed(2)+'" rx="1.5" opacity="'+(o.bars?1:.15+.85*rate)+'"/>';
    } else {
      svg+='<rect class="vz-gap" x="'+x.toFixed(2)+'" y="0" width="'+w.toFixed(2)+'" height="'+H+'" opacity=".4"/>';
    }
    if (o.bars && num(med)){
      const y=(H-med/100*H).toFixed(2);
      svg+='<line class="vz-medt" x1="'+x.toFixed(2)+'" x2="'+(x+w).toFixed(2)+'" y1="'+y+'" y2="'+y+'"/>';
    }
  });
  svg+='</svg>';
  const axis=o.bars && o.labels ? '<div class="vz-ax"><span>'+e(o.labels[0])+'</span>'+(n>1?'<span>'+e(o.labels[n-1])+'</span>':'')+'</div>' : '';
  const key=o.bars?'<span>참여율 0~100%</span>':'<span>회기별 표결</span>';
  return '<div class="vz-fig vz-cellsw" style="--vzh:'+H+'px">'+readout(key)+'<div class="vz-plot">'+svg+probes(controls,label)+'</div>'+axis+'</div>';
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
  o = o||{};
  if (!parts?.length) return '<p class="vz-na">자료 없음</p>';
  const max=o.max||Math.max(...parts.map(p=>num(p.v)?+p.v:0))||1;
  const value=p=>num(p.v)?fmtV(p.v,o):'자료 없음';
  const title=o.label||parts.map(p=>p.k+' '+value(p)).join(', ');
  const rows=parts.map(p=>{
    const missing=!num(p.v), w=missing?0:Math.min(100,Math.max(0,+p.v/max*100));
    const fill=missing?'':'<i style="width:'+w.toFixed(2)+'%'+(p.c?';background:'+e(p.c):'')+'"></i>';
    return '<div class="vz-bh"'+(missing?' data-missing':'')+'><span class="vz-bhk">'+e(p.k)+'</span><span class="vz-bht">'+fill+'</span><b class="vz-bhv">'+e(value(p))+'</b></div>';
  });
  return '<div class="vz-fig vz-barsh" role="group" aria-label="'+e(title)+'">'+rows.join('')+'</div>';
}

/* 시·도 칸 지도: items=[{key, name, col, row, sub, on}] → 버튼 격자 (그 자체가 입력) */
function vzTiles(items, o){
  o = o||{}; items = items||[]; var cols = Math.max.apply(null, items.map(function(t){ return t.col; })) + 1, rows = Math.max.apply(null, items.map(function(t){ return t.row; })) + 1;
  return '<div class="vz-tiles" role="group" aria-label="'+e(o.label||'시·도 고르기')+'" style="grid-template-columns:repeat('+cols+',1fr);grid-template-rows:repeat('+rows+',auto)">'+items.map(function(t){ return '<button type="button" class="vz-tile'+(t.on?' on':'')+'" data-tile="'+e(t.key)+'" style="grid-column:'+(t.col+1)+';grid-row:'+(t.row+1)+'"'+(t.aria?' aria-label="'+e(t.aria)+'"':'')+'><b>'+e(t.name)+'</b>'+(t.sub?'<span>'+e(t.sub)+'</span>':'')+'</button>'; }).join('')+'</div>';
}

/* 구성 띠(작게): parts=[{k, v}], o: {top(앞에서 n개 그대로, 나머지 "그 밖"), h, unit, fmt, label, total}
   색은 잉크 블루 명도 단계 + 회색. 범례는 한 줄씩 금액과 % */
function vzStackMini(parts, o){
  o = o||{}; parts = (parts||[]).filter(function(p){ return num(p.v) && p.v > 0; }); var t = o.total || parts.reduce(function(a,p){ return a+Number(p.v); }, 0); if (!t || !parts.length) return '<p class="vz-na">자료 없음</p>';
  var top = o.top || 3, head = parts.slice(0, top), rest = parts.slice(top).reduce(function(a,p){ return a+Number(p.v); }, 0);
  if (rest > 0) head.push({k:o.restLabel||'그 밖', v:rest, rest:1});
  var PAL = ['#3F6FC4','#C2577A','#2E8B6E','#D07A3E','#7A62B8','#3A9AA8'], isRest = function(p){ return p.rest || /^그 ?밖/.test(p.k||''); }, col = function(p, i){ return isRest(p) ? '' : (p.c || PAL[i % PAL.length]); }, sty = function(p, i){ var c = col(p, i); return c ? 'background:'+e(c)+';' : ''; };
  var H = o.h || 12;
  var bar = '<div class="vz-stk" role="img" aria-label="'+e(o.label || head.map(function(p){ return p.k+' '+f1(p.v/t*100)+'%'; }).join(', '))+'" style="height:'+H+'px">'+head.map(function(p, i){ return '<i class="'+(isRest(p)?'vz-srest':'vz-sc')+'" style="'+sty(p, i)+'width:'+(p.v/t*100).toFixed(2)+'%" title="'+e(p.k)+' '+f1(p.v/t*100)+'%"></i>'; }).join('')+'</div>';
  var leg = o.legend===false ? '' : '<div class="vz-stkleg">'+head.map(function(p, i){ return '<span><i class="'+(isRest(p)?'vz-srest':'vz-sc')+'" style="'+sty(p, i)+'"></i>'+e(p.k)+' <b>'+e(o.fmt ? o.fmt(p.v) : fmtV(p.v, o))+'</b> <em>'+f1(p.v/t*100)+'%</em></span>'; }).join('')+'</div>';
  return '<div class="vz-fig vz-stkw">'+bar+leg+'</div>';
}

/* 표로 보기: 그림과 같은 내용 */
function vzTable(caption, head, rows, o){
  o = o||{};
  return '<details class="vz-tbl"'+(o.open?' open':'')+'><summary>표로 보기</summary><table><caption>'+e(caption)+'</caption><thead><tr>'+head.map(function(h){ return '<th scope="col">'+e(h)+'</th>'; }).join('')+'</tr></thead><tbody>'+rows.map(function(r){ return '<tr>'+r.map(function(c, i){ return i ? '<td>'+e(c)+'</td>' : '<th scope="row">'+e(c)+'</th>'; }).join('')+'</tr>'; }).join('')+'</tbody></table></details>';
}
/* 히스토그램 표: vzHist와 같은 구간으로 */
function vzHistRows(vals, o){
  const {count,labels} = distribution(vals,o||{});
  return count.map((n,i)=>[labels[i],n+(o?.unitN||'명')]);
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

window.vzDistribution = distribution;
window.vzMedian = vzMedian; window.vzHist = vzHist; window.vzSpark = vzSpark; window.vzTicks = vzTicks; window.vzCells = vzCells; window.vzMarks = vzMarks; window.vzBand = vzBand; window.vzBarsH = vzBarsH; window.vzTiles = vzTiles; window.vzStackMini = vzStackMini; window.vzTable = vzTable; window.vzHistRows = vzHistRows; window.vzCard = vzCard; window.vzLegend = vzLegend;
})();
