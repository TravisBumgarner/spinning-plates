import Close from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import { TERMINAL_WIDTH } from '../styles/styleConsts'
import { useTerminals } from '../terminals'
import Terminal from './Terminal'

export default function TerminalSidebar() {
  const { tabs, activeKey, activate, close } = useTerminals()
  if (activeKey === null) return null
  return (
    <Stack
      component="aside"
      aria-label="Terminal"
      sx={{
        width: TERMINAL_WIDTH,
        flexShrink: 0,
        minWidth: 0,
        bgcolor: 'background.paper',
        borderLeft: 1,
        borderColor: 'divider',
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', borderBottom: 1, borderColor: 'divider' }}>
        <Tabs
          variant="scrollable"
          value={activeKey}
          onChange={(_event, key: string) => activate(key)}
          sx={{ flexGrow: 1 }}
        >
          {tabs.map(({ key, title }) => (
            <Tab key={key} value={key} label={title} sx={{ maxWidth: 200 }} />
          ))}
        </Tabs>
        <IconButton aria-label="Close terminal" onClick={() => close(activeKey)}>
          <Close fontSize="small" />
        </IconButton>
      </Stack>
      <Box sx={{ display: 'contents' }}>
        {tabs.map(({ key, request }) => (
          <Terminal key={key} request={request} isActive={key === activeKey} />
        ))}
      </Box>
    </Stack>
  )
}
