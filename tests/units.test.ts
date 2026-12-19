import assert from 'node:assert/strict'
import test from 'node:test'
import { distanceIn, duration, formatSpeed, speedIn } from '../src/lib/units.ts'

test('display conversions use exact miles and retain walking speed precision', () => {
  assert.equal(speedIn(10, 'km/h'), 36)
  assert.equal(formatSpeed(speedIn(1.5, 'km/h')), '5.4')
  assert.equal(formatSpeed(speedIn(10, 'mph')), '22')
  assert.equal(speedIn(1609.344 / 3600, 'mph'), 1)
  assert.equal(distanceIn(1609.344, 'mph'), '1.00')
  assert.equal(distanceIn(1609.344, 'km/h'), '1.61')
  assert.equal(formatSpeed(0), '0')
})

test('the timer does not roll over at midnight', () => {
  assert.equal(duration(59_999), '00:00:59')
  assert.equal(duration(60_000), '00:01:00')
  assert.equal(duration(90_123_456), '25:02:03')
})
