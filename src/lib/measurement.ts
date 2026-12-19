/** A location sample. Use degrees, metres, metres per second and epoch milliseconds. */
export interface Fix {
  latitude: number
  longitude: number
  accuracy: number
  speed: number | null
  timestamp: number
}

export interface Measurement {
  speed: number | null
  distance: number
  peak: number | null
  source: 'device' | 'estimate' | null
  accuracy: number | null
  timestamp: number | null
}

export const MAX_AGE_MS = 10_000
export const MAX_ACCURACY_M = 50
const RAD = Math.PI / 180
const EMPTY: Measurement = {
  speed: null,
  distance: 0,
  peak: null,
  source: null,
  accuracy: null,
  timestamp: null,
}

/** Haversine distance also works for short trips across the date line. */
function metres(a: Fix, b: Fix): number {
  const lat = ((b.latitude - a.latitude) * RAD) / 2
  const lon = ((b.longitude - a.longitude) * RAD) / 2
  const h = Math.sin(lat) ** 2 +
    Math.cos(a.latitude * RAD) * Math.cos(b.latitude * RAD) * Math.sin(lon) ** 2
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Ignore small displacements inside the less precise fix's uncertainty radius. */
function movement(a: Fix, b: Fix): number {
  const distance = metres(a, b)
  return distance >= Math.max(1, a.accuracy, b.accuracy) ? distance : 0
}

export class SpeedMeter {
  private reading = { ...EMPTY }
  private lastTime = -Infinity
  private previous: Fix | null = null
  private anchor: Fix | null = null
  private recent: Fix[] = []

  read(): Measurement {
    return { ...this.reading }
  }

  /** A transient provider error invalidates the display, not the last good fix.
   * Its timestamp still expires normally, even when no more fixes arrive. */
  markUnavailable(): void {
    this.reading = { ...this.reading, speed: null, source: null, accuracy: null }
  }

  /** Forget coordinates and live data without losing trip totals. */
  interrupt(): void {
    const { distance, peak } = this.reading
    this.reading = { ...EMPTY, distance, peak }
    this.previous = this.anchor = null
    this.recent = []
  }

  reset(): void {
    this.interrupt()
    this.lastTime = -Infinity
    this.reading = { ...EMPTY }
  }

  /** Take only fresh, ordered fixes. Rejected samples never refresh the live timestamp. */
  push(input: Fix, now: number): Measurement {
    const { latitude, longitude, accuracy, timestamp } = input
    if (
      !Number.isFinite(now) || !Number.isFinite(timestamp) || timestamp < 0 ||
      timestamp <= this.lastTime || now - timestamp > MAX_AGE_MS || timestamp > now + 1_000 ||
      !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180 ||
      !Number.isFinite(accuracy) || accuracy < 0 || accuracy > MAX_ACCURACY_M
    ) return this.read()

    if (timestamp - this.lastTime > MAX_AGE_MS) this.interrupt()
    const previous = this.previous
    const seconds = (timestamp - this.lastTime) / 1_000
    // Reject isolated position jumps, allowing for both error radii and fast travel.
    if (previous && metres(previous, input) > seconds * 400 + previous.accuracy + accuracy) {
      return this.read()
    }

    const native = input.speed !== null && Number.isFinite(input.speed) && input.speed >= 0
      ? input.speed : null
    const fix: Fix = { latitude, longitude, accuracy, speed: native, timestamp }
    let { distance, peak } = this.reading
    // Integrate device speeds only between two real observations. Otherwise, sum
    // non-overlapping displacements so repeated small steps can clear the noise floor.
    if (previous && previous.speed !== null && native !== null) {
      distance += ((previous.speed + native) / 2) * seconds
    } else if (this.anchor) {
      const step = movement(this.anchor, fix)
      distance += step
      if (step > 0) this.anchor = fix
    }
    if (!this.anchor || native !== null) this.anchor = fix

    // Use a rolling window for speed so resetting the distance anchor cannot
    // produce alternating zero and walking-speed readings.
    this.recent = native === null
      ? this.recent.filter(point => timestamp - point.timestamp <= MAX_AGE_MS)
      : []
    const start = this.recent[0] ?? previous
    let speed = native
    if (native === null && start && timestamp - start.timestamp >= 1_000) {
      speed = movement(start, fix) * 1_000 / (timestamp - start.timestamp)
    }
    const latest = this.recent.at(-1)
    if (!latest || timestamp - latest.timestamp >= 500) this.recent.push(fix)

    if (speed !== null) peak = Math.max(peak ?? 0, speed)
    this.lastTime = timestamp
    this.previous = fix
    this.reading = {
      speed, distance, peak, accuracy, timestamp,
      source: native !== null ? 'device' : speed !== null ? 'estimate' : null,
    }
    return this.read()
  }
}
