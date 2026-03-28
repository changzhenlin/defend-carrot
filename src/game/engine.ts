import { BASE_CELL_KEY, PATH_SET, PATH_TOTAL_LENGTH, pointAtDistance } from './path'
import { bindInput } from './input'
import { renderGame } from './render'
import { createInitialState, WAVE_PLANS } from './state'
import {
  CELL_SIZE,
  Effect,
  FIXED_DT,
  GAME_HEIGHT,
  GAME_WIDTH,
  GridPos,
  MONSTER_CONFIGS,
  Monster,
  MonsterType,
  TOWER_CONFIGS,
  Tower,
  WAVE_INTERVAL,
} from './types'

export class GameEngine {
  private readonly canvas: HTMLCanvasElement
  private readonly stage: HTMLElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly resizeObserver: ResizeObserver
  private state = createInitialState()
  private rafId = 0
  private lastTime = 0
  private accumulator = 0
  private cleanupInput: (() => void) | null = null
  private nextMonsterId = 1
  private nextTowerId = 1
  private nextEffectId = 1

  constructor(canvas: HTMLCanvasElement, stage: HTMLElement) {
    this.canvas = canvas
    this.stage = stage
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas 2D context is not available')
    this.ctx = context

    this.resizeObserver = new ResizeObserver(() => this.updateScale())
    this.resizeObserver.observe(document.body)
    this.resizeObserver.observe(stage)
  }

  start() {
    this.cleanupInput = bindInput(this.canvas, {
      onCellAction: (cell) => this.tryPlaceTower(cell),
      onHoverCell: (cell) => {
        this.state.hoverCell = cell
      },
      onSelectTower: (towerType) => {
        this.state.selectedTower = towerType
      },
      onTogglePause: () => {
        if (this.state.status === 'running') this.state.status = 'paused'
        else if (this.state.status === 'paused') this.state.status = 'running'
      },
      onRestart: () => {
        if (this.state.status === 'victory' || this.state.status === 'defeat') {
          this.resetGame()
        }
      },
      onStartNextWave: () => {
        if (this.canStartNextWave()) this.startWave()
      },
    })

    this.updateScale()
    this.render()
    this.rafId = window.requestAnimationFrame(this.loop)
  }

  destroy() {
    window.cancelAnimationFrame(this.rafId)
    this.cleanupInput?.()
    this.resizeObserver.disconnect()
  }

  private readonly loop = (time: number) => {
    if (this.lastTime === 0) this.lastTime = time
    const delta = Math.min((time - this.lastTime) / 1000, 0.1)
    this.lastTime = time

    if (this.state.status !== 'paused' && this.state.status !== 'victory' && this.state.status !== 'defeat') {
      this.accumulator += delta
      while (this.accumulator >= FIXED_DT) {
        this.update(FIXED_DT)
        this.accumulator -= FIXED_DT
      }
    }

    this.render()
    this.rafId = window.requestAnimationFrame(this.loop)
  }

  private updateScale() {
    const padding = 32
    const widthRatio = Math.max(0.32, (window.innerWidth - padding) / GAME_WIDTH)
    const heightRatio = Math.max(0.32, (window.innerHeight - padding) / GAME_HEIGHT)
    const scale = Math.min(widthRatio, heightRatio, 1)
    this.stage.style.transform = `scale(${scale})`
  }

  private render() {
    renderGame(this.ctx, this.state)
  }

  private resetGame() {
    this.state = createInitialState()
    this.nextMonsterId = 1
    this.nextTowerId = 1
    this.nextEffectId = 1
    this.accumulator = 0
    this.lastTime = 0
  }

  private canStartNextWave() {
    return (
      this.state.status === 'running' &&
      !this.state.pendingWave &&
      this.state.currentWave < WAVE_PLANS.length
    )
  }

  private startWave() {
    const nextPlan = WAVE_PLANS[this.state.currentWave]
    if (!nextPlan) return
    this.state.currentWave = nextPlan.waveNumber
    this.state.pendingWave = {
      plan: nextPlan,
      nextSpawnIndex: 0,
      spawnTimer: 0,
    }
    this.state.nextWaveIn = WAVE_INTERVAL
    this.state.waveReady = false
  }

  private update(dt: number) {
    this.updateWave(dt)
    this.updateMonsters(dt)
    this.updateTowers(dt)
    this.updateEffects(dt)
    this.checkVictory()
  }

  private updateWave(dt: number) {
    if (this.state.pendingWave) {
      this.state.pendingWave.spawnTimer -= dt
      while (this.state.pendingWave && this.state.pendingWave.nextSpawnIndex < this.state.pendingWave.plan.units.length) {
        if (this.state.pendingWave.spawnTimer > 0) break
        const instruction = this.state.pendingWave.plan.units[this.state.pendingWave.nextSpawnIndex]
        this.spawnMonster(instruction.monsterType)
        this.state.pendingWave.nextSpawnIndex += 1
        this.state.pendingWave.spawnTimer += instruction.delay || 0.01
      }

      if (this.state.pendingWave && this.state.pendingWave.nextSpawnIndex >= this.state.pendingWave.plan.units.length) {
        this.state.pendingWave = null
        this.state.nextWaveIn = WAVE_INTERVAL
        this.state.waveReady = false
      }
      return
    }

    if (this.state.currentWave >= WAVE_PLANS.length) return

    this.state.nextWaveIn -= dt
    if (this.state.nextWaveIn <= 0) {
      this.startWave()
      return
    }
    this.state.waveReady = true
  }

  private spawnMonster(monsterType: MonsterType) {
    const config = MONSTER_CONFIGS[monsterType]
    const start = pointAtDistance(0)
    const monster: Monster = {
      id: this.nextMonsterId++,
      type: config.type,
      label: config.label,
      hp: config.hp,
      maxHp: config.hp,
      speed: config.speed,
      reward: config.reward,
      baseDamage: config.baseDamage,
      color: config.color,
      pathDistance: 0,
      x: start.x,
      y: start.y,
      alive: true,
    }
    this.state.monsters.push(monster)
  }

  private updateMonsters(dt: number) {
    const active: Monster[] = []
    for (const monster of this.state.monsters) {
      monster.pathDistance += monster.speed * 60 * dt
      if (monster.pathDistance >= PATH_TOTAL_LENGTH) {
        this.state.baseLife -= monster.baseDamage
        if (this.state.baseLife <= 0) {
          this.state.baseLife = 0
          this.state.status = 'defeat'
        }
        continue
      }

      const point = pointAtDistance(monster.pathDistance)
      monster.x = point.x
      monster.y = point.y

      if (monster.hp > 0) active.push(monster)
      else this.state.gold += monster.reward
    }
    this.state.monsters = active
  }

  private updateTowers(dt: number) {
    for (const tower of this.state.towers) {
      if (tower.cooldownLeft > 0) {
        tower.cooldownLeft = Math.max(0, tower.cooldownLeft - dt)
      }
      if (tower.cooldownLeft > 0) continue

      const target = this.findNearestMonster(tower)
      if (!target) continue

      tower.cooldownLeft = tower.cooldown
      const from = {
        x: tower.col * CELL_SIZE + CELL_SIZE / 2,
        y: tower.row * CELL_SIZE + CELL_SIZE / 2,
      }

      if (tower.splash) {
        this.applySplashDamage(target, tower.damage)
        this.state.effects.push(this.createBurstEffect(from, { x: target.x, y: target.y }, tower.effectColor))
      } else {
        target.hp -= tower.damage
        this.state.effects.push(this.createLineEffect(from, { x: target.x, y: target.y }, tower.effectColor))
      }
    }
  }

  private updateEffects(dt: number) {
    this.state.effects = this.state.effects.filter((effect) => {
      effect.age += dt
      return effect.age < effect.duration
    })
  }

  private checkVictory() {
    if (
      this.state.status === 'running' &&
      this.state.currentWave >= WAVE_PLANS.length &&
      !this.state.pendingWave &&
      this.state.monsters.length === 0
    ) {
      this.state.status = 'victory'
    }
  }

  private tryPlaceTower(cell: GridPos) {
    if (this.state.status !== 'running') return
    const key = `${cell.col},${cell.row}`
    if (PATH_SET.has(key) || key === BASE_CELL_KEY) return
    if (this.state.towers.some((tower) => tower.col === cell.col && tower.row === cell.row)) return

    const config = TOWER_CONFIGS[this.state.selectedTower]
    if (this.state.gold < config.cost) return

    const tower: Tower = {
      id: this.nextTowerId++,
      type: config.type,
      label: config.label,
      col: cell.col,
      row: cell.row,
      rangePx: config.rangeCells * CELL_SIZE,
      damage: config.damage,
      cooldown: config.cooldown,
      cooldownLeft: 0.15,
      splash: Boolean(config.splash),
      effectColor: config.effectColor,
    }

    this.state.gold -= config.cost
    this.state.towers.push(tower)
  }

  private findNearestMonster(tower: Tower): Monster | null {
    let candidate: Monster | null = null
    let bestDistance = Number.POSITIVE_INFINITY
    const sourceX = tower.col * CELL_SIZE + CELL_SIZE / 2
    const sourceY = tower.row * CELL_SIZE + CELL_SIZE / 2

    for (const monster of this.state.monsters) {
      const distance = Math.hypot(monster.x - sourceX, monster.y - sourceY)
      if (distance > tower.rangePx) continue
      if (monster.pathDistance > (candidate?.pathDistance ?? -1) || (monster.pathDistance === (candidate?.pathDistance ?? -1) && distance < bestDistance)) {
        candidate = monster
        bestDistance = distance
      }
    }

    return candidate
  }

  private applySplashDamage(target: Monster, damage: number) {
    const impactCol = Math.floor(target.x / CELL_SIZE)
    const impactRow = Math.floor(target.y / CELL_SIZE)
    for (const monster of this.state.monsters) {
      const monsterCol = Math.floor(monster.x / CELL_SIZE)
      const monsterRow = Math.floor(monster.y / CELL_SIZE)
      if (Math.abs(monsterCol - impactCol) <= 1 && Math.abs(monsterRow - impactRow) <= 1) {
        monster.hp -= damage
      }
    }
  }

  private createLineEffect(from: { x: number; y: number }, to: { x: number; y: number }, color: string): Effect {
    return {
      id: this.nextEffectId++,
      type: 'line',
      color,
      age: 0,
      duration: 0.12,
      from,
      to,
    }
  }

  private createBurstEffect(from: { x: number; y: number }, to: { x: number; y: number }, color: string): Effect {
    return {
      id: this.nextEffectId++,
      type: 'burst',
      color,
      age: 0,
      duration: 0.28,
      from,
      to,
      radius: 38,
    }
  }
}
