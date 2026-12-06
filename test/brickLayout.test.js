import assert from 'node:assert/strict'
import test from 'node:test'
import { getBoardRowCount, getNextLayout, resolveDropLayout } from '../src/brickLayout.js'

test('places added bricks in the next free floor cell', () => {
  const blocks = []

  blocks.push({ layout: getNextLayout(blocks) })
  blocks.push({ layout: getNextLayout(blocks) })
  blocks.push({ layout: getNextLayout(blocks) })
  blocks.push({ layout: getNextLayout(blocks) })

  assert.deepEqual(blocks.map((block) => block.layout), [
    { column: -1, row: 0, level: 0 },
    { column: 0, row: 0, level: 0 },
    { column: 1, row: 0, level: 0 },
    { column: -1, row: 1, level: 0 },
  ])
})

test('snaps a dropped brick to the top of the occupied stack', () => {
  const blocks = [
    { layout: { column: 0, row: 0, level: 0 } },
    { layout: { column: 0, row: 0, level: 1 } },
  ]

  assert.deepEqual(resolveDropLayout(blocks, -1, 0.1, 0.2), { column: 0, row: 0, level: 2 })
  assert.deepEqual(resolveDropLayout(blocks, 1, 2.1, 0), { column: 1, row: 0, level: 0 })
  assert.deepEqual(resolveDropLayout(blocks, 1, 0, 0), { column: 0, row: 0, level: 1 })
})

test('releasing a brick excludes its old position and expands rows', () => {
  const blocks = [
    { layout: { column: 1, row: 3, level: 0 } },
    { layout: { column: 1, row: 3, level: 1 } },
  ]

  assert.deepEqual(resolveDropLayout(blocks, 1, 2.2, 4.14), { column: 1, row: 3, level: 1 })
  assert.equal(getBoardRowCount(blocks), 4)
})