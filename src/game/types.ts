export const COLS = 12
export const ROWS = 8
export const CELL_SIZE = 80
export const GAME_WIDTH = COLS * CELL_SIZE
export const GAME_HEIGHT = ROWS * CELL_SIZE
export const TOTAL_WAVES = 10
export const WAVE_INTERVAL = 25
export const FIXED_DT = 1 / 60
export const ENTRANCE_ROW = 3
export const EXIT_COL = 11
export const EXIT_ROW = 3
export const MAX_EFFECT_AGE = 0.35

export type MonsterType = 'soldier' | 'general' | 'captain' | 'commander'
export type TowerType = 'gun' | 'cannon' | 'tank'
export type GameStatus = 'running' | 'paused' | 'victory' | 'defeat'
export type EffectType = 'line' | 'burst'

export interface GridPos {
  col: number
  row: number
}

export interface Point {
  x: number
  y: number
}

export interface MonsterConfig {
  type: MonsterType
  label: string
  hp: number
  speed: number
  reward: number
  baseDamage: number
  color: string
}

export interface TowerConfig {
  type: TowerType
  label: string
  cost: number
  rangeCells: number
  damage: number
  cooldown: number
  effectColor: string
  splash?: boolean
}

export interface Monster extends Point {
  id: number
  type: MonsterType
  label: string
  hp: number
  maxHp: number
  speed: number
  reward: number
  baseDamage: number
  color: string
  pathDistance: number
  alive: boolean
}

export interface Tower {
  id: number
  type: TowerType
  label: string
  col: number
  row: number
  rangePx: number
  damage: number
  cooldown: number
  cooldownLeft: number
  splash: boolean
  effectColor: string
}

export interface Effect {
  id: number
  type: EffectType
  color: string
  age: number
  duration: number
  from: Point
  to: Point
  radius?: number
}

export interface SpawnInstruction {
  monsterType: MonsterType
  delay: number
}

export interface WavePlan {
  waveNumber: number
  units: SpawnInstruction[]
}

export interface PendingWave {
  plan: WavePlan
  nextSpawnIndex: number
  spawnTimer: number
}

export interface GameState {
  gold: number
  baseLife: number
  currentWave: number
  selectedTower: TowerType
  status: GameStatus
  towers: Tower[]
  monsters: Monster[]
  effects: Effect[]
  nextWaveIn: number
  pendingWave: PendingWave | null
  waveReady: boolean
  hoverCell: GridPos | null
}

export const MONSTER_CONFIGS: Record<MonsterType, MonsterConfig> = {
  soldier: {
    type: 'soldier',
    label: '兵',
    hp: 20,
    speed: 2.5,
    reward: 10,
    baseDamage: 5,
    color: '#d92d20',
  },
  general: {
    type: 'general',
    label: '将',
    hp: 50,
    speed: 3.5,
    reward: 25,
    baseDamage: 10,
    color: '#b42318',
  },
  captain: {
    type: 'captain',
    label: '队',
    hp: 120,
    speed: 1.8,
    reward: 50,
    baseDamage: 20,
    color: '#912018',
  },
  commander: {
    type: 'commander',
    label: '令',
    hp: 300,
    speed: 1.2,
    reward: 150,
    baseDamage: 40,
    color: '#7a1111',
  },
}

export const TOWER_CONFIGS: Record<TowerType, TowerConfig> = {
  gun: {
    type: 'gun',
    label: '枪',
    cost: 50,
    rangeCells: 4,
    damage: 8,
    cooldown: 0.8,
    effectColor: '#2563eb',
  },
  cannon: {
    type: 'cannon',
    label: '炮',
    cost: 100,
    rangeCells: 3,
    damage: 15,
    cooldown: 1.5,
    effectColor: '#f97316',
    splash: true,
  },
  tank: {
    type: 'tank',
    label: '坦',
    cost: 150,
    rangeCells: 2,
    damage: 12,
    cooldown: 0.5,
    effectColor: '#eab308',
  },
}
