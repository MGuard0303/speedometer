import assert from 'node:assert/strict'
import test from 'node:test'
import { SpeedMeter, type Fix } from '../src/lib/measurement.ts'

const epoch = 1_700_000_000_000

// Travel due north from the equator by a known number of metres.
function sample(seconds: number, metres: number, speed: number | null = null): Fix {
  return {
    latitude: (metres / 6_371_000) * (180 / Math.PI),
    longitude: 0,
    accuracy: 5,
    timestamp: epoch + seconds * 1_000,
    speed,
  }
}

function near(value: number | null, expected: number): void {
  assert.ok(value !== null && Math.abs(value - expected) < 0.001, `${value} vs ${expected}`)
}

test('native speed, including zero, wins over displacement and integrates between fixes', () => {
  const meter = new SpeedMeter()
  const first = meter.push(sample(0, 0, 0), epoch)
  assert.equal(first.speed, 0)
  assert.equal(first.peak, 0)
  assert.equal(first.source, 'device')
  assert.equal(meter.push(sample(2, 30, 4), epoch + 2_000).distance, 4)
  assert.deepEqual(meter.push(sample(3, 34, 0), epoch + 3_000), {
    distance: 6, speed: 0, peak: 4, source: 'device', accuracy: 5, timestamp: epoch + 3_000,
  })
})

test('small steps accumulate without double-counting or pulsing estimated speed', () => {
  const meter = new SpeedMeter()
  const first = meter.push(sample(0, 0), epoch)
  assert.equal(first.speed, null)
  assert.equal(first.source, null)
  for (let i = 1; i <= 16; i++) {
    const reading = meter.push(sample(i, i * 1.5), epoch + i * 1_000)
    assert.equal(reading.source, 'estimate')
    near(reading.speed, i < 4 ? 0 : 1.5)
    near(reading.distance, Math.floor(i / 4) * 6)
  }
  near(meter.read().peak, 1.5)
})

test('jitter and sub-second samples do not create a speed spike', () => {
  const meter = new SpeedMeter()
  meter.push(sample(0, 0), epoch)
  assert.equal(meter.push(sample(0.1, 3), epoch + 100).speed, null)
  for (let i = 1; i <= 30; i++) {
    const reading = meter.push(sample(i, i % 2 ? 2 : -2), epoch + i * 1_000)
    assert.equal(reading.speed, 0)
    assert.equal(reading.distance, 0)
  }
})

test('a sparse update can use the latest fix even after the rolling window expires', () => {
  const meter = new SpeedMeter()
  meter.push(sample(0, 0), epoch)
  meter.push(sample(0.4, 0.8), epoch + 400)
  const reading = meter.push(sample(10.2, 20.4), epoch + 10_200)
  near(reading.speed, 2)
  near(reading.distance, 20.4)
})

test('missing or unusable speeds fall back to position changes, including across ±180°', () => {
  for (const speed of [null, -1, Number.NaN, Infinity]) {
    const meter = new SpeedMeter()
    meter.push({ ...sample(0, 0), longitude: 179.9999 }, epoch)
    const fix = { ...sample(2, 0, speed), longitude: -179.9999 }
    const reading = meter.push(fix, fix.timestamp)
    assert.equal(reading.source, 'estimate')
    near(reading.speed, 11.1195)
    near(reading.distance, 22.239)
  }
})

test('transitioning between native and estimated speed counts each interval once', () => {
  const meter = new SpeedMeter()
  meter.push(sample(0, 0, 10), epoch)
  meter.push(sample(1, 10, 10), epoch + 1_000)
  near(meter.push(sample(3, 40), epoch + 3_000).speed, 15)
  meter.push(sample(4, 50, 10), epoch + 4_000)
  near(meter.push(sample(5, 60, 10), epoch + 5_000).distance, 60)
})

test('rejected fixes cannot advance time, peak, or the distance baseline', () => {
  const meter = new SpeedMeter()
  const first = meter.push(sample(0, 0, 2), epoch)
  const next = sample(1, 2, 90)
  for (const change of [
    { timestamp: epoch }, { timestamp: epoch - 1 }, { timestamp: epoch + 3_000 },
    { timestamp: NaN }, { latitude: -91 }, { longitude: 181 }, { longitude: NaN },
    { accuracy: 51 }, { accuracy: -1 }, { accuracy: Infinity }, { latitude: 5 },
  ]) {
    assert.deepEqual(meter.push({ ...next, ...change }, epoch + 1_000), first)
  }
  assert.deepEqual(meter.push(next, epoch + 11_001), first)
  assert.equal(meter.push(sample(2, 4, 2), epoch + 2_000).distance, 4)
})

test('interrupt and long gaps break continuity while reset clears the entire trip', () => {
  const meter = new SpeedMeter()
  const empty = meter.read()
  meter.push(sample(0, 0, 4), epoch)
  meter.push(sample(1, 4, 4), epoch + 1_000)
  meter.interrupt()
  const stopped = { ...empty, distance: 4, peak: 4 }
  assert.deepEqual(meter.read(), stopped)
  assert.deepEqual(meter.push(sample(1, 4, 4), epoch + 1_000), stopped)
  assert.equal(meter.push(sample(2, 100), epoch + 2_000).speed, null)
  const afterGap = meter.push(sample(15, 200), epoch + 15_000)
  assert.equal(afterGap.speed, null)
  assert.equal(afterGap.distance, 4)
  assert.equal(afterGap.peak, 4)
  meter.reset()
  assert.deepEqual(meter.read(), empty)
  assert.equal(meter.push(sample(0, 0, 1), epoch).speed, 1)
})
