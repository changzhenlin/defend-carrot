import { buildWavePlans } from './waves'
import {
  GameState,
  TOWER_CONFIGS,
  TowerType,
  WAVE_INTERVAL,
  WavePlan,
} from './types'

export const WAVE_PLANS: WavePlan[] = buildWavePlans()

export function createInitialState(): GameState {
  const defaultTower: TowerType = 'gun'
  return {
    gold: 200,
    baseLife: 100,
    currentWave: 0,
    selectedTower: defaultTower,
    status: 'running',
    towers: [],
    monsters: [],
    effects: [],
    nextWaveIn: WAVE_INTERVAL,
    pendingWave: null,
    waveReady: true,
    hoverCell: null,
  }
}

export function canAffordTower(state: GameState, towerType: TowerType): boolean {
  return state.gold >= TOWER_CONFIGS[towerType].cost
}
