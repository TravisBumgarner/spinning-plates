import { BaseEdge, type EdgeProps, getStraightPath, useInternalNode } from '@xyflow/react'

const centerOf = (node: NonNullable<ReturnType<typeof useInternalNode>>) => {
  const { width = 0, height = 0 } = node.measured
  const { x, y } = node.internals.positionAbsolute
  return { x: x + width / 2, y: y + height / 2, width, height }
}

type Box = ReturnType<typeof centerOf>

/** Where a line from the middle of `box` toward `other` leaves the box. */
const leave = (box: Box, other: Box) => {
  const [dx, dy] = [other.x - box.x, other.y - box.y]
  const scale = Math.min(
    dx === 0 ? Number.POSITIVE_INFINITY : box.width / 2 / Math.abs(dx),
    dy === 0 ? Number.POSITIVE_INFINITY : box.height / 2 / Math.abs(dy),
    1,
  )
  return { x: box.x + dx * scale, y: box.y + dy * scale }
}

/** Dashed, with no direction, taking the shortest way between two cards. */
export default function RelatedLine({ id, source, target }: EdgeProps) {
  const [from, to] = [useInternalNode(source), useInternalNode(target)]
  if (!from || !to) return null
  const [a, b] = [centerOf(from), centerOf(to)]
  const [start, end] = [leave(a, b), leave(b, a)]
  const [path] = getStraightPath({
    sourceX: start.x,
    sourceY: start.y,
    targetX: end.x,
    targetY: end.y,
  })
  return <BaseEdge id={id} path={path} style={{ strokeDasharray: '6 5' }} />
}
