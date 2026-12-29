/* 홈 (2026-12-28 개편). 메뉴를 다시 늘어놓지 않고 두 가지에만 답한다: 내 담당자는 누구인가, 최근 무엇이 새로 나왔나.
   발언 넷과 표결 둘은 조립할 때 뽑아 둔 local/said/home.json(3KB)에서 읽는다. 이 파일을 못 받아도 찾기와 우리 동네는 그대로 된다. */
const homeDay = d => String(d).replace(/-/g,'.');
const homeHead = (id, title, href, link) => '<header class="hm-hd"><h2 id="'+id+'">'+title+'</h2><a href="'+href+'">'+link+UI.CHEV+'</a></header>';

function homeQuote(x){
  /* n이 있으면 대통령의 뉴스 속 발언이다. 어느 기사인지 제목까지 보여 준다 */
  return '<article class="hm-q">'+UI.speaker(x)+'<blockquote class="pr-q'+(x.tag==='국정감사 회의록' ? ' minutes' : '')+'">“'+esc(x.s)+'”</blockquote>'+(x.n ? '<p class="hm-meta">'+esc(x.t)+'</p>' : '')+
    '<p class="hm-meta">'+homeDay(x.d)+' · '+esc(x.tag)+(x.n>1 ? ' · '+x.n+'개 매체 보도' : '')+' <a href="'+esc(x.u)+'" target="_blank" rel="noopener"'+UI.read(x.t||x.name+' 발언', x.tag+' · '+homeDay(x.d))+' aria-label="'+esc(x.name+' '+x.tag)+' 원문 보기">원문 보기</a></p></article>';
}
function homeVote(v){
  const n = k => Number(v[k]).toLocaleString('ko-KR');
  return '<li><a href="#/법안/의안/'+encodeURIComponent(v.id)+'"><strong>'+esc(v.t)+'</strong><span>'+homeDay(v.d)+' · '+esc(v.r)+'</span>'+
    '<span>찬성 '+n('y')+' · 반대 '+n('n')+' · 기권 '+n('a')+'</span></a></li>';
}
function fillHome(root){
  const say = root.querySelector('#hmSay'), vote = root.querySelector('#hmVote');
  loadLocalFile('said/home.json').then(H => {
    if (!root.isConnected) return;
    say.innerHTML = H.say.map(homeQuote).join('');
    vote.innerHTML = H.vote.map(homeVote).join('');
    vote.hidden = !H.vote.length;
  }).catch(err => {
    console.error(err);
    if (!root.isConnected) return;
    say.innerHTML = '<p class="hm-fail" role="alert">최근 발언을 불러오지 못했어요. <a href="#/발언">발언 모아 보기</a>에서 볼 수 있어요.</p>';
    vote.hidden = true;
  }).finally(() => { say.removeAttribute('aria-busy'); });
}

function renderHome(){
  document.title = '정치인 도감 · 우리를 대표하는 사람들';
  const saved = !!myPlace();
  let stars = 0;
  try{ stars = lsArr(STAR_K).length; }catch(_){}
  const search = '<div class="h-search"><div class="searchbox"><span class="ico">'+UI.SEARCH_ICON+'</span>'+
    '<input id="q" type="search" placeholder="정치인 이름, 동네, 지역구 검색" autocomplete="off" aria-label="정치인, 동네, 화면 검색"><kbd>/</kbd><div class="sugg" id="sg" hidden></div></div></div>';
  /* 앱 아래 칸에는 사람만 있어서 기록 두 곳은 여기서 잇는다. 웹은 위쪽 메뉴에 있다 */
  const records = '<nav class="hm-go" aria-label="기록">'+[['발언','#/발언'],['법안','#/법안']].map(([t,href]) => '<a href="'+href+'">'+t+UI.CHEV+'</a>').join('')+'</nav>';
  const locate = '<div class="hm-local"><span class="hmloc"><button type="button" id="locMe">내 위치로 찾기</button></span><a href="#/my">시·도에서 고르기</a><a href="#/지역구">지도에서 찾기</a></div>';
  APP.innerHTML = '<section class="pg dg-home" data-pg="home"><div id="admStat" class="admstat" hidden></div><div class="hm-grid">'+
    '<div class="hm-find">'+(saved ? '' : '<h1>우리 동네를 대표하는 사람들</h1>')+search+
      (saved ? '<div class="h-people" id="homeMine" aria-busy="true"></div>' : locate)+records+
      (stars ? '<div class="rowset hm-star">'+UI.row({href:UI.NAV.link('favorites'), t:'관심 의원 소식', s:stars+'명의 발의, 표결, 발언', variant:'inset'})+'</div>' : '')+'</div>'+
    '<section class="hm-say" aria-labelledby="hmSayH">'+homeHead('hmSayH','최근 발언','#/발언','모두 보기')+
      '<p class="hm-note">직책마다 가장 최근 발언을 하나씩 보여줘요.</p><div id="hmSay" aria-busy="true">'+'<div class="hm-q hm-wait"></div>'.repeat(4)+'</div></section>'+
    '<section class="hm-vote" aria-labelledby="hmVoteH">'+homeHead('hmVoteH','최근 법안 표결','#/법안','법안 모두 보기')+
      '<ul id="hmVote"></ul><div class="rowset">'+UI.row({href:UI.NAV.link('matching'), t:'내가 국회의원이라면', s:'법안 3개에 투표하고 나와 같은 의원 찾기', variant:'inset', attrs:' data-nav="matching"'})+'</div></section>'+
    '</div></section>';
  renderAdminStat();
  UI.bindFinder(document.getElementById('q'), document.getElementById('sg'));
  if (saved) homeMine('homeMine'); else bindLocation();
  fillHome(APP.querySelector('.dg-home'));
}
function bindLocation(){
  const button=document.getElementById('locMe');
  button.onclick=()=>locateMe(c=>{
    if(!button.isConnected) return;
    const place=esc(nameOfCd(c.cd)+' '+c.dong);
    const distance=c.km<1?'1km 안':c.km.toFixed(1)+'km';
    const warning=c.acc>1000?' 위치 오차가 약 '+Math.round(c.acc/1000)+'km라 실제 동네와 다를 수 있어요.':'';
    const sh=UI.sheet({title:'가까운 동네',body:'<h3>'+place+'</h3><p>동 중심에서 '+distance+'.'+warning+'</p>'+
      '<p class="ui-fine">현재 좌표는 저장하지 않아요. 선택한 동네와 지역구만 이 기기에 남습니다.</p>',
      foot:'<button type="button" id="locOk" class="ui-btn pri">내 동네로 저장</button><a class="ui-btn" href="#/my">직접 고르기</a>'});
    sh.querySelector('#locOk').onclick=()=>{setMy(c.cd,c.dong,c.sg);UI.close();renderHome();};
    sh.addEventListener('click',UI.sheetDestination);
  });
}
