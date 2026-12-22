import { ReactFlowProvider } from '@xyflow/react'
import Board from './pages/Board'
import Home from './pages/Home'
import { useStore } from './store'

export default function App() {
  const screen = useStore((state) => state.screen)
  if (screen === 'home') return <Home />
  return (
    <ReactFlowProvider>
      <Board />
    </ReactFlowProvider>
  )
}
