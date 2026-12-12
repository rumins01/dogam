/* 명단이 쓰는 검색 결과를 그대로 집계한다. 더 보기를 누르기 전에도 인원은 같다. */
const Directory = (function(){
  const sessions = new WeakMap();
  function groupCounts(rows, key, owner) {
    const bins=new Map();
    const merged=owner==='asm' && key==='sido' && !rows.some(r=>r.sido==='광주');
    for(const r of rows){
      const value=key==='sido' && r.prop ? '__prop' : r[key] || '';
      const label=value==='__prop' ? '비례대표' : merged && value==='전남' ? '전남광주' : value||'미상';
      const bin=bins.get(value)||{label,value,n:0};
      bin.n++;
      bins.set(value,bin);
    }
    return [...bins.values()].sort((a,b)=>b.n-a.n || a.label.localeCompare(b.label,'ko'));
  }
  function partyInk(name) {
    return '--day:'+(PCL[name]||'#818896')+';--night:'+(PCD[name]||'#a3aeb9');
  }
  function paintGroups(s){
    const {groups,rows,owner,kind}=s;
    const settings=owner==='asm'?MS:HL;
    const chosen=settings[kind];
    const data=groupCounts(rows,kind,owner);
    const party=kind==='party';
    const max=data[0]?.n||1;
    const subject=owner==='asm'?'의원':settings.seg==='gov'?'시·도지사':'시장·군수·구청장';
    const active = item => item.value===chosen ||
      (owner==='head' && item.value==='전남광주' && ['광주','전남'].includes(chosen));
    const groupLabel=party?'정당':'지역';
    groups.hidden=!rows.length;
    groups.querySelector('h3').textContent=subject+' '+rows.length+'명';
    groups.querySelectorAll('[data-group-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.groupMode===kind)));
    const body=groups.querySelector('.dir-breakdown');
    body.classList.toggle('by-region', !party);
    const bar=party?'<div class="dir-ratio" aria-hidden="true">'+data.map(item=>
      '<i style="'+partyInk(item.value)+';flex:'+item.n+'"></i>').join('')+'</div>':'';
    body.innerHTML=bar+data.map(item=>{
      const text=esc(item.label);
      const on=active(item);
      const style=party?partyInk(item.value):'--ratio:'+(100*item.n/max).toFixed(2)+'%';
      return '<button type="button" data-group="'+esc(item.value)+'" style="'+style+'" aria-pressed="'+on+'" '+
        (item.value?'':'disabled ')+'aria-label="'+text+' '+item.n+'명, '+groupLabel+' '+(on?'선택 해제':'선택')+'">'+
        '<i aria-hidden="true"></i><span>'+text+'</span><b>'+item.n+'명</b></button>';
    }).join('');
    groups.querySelector('.dir-help').textContent=chosen ? '선택한 '+groupLabel+'을 다시 누르면 조건이 풀려요.' :
      (party?'정당을':'지역을')+' 고르면 해당 '+(owner==='asm'?'의원':'단체장')+'만 명단에 남아요.';
  }
  function preview(chart, owner){
    const member=owner==='asm';
    const values=member
      ? [...chart.querySelectorAll('.vz-count')].map(b=>parseInt(b.textContent,10)||0)
      : [...chart.querySelectorAll('[data-hlcat]')].slice(0,5).map(b=>Number(b.dataset.count));
    const max=Math.max(...values,1);
    const spark=values.map(n=>'<i style="height:'+Math.max(4,Math.round(n*100/max))+'%"></i>').join('');
    const median=chart.querySelector('.ms-medians>div:last-child strong');
    const field=chart.querySelector('[data-hlcat][aria-pressed=true]');
    const caption=member?'분포 보기':'분야별 공약';
    const bin=chart.querySelector('[data-bin][aria-pressed=true]');
    const interval=bin?.getAttribute('aria-label')?.split(' · ')[0];
    const result=interval || (field ? field.dataset.hlcat+' '+field.dataset.count+'건'
      : median ? (median.textContent==='기록 없음'?'기록 없음':'중앙값 '+median.textContent)
      : chart.querySelector('.vz-bignum')?.textContent||'기록 없음');
    return '<span class="dir-spark" aria-hidden="true">'+spark+'</span><span class="dir-label">'+caption+'</span>'+
      '<b>'+esc(result)+'</b>'+UI.DOWN;
  }
  function mount(owner,chart,total) {
    const pg=chart.closest('.pg');
    const head=pg.querySelector('.pg-hd');
    const title=head.querySelector('h1');
    const links=head.querySelector('.hub-rec');
    pg.classList.add('directory');
    const mast=document.createElement('div');
    mast.className='dir-mast';
    title.innerHTML=(owner==='asm'?'국회의원':'단체장')+' <span>'+total+'명</span>';
    const hub=document.getElementById('iaHubTitle');
    if(hub)hub.dataset.count=total+'명';
    mast.append(title,links);
    head.before(mast);
    const input=head.querySelector('input[type=search]');
    const caption=owner==='asm'?'의원':'단체장';
    const pan=document.createElement('div');
    pan.className='dir-panel';
    pan.innerHTML='<button class="dir-peek" type="button" aria-expanded="false" aria-controls="dirAnalysis"></button>'+
      '<div id="dirAnalysis"><section class="dir-groups"><div class="dir-caption"><h3></h3>'+
      '<div role="group" class="front-switch" aria-label="'+caption+' 구성">'+
      '<button type="button" data-group-mode="party">정당별</button><button type="button" data-group-mode="sido">지역별</button></div></div>'+
      '<div class="dir-breakdown"></div><p class="dir-help"></p></section>'+
      '<button type="button" class="dir-return"></button></div>';
    chart.before(pan);
    const inner=pan.querySelector('#dirAnalysis');
    inner.prepend(chart);
    const groups=pan.querySelector('.dir-groups'), peek=pan.querySelector('.dir-peek');
    const s={owner,pg,pan,groups,peek,chart,kind:'party',rows:[]};
    const count=pg.querySelector('.ms-results .ui-cnt');
    count.tabIndex=-1;
    const list=pg.querySelector('.pg-list');
    function jump(){
      count.focus({preventScroll:true});
      if(pan.getBoundingClientRect().top<60 || count.getBoundingClientRect().bottom>innerHeight-120)
        pan.scrollIntoView({block:'start'});
    }
    function toggle(open){
      peek.setAttribute('aria-expanded',String(open));
      peek.setAttribute('aria-label',open?'그래프 접기':peek.textContent+' 펼치기');
      pan.classList.toggle('expanded',open);
    }
    peek.onclick=()=>toggle(!pan.classList.contains('expanded'));
    pan.querySelector('.dir-return').onclick=()=>{ toggle(false); jump(); };
    // 긴 그래프가 창 아래에 잘리지 않도록, 마지막 항목이 보이는 지점에서 고정한다.
    if(typeof ResizeObserver==='function'){
      const size=new ResizeObserver(([entry])=>{
        if(!pan.isConnected){size.disconnect();return;}
        pan.style.setProperty('--dir-height',Math.ceil(entry.contentRect.height)+'px');
      });
      size.observe(pan);
    }
    pan.addEventListener('click',ev=>{
      if(!ev.detail || !ev.target.closest('[data-bin],[data-hlcat]') || !peek.getClientRects().length) return;
      toggle(false);
      jump();
    });
    groups.addEventListener('click',ev=>{
      const button=ev.target.closest('button');
      if(!button) return;
      if(button.dataset.groupMode){
        s.kind=button.dataset.groupMode;
        paintGroups(s);
      }else if(button.dataset.group){
        const value=button.dataset.group;
        s.pick(s.kind,button.getAttribute('aria-pressed')==='true'?'':value);
        if(peek.getClientRects().length){toggle(false);jump();}
        else {
          const focus=[...groups.querySelectorAll('[data-group]')].find(b=>b.dataset.group===value);
          focus?.focus({preventScroll:true});
          if(list.getBoundingClientRect().top<0) list.scrollIntoView({block:'start'});
        }
      }
    });
    input.addEventListener('input',()=>toggle(false));
    input.addEventListener('keydown',ev=>{
      if(ev.key!=='Enter'||ev.isComposing||ev.keyCode===229||!input.value.trim()) return;
      // 줄바꿈 직전에 누른 글자까지 검색이 끝난 다음 첫 결과로 이동한다.
      const value=input.value;
      setTimeout(()=>{
        if(!input.isConnected||document.activeElement!==input||input.value!==value)return;
        const first=list.querySelector('a[data-mcd],a.hl-row,.mcard[data-cd]');
        if(first)first.focus(); else jump();
      },200);
    });
    return s;
  }
  function update(owner,total,rows,pick){
    const chart=document.getElementById(owner==='asm'?'msViz':'hlViz');
    if(!chart) return;
    let s=sessions.get(chart);
    if(!s){s=mount(owner,chart,total); sessions.set(chart,s);}
    s.rows=rows;
    s.pick=pick;
    s.peek.innerHTML=preview(chart,owner);
    const open=s.pan.classList.contains('expanded');
    s.peek.setAttribute('aria-label',open?'그래프 접기':s.peek.textContent+' 펼치기');
    s.pan.querySelector('.dir-return').textContent=rows.length ? rows.length+'명 명단 보기' : '명단으로 돌아가기';
    paintGroups(s);
  }
  return {update,groupCounts};
})();
