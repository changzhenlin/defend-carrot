import { useEffect, useRef } from 'react'
import { GameEngine } from './game/engine'
import { GAME_HEIGHT, GAME_WIDTH } from './game/types'

function App() {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const engineRef = useRef<GameEngine | null>(null)

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return

    const engine = new GameEngine(canvas, stage)
    engineRef.current = engine
    engine.start()

    return () => {
      engine.destroy()
      engineRef.current = null
    }
  }, [])

  return (
    <main className="app-shell">
      <div className="game-frame">
        <div
          ref={stageRef}
          className="game-stage"
          style={{ width: `${GAME_WIDTH}px`, height: `${GAME_HEIGHT}px` }}
        >
          <canvas
            ref={canvasRef}
            width={GAME_WIDTH}
            height={GAME_HEIGHT}
            aria-label="汉字保卫萝卜游戏画布"
          />
        </div>
      </div>
    </main>
  )
}

export default App
