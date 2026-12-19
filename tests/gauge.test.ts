import assert from 'node:assert/strict'
import test from 'node:test'
import { dialRange } from '../src/lib/gauge.ts'
import { speedIn } from '../src/lib/units.ts'

test('the last division includes the top speed and expands only above it', () => {
  assert.equal(dialRange(0, false), 200)
  assert.equal(dialRange(200, false), 200)
  assert.equal(dialRange(201, false), 400)
  assert.equal(dialRange(405, false), 800)
  assert.equal(dialRange(0, true), 100)
  assert.equal(dialRange(100, true), 100)
  assert.equal(dialRange(101, true), 200)
})

test('the same trip peak maps to a legible range in either unit', () => {
  const peak = 50
  assert.equal(dialRange(speedIn(peak, 'km/h'), false), 200)
  assert.equal(dialRange(speedIn(peak, 'mph'), true), 200)
  assert.equal(dialRange(speedIn(peak, 'km/h'), false), 200)
})
