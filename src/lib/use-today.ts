import { useEffect, useState } from 'react'
import { addDays, startOfDay } from 'date-fns'

/** Keep the local calendar date stable between renders, including on DST days. */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date())

  useEffect(() => {
    const midnight = startOfDay(addDays(today, 1))
    const timer = setTimeout(
      () => setToday(new Date()),
      midnight.getTime() - Date.now(),
    )
    return () => clearTimeout(timer)
  }, [today])

  return today
}
