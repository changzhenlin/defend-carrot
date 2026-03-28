import { MonsterType, SpawnInstruction, TOTAL_WAVES, WavePlan } from './types'

const pools: Record<number, MonsterType[]> = {
  1: ['soldier'],
  2: ['soldier'],
  3: ['soldier'],
  4: ['soldier', 'general'],
  5: ['soldier', 'general'],
  6: ['soldier', 'general'],
  7: ['general', 'captain'],
  8: ['general', 'captain'],
  9: ['general', 'captain'],
  10: ['captain', 'commander'],
}

function pickMonsterType(
  waveNumber: number,
  index: number,
  totalCount: number,
): MonsterType {
  if (waveNumber === 10) {
    if (index >= totalCount - 3) return 'commander'
    return index % 3 === 0 ? 'commander' : 'captain'
  }

  if (waveNumber >= 7) {
    return index % 4 === 0 ? 'captain' : index % 2 === 0 ? 'general' : 'captain'
  }

  if (waveNumber >= 4) {
    return index % 3 === 0 ? 'general' : pools[waveNumber][index % pools[waveNumber].length]
  }

  return 'soldier'
}

function buildSpawnList(waveNumber: number): SpawnInstruction[] {
  const count = waveNumber + 4
  const list: SpawnInstruction[] = []
  for (let index = 0; index < count; index += 1) {
    const gap = waveNumber >= 7 ? 0.82 : waveNumber >= 4 ? 0.95 : 1.1
    list.push({
      monsterType: pickMonsterType(waveNumber, index, count),
      delay: index === 0 ? 0 : gap,
    })
  }
  return list
}

export function buildWavePlans(): WavePlan[] {
  return Array.from({ length: TOTAL_WAVES }, (_, index) => {
    const waveNumber = index + 1
    return {
      waveNumber,
      units: buildSpawnList(waveNumber),
    }
  })
}
