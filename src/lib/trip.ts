import { MAX_ACCURACY_M, MAX_AGE_MS, SpeedMeter, type Measurement } from './measurement.ts'

type Locator = Pick<Geolocation, 'watchPosition' | 'clearWatch'>
interface Watch {
  geo: Locator
  id?: number
}

export type Phase = 'idle' | 'locating' | 'waiting' | 'live' | 'stale' | 'weak'
  | 'timeout' | 'unavailable' | 'denied' | 'insecure' | 'unsupported' | 'paused'

export interface TripState {
  phase: Phase
  active: boolean
  elapsed: number
  measurement: Measurement
}

/** Own one live watch and separate its lifetime from the accumulated trip. */
export class Trip {
  private readonly meter = new SpeedMeter()
  private readonly update: () => void
  private readonly now: () => number
  private phase: Phase = 'idle'
  private watch: Watch | null = null
  private total = 0
  private since: number | null = null

  constructor(update: () => void, now = Date.now) {
    this.update = update
    this.now = now
  }

  read(): TripState {
    return {
      phase: this.phase,
      active: this.watch !== null,
      elapsed: this.total + (this.since === null ? 0 : Math.max(0, this.now() - this.since)),
      measurement: this.meter.read(),
    }
  }

  /** Watch identity also protects a new trip from callbacks queued before a reset. */
  start(secure: boolean, geo: Locator | undefined): void {
    if (this.watch) return
    if (!secure) return this.stop('insecure')
    if (!geo) return this.stop('unsupported')

    const watch: Watch = { geo }
    this.watch = watch
    this.phase = 'locating'
    try {
      const id = geo.watchPosition(
        position => {
          if (this.watch === watch) this.accept(position)
        },
        error => {
          if (this.watch !== watch) return
          if (error.code === 1) return this.stop('denied')
          if (error.code === 3) return this.signalLost('timeout')
          this.meter.markUnavailable()
          this.phase = 'unavailable'
          this.update()
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 12_000 },
      )
      if (this.watch === watch) watch.id = id
      else geo.clearWatch(id)
    } catch (error) {
      this.stop(error instanceof DOMException && error.name === 'SecurityError'
        ? 'denied' : 'unavailable')
      return
    }
    this.update()
  }

  /** Read Web API properties explicitly because browser coordinates use getters. */
  private accept({ coords, timestamp }: GeolocationPosition): void {
    const now = this.now()
    const last = this.meter.read().timestamp
    if (last !== null && timestamp <= last) return
    if (timestamp > now + 1000 || now - timestamp > MAX_AGE_MS) return
    if (coords.accuracy > MAX_ACCURACY_M) {
      this.signalLost('weak')
      return
    }
    const { latitude, longitude, accuracy, speed } = coords
    const result = this.meter.push({ latitude, longitude, accuracy, speed, timestamp }, now)
    if (result.timestamp === null || result.timestamp === last) return

    this.since ??= now
    this.phase = result.speed === null ? 'waiting' : 'live'
    this.update()
  }

  /** A silent sensor must not leave an old speed displayed as current. */
  tick(): void {
    if (!this.watch) return
    const { timestamp } = this.meter.read()
    if (timestamp !== null && this.now() - timestamp > MAX_AGE_MS) {
      this.signalLost('stale')
    } else {
      this.update()
    }
  }

  private signalLost(phase: Phase): void {
    this.meter.interrupt()
    this.phase = phase
    this.update()
  }

  private stop(phase: Phase): void {
    const watch = this.watch
    this.watch = null
    if (watch?.id !== undefined) watch.geo.clearWatch(watch.id)
    this.total = this.read().elapsed
    this.since = null
    this.signalLost(phase)
  }

  pause(): void {
    if (this.watch) this.stop('paused')
  }

  reset(): void {
    this.total = 0
    this.since = null
    this.meter.reset()
    this.stop('idle')
  }
}
