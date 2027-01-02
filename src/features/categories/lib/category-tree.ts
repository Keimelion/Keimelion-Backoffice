import { CATEGORY_MAX_ALLOWED_DEPTH } from '@/features/categories/categories.input-schemas'
import { resolveCategoryName } from '@/features/categories/lib/resolve-category-name'
import type { Locale } from '@/lib/i18n/locale'
import type { AdminCategoryDetailParsed } from '@keimelion/sdk/schemas'

export interface CategoryNode {
  category: AdminCategoryDetailParsed
  children: CategoryNode[]
}

export type DropInvalidReason = 'self' | 'cycle' | 'max_depth'

export interface DropDisabledArgs {
  nodeId: string
  newParentDepth: number
  activeDragId: string | null
  activeDescendantIds: ReadonlySet<string>
  activeSubtreeMaxDepth: number
  activeOriginalDepth: number
}

export function computeDropDisabledReason(args: DropDisabledArgs): DropInvalidReason | null {
  if (args.activeDragId === null) return null
  if (args.nodeId === args.activeDragId) return 'self'
  if (args.activeDescendantIds.has(args.nodeId)) return 'cycle'
  const newChildDepth = args.newParentDepth + 1
  const offset = newChildDepth - args.activeOriginalDepth
  if (args.activeSubtreeMaxDepth + offset > CATEGORY_MAX_ALLOWED_DEPTH) return 'max_depth'
  return null
}

interface DropDecisionInvalid {
  kind: 'invalid'
  reason: DropInvalidReason
}
interface DropDecisionValid {
  kind: 'valid'
}
export type DropDecision = DropDecisionValid | DropDecisionInvalid

export interface EvaluateDropArgs {
  dragged: CategoryNode
  newParentId: string | null
  nodeById: ReadonlyMap<string, CategoryNode>
  categories: readonly AdminCategoryDetailParsed[]
}

export function evaluateDrop({
  dragged,
  newParentId,
  nodeById,
  categories,
}: EvaluateDropArgs): DropDecision {
  if (newParentId === dragged.category.id) return { kind: 'invalid', reason: 'self' }
  if (newParentId !== null) {
    const descendants = collectDescendantIds(dragged.category.id, categories)
    if (descendants.has(newParentId)) return { kind: 'invalid', reason: 'cycle' }
  }
  const newParentDepth =
    newParentId === null ? -1 : (nodeById.get(newParentId)?.category.depth ?? -1)
  const newChildDepth = newParentDepth + 1
  const offset = newChildDepth - dragged.category.depth
  const subtreeMaxDepth = getSubtreeMaxDepth(dragged)
  if (subtreeMaxDepth + offset > CATEGORY_MAX_ALLOWED_DEPTH) {
    return { kind: 'invalid', reason: 'max_depth' }
  }
  return { kind: 'valid' }
}

export function collectDescendantIds(
  rootId: string,
  categories: readonly AdminCategoryDetailParsed[],
): Set<string> {
  const descendants = new Set<string>()
  const stack: string[] = [rootId]
  while (stack.length > 0) {
    const currentId = stack.pop()
    if (currentId === undefined) break
    for (const category of categories) {
      if (category.parentId !== currentId) continue
      if (descendants.has(category.id)) continue
      descendants.add(category.id)
      stack.push(category.id)
    }
  }
  return descendants
}

export function countDescendants(
  rootId: string,
  categories: readonly AdminCategoryDetailParsed[],
): number {
  return collectDescendantIds(rootId, categories).size
}

export function collectAncestorIds(
  categoryId: string,
  categories: readonly AdminCategoryDetailParsed[],
): Set<string> {
  const byId = new Map(categories.map((candidate) => [candidate.id, candidate]))
  const ancestors = new Set<string>()
  const self = byId.get(categoryId)
  if (self === undefined) return ancestors
  let currentParentId = self.parentId
  while (currentParentId !== null) {
    const parent = byId.get(currentParentId)
    if (parent === undefined) break
    ancestors.add(parent.id)
    currentParentId = parent.parentId
  }
  return ancestors
}

export function buildParentPathLabel(
  category: AdminCategoryDetailParsed,
  categories: readonly AdminCategoryDetailParsed[],
  locale: Locale,
): string {
  const byId = new Map(categories.map((candidate) => [candidate.id, candidate]))
  const segments: string[] = [resolveCategoryName(category, locale)]
  let currentParentId = category.parentId
  while (currentParentId !== null) {
    const parent = byId.get(currentParentId)
    if (parent === undefined) break
    segments.unshift(resolveCategoryName(parent, locale))
    currentParentId = parent.parentId
  }
  return segments.join(' / ')
}

export function orderCategoriesTree(
  categories: readonly AdminCategoryDetailParsed[],
  locale: Locale,
): AdminCategoryDetailParsed[] {
  const byParent = new Map<string | null, AdminCategoryDetailParsed[]>()
  for (const category of categories) {
    const bucket = byParent.get(category.parentId) ?? []
    bucket.push(category)
    byParent.set(category.parentId, bucket)
  }
  for (const bucket of byParent.values()) {
    bucket.sort((a, b) => compareSiblings(a, b, locale))
  }
  const ordered: AdminCategoryDetailParsed[] = []
  const walk = (parentId: string | null): void => {
    const bucket = byParent.get(parentId) ?? []
    for (const category of bucket) {
      ordered.push(category)
      walk(category.id)
    }
  }
  walk(null)
  return ordered
}

export function buildCategoryForest(
  categories: readonly AdminCategoryDetailParsed[],
  locale: Locale,
): CategoryNode[] {
  const nodeById = new Map<string, CategoryNode>()
  for (const category of categories) {
    nodeById.set(category.id, { category, children: [] })
  }
  const roots: CategoryNode[] = []
  for (const category of categories) {
    const node = nodeById.get(category.id)
    if (node === undefined) continue
    if (category.parentId === null) {
      roots.push(node)
      continue
    }
    const parentNode = nodeById.get(category.parentId)
    if (parentNode === undefined) {
      roots.push(node)
      continue
    }
    parentNode.children.push(node)
  }
  sortForest(roots, locale)
  return roots
}

function sortForest(nodes: CategoryNode[], locale: Locale): void {
  nodes.sort((a, b) => compareSiblings(a.category, b.category, locale))
  for (const node of nodes) {
    sortForest(node.children, locale)
  }
}

function compareSiblings(
  a: AdminCategoryDetailParsed,
  b: AdminCategoryDetailParsed,
  locale: Locale,
): number {
  const rankA = a.sortOrder ?? Number.MAX_SAFE_INTEGER
  const rankB = b.sortOrder ?? Number.MAX_SAFE_INTEGER
  if (rankA !== rankB) return rankA - rankB
  return resolveCategoryName(a, locale).localeCompare(resolveCategoryName(b, locale))
}

export function moveSiblingToGap(
  siblingIds: readonly string[],
  categoryId: string,
  gapIndex: number,
): string[] {
  const beforeGap = siblingIds.slice(0, gapIndex).filter((id) => id !== categoryId)
  const afterGap = siblingIds.slice(gapIndex).filter((id) => id !== categoryId)
  return [...beforeGap, categoryId, ...afterGap]
}

export function applySiblingOrder(
  categories: readonly AdminCategoryDetailParsed[],
  orderedIds: readonly string[],
): AdminCategoryDetailParsed[] {
  const positionById = new Map(orderedIds.map((id, position) => [id, position]))
  return categories.map((category) => {
    const position = positionById.get(category.id)
    if (position === undefined) return category
    return { ...category, sortOrder: position }
  })
}

export function getSubtreeMaxDepth(node: CategoryNode): number {
  if (node.children.length === 0) return node.category.depth
  return node.children.reduce(
    (max, child) => Math.max(max, getSubtreeMaxDepth(child)),
    node.category.depth,
  )
}
