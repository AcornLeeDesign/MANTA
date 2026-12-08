import { useEffect, useState } from 'react'

const pacificDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZoneName: 'short',
})

function IdleDetails({ active }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    if (!active) return
    let timer
    const tick = () => {
      setNow(new Date())
      // Update on minute boundaries, without waking the frozen WebGL scene.
      timer = setTimeout(tick, 60_000 - Date.now() % 60_000)
    }
    timer = setTimeout(tick, 0)
    return () => clearTimeout(timer)
  }, [active])

  const parts = Object.fromEntries(pacificDate.formatToParts(now).map(({ type, value }) => [type, value]))

  return (
    <div className="idle-screen-details">
      <span>{parts.year}</span>
      <span>{parts.weekday}.</span>
      <span>{parts.month} {parts.day}</span>
      <time dateTime={now.toISOString()}>
        {parts.hour}:{parts.minute} {parts.timeZoneName}
      </time>
      <span>California</span>
    </div>
  )
}

export default function IdleScreen({ active }) {
  return (
    <section
      className={`idle-screen${active ? ' idle-screen-active' : ''}`}
      aria-label="Idle screen"
      aria-hidden={!active}
      data-no-roll
    >
      <div className="idle-screen-header">
        <p className="idle-screen-intro">
          Imagined by Aaron Lee, a product designer and digital artist. Born{' '}
          <span>from the urge to create something uselessly beautiful.</span>
        </p>
        <IdleDetails active={active} />
      </div>
      <div className="idle-screen-title" aria-label="Manta Ray">
        <span aria-hidden="true">MANTA</span>
        <span aria-hidden="true">RAY</span>
      </div>
    </section>
  )
}
