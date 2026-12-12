/* 국회 구성은 명부에 있는 사람만 센다. 위치는 좌석 배치나 이념을 뜻하지 않는다. */
const Front = (function () {
  const modes = [
    ['정당별', m => m.party],
    ['당선 횟수', m => m.reele],
    ['선출 방식', m => m.prop ? '비례대표' : '지역구']
  ];
  function groups(list, mode) {
    const buckets = new Map();
    for (const m of list) {
      const name = modes[mode][1](m) || '미상';
      if (!buckets.has(name)) buckets.set(name, []);
      buckets.get(name).push(m);
    }
    const result = Array.from(buckets, ([name, people]) => ({name, people}));
    const term = name => ({'초선':1,'재선':2}[name] || parseInt(name, 10) || Infinity);
    return result.sort((a,b) => (mode===1 ? term(a.name)-term(b.name) : b.people.length-a.people.length) || a.name.localeCompare(b.name,'ko'));
  }

  // Allocate each row in proportion to its arc length, preserving the exact total.
  function seats(n) {
    if (!n) return [];
    const rows = Math.min(8,Math.ceil(Math.sqrt(n/5)));
    const radii = Array.from({length:rows}, (_,i) => 103 + 108*i/Math.max(1,rows-1));
    const total = radii.reduce((s,r) => s+r,0);
    let cumulative = 0, start = 0;
    const points = [];
    for (const r of radii) {
      cumulative += r;
      const end = Math.round(n*cumulative/total);
      for (let i=0;i<end-start;i++) {
        const a = Math.PI*(i+.5)/(end-start);
        points.push({a, x:220-Math.cos(a)*r, y:221-Math.sin(a)*r});
      }
      start = end;
    }
    return points.sort((p,q) => p.a-q.a);
  }

  function switches(label, items) {
    return '<div class="front-switch" role="group" aria-label="'+label+'">'+items.map(([title],i) =>
      '<button type="button" data-mode="'+i+'" aria-pressed="'+(i===0)+'">'+title+'</button>').join('')+'</div>';
  }
  function onSwitch(el, render) {
    el.querySelector('.front-switch').addEventListener('click', ev => {
      const button = ev.target.closest('button');
      if (!button || button.getAttribute('aria-pressed')==='true') return;
      for (const b of button.parentNode.children) b.setAttribute('aria-pressed',String(b===button));
      render(Number(button.dataset.mode));
    });
    render(0);
  }
  function roll(groups, index, mode, metric) {
    const title = groups.length===1 ? esc(groups[0].name) : ['정당별 의원','당선 횟수별 의원','선출 방식별 의원'][mode];
    const filter = groups.length>1 ? '<select aria-label="의원 분류">'+groups.map((g,i) =>
      '<option value="'+i+'"'+(i===index?' selected':'')+'>'+esc(g.name)+' '+g.people.length+'명</option>').join('')+'</select>' : '';
    const sheet = UI.sheet({title,body:'<div class="roll-filter">'+filter+'<input type="search" aria-label="명단에서 찾기" placeholder="이름, 지역구 검색"></div><div class="roll-count" role="status"></div><div class="rowset" data-density="inset"></div>'});
    sheet.classList.add('front-roll');
    const query = sheet.querySelector('input'), select = sheet.querySelector('select'), list = sheet.querySelector('.rowset');
    const normalize = v => v.normalize('NFC').replace(/\s/g,'');
    function show() {
      const g = groups[select ? Number(select.value) : 0];
      const q = normalize(query.value);
      const rows = g.people.filter(m => normalize(m.name+m.party+m.dist+choStr(m.name)).includes(q))
        .sort((a,b) => (metric ? metric[2](b)-metric[2](a) : 0) || a.name.localeCompare(b.name,'ko'));
      sheet.querySelector('.roll-count').textContent = rows.length ? rows.length+'명 · '+(metric?'값이 큰 순':'가나다순') : '일치하는 의원이 없어요.';
      list.hidden = !rows.length;
      list.innerHTML = rows.map(m => UI.row({href:memHref(m),variant:'inset',ph:UI.ph(m.ph?'local/'+m.ph:null,m.name,m.party),
        t:esc(m.name),v:metric?esc(metric[3](metric[2](m))):null,s:esc(m.party)+' · '+esc(m.prop?'비례대표':m.dist)})).join('');
    }
    select?.addEventListener('change', () => { query.value=''; show(); });
    query.addEventListener('input', show);
    sheet.addEventListener('click',UI.sheetDestination);
    show();
  }
  function chamber(el, M) {
    const pts = seats(M.list.length);
    el.innerHTML = '<div class="front-header"><h2>제22대 국회</h2>'+switches('국회 구성 보기',modes)+'</div>'+
      '<div class="seat-drawing"><svg viewBox="0 0 440 224" role="img"></svg><a class="seat-total" href="#/의원"></a></div>'+
      '<div class="seat-key"></div><div class="seat-basis"><span>점 하나가 의원 한 명입니다.</span><a href="#/의원">전체 명단'+UI.CHEV+'</a></div>';
    const svg=el.querySelector('svg'), key=el.querySelector('.seat-key'), total=el.querySelector('.seat-total');
    const colors=['#22569d','#c78224','#2f8785','#9f6383','#757197','#667882'];
    let mode, parts, active;
    function highlight(i) {
      if (i===active) return;
      active = i;
      const g = parts[i], count=g ? g.people.length : M.list.length;
      for (const p of el.querySelectorAll('[data-part]')) p.classList.toggle('seat-muted',!!g && +p.dataset.part!==i);
      total.innerHTML='<span>'+esc(g?g.name:'국회의원')+'</span><strong>'+count+'<small>명</small></strong>';
      total.setAttribute('aria-label','국회의원 '+M.list.length+'명 전체 명단');
    }
    function paint(value) {
      mode=value;
      parts=groups(M.list,mode);
      let offset=0;
      const color=(g,i) => mode ? '--seat:'+colors[i%colors.length]+';--night:color-mix(in srgb,var(--seat) 70%,white)' :
        '--seat:'+(PCL[g.name]||'#818794')+';--night:'+(PCD[g.name]||'#afb3bc');
      svg.setAttribute('aria-label',modes[mode][0]+' 구성. '+parts.map(g=>g.name+' '+g.people.length+'명').join(', '));
      svg.innerHTML=parts.map((g,i) => '<g data-part="'+i+'" style="'+color(g,i)+'">'+g.people.map(() => {
        const p=pts[offset++];
        return '<circle cx="'+p.x.toFixed(2)+'" cy="'+p.y.toFixed(2)+'" r="5.45"/>';
      }).join('')+'</g>').join('');
      key.innerHTML=parts.map((g,i)=>'<button type="button" data-part="'+i+'" style="'+color(g,i)+'" aria-haspopup="dialog" aria-label="'+esc(g.name)+' '+g.people.length+'명 명단"><i></i>'+esc(g.name)+' <b>'+g.people.length+'</b></button>').join('');
      active = null;
      highlight(-1);
    }
    for (const area of [svg,key]) {
      const pick = e => e.target.closest('[data-part]')?.dataset.part;
      area.addEventListener('pointerover', e => { if(e.pointerType==='mouse' && pick(e)!=null) highlight(+pick(e)); });
      area.addEventListener('pointerleave', () => highlight(-1));
      area.addEventListener('focusin', e => highlight(+pick(e)));
      area.addEventListener('focusout', () => highlight(-1));
      area.addEventListener('click', e => { if (pick(e)!=null) roll(parts,+pick(e),mode); });
    }
    onSwitch(el,paint);
  }

  function activity(el,M) {
    const metrics = [
      ['표결 참여율',m=>m.tot?m.part:null,'%', 'vote','본회의 기명표결에서 찬성, 반대, 기권 중 하나에 표를 던진 비율입니다. 출석률과 달라요.'],
      ['대표발의',m=>m.pn,'건','bill','의원이 대표로 발의한 법안 수입니다. 공동발의는 제외했어요.'],
      ['회의 발언',m=>m.spNA?null:m.sp,'구간','sp','영상회의록의 발언 구간 수입니다. 동명이인은 제외했어요.']
    ];
    el.innerHTML = '<div class="front-header"><h2>의정 활동</h2>'+switches('의정 활동 지표',metrics)+'</div><div class="activity-body"></div>';
    let period, current=0;
    function dates(){
      const p=period?.[metrics[current][3]];
      const slot=el.querySelector('.activity-period');
      if (slot && p?.from && p?.to) slot.textContent = p.from.replaceAll('-','.')+' ~ '+p.to.replaceAll('-','.');
    }
    function render(i) {
      current=i;
      const [title,get,unit,,description]=metrics[i], values=M.list.map(get).filter(Number.isFinite);
      const body=el.querySelector('.activity-body');
      if (!values.length) { body.textContent='표시할 기록이 없어요.'; return; }
      const median=vzMedian(values);
      const opts={w:480,h:128,min:0,median,unit:i===0?'pct':null,suf:i===0?'':unit,
        label:title+' 분포, '+values.length+'명, 중앙값 '+median+unit};
      body.innerHTML='<div class="activity-line"><span>중앙값 <b>'+median.toLocaleString('ko-KR')+unit+'</b></span><small>기록이 있는 '+values.length+'명</small></div>'+
        vzHist(values,opts)+'<p>'+description+'</p><small class="activity-period"></small>'+
        '<div class="activity-foot">'+vzTable(title+' 구간별 의원 수',['구간','의원 수'],vzHistRows(values,opts))+
        '<a href="#/홈/dots">의원별 분포'+UI.CHEV+'</a></div>';
      body.querySelector('a').onclick=()=>{ HD.metric=['part','pn','sp'][i]; HD.party=''; };
      dates();
    }
    onSwitch(el,render);
    loadReportJ().then(J=>{if(J.meta.gen===M.meta.gen){period=J.meta.per;dates();}}).catch(()=>{});
  }
  function mount(root) {
    const seatsEl=root.querySelector('#frontSeats'), activityEl=root.querySelector('#frontActivity');
    loadMembers().then(M=>{
      if (!root.isConnected) return;
      root.querySelector('#frontMembers').textContent=M.list.length+'명';
      root.querySelector('#hmt-dots').textContent='의원별 기록 분포';
      chamber(seatsEl,M);
      activity(activityEl,M);
    }).catch(()=>{
      for (const el of [seatsEl,activityEl]) if (!el.firstChild) el.innerHTML='<a class="lk" href="#/의원">국회의원 자료 다시 열기</a>';
    });
    loadLocal().then(L=>{
      if(!root.isConnected) return;
      const heads=headUniq(L), govs=D.govs||[];
      const n=[...govs,...heads.map(z=>z.x)].reduce((a,x)=>a+(x.pledges||[]).length,0);
      root.querySelector('#frontLeaders').textContent=(govs.length+heads.length)+'명';
      root.querySelector('#hms-pledge').textContent='분야별 '+n.toLocaleString('ko-KR')+'건';
      if (L.meta.contestedN) root.querySelector('#hms-votes').textContent='찬반이 갈린 표결 '+L.meta.contestedN+'건';
    }).catch(()=>{});
  }
  function records(people,metric,party) {
    roll([{name:(party ? party+' · ' : '')+metric[1],people}],0,null,metric);
  }
  return {mount,groups,seats,records};
})();
