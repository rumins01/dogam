// 의안 ID와 표결일이 모두 같은 본회의 기록에만 연결한다.
// 첫 세 문항은 누구에게나 같고, 이후에는 아직 안 나온 분야부터 고른다.
const MatchQuestions = (() => {
  const questions = [
    {
      id: 'PRC_A2F5B0R3D2W0F1N4J2E6L4R9L3N6H4',
      date: '2025-03-20', topic: '노후', opening: true,
      title: '국민연금 보험료·연금액 기준 인상',
      shortTitle: '국민연금 개편',
      question: '국민연금, 더 내고 더 받는 개편에 찬성하세요?',
      brief: ['보험료율을 소득의 9%에서 13%로 조금씩 올리는 안이에요.', '40년 가입을 기준으로 연금액을 계산하는 비율은 43%로 높여요. 국가의 지급 보장도 법에 명시해요.'],
    },
    {
      id: 'PRC_Z2Y5Z0H7K0D8H1H4M5Q1O1V2J6D1V5',
      date: '2025-08-27', topic: '학교', opening: true,
      title: '수업 중 휴대전화 사용 제한',
      shortTitle: '수업 중 휴대폰',
      question: '수업 중 휴대폰, 법으로 못 쓰게 할까요?',
      brief: ['수업 중에는 학생의 휴대폰 등 스마트기기 사용을 원칙적으로 제한해요.', '수업에 필요하거나 긴급한 때, 장애가 있는 학생의 보조기기로 쓸 때는 학교장이나 교사가 허용할 수 있어요.'],
    },
    {
      id: 'PRC_H2W6O0K2D1T1Y2B0O5J2K5Q5A8Z0Y3',
      date: '2026-02-28', topic: '재판', opening: true,
      title: '대법관 14명에서 26명으로 증원',
      shortTitle: '대법관 증원',
      question: '대법관을 14명에서 26명으로 늘릴까요?',
      brief: ['대법원에 쌓이는 사건을 더 충실히 심리할 수 있도록 대법관을 한 해에 4명씩 늘리는 안이에요.', '이 개정안에는 일부 보이스피싱 사건을 판사 한 명이 맡도록 하는 내용도 있어요.'],
    },
    {
      id: 'PRC_I2O5N0M9L0H4G1F7E2K4J3I1R0Q4N5',
      date: '2026-08-20', topic: '주거',
      title: '국토부 토지거래허가구역 지정 범위 확대',
      shortTitle: '토지거래허가',
      question: '투기 우려가 크면 국토부가 거래허가구역을 정해도 될까요?',
      brief: ['한 시·도 안에서 투기가 우려되는 곳도 국토교통부 장관이 예외적으로 토지거래허가구역으로 지정할 수 있게 하는 안이에요.', '구역으로 지정되면 법에서 정한 부동산 거래에 허가가 필요해요.'],
    },
    {
      id: 'PRC_W2L5Q0O8H0O4I1M3W3M7M5D1F4U5F5',
      date: '2025-08-04', topic: '학교',
      title: 'AI 디지털교과서를 교육자료로 지정',
      shortTitle: 'AI 교과서',
      question: 'AI 교과서, 학교가 선택해서 쓰는 자료로 둘까요?',
      brief: ['AI 디지털교과서를 수업에 활용하는 교육자료로 분류하는 안이에요. 교과서 지위가 바뀌어요.', '학교는 학교운영위원회 심의 등을 거쳐 수업에 쓸 자료를 정할 수 있어요.'],
    },
    {
      id: 'PRC_T2E5P0C7K0W9W1Y8D5O5Y1B1X1B4Z7',
      date: '2025-08-04', topic: '동네 경제',
      title: '지역화폐 발행에 국가 지원 의무화',
      shortTitle: '지역화폐 지원',
      question: '지역화폐, 정부가 매년 예산으로 뒷받침해야 할까요?',
      brief: ['지역사랑상품권을 국가와 지방자치단체가 지원하도록 의무를 두는 안이에요.', '행정안전부는 시·군·구 등에서 신청한 발행·운영비를 정부에 내는 예산요구서에 반영해요.'],
    },
    {
      id: 'ARC_X2O4L0L9E0U2G1R6D4J8E2F0U7Q1H1',
      date: '2024-12-10', topic: '세금',
      title: '상속세 자녀공제 5억 원',
      shortTitle: '상속세 자녀공제',
      question: '상속세 자녀공제, 5천만 원에서 5억 원으로 늘릴까요?',
      brief: ['상속세를 계산할 때 자녀 한 명당 빼 주는 금액을 5억 원으로 높이는 정부안이에요.', '상속·증여세의 세율과 과세 구간을 바꾸고, 일부 기업의 가업상속공제를 넓히는 내용도 담겼어요.'],
    },
    {
      id: 'PRC_V2X4O1Y1Q2E1C1K7A2X7J2V0M3F7K2',
      date: '2024-11-28', topic: '농업',
      title: '양곡 가격 차액 지급과 초과 생산분 매입',
      shortTitle: '양곡 가격 보전',
      question: '쌀값이 기준 아래로 떨어지면 세금으로 차액을 메울까요?',
      brief: ['양곡의 시장가격이 기준보다 낮아지면 정부가 차액을 지급하도록 하는 개정안이에요.', '쌀 수급을 조절하기 위해 일정 조건에서 정부가 초과 생산분을 매입하는 내용도 있어요.'],
    },
    {
      id: 'PRC_P2I5J1I1F2X6O1F6Q3H8N3U9Q0Y8Z8',
      date: '2026-01-29', topic: '집회·시위',
      title: '대통령 집무실 주변 집회 제한과 예외',
      shortTitle: '집무실 주변 집회',
      question: '대통령 집무실 100m 안, 집회를 제한할까요?',
      brief: ['대통령 집무실을 주변 100m 안의 야외 집회가 원칙적으로 금지되는 장소에 추가하는 안이에요.', '직무에 지장을 줄 우려나 대규모 집회로 번질 우려가 없는 경우 등에는 예외를 둬요.'],
    },
    {
      id: 'PRC_P2N4M1G1X0I5Y1Y4J1Y3V3U2W5K9U8',
      date: '2024-11-28', topic: '외교·안보',
      title: '2026~2030년 주한미군 방위비 분담 협정',
      shortTitle: '주한미군 방위비',
      question: '주한미군 주둔비, 한국이 첫해 1조 5천억 원 넘게 분담하는 데 동의하세요?',
      brief: ['2026년부터 5년간 적용되는 협정으로 첫해 한국 몫은 1조 5,192억 원이에요.', '2027년부터는 재작년 물가 상승률을 반영하되, 한 해 인상률은 최대 5%로 정했어요.'],
    },
    {
      id: 'PRC_H2P4O0N6M1U9S1R5S4R4Z1Y5X0F1E0',
      date: '2024-12-26', topic: '방송',
      title: 'TV 수신료와 전기요금 통합 고지',
      shortTitle: 'TV 수신료',
      question: 'TV 수신료, 전기요금 고지서에 함께 청구할까요?',
      brief: ['TV 수신료를 전기요금 등 징수기관의 기존 고지서에 함께 청구하는 안이에요.', '수신료 액수는 그대로이고, 청구 방식이 달라져요.'],
    },
    {
      id: 'PRC_Y2J5M1E2A1L0X1N0U1Z5A4O6H3K9O2',
      date: '2026-02-12', topic: '에너지',
      title: '소형 원자로 개발 지원 특별법',
      shortTitle: '소형 원자로 지원',
      question: '소형 원자로 개발에 정부가 지원할까요?',
      brief: ['정부가 소형모듈원자로 연구·개발을 지원하고 연구개발 특구를 지정할 수 있게 하는 안이에요.', '정부가 5년마다 개발 지원 기본계획을 세우고 국회에 보고하도록 해요.'],
    },
    {
      id: 'PRC_B2I6U0N2J1P1G1H3T4O6B1X7U3F7O6',
      date: '2026-02-27', topic: '재판',
      title: '확정판결에 대한 헌법소원 허용',
      shortTitle: '재판 헌법소원',
      question: '법원에서 끝난 재판, 헌재에서 다시 따질 수 있게 할까요?',
      brief: ['헌재 결정에 어긋나거나 재판 절차를 위반하는 등 기본권을 침해한 확정 재판에 헌법소원을 낼 수 있게 하는 안이에요.', '재판 확정 뒤 30일 이내에 청구해야 해요.'],
    },
    {
      id: 'PRC_X2V6W0E8C1D1C1C0A2I9J4H0I9G2H4',
      date: '2026-09-17', topic: '수사',
      title: '중대범죄수사청 보완수사·재수사 근거 마련',
      shortTitle: '중대범죄 재수사',
      question: '아동학대 재수사, 중대범죄수사청도 맡을 수 있게 할까요?',
      brief: ['성폭력·스토킹·아동학대 등 법에서 정한 피해 사건의 수사를 보완하거나 다시 할 필요가 있을 때 쓰는 절차예요.', '형사소송법에 따라 요구나 이송을 받은 중대범죄수사청이 해당 사건을 맡을 수 있도록 근거를 두는 안이에요.'],
    },
    {
      id: 'PRC_H2E5T0U3P1U7H0W9X0G0O3P4E6G1A4',
      date: '2025-04-02', topic: '의료',
      title: '의료인력 수급추계위원회 설치',
      shortTitle: '의사 인력 추계',
      question: '의대 정원을 정하기 전에 전문가가 필요한 의사 수를 따져볼까요?',
      brief: ['전문가가 참여하는 위원회를 두고 앞으로 필요한 의료인력 규모를 직종별로 계산하는 안이에요.', '위원회가 내놓는 전망은 의대 정원 등을 논의할 때 참고하는 자료예요.'],
    },
  ];

  function from(data) {
    const votes = new Map(data.bills.map(bill => [bill.id + '|' + bill.dt, bill]));
    const bills = questions.flatMap(question => {
      const vote = votes.get(question.id + '|' + question.date);
      if (!vote || typeof vote.v !== 'string' || vote.v.length !== data.midx.length ||
          !vote.v.includes('1') || !vote.v.includes('2')) return [];
      return [{
        ...vote,
        topic: question.topic,
        opening: question.opening === true,
        title: question.title,
        shortTitle: question.shortTitle,
        question: question.question,
        easy: question.brief,
      }];
    });
    return {...data, bills};
  }

  return {from, has: id => questions.some(question => question.id === id)};
})();
