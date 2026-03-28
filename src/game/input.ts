import { CELL_SIZE, GAME_HEIGHT, GAME_WIDTH, GridPos, TowerType } from './types'

export interface GameInputHandlers {
  onCellAction: (cell: GridPos) => void
  onHoverCell: (cell: GridPos | null) => void
  onSelectTower: (towerType: TowerType) => void
  onTogglePause: () => void
  onRestart: () => void
  onStartNextWave: () => void
}

function eventToCell(
  event: PointerEvent,
  canvas: HTMLCanvasElement,
): GridPos | null {
  const rect = canvas.getBoundingClientRect()
  const scaleX = GAME_WIDTH / rect.width
  const scaleY = GAME_HEIGHT / rect.height
  const x = (event.clientX - rect.left) * scaleX
  const y = (event.clientY - rect.top) * scaleY

  if (x < 0 || x >= GAME_WIDTH || y < 0 || y >= GAME_HEIGHT) return null

  return {
    col: Math.floor(x / CELL_SIZE),
    row: Math.floor(y / CELL_SIZE),
  }
}

export function bindInput(
  canvas: HTMLCanvasElement,
  handlers: GameInputHandlers,
): () => void {
  const onPointerMove = (event: PointerEvent) => {
    handlers.onHoverCell(eventToCell(event, canvas))
  }

  const onPointerLeave = () => {
    handlers.onHoverCell(null)
  }

  const onPointerDown = (event: PointerEvent) => {
    const cell = eventToCell(event, canvas)
    if (cell) handlers.onCellAction(cell)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.repeat) return
    if (event.key === '1') handlers.onSelectTower('gun')
    if (event.key === '2') handlers.onSelectTower('cannon')
    if (event.key === '3') handlers.onSelectTower('tank')
    if (event.key.toLowerCase() === 'p') handlers.onTogglePause()
    if (event.key.toLowerCase() === 'r') handlers.onRestart()
    if (event.key.toLowerCase() === 'n') handlers.onStartNextWave()
  }

  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerleave', onPointerLeave)
  canvas.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('keydown', onKeyDown)

  return () => {
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerleave', onPointerLeave)
    canvas.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('keydown', onKeyDown)
  }
}
