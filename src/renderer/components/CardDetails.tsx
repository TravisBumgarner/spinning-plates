import Close from '@mui/icons-material/Close'
import ContentCopy from '@mui/icons-material/ContentCopy'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import MuiLink from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import { styled } from '@mui/material/styles'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { type ReactNode, useState } from 'react'
import type { Ask, CardData, Link, Session } from '@/shared/board'
import { findUrls, makeLinks, nameOfUrl } from '../links'
import { type CardNode, isCard, useStore } from '../store'
import { DETAILS_WIDTH, FONT_SIZES, RADIUS, SPACING } from '../styles/styleConsts'
import { useTerminals } from '../terminals'
import AddField from './AddField'
import TextBox from './TextBox'

const Field = styled(TextBox)(({ theme }) => ({
  width: '100%',
  boxSizing: 'border-box',
  padding: SPACING.sm,
  background: 'none',
  border: `1px solid ${theme.app.line}`,
  borderRadius: RADIUS,
  fontSize: FONT_SIZES.body,
  '&:focus': { outline: `2px solid ${theme.app.focus}`, outlineOffset: -1 },
}))

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <Box component="section">
    <Typography component="h2" variant="body2" color="textSecondary" sx={{ mb: 0.5 }}>
      {title}
    </Typography>
    <Stack spacing={1}>{children}</Stack>
  </Box>
)

const RemoveButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <IconButton size="small" aria-label={label} onClick={onClick}>
    <Close fontSize="small" />
  </IconButton>
)

const OpenLink = ({ url }: { url: string }) => (
  <MuiLink href={url} target="_blank" title={url} noWrap sx={{ flexShrink: 0 }}>
    Open
  </MuiLink>
)

const resumeCommand = ({ sessionId, folder }: Session): string => {
  const resume = `claude --resume ${sessionId}`
  return folder ? `cd '${folder.replaceAll("'", `'\\''`)}' && ${resume}` : resume
}

type SessionRowProps = { session: Session; title: string; onRemove: () => void }

const SessionRow = ({ session, title, onRemove }: SessionRowProps) => {
  const openTerminal = useTerminals((state) => state.open)
  const [isCopied, setIsCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(resumeCommand(session))
    setIsCopied(true)
  }
  const open = () => {
    const { sessionId, folder } = session
    openTerminal({ kind: 'session', sessionId, folder }, title || sessionId.slice(0, 8))
  }
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography noWrap title={session.sessionId}>
          {session.sessionId.slice(0, 8)}
        </Typography>
        <Typography noWrap variant="body2" color="textSecondary" title={session.folder}>
          {session.folder.split('/').at(-1) || 'Not found on this Mac'}
        </Typography>
      </Box>
      <Button size="small" disabled={!session.folder} onClick={open}>
        Open
      </Button>
      <Tooltip title={isCopied ? 'Copied' : 'Copy command'}>
        <IconButton size="small" aria-label="Copy command" onClick={() => void copy()}>
          <ContentCopy fontSize="small" />
        </IconButton>
      </Tooltip>
      <RemoveButton label="Remove session" onClick={onRemove} />
    </Stack>
  )
}

const without = <T extends { id: string }>(items: T[], id: string): T[] =>
  items.filter((item) => item.id !== id)

const withChange = <T extends { id: string }>(items: T[], id: string, change: Partial<T>): T[] =>
  items.map((item) => (item.id === id ? { ...item, ...change } : item))

type Props = { card: CardNode; blockers: string[] }

export default function CardDetails({ card, blockers }: Props) {
  const { id, data } = card
  const updateCard = useStore((state) => state.updateCard)
  const owners = useStore((state) =>
    [
      ...new Set(
        state.nodes
          .filter(isCard)
          .map((node) => node.data.owner)
          .filter(Boolean),
      ),
    ]
      .sort()
      .join('\n'),
  )
  /** `step` groups typing in one field into one undo. */
  const update = (change: Partial<CardData>, step?: string) =>
    updateCard(id, change, step && `${step}:${id}`)
  const changeLink = (link: Link, change: Partial<Link>) =>
    update({ links: withChange(data.links, link.id, change) }, `link:${link.id}`)
  const changeAsk = (ask: Ask, change: Partial<Ask>) =>
    update(
      { asks: withChange(data.asks, ask.id, change) },
      `ask:${ask.id}:${Object.keys(change).join()}`,
    )

  const addLinks = (text: string): boolean => {
    const urls = findUrls(text)
    if (urls.length > 0) update({ links: [...data.links, ...makeLinks(urls)] })
    return urls.length > 0
  }
  const addAsk = () =>
    update({
      asks: [
        ...data.asks,
        {
          id: crypto.randomUUID(),
          person: '',
          need: '',
          url: '',
          hasReplied: false,
          checkedAt: '',
        },
      ],
    })
  const addSession = (text: string): boolean => {
    const sessionId = text.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/i)?.[0].toLowerCase()
    if (!sessionId) return false
    void window.api.findSessionFolder(sessionId).then((folder) => {
      const current = useStore
        .getState()
        .nodes.filter(isCard)
        .find((node) => node.id === id)
      if (!current) return
      const session = { id: crypto.randomUUID(), sessionId, folder }
      update({ sessions: [...current.data.sessions, session] })
    })
    return true
  }

  return (
    <Paper
      component="aside"
      aria-label="Card details"
      // `nokey` keeps Backspace on one of these buttons from deleting the card.
      className="nokey"
      elevation={4}
      sx={{
        position: 'absolute',
        top: SPACING.md,
        right: SPACING.md,
        maxHeight: `calc(100% - ${SPACING.md * 2}px)`,
        width: DETAILS_WIDTH,
        boxSizing: 'border-box',
        overflow: 'auto',
        p: 2,
      }}
    >
      <Stack spacing={2.5}>
        {blockers.length > 0 && (
          <Section title="Blocked by">
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {[...new Set(blockers)].map((blocker) => (
                <li key={blocker}>{blocker}</li>
              ))}
            </Box>
          </Section>
        )}
        <Section title="Owner">
          <Field
            label="Owner"
            placeholder="You"
            suggestions="owners"
            value={data.owner}
            onChange={(owner) => update({ owner }, 'owner')}
          />
          <datalist id="owners">
            {owners.split('\n').map((owner) => (
              <option key={owner} value={owner} />
            ))}
          </datalist>
        </Section>

        <Section title="Waiting on">
          {data.asks.map((ask) => (
            <Stack key={ask.id} spacing={0.5} component="fieldset" sx={{ border: 0, p: 0, m: 0 }}>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                <Field
                  label="Who"
                  placeholder="Who"
                  value={ask.person}
                  onChange={(person) => changeAsk(ask, { person })}
                />
                <RemoveButton
                  label="Remove ask"
                  onClick={() => update({ asks: without(data.asks, ask.id) })}
                />
              </Stack>
              <Field
                isMultiline
                label="What you need"
                placeholder="What you need from them"
                value={ask.need}
                onChange={(need) => changeAsk(ask, { need })}
              />
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Field
                  label="Where you asked"
                  placeholder="Link to Slack or email"
                  value={ask.url}
                  onChange={(url) => changeAsk(ask, { url: url.trim(), checkedAt: '' })}
                />
                {findUrls(ask.url).length > 0 && <OpenLink url={ask.url} />}
              </Stack>
              <FormControlLabel
                label="They replied"
                control={
                  <Checkbox
                    size="small"
                    checked={ask.hasReplied}
                    onChange={(event) =>
                      update({
                        asks: withChange(data.asks, ask.id, { hasReplied: event.target.checked }),
                      })
                    }
                  />
                }
              />
            </Stack>
          ))}
          <Button onClick={addAsk} sx={{ alignSelf: 'flex-start' }}>
            Add someone
          </Button>
        </Section>

        <Section title="Links">
          {data.links.map((link) => (
            <Stack key={link.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Field
                label="Link name"
                placeholder={nameOfUrl(link.url)}
                value={link.label}
                onChange={(label) => changeLink(link, { label })}
              />
              <OpenLink url={link.url} />
              <RemoveButton
                label="Remove link"
                onClick={() => update({ links: without(data.links, link.id) })}
              />
            </Stack>
          ))}
          <AddField
            label="Add a link"
            placeholder="Paste a link"
            problem="That isn’t a link. It should start with https://"
            onAdd={addLinks}
          />
        </Section>

        <Section title="Claude sessions">
          {data.sessions.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              title={data.title}
              onRemove={() => update({ sessions: without(data.sessions, session.id) })}
            />
          ))}
          <AddField
            label="Add a Claude session"
            placeholder="Paste claude --resume …"
            problem="There’s no session ID in that"
            onAdd={addSession}
          />
        </Section>

        <Section title="Notes">
          <Field
            isMultiline
            label="Notes"
            value={data.notes}
            onChange={(notes) => update({ notes }, 'notes')}
          />
        </Section>
      </Stack>
    </Paper>
  )
}
