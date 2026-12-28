/* 심사 단계 (2026-12-28). 바깥 화면과 국회 엔진이 함께 쓰는 부품이라 다른 파일에 기대지 않는다.
   billStageHtml(row, {vote}) → HTML 문자열
   row: {id, t, p, d, c, r, st:[소관위 회부, 상정, 처리, 법사위 회부, 상정, 처리, 의결일]}  날짜는 YYYY-MM-DD 또는 null
   vote: 본회의 표결 화면 주소(#/…). 없으면 링크를 넣지 않는다. 모양은 bill-stage.css */
(function(){
'use strict';
var LAW = '법제사법위원회', STEPS = ['회부','상정','처리'];
var PASS = /^(원안가결|수정가결|가결)$/, ALT = '대안반영폐기', AMEND = '수정안반영폐기';
var NOTES = {
  '대안반영폐기':'이 법안의 내용이 위원회 대안에 담겨 원안 심사가 끝났어요. 대안이 최종 통과됐다는 뜻은 아니에요.',
  '수정안반영폐기':'내용이 수정안에 담겨 원안 심사가 끝났어요.',
  '철회':'발의한 쪽이 법안을 거둬들였어요.'
};
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function time(d){ return '<time datetime="'+esc(d)+'">'+esc(d)+'</time>'; }
function steps(dates){ return dates.map(function(d,i){ return d ? '<span class="bst-d">'+STEPS[i]+' '+time(d)+'</span>' : ''; }).filter(Boolean).join('<span aria-hidden="true"> · </span>'); }
/* state: done 날짜 있음 · wait 아직 도달 전 · gap 지나갔는데 날짜 없음 · end 원안 심사가 끝난 자리(네모) */
function node(state, title, body){ return '<li class="bst-i" data-state="'+state+'"><b class="bst-t">'+title+'</b><span class="bst-b">'+body+'</span></li>'; }
function stage(state, title, body){ return node(state, title, state==='done' ? body : state==='wait' ? '아직이에요' : '이 단계의 날짜는 공개 자료에서 확인되지 않아요.'); }
function outOfOrder(dates){ var last = ''; return dates.some(function(d){ if (!d) return false; if (d < last) return true; last = d; return false; }); }

function billStageHtml(row, opt){
  row = row||{}; opt = opt||{};
  var st = row.st||[], r = row.r||'', pend = !r, isPass = PASS.test(r), inLaw = row.c===LAW;
  var committee = st.slice(0,3), law = st.slice(3,6), end = st[6]||null;
  var has = function(a){ return a.some(Boolean); };
  if (inLaw && !has(committee)) committee = law;
  var toFloor = isPass || r==='부결';   /* 본회의까지 갔다고 말할 수 있는 결과만 빈 날짜를 '지나간 단계'로 본다 */
  var li = [row.d ? node('done','제안',time(row.d)) : stage('gap','제안')];
  /* 소관위 */
  var cState = has(committee) ? 'done' : pend && !has(law) ? 'wait' : pend || toFloor || r===ALT || r===AMEND ? 'gap' : '';
  if (cState) li.push(stage(cState, '소관위원회'+(row.c?' <small>'+esc(row.c)+'</small>':''), steps(committee)));
  /* 법사위: 소관위가 법사위면 따로 두지 않고, 원안 심사가 끝난 법안과 법률안이 아닌 의안은 날짜가 있을 때만 둔다 */
  var isLaw = !row.t || /법률?안/.test(row.t);
  var lState = inLaw ? '' : has(law) ? 'done' : pend ? 'wait' : toFloor && isLaw ? 'gap' : '';
  if (lState) li.push(stage(lState, LAW, steps(law)));
  /* 처리 결과 */
  var when = end ? ' · '+time(end) : '', noDate = end ? '' : '처리한 날짜는 공개 자료에서 확인되지 않아요.';
  if (pend) li.push(stage('wait','처리 결과'));
  else if (r===ALT || r===AMEND) li.push(node('end', (r===ALT?'대안에 담김':'수정안에 담김')+when, NOTES[r]+(noDate?' '+noDate:'')));
  else li.push(node(toFloor?'done':'end', '처리 결과', '<span class="bst-d">'+esc(r)+when+'</span>'+(NOTES[r]?'<span class="bst-p">'+NOTES[r]+'</span>':'')+(noDate?'<span class="bst-p">'+noDate+'</span>':'')));
  var mixed = outOfOrder([row.d].concat(st.slice(0,7)));
  return '<div class="bst"><ol class="bst-l" aria-label="심사 단계">'+li.join('')+'</ol>'
    +(mixed ? '<p class="bst-n">공개 자료의 심사 날짜 순서가 맞지 않아요.</p>' : '')
    +(isPass ? '<p class="bst-n">정부 이송과 공포 여부는 국회 원문에서 확인해 주세요.</p>' : '')
    +'<p class="bst-f">'+(opt.vote ? '<a href="'+esc(opt.vote)+'">본회의 표결 보기</a>' : '')
    +(row.id ? '<a href="https://likms.assembly.go.kr/bill/billDetail.do?billId='+encodeURIComponent(row.id)+'" target="_blank" rel="noopener" aria-label="국회 원문 (새 창)">국회 원문</a>' : '')+'</p></div>';
}
window.billStageHtml = billStageHtml;
})();
