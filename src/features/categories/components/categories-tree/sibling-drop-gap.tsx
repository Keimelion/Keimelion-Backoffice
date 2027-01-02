'use client'

import {
  pointerWithin,
  useDroppable,
  type Collision,
  type CollisionDetection,
  type Over,
} from '@dnd-kit/core'
import { cn } from '@/lib/utils'

const GAP_ID_PREFIX = 'gap:'

interface SiblingDropGapProps {
  gapIndex: number
  edge: 'top' | 'bottom'
}

export function SiblingDropGap({ gapIndex, edge }: SiblingDropGapProps): React.JSX.Element {
  const { setNodeRef, isOver } = useDroppable({
    id: `${GAP_ID_PREFIX}${String(gapIndex)}`,
    data: { gapIndex },
  })
  return (
    <div
      ref={setNodeRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute right-0 left-6 z-10 flex h-3 items-center',
        edge === 'top' ? '-top-1.5' : '-bottom-1.5',
      )}
    >
      <span className={cn('h-0.5 w-full rounded-full', isOver && 'bg-primary')} />
    </div>
  )
}

export function readGapIndex(over: Over): number | null {
  const gapIndex: unknown = over.data.current?.gapIndex
  return typeof gapIndex === 'number' ? gapIndex : null
}

export const preferGapUnderPointer: CollisionDetection = (args) => {
  const collisions = pointerWithin(args)
  const gapCollisions = collisions.filter(isGapCollision)
  return gapCollisions.length > 0 ? gapCollisions : collisions
}

function isGapCollision({ id }: Collision): boolean {
  return String(id).startsWith(GAP_ID_PREFIX)
}
