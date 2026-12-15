// 成就：根据当前游戏状态（到访、收集、已完成任务、语言、天气）评估解锁。
export interface AchievementDef {
  id: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'first-visit',
    title: '推门而入',
    titleEn: 'First Door',
    description: '到访任意一家店铺',
    descriptionEn: 'Visit any shop',
  },
  {
    id: 'barista',
    title: '咖啡学徒',
    titleEn: 'Barista Apprentice',
    description: '完成灯里咖啡的小任务',
    descriptionEn: 'Finish the Akari Coffee errand',
  },
  {
    id: 'collector',
    title: '街角收藏家',
    titleEn: 'Corner Collector',
    description: '收集全部 6 件物品',
    descriptionEn: 'Collect all 6 items',
  },
  {
    id: 'main-story',
    title: '点亮整条街',
    titleEn: 'Street Lights',
    description: '完成全部主线任务',
    descriptionEn: 'Complete every main quest',
  },
  {
    id: 'rain-walker',
    title: '雨中漫步',
    titleEn: 'Rain Walker',
    description: '在雨天走进街区',
    descriptionEn: 'Walk the street in the rain',
  },
  {
    id: 'polyglot',
    title: '双语漫步',
    titleEn: 'Bilingual Stroll',
    description: '切换一次语言',
    descriptionEn: 'Switch the language once',
  },
];

export interface AchievementState {
  visited: readonly string[];
  collected: readonly string[];
  completedQuests: readonly string[];
  weather: string;
  lang: string;
}

const MAIN_IDS = ['main-1', 'main-2', 'main-3', 'main-4'];

function earned(id: string, state: AchievementState, totalCollectibles: number): boolean {
  switch (id) {
    case 'first-visit':
      return state.visited.length >= 1;
    case 'barista':
      return state.completedQuests.includes('shop-01');
    case 'collector':
      return totalCollectibles > 0 && state.collected.length >= totalCollectibles;
    case 'main-story':
      return MAIN_IDS.every((m) => state.completedQuests.includes(m));
    case 'rain-walker':
      return state.weather === 'rain';
    case 'polyglot':
      return state.lang === 'en';
    default:
      return false;
  }
}

/** 返回完整已解锁列表（保持定义顺序）与此前未解锁的新成就。 */
export function evaluateAchievements(
  state: AchievementState,
  previously: readonly string[],
  totalCollectibles = 6
): { unlocked: string[]; newly: string[] } {
  const unlocked = ACHIEVEMENTS.filter((a) => earned(a.id, state, totalCollectibles)).map((a) => a.id);
  const newly = unlocked.filter((id) => !previously.includes(id));
  return { unlocked, newly };
}
