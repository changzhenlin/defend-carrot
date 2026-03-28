import {
  CELL_SIZE,
  COLS,
  ENTRANCE_ROW,
  EXIT_COL,
  EXIT_ROW,
  Point,
  ROWS,
} from './types'

export const PATH_CELLS = [
  { col: 0, row: ENTRANCE_ROW },
  { col: 1, row: ENTRANCE_ROW },
  { col: 2, row: ENTRANCE_ROW },
  { col: 3, row: ENTRANCE_ROW },
  { col: 4, row: ENTRANCE_ROW },
  { col: 5, row: ENTRANCE_ROW },
  { col: 5, row: 1 },
  { col: 6, row: 1 },
  { col: 7, row: 1 },
  { col: 8, row: 1 },
  { col: 8, row: 5 },
  { col: 9, row: 5 },
  { col: 10, row: 5 },
  { col: 10, row: EXIT_ROW },
  { col: 11, row: EXIT_ROW },
] as const

export const BASE_CELL_KEY = `${EXIT_COL},${EXIT_ROW}`

export const PATH_SET = new Set(PATH_CELLS.map((cell) => `${cell.col},${cell.row}`))

export const PATH_POINTS: Point[] = PATH_CELLS.map((cell) => ({
  x: cell.col * CELL_SIZE + CELL_SIZE / 2,
  y: cell.row * CELL_SIZE + CELL_SIZE / 2,
}))

const segmentLengths: number[] = []
const cumulativeLengths = [0]
let totalLength = 0

for (let index = 0; index < PATH_POINTS.length - 1; index += 1) {
  const start = PATH_POINTS[index]
  const end = PATH_POINTS[index + 1]
  const length = Math.hypot(end.x - start.x, end.y - start.y)
  segmentLengths.push(length)
  totalLength += length
  cumulativeLengths.push(totalLength)
}

export const PATH_TOTAL_LENGTH = totalLength

export function pointAtDistance(distance: number): Point {
  if (distance <= 0) return { ...PATH_POINTS[0] }
  if (distance >= PATH_TOTAL_LENGTH) return { ...PATH_POINTS[PATH_POINTS.length - 1] }

  for (let index = 0; index < segmentLengths.length; index += 1) {
    const startDistance = cumulativeLengths[index]
    const endDistance = cumulativeLengths[index + 1]
    if (distance <= endDistance) {
      const start = PATH_POINTS[index]
      const end = PATH_POINTS[index + 1]
      const ratio = (distance - startDistance) / (endDistance - startDistance)
      return {
        x: start.x + (end.x - start.x) * ratio,
        y: start.y + (end.y - start.y) * ratio,
      }
    }
  }

  return { ...PATH_POINTS[PATH_POINTS.length - 1] }
}

export function isValidGrid(col: number, row: number): boolean {
  return col >= 0 && col < COLS && row >= 0 && row < ROWS
}
