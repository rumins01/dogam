/* 발언 해시태그 (2026-12-28). globalThis.DogamHashtag에 둔다.
   화제 태그: scripts/build_hashtags.mjs가 최근 7일에 여러 사람이 부쩍 많이 한 말에서 뽑아 local/said/tags.json에 둔다.
   주제 태그: 화제가 아닌 발언에 붙인다. 아래 TOPICS의 낱말이 실제 말이나 그 말이 실린 기사·행사 제목에 있을 때만 붙인다.
   화면과 조립이 이 파일의 같은 규칙으로 찾는다. 그래서 태그에 적힌 건수와 눌렀을 때 나오는 건수가 같다. */
(function(){
'use strict';
/* 낱말 뒤에 붙는 말. '도로'가 '제도로'에, '수사'가 '수사적'에 걸리지 않게 앞뒤를 본다 */
const JOSA = '으로부터|에게서|에서는|에서도|에서의|으로는|으로서|으로써|이라는|이라고|이라며|이라면|이라도|까지|부터|에게|에서|에는|에도|으로|로서|로써|라는|라고|라며|이나|이며|이고|이자|이다|입니다|과의|와의|처럼|보다|마다|조차|이란|만큼|들이|들은|들을|들의|들에게|들도|들과|들|은|는|이|가|을|를|의|에|와|과|도|로|만|란|나|며|인'.split('|');
const TAIL = '(?:'+[...JOSA].sort((a,b) => b.length-a.length).join('|')+')?(?![가-힣A-Za-z0-9])';
const safe = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const made = new Map();
const NEAR = 10, BREAK = /[.?!…,"'“”‘’·]/;
/* 낱말이 나온 자리들 [처음, 끝]. 두 글자 이하는 뒤에 조사만 허락하고, 세 글자부터는 '필리버스터식'처럼 이어 쓴 말도 같은 말로 본다 */
function spots(text, alt, first, pair){
  const key = (pair ? (first ? '1' : '2') : '')+alt.join('|');
  if (!made.has(key)) made.set(key, new RegExp(alt.map(w => '('+(first ? '^|[^가-힣A-Za-z0-9]' : '')+')('+safe(w)+')'+(pair || first && w.length>2 ? '' : TAIL)).join('|'),'g'));
  return [...text.matchAll(made.get(key))].map(m => { const k = m.findIndex((x,n) => n && n%2===0 && x!==undefined), at = m.index+m[k-1].length; return [at, at+m[k].length]; });
}
/* need: [[같은 뜻의 낱말들], …]. 묶음마다 하나씩은 있어야 한다. 묶음이 둘이면 서로 뜻을 좁혀 주므로 '탄핵소추안'의 소추, '철회하라'의 철회도 찾는다.
   대신 둘이 가까이 붙어 있어야 한다. '탄핵 반대, 필리버스터 철회'는 탄핵 철회가 아니다 */
function has(text, need){
  let last = null;
  for (let i = 0; i<need.length; i++){
    if (!need[i].some(w => text.includes(w))) return false;
    const now = spots(text,need[i],i===0,need.length>1), prev = last;
    last = !prev ? now : now.filter(b => prev.some(a => { const [x,y] = a[0]<b[0] ? [a[1],b[0]] : [b[1],a[0]]; return y-x<=NEAR && !BREAK.test(text.slice(x,y)); }));
    if (!last.length) return false;
  }
  return true;
}
/* 제목에서 찾을 때는 여러 사안을 늘어놓은 제목을 뺀다. '탄핵·임명 엄호'나 '○○ 등 놓고'에 실린 말은 어느 사안을 두고 한 말인지 알 수 없다 */
const MANY = /등(?:을|도)? (?:놓고|두고)|곳곳|현안|쟁점|주간|한 주|브리핑\]|\[사설/;
const inTitle = (title, tag) => has(title,tag.m) && !MANY.test(title) && !tag.m.flat().some(w => title.includes('·'+w) || title.includes(w+'·'));
/* 같은 뜻으로 쓰는 말. 뜻이 늘 같은 것만 넣는다. 화제에서 내려간 태그를 주소로 열 때도 쓴다 */
const SAME = [['한국은행','한은'], ['산업은행','산은'], ['헌법재판소','헌재'], ['대학생','대학생들'], ['대법관','대법관들'], ['취소','철회']];
const words = name => name.split(/\s+/).slice(0,3).map(w => [...(SAME.find(x => x[0]===w)||[w])]);

/* 이름 하나에 같은 주제의 낱말들. 이름 뒤에 아무것도 없으면 이름이 곧 낱말이다 */
const TOPICS = `계엄:계엄,비상계엄|내란|특검:특검,특별검사|탄핵|공수처|검찰개혁:검찰개혁,검찰 개혁|검찰|경찰|사법개혁:사법개혁,사법 개혁|헌법재판소:헌법재판소,헌재|사법부|대법원:대법원,대법관,대법원장|재판:재판,판결|헌법:헌법,헌정|개헌|민주주의|시국선언|필리버스터:필리버스터,무제한토론|국정감사|인사청문회:인사청문,청문회|지방선거|총선:총선,공천|선거구|선거제도:선거제도,선거법|대통령실|협치|민생
AI:AI,인공지능|반도체|데이터센터|플랫폼|스타트업:스타트업,벤처,창업|가짜뉴스:가짜뉴스,허위정보,허위조작정보|공영방송:공영방송,방통위,방송통신위원회,KBS,MBC,수신료|개인정보|통신요금:통신요금,요금제,통신비|연구개발:R&D,연구개발
원전:원전,원자력|재생에너지:재생에너지,태양광,풍력|전기요금:전기요금,한전|기후위기:기후,기후위기,탄소중립,온실가스,탄소|미세먼지|폐기물:폐기물,쓰레기,재활용,소각장|철도:철도,KTX,GTX,지하철,도시철도|고속도로|공항:공항,신공항|버스:버스,대중교통|교통안전:음주운전,교통사고,교통안전
쌀값:쌀값,양곡|농업:농업,농민,농촌,농가,농산물,농협,농어촌|수산업:수산업,수산물,어민,어업,어촌|축산:축산,방역,구제역,조류인플루엔자|집값:집값,부동산|주택공급:주택공급,주택 공급,공공주택,LH,분양,임대주택|전세:전세,전세사기,임대차,보증금|재개발:재개발,재건축,정비사업
물가:물가,생활비|소상공인:소상공인,자영업,자영업자,골목상권,전통시장|금리|환율|가계부채|주식시장:코스피,코스닥,증시,주식시장,주가|예산:예산,예산안,추경|세금:세금,법인세,상속세,소득세,증여세,세제,종부세|국가채무:국가채무,국채,나랏빚,재정적자|관세:관세,통상,FTA|수출|공급망|공공기관|국비확보:국비|투자유치:투자유치,투자 유치,기업 유치|산업단지:산업단지,산단
임금:임금,최저임금,체불|노동조합:노조,노동조합,파업,노란봉투법,노사|비정규직:비정규직,하청|산업재해:산업재해,산재,중대재해|일자리:일자리,고용|국민연금:국민연금,연금개혁,기초연금|건강보험:건강보험,건보|의대정원:의대,의대정원,전공의,의사 인력,의료인력|필수의료:필수의료,응급실,응급의료,분만,지역의료,공공의료|돌봄:돌봄,요양,간병|장애인|어르신:어르신,노인,고령,고령화,고령자|저출생:저출생,저출산,출산,출생률,보육,육아|청년|대학생|성평등:성평등,성폭력,스토킹|아동:아동,어린이,어린이집|청소년|복지:복지,기초생활,취약계층|나눔:나눔,성금,기탁,기부,이웃돕기,후원금
입시:입시,수능,사교육|교권:교권,교사,공교육|교육:교육,학교|등록금|학교폭력:학교폭력,학폭|병역:병역,입영,군복무|방산:방산,방위산업,무기|한미동맹:한미,한미동맹,주한미군,연합훈련,전작권|장병:장병,군인,국군|북핵:북핵,비핵화,핵실험,미사일|남북관계:남북,남북관계,대북,통일,탈북민|일본:일본,한일,독도,강제동원,위안부|중국:중국,한중|재외동포:재외국민,재외동포,동포,영사|정상외교:정상회담,정상외교,정상회의,APEC|안보
재난:재난,침수,산불,홍수,지진,폭설,호우|소방:소방,화재|참사:참사,이태원,오송,세월호|마약|보이스피싱|치안|균형발전:균형발전,지방소멸,인구감소,수도권 집중|행정통합:행정통합,통합특별시|지방재정:지방재정,교부세,지방채|관광|문화예술:문화예술,예술인,예술,케이팝,한류,콘텐츠,문화|체육:체육,스포츠|축제|보훈:보훈,유공자,참전,순국선열,호국,독립운동|공원|도시재생`
  .split(/[|\n]/).map(line => { const [name,words] = line.split(':'); return {n:name, m:[words ? words.split(',') : [name]]}; });
const topicBy = new Map(TOPICS.map(t => [t.n,t]));
/* 화면에는 띄어쓰기를 뺀다. 주소에는 띄어쓰기를 남겨서, 화제에서 내려간 태그의 주소도 낱말로 다시 찾는다 */
const label = tag => '#'+tag.n.replace(/ /g,'');
const named = (name, hot) => { const n = String(name||'').trim().slice(0,24); return !n ? null : hot.find(t => t.n===n) || topicBy.get(n) || {n, m:words(n)}; };

/* 태그가 이 발언에 맞는가. side는 그 말이 실린 기사나 행사의 제목이다. 국회의원 기사는 제목 대신 조립 때 찾아 둔 태그 이름들을 쓴다 */
const fits = (text, side, tag) => has(text,tag.m) || (typeof side==='string' ? inTitle(side,tag) : side.includes(tag.n));
/* 발언 하나에 붙일 태그. 고른 태그, 화제, 주제 순서로 셋까지. 주제는 실제 말에 많이 나온 것부터, 같으면 먼저 나온 것부터.
   제목에만 있는 태그는 실제 말에서 찾은 것 뒤에 하나만 붙인다 */
function tagsOf(text, side, hot, first = null, max = 3){
  const out = [], said = t => has(text,t.m);
  /* 앞에 붙인 태그와 같은 말을 되풀이하지 않는다 (#탄핵소추 옆의 #탄핵) */
  const again = t => out.some(o => [o.n,...o.m.flat()].some(u => t.n.includes(u) || u.includes(t.n) || t.m[0].some(w => u.includes(w))));
  const weigh = t => { let n = 0, at = 1e6; for (const w of t.m[0]){ const parts = text.split(w); n += parts.length-1; if (parts.length>1) at = Math.min(at,parts[0].length); } return {t,n,at}; };
  if (first && fits(text,side,first)) out.push(first);
  for (const t of hot) if (out.length<max && t!==first && said(t)) out.push(t);
  let room = 2;
  for (const {t} of TOPICS.filter(t => t!==first && said(t)).map(weigh).sort((a,b) => b.n-a.n || a.at-b.at)) if (room && out.length<max && !again(t)){ out.push(t); room--; }
  if (out.length<max && !(first && !said(first))){ const t = [...hot,...TOPICS].find(t => !out.includes(t) && !said(t) && fits(text,side,t) && !again(t)); if (t) out.push(t); }
  return out;
}
globalThis.DogamHashtag = {JOSA, SAME, TOPICS, words, has, inTitle, fits, label, named, tagsOf};
})();
