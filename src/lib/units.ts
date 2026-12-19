export type Unit = 'km/h' | 'mph'

/** Convert only for display so switching systems cannot affect the trip. */
export function speedIn(speed: number, unit: Unit): number {
  return speed * 3600 / (unit === 'mph' ? 1609.344 : 1000)
}

export function distanceIn(metres: number, unit: Unit): string {
  const value = metres / (unit === 'mph' ? 1609.344 : 1000)
  return value.toFixed(value < 100 ? 2 : 1)
}

export function formatSpeed(value: number): string {
  return value > 0 && value < 9.95 ? value.toFixed(1) : Math.round(value).toString()
}

/** Hours run beyond 24 for longer trips. */
export function duration(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
  return parts.map(n => String(n).padStart(2, '0')).join(':')
}
