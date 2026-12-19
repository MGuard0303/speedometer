import assert from 'node:assert/strict'
import test from 'node:test'
import { Trip } from '../src/lib/trip.ts'

// Keep old callbacks callable to simulate events queued just before clearWatch.
function setup() {
  let now = 1_700_000_000_000
  const trip = new Trip(() => {}, () => now)
  const cleared: number[] = []
  const watches: { fix(speed: number | null, accuracy?: number): void, fail(code: number): void }[] = []
  const geo: Pick<Geolocation, 'watchPosition' | 'clearWatch'> = {
    watchPosition(success, error) {
      watches.push({
        fix(speed, accuracy = 5) {
          success({
            timestamp: now,
            coords: { latitude: 0, longitude: 0, accuracy, speed },
          } as GeolocationPosition)
        },
        fail(code) {
          error?.({ code } as GeolocationPositionError)
        },
      })
      return watches.length - 1
    },
    clearWatch(id) { cleared.push(id) },
  }
  function advance(ms: number) {
    now += ms
    trip.tick()
  }
  return { trip, geo, watches, cleared, advance }
}

test('location requires a secure context and browser support', () => {
  const { trip, geo, watches } = setup()
  assert.equal(trip.read().phase, 'idle')
  trip.start(false, geo)
  assert.equal(trip.read().phase, 'insecure')
  trip.start(true, undefined)
  assert.equal(trip.read().phase, 'unsupported')
  assert.equal(trip.read().active, false)
  assert.equal(watches.length, 0)
})

test('only a usable fix starts the clock, and a stale speed disappears', () => {
  const { trip, geo, watches, advance } = setup()
  trip.start(true, geo)
  trip.start(true, geo)
  assert.equal(watches.length, 1)
  assert.equal(trip.read().phase, 'locating')
  watches[0].fix(90, 51)
  assert.equal(trip.read().phase, 'weak')
  advance(2000)
  assert.equal(trip.read().elapsed, 0)
  watches[0].fix(null)
  assert.equal(trip.read().phase, 'waiting')
  advance(1000)
  watches[0].fix(0)
  assert.equal(trip.read().phase, 'live')
  assert.equal(trip.read().measurement.speed, 0)
  advance(10_001)
  assert.equal(trip.read().phase, 'stale')
  assert.equal(trip.read().measurement.speed, null)
  assert.equal(trip.read().elapsed, 11_001)
})

test('pause preserves totals and resume excludes both the pause and acquisition time', () => {
  const { trip, geo, watches, cleared, advance } = setup()
  trip.start(true, geo)
  watches[0].fix(3)
  advance(1000)
  watches[0].fix(3)
  trip.pause()
  assert.deepEqual(cleared, [0])
  assert.equal(trip.read().phase, 'paused')
  assert.equal(trip.read().measurement.speed, null)
  advance(2000)
  trip.start(true, geo)
  watches[0].fix(50)
  watches[0].fail(1)
  advance(1000)
  watches[1].fix(1)
  advance(1000)
  watches[1].fix(1)
  const { elapsed, measurement } = trip.read()
  assert.equal(elapsed, 2000)
  assert.equal(measurement.distance, 4)
  assert.equal(measurement.peak, 3)
})

test('reset cancels a live watch and ignores late callbacks', () => {
  const { trip, geo, watches, cleared, advance } = setup()
  const initial = trip.read()
  trip.start(true, geo)
  watches[0].fix(8)
  advance(1000)
  trip.reset()
  watches[0].fix(9)
  watches[0].fail(1)
  assert.deepEqual(trip.read(), initial)
  assert.deepEqual(cleared, [0])
})

test('brief position errors hide speed but preserve a fresh distance baseline', () => {
  const { trip, geo, watches, advance } = setup()
  trip.start(true, geo)
  watches[0].fix(5)
  advance(2000)
  watches[0].fail(2)
  assert.equal(trip.read().measurement.speed, null)
  assert.equal(trip.read().measurement.accuracy, null)
  watches[0].fix(5)
  assert.equal(trip.read().measurement.distance, 10)

  watches[0].fail(2)
  advance(10_001)
  assert.equal(trip.read().phase, 'stale')
  watches[0].fix(5)
  assert.equal(trip.read().measurement.distance, 10)
})

test('transient errors recover on the same watch, denial stops it', () => {
  const { trip, geo, watches, cleared, advance } = setup()
  trip.start(true, geo)
  watches[0].fix(2)
  for (const [code, phase] of [[2, 'unavailable'], [3, 'timeout']] as const) {
    watches[0].fail(code)
    assert.equal(trip.read().phase, phase)
    assert.equal(trip.read().active, true)
    assert.equal(trip.read().measurement.speed, null)
    advance(1000)
    watches[0].fix(2)
    assert.equal(trip.read().phase, 'live')
  }
  watches[0].fail(1)
  assert.equal(trip.read().phase, 'denied')
  assert.equal(trip.read().active, false)
  assert.equal(watches.length, 1)
  assert.deepEqual(cleared, [0])
})
