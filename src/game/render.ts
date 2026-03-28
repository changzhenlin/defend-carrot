import { BASE_CELL_KEY, PATH_CELLS, PATH_SET } from './path'
import {
  CELL_SIZE,
  COLS,
  Effect,
  GAME_HEIGHT,
  GAME_WIDTH,
  GameState,
  MAX_EFFECT_AGE,
  ROWS,
  TOWER_CONFIGS,
} from './types'

function drawOutlinedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fillStyle: string,
  font: string,
  align: CanvasTextAlign = 'left',
  strokeStyle = 'rgba(255,255,255,0.92)',
  lineWidth = 5,
) {
  ctx.save()
  ctx.font = font
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = strokeStyle
  ctx.lineWidth = lineWidth
  ctx.strokeText(text, x, y)
  ctx.fillStyle = fillStyle
  ctx.fillText(text, x, y)
  ctx.restore()
}

function drawGrid(ctx: CanvasRenderingContext2D, state: GameState) {
  ctx.fillStyle = '#fbfbf4'
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT)

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const x = col * CELL_SIZE
      const y = row * CELL_SIZE
      const key = `${col},${row}`

      if (PATH_SET.has(key)) {
        ctx.save()
        ctx.fillStyle = '#e7e7e2'
        ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE)
        ctx.setLineDash([10, 8])
        ctx.strokeStyle = '#a5a5a5'
        ctx.lineWidth = 2
        ctx.strokeRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4)
        ctx.restore()
      } else if (state.hoverCell?.col === col && state.hoverCell.row === row) {
        const selected = TOWER_CONFIGS[state.selectedTower]
        ctx.fillStyle =
          state.gold >= selected.cost ? 'rgba(59,130,246,0.12)' : 'rgba(220,38,38,0.14)'
        ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE)
      }

      ctx.strokeStyle = '#d4d7c7'
      ctx.lineWidth = 1
      ctx.strokeRect(x, y, CELL_SIZE, CELL_SIZE)
    }
  }

  const entryY = PATH_CELLS[0].row * CELL_SIZE + CELL_SIZE / 2
  drawOutlinedText(ctx, '入', 40, entryY, '#475467', 'bold 38px sans-serif', 'center')

  const exitX = 11 * CELL_SIZE + CELL_SIZE / 2
  const exitY = 3 * CELL_SIZE + CELL_SIZE / 2
  drawOutlinedText(ctx, '萝', exitX, exitY, '#16a34a', 'bold 52px sans-serif', 'center')
}

function drawRangeHint(ctx: CanvasRenderingContext2D, state: GameState) {
  if (!state.hoverCell) return
  const key = `${state.hoverCell.col},${state.hoverCell.row}`
  if (PATH_SET.has(key) || key === BASE_CELL_KEY) return
  if (state.towers.some((tower) => tower.col === state.hoverCell?.col && tower.row === state.hoverCell?.row)) {
    return
  }

  const tower = TOWER_CONFIGS[state.selectedTower]
  const centerX = state.hoverCell.col * CELL_SIZE + CELL_SIZE / 2
  const centerY = state.hoverCell.row * CELL_SIZE + CELL_SIZE / 2
  ctx.save()
  ctx.beginPath()
  ctx.arc(centerX, centerY, tower.rangeCells * CELL_SIZE, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(37, 99, 235, 0.05)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.25)'
  ctx.setLineDash([8, 8])
  ctx.stroke()
  ctx.restore()
}

function drawEffects(ctx: CanvasRenderingContext2D, effects: Effect[]) {
  effects.forEach((effect) => {
    const progress = Math.min(effect.age / effect.duration, 1)
    const alpha = 1 - progress
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = effect.color
    ctx.lineWidth = effect.type === 'line' ? 4 : 5
    ctx.lineCap = 'round'
    if (effect.type === 'line') {
      ctx.beginPath()
      ctx.moveTo(effect.from.x, effect.from.y)
      ctx.lineTo(effect.to.x, effect.to.y)
      ctx.stroke()
    } else {
      ctx.beginPath()
      ctx.arc(effect.to.x, effect.to.y, (effect.radius ?? 24) * (0.45 + progress), 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  })
}

export function renderGame(ctx: CanvasRenderingContext2D, state: GameState) {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT)
  drawGrid(ctx, state)
  drawRangeHint(ctx, state)

  state.towers.forEach((tower) => {
    const x = tower.col * CELL_SIZE + CELL_SIZE / 2
    const y = tower.row * CELL_SIZE + CELL_SIZE / 2
    ctx.save()
    ctx.shadowColor = 'rgba(37, 99, 235, 0.22)'
    ctx.shadowBlur = 10
    drawOutlinedText(ctx, tower.label, x, y, '#2563eb', 'bold 48px sans-serif', 'center')
    ctx.restore()
  })

  state.monsters.forEach((monster) => {
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.18)'
    ctx.shadowBlur = 8
    drawOutlinedText(ctx, monster.label, monster.x, monster.y, monster.color, 'bold 48px sans-serif', 'center')
    ctx.restore()

    const barWidth = 48
    const barX = monster.x - barWidth / 2
    const barY = monster.y - 36
    ctx.fillStyle = 'rgba(0,0,0,0.12)'
    ctx.fillRect(barX, barY, barWidth, 6)
    ctx.fillStyle = '#22c55e'
    ctx.fillRect(barX, barY, barWidth * Math.max(monster.hp, 0) / monster.maxHp, 6)
  })

  drawEffects(ctx, state.effects)

  const waveText = `波次 ${state.currentWave}/${10} | 金币 ${state.gold} | 基地生命 ${state.baseLife}`
  drawOutlinedText(ctx, waveText, 20, 28, '#101828', 'bold 24px sans-serif')

  const towerLabel = TOWER_CONFIGS[state.selectedTower].label
  const statusText =
    state.status === 'victory'
      ? '胜利！按 R 重新开始'
      : state.status === 'defeat'
        ? '失败！按 R 重新开始'
        : state.status === 'paused'
          ? '已暂停，按 P 继续'
          : state.pendingWave
            ? '敌军来袭中'
            : state.currentWave >= 10
              ? '清剿残敌中'
              : `下一波 ${state.waveReady ? `可按 N 提前` : `${state.nextWaveIn.toFixed(1)} 秒后`} `

  drawOutlinedText(
    ctx,
    `已选：${towerLabel} | ${statusText}`,
    GAME_WIDTH - 18,
    GAME_HEIGHT - 24,
    '#111827',
    'bold 18px sans-serif',
    'right',
    'rgba(255,255,255,0.88)',
    4,
  )

  drawOutlinedText(
    ctx,
    '键位 1/2/3 选塔，P 暂停，N 开波，R 重开',
    GAME_WIDTH - 18,
    GAME_HEIGHT - 50,
    '#374151',
    '14px sans-serif',
    'right',
    'rgba(255,255,255,0.88)',
    3,
  )

  if (state.effects.length > 0 && state.effects.some((effect) => effect.age > MAX_EFFECT_AGE)) {
    ctx.save()
    ctx.restore()
  }
}
