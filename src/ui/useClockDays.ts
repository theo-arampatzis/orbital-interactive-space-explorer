import { useEffect, useState } from 'react'
import { clock } from '../lib/clock'

/** The simulated time for a component, ten times a second, which is as fast as anyone reads. */
export function useClockDays(): number {
  const [days, setDays] = useState(clock.days)
  useEffect(() => {
    const timer = setInterval(() => setDays(clock.days), 100)
    return () => clearInterval(timer)
  }, [])
  return days
}
