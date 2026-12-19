const ns = 'http://www.w3.org/2000/svg'
const angle = (fraction: number) => 264 * (fraction - 0.5)

/** Map a position on the 264-degree scale to its coordinates on the dial. */
function point(fraction: number, radius: number): string {
  const radians = angle(fraction) * Math.PI / 180
  return [210 + radius * Math.sin(radians), 210 - radius * Math.cos(radians)].join(' ')
}

function arc(from: number, to: number): string {
  const large = angle(to) - angle(from) > 180 ? 1 : 0
  return 'M' + point(from, 193) + ' A193 193 0 ' + large + ' 1 ' + point(to, 193)
}

/** Use the trip peak so slowing down near a scale boundary never flips the dial back. */
export function dialRange(peak: number, imperial: boolean): number {
  let range = imperial ? 100 : 200
  if (!Number.isFinite(peak)) return range
  while (peak > range) range *= 2
  return range
}

/** Make the scale once. Only the pointer and swept arc move with each fix. */
export function mountGauge(svg: SVGSVGElement) {
  const progress = svg.querySelector<SVGPathElement>('#progress')!
  const pointer = svg.querySelector<SVGGElement>('#pointer')!
  const ticks = svg.querySelector('#ticks')!
  const labels = svg.querySelector('#labels')!
  const numbers: SVGTextElement[] = []
  svg.querySelector('#track')!.setAttribute('d', arc(0, 1))
  svg.querySelector('#upper')!.setAttribute('d', arc(.8, 1))
  progress.setAttribute('d', arc(0, 1))

  for (let i = 0; i <= 100; i++) {
    const major = i % 10 === 0
    const middle = i % 5 === 0
    const tick = document.createElementNS(ns, 'path')
    const radius = major ? 167 : middle ? 172 : 178
    tick.setAttribute('d', 'M' + point(i / 100, 186) + ' L' + point(i / 100, radius))
    tick.setAttribute('class', (major ? 'major' : middle ? 'middle' : 'minor') + (i >= 80 ? ' upper' : ''))
    ticks.append(tick)
    if (!major) continue

    const label = document.createElementNS(ns, 'text')
    label.setAttribute('transform', 'translate(' + point(i / 100, 142) + ') skewX(-8)')
    label.setAttribute('y', '6.5')
    labels.append(label)
    numbers.push(label)
  }

  let range = 0
  return (speed: number | null, peak: number, imperial: boolean) => {
    const value = speed ?? 0
    const next = dialRange(peak, imperial)
    if (next !== range) {
      range = next
      numbers.forEach((label, i) => {
        label.textContent = String(i * range / 10)
        label.setAttribute('font-size', range >= 1000 ? '10.5' : '13.5')
      })
    }
    const fraction = value / range
    progress.style.strokeDashoffset = String(1 - fraction)
    progress.style.visibility = value === 0 ? 'hidden' : 'visible'
    pointer.style.visibility = speed === null ? 'hidden' : 'visible'
    pointer.style.transform = 'rotate(' + angle(fraction) + 'deg)'
  }
}
