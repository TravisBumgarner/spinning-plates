import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import { ReactFlowProvider } from '@xyflow/react'
import TerminalSidebar from './components/TerminalSidebar'
import Board from './pages/Board'
import Home from './pages/Home'
import Setup from './pages/Setup'
import { useStore } from './store'

export default function App() {
  const screen = useStore((state) => state.screen)
  return (
    <Stack direction="row" sx={{ height: '100%' }}>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        {screen === 'setup' && <Setup />}
        {screen === 'home' && <Home />}
        {screen === 'board' && (
          <ReactFlowProvider>
            <Board />
          </ReactFlowProvider>
        )}
      </Box>
      <TerminalSidebar />
    </Stack>
  )
}
