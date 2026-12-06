export const GRID_COLUMNS = [-1, 0, 1]
export const GRID_COLUMN_SPACING = 2.2
export const GRID_ROW_SPACING = 1.38
export const BRICK_LAYER_HEIGHT = 0.76

export function getBlockLayout(block, index) {
  return block.layout ?? {
    column: GRID_COLUMNS[index % GRID_COLUMNS.length],
    row: Math.floor(index / GRID_COLUMNS.length),
    level: 0,
  }
}

export function getNextLayout(blocks) {
  const occupiedCells = new Set(blocks.map((block, index) => {
    const { column, row } = getBlockLayout(block, index)
    return `${column}:${row}`
  }))

  for (let row = 0; ; row += 1) {
    const column = GRID_COLUMNS.find((candidate) => !occupiedCells.has(`${candidate}:${row}`))
    if (column !== undefined) return { column, row, level: 0 }
  }
}

export function resolveDropLayout(blocks, draggedIndex, worldX, worldZ) {
  const column = GRID_COLUMNS.reduce((nearest, candidate) => (
    Math.abs(worldX - candidate * GRID_COLUMN_SPACING)
      < Math.abs(worldX - nearest * GRID_COLUMN_SPACING)
      ? candidate
      : nearest
  ), GRID_COLUMNS[0])
  const row = Math.max(0, Math.round(worldZ / GRID_ROW_SPACING))
  const highestLevel = blocks.reduce((highest, block, index) => {
    if (index === draggedIndex) return highest
    const layout = getBlockLayout(block, index)
    return layout.column === column && layout.row === row
      ? Math.max(highest, layout.level)
      : highest
  }, -1)

  return { column, row, level: highestLevel + 1 }
}

export function getBoardRowCount(blocks) {
  return Math.max(2, ...blocks.map((block, index) => getBlockLayout(block, index).row + 1))
}