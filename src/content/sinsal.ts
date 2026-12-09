import type { SinsalKey } from '../types/premium';

export const SINSAL_TITLE = '내 신살 보기';

export const SINSAL_INTRO: Record<SinsalKey, { keyword: string; meaning: string }> = {
  gwiin: { keyword: '도움이 되는 인연', meaning: '어려운 순간에 조언이나 도움을 건네는 인연을 뜻해요. 주변 사람과 도움을 주고받는 관계로 풀이해요.' },
  munchang: { keyword: '배움과 표현', meaning: '배운 것을 내 말과 글로 풀어내는 재능을 뜻해요. 공부, 글쓰기, 기획처럼 생각을 정리하는 일과 연결해 봐요.' },
  dohwa: { keyword: '시선을 끄는 매력', meaning: '사람들의 관심을 끄는 분위기와 표현력을 뜻해요. 새로운 사람을 만나거나 자신의 개성을 보여주는 자리에서 드러날 수 있어요.' },
  yeokma: { keyword: '이동과 변화', meaning: '익숙한 곳을 벗어나 새 환경을 경험하는 기질을 뜻해요. 여행, 이사, 새로운 일처럼 움직임이 있는 상황과 연결해 봐요.' },
  hwagae: { keyword: '몰입과 사색', meaning: '혼자 생각을 깊이 파고드는 기질을 뜻해요. 창작이나 연구처럼 내 속도로 몰입하는 일과 잘 어울리는 표지로 봐요.' },
  yangin: { keyword: '추진력과 승부욕', meaning: '목표가 생기면 힘 있게 밀고 나가는 기질을 뜻해요. 빠른 실행이 필요한 자리에서 드러날 수 있어요.' },
  goegang: { keyword: '결단력과 소신', meaning: '자기 기준으로 판단하고 결정을 내리는 기질을 뜻해요. 방향을 정하거나 책임을 맡는 상황에서 드러날 수 있어요.' },
  baekho: { keyword: '집중력과 끈기', meaning: '한번 시작한 일을 끝까지 붙드는 힘을 뜻해요. 어려운 과제를 오래 다루는 끈기로 풀이해요.' },
};
