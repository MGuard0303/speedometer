import { mountGauge } from './lib/gauge.ts'
import { MAX_ACCURACY_M } from './lib/measurement.ts'
import { Trip, type Phase, type TripState } from './lib/trip.ts'
import { distanceIn, duration, formatSpeed, speedIn, type Unit } from './lib/units.ts'

declare const __APP_VERSION__: string

const element = (id: string) => document.getElementById(id)!
const button = (id: string) => element(id) as HTMLButtonElement
const gauge = mountGauge(document.querySelector<SVGSVGElement>('#gauge')!)
const info = element('info') as HTMLDialogElement
const confirmReset = element('confirm') as HTMLDialogElement
const trip = new Trip(render)
let unit: Unit = 'km/h'
let timer: number | undefined

const messages: Record<Exclude<Phase, 'live'>, [string, string]> = {
  idle: ['Standby', 'This page never uploads your location'],
  locating: ['Locating', 'Allow precise location and keep this page open.'],
  waiting: ['Measuring', 'Waiting for another location to estimate speed.'],
  weak: ['Weak signal', 'Go outside for a clearer signal. Waiting for accuracy within ' + MAX_ACCURACY_M + ' m.'],
  stale: ['Signal lost', 'Waiting for a fresh location. Try moving outdoors.'],
  timeout: ['Timed out', 'Location is taking too long. Still trying to get a signal.'],
  unavailable: ['No signal', 'Check that location services are on and try outdoors.'],
  denied: ['Blocked', 'Allow location in your browser’s site settings, then try again.'],
  insecure: ['HTTPS needed', 'Open this page over HTTPS to use location.'],
  unsupported: ['Unavailable', 'Open this page in a browser that supports location.'],
  paused: ['Paused', 'Location tracking is paused'],
}

/** Avoid repeatedly announcing unchanged status text while the timer runs. */
function show(id: string, text: string): void {
  const node = element(id)
  if (node.textContent !== text) node.textContent = text
}

function statusFor({ phase, measurement }: TripState): [string, string] {
  if (phase !== 'live') return messages[phase]
  const accuracy = Math.ceil((measurement.accuracy ?? 0) * (unit === 'mph' ? 1 / 0.3048 : 1))
  return [
    measurement.source === 'estimate' ? 'Estimated' : 'Live',
    'Location accuracy ±' + accuracy + (unit === 'mph' ? ' ft' : ' m'),
  ]
}

function render(): void {
  const state = trip.read()
  const { active, elapsed, measurement, phase } = state
  const imperial = unit === 'mph'
  const [signal, message] = statusFor(state)
  const peak = speedIn(measurement.peak ?? 0, unit)
  const speed = measurement.speed === null ? null : speedIn(measurement.speed, unit)
  const value = phase === 'idle' ? '0' : speed === null ? '–' : formatSpeed(speed)

  document.body.dataset.phase = phase
  document.body.dataset.active = String(active)
  show('signal', signal)
  show('message', message)
  show('speed', value)
  element('reading').dataset.size = value.includes('.') ? 'decimal'
    : value.length > 3 ? 'small' : value.length === 3 ? 'medium' : 'large'
  element('reading').setAttribute('aria-label', measurement.speed === null
    ? 'Speed unavailable, ' + signal : value + ' ' + unit + ', ' + signal)
  show('current-unit', unit)
  gauge(phase === 'idle' ? 0 : speed, peak, imperial)
  button('metric').setAttribute('aria-pressed', String(!imperial))
  button('imperial').setAttribute('aria-pressed', String(imperial))
  show('distance', distanceIn(measurement.distance, unit))
  show('distance-unit', imperial ? 'mi' : 'km')
  show('duration', duration(elapsed))
  show('peak', formatSpeed(peak))
  show('peak-unit', unit)

  const start = phase === 'idle' ? 'Start tracking' : phase === 'paused' ? 'Resume' : 'Try again'
  show('action', active ? 'Pause' : start)
  button('reset').disabled = phase === 'idle'
  if (active && timer === undefined) timer = window.setInterval(() => trip.tick(), 500)
  if (!active && timer !== undefined) {
    window.clearInterval(timer)
    timer = undefined
  }
}

button('metric').onclick = () => { unit = 'km/h'; render() }
button('imperial').onclick = () => { unit = 'mph'; render() }
button('toggle').onclick = () => {
  if (trip.read().active) trip.pause()
  else trip.start(window.isSecureContext, navigator.geolocation)
}
button('reset').onclick = () => {
  const { elapsed, measurement } = trip.read()
  if (elapsed > 0 || measurement.peak !== null) {
    confirmReset.returnValue = ''
    confirmReset.showModal()
  } else {
    trip.reset()
  }
}
confirmReset.onclose = () => {
  if (confirmReset.returnValue === 'reset') {
    trip.reset()
    button('toggle').focus()
  }
}
button('about').onclick = () => info.showModal()
button('close-info').onclick = () => info.close()
show('version', 'v' + __APP_VERSION__)

// A background tab never restarts location on its own. Navigation clears the trip,
// including when the page is later restored from the back-forward cache.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) trip.pause()
})
window.addEventListener('pagehide', () => {
  info.close()
  confirmReset.close('cancel')
  unit = 'km/h'
  trip.reset()
})
render()
