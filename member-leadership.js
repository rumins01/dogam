/* 정당 발표를 현역 의원 코드와 대조한 주요 당직. 당직 개편 때 확인일과 근거를 함께 갱신한다. */
const MemberLeadership = (() => {
  const confirmedOn = '2026-12-13';
  const offices = {
    '당대표': 4,
    '비상대책위원장': 4,
    '대표 권한대행': 4,
    '원내대표': 3,
    '정책위의장': 2,
    '사무총장': 1
  };
  const groups = [
    ['더불어민주당', {
      leaders:'https://theminjoo.kr/main/sub/news/schedule.php',
      recent:'https://www.shinailbo.co.kr/pdf/php/check.php?category=&d=10&hosu=5727&m=12&page=3&y=2026'
    }, [
      ['MLH1404S','김민석','당대표','leaders'],
      ['H5476989','한병도','원내대표','leaders'],
      ['C7E79345','권칠승','정책위의장','recent'],
      ['XPP2564T','한정애','사무총장','recent']
    ]],
    ['국민의힘', {
      leaders:'https://www.peoplepowerparty.kr/about/people_center',
      recent:'https://m.peoplepowerparty.kr/news/comment_view_all/117544?gubun_list=all&page=1'
    }, [
      ['KFM1081G','장동혁','당대표','leaders'],
      ['LJK4960Z','정점식','원내대표','leaders'],
      ['EH27538E','임이자','정책위의장','leaders'],
      ['PFG2137X','정희용','사무총장','recent']
    ]],
    ['조국혁신당', {
      leaders:'https://rebuildingkoreaparty.kr/news/press-release/10005',
      recent:'https://m.kukinews.com/article/view/kuk202611180134'
    }, [
      ['NPD75153','신장식','당대표','leaders'],
      ['8A05621B','김준형','원내대표','leaders'],
      ['7GW5372Y','김선민','정책위의장','recent'],
      ['XG348314','정춘생','사무총장','recent']
    ]],
    ['진보당', {leaders:'https://www.jinboparty.com/search/'}, [
      ['3TP65086','윤종오','원내대표','leaders']
    ]],
    ['개혁신당', {leaders:'https://reformparty.kr/sub/people'}, [
      ['YGB8604T','천하람','원내대표','leaders']
    ]],
    ['기본소득당', {leaders:'https://www.basicincomeparty.kr/bikr/'}, [
      ['GE71932C','용혜인','원내대표','leaders']
    ]],
    ['사회민주당', {leaders:'https://samindang.kr/news/briefing'}, [
      ['T4I4862D','한창민','원내대표','leaders']
    ]]
  ];
  const entries = new Map(groups.flatMap(([party, sources, people]) => people.map(
    ([code, name, office, source]) => [code, {name, party, office, source:sources[source]}]
  )));

  function role(member) {
    const entry = entries.get(member.cd);
    return entry && entry.party === member.party && entry.name === member.name ? entry : null;
  }

  function compare(a, b, priorities) {
    return (offices[role(b)?.office] || 0) - (offices[role(a)?.office] || 0)
      || (priorities[b.cd] || 0) - (priorities[a.cd] || 0)
      || (b.r7 || 0) - (a.r7 || 0)
      || String(b.la || '').localeCompare(String(a.la || ''))
      || a.name.localeCompare(b.name, 'ko');
  }

  return {confirmedOn, role, compare};
})();
