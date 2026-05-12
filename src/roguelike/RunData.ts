export interface RunData {
  runNumber:      number;
  totalDeaths:    number;
  metaPoints:     number;
  bonusMaxHp:     number;
  bonusAttack:    number;
  bonusDefense:   number;
  unlockedSkillIds: string[];
}

export function createRunData(): RunData {
  return {
    runNumber:       1,
    totalDeaths:     0,
    metaPoints:      0,
    bonusMaxHp:      0,
    bonusAttack:     0,
    bonusDefense:    0,
    unlockedSkillIds: [],
  };
}
