import { useToday } from '@/lib/use-today'
import { useState, useMemo, useRef, type ReactNode } from 'react'
import CalendarHeatmap from 'react-calendar-heatmap'
import { format } from 'date-fns'
import { Activity } from 'lucide-react'
import { useDailySummaryQuery } from '@/__generated__/graphql'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { GarminDayActivitiesPopover } from './GarminDayActivitiesPopover'

import 'react-calendar-heatmap/dist/styles.css'

const OLDEST_YEAR = 2006
/** Maximum number of daily summaries to request — matches the API's hard limit (le=365). */
const MAX_DAILY_SUMMARY_LIMIT = 365

interface HeatmapValue {
  date: string
  count: number
}

type HeatmapCallbackValue = { date: string; [key: string]: unknown } | undefined

function getColorClass(value: HeatmapCallbackValue): string {
  if (!value?.count) return 'color-empty'
  const count = value.count as number
  if (count === 1) return 'color-scale-1'
  if (count === 2) return 'color-scale-2'
  if (count === 3) return 'color-scale-3'
  return 'color-scale-4'
}

function getTitleForValue(value: HeatmapCallbackValue): string {
  if (!value?.date) return 'No activities'
  const count = (value.count as number) ?? 0
  if (count === 0) return `No activities on ${value.date}`
  return `${count} ${count === 1 ? 'activity' : 'activities'} on ${value.date}`
}

export function GarminActivityHeatmap() {
  const today = useToday()
  const currentYear = today.getFullYear()
  const yearOptions = Array.from(
    { length: currentYear - OLDEST_YEAR + 1 },
    (_, i) => currentYear - i,
  )
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [popoverOpen, setPopoverOpen] = useState(false)
  const [anchorPos, setAnchorPos] = useState<{ x: number; y: number } | null>(
    null,
  )
  const pendingAnchor = useRef<{ x: number; y: number } | null>(null)

  const startDate = new Date(selectedYear, 0, 1)
  const endDate = new Date(selectedYear, 11, 31)
  const dateFrom = format(startDate, 'yyyy-MM-dd')
  const dateTo =
    selectedYear === currentYear
      ? format(today, 'yyyy-MM-dd')
      : format(endDate, 'yyyy-MM-dd')

  const { data, loading, error } = useDailySummaryQuery({
    variables: {
      date_from: dateFrom,
      date_to: dateTo,
      limit: MAX_DAILY_SUMMARY_LIMIT,
    },
  })

  const heatmapValues = useMemo<HeatmapValue[]>(() => {
    const summaries = data?.dailySummary?.items ?? []
    const dateMap = new Map<string, number>()

    for (const entry of summaries) {
      if (!entry.activity_date || !entry.garmin_activities) continue
      const date = entry.activity_date
      dateMap.set(date, (dateMap.get(date) ?? 0) + entry.garmin_activities)
    }

    return Array.from(dateMap, ([date, count]) => ({ date, count }))
  }, [data])

  const totalActivities = heatmapValues.reduce((sum, v) => sum + v.count, 0)
  const activeDays = heatmapValues.filter((v) => v.count > 0).length

  let statusNode: ReactNode = null
  if (loading) {
    statusNode = (
      <div className="flex h-32 items-center justify-center">
        <p className="text-sm text-muted-foreground">
          Loading activity data...
        </p>
      </div>
    )
  } else if (error) {
    statusNode = (
      <div className="flex h-32 items-center justify-center">
        <p className="text-sm text-destructive">Failed to load activity data</p>
      </div>
    )
  }

  return (
    <Card data-testid="garmin-heatmap-card">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-4 w-4" />
          Garmin Activity
        </CardTitle>
        <div className="flex items-center gap-3">
          {!loading && (
            <p className="text-xs text-muted-foreground">
              {totalActivities} activities over {activeDays} days
            </p>
          )}
          <Select
            value={String(selectedYear)}
            onValueChange={(v) => setSelectedYear(Number(v))}
          >
            <SelectTrigger className="h-7 w-20 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {yearOptions.map((year) => (
                <SelectItem key={year} value={String(year)}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {statusNode ?? (
          <div
            className="garmin-heatmap"
            onClickCapture={(e) => {
              const target = e.target as Element
              if (target.tagName?.toLowerCase() === 'rect') {
                const rect = target.getBoundingClientRect()
                pendingAnchor.current = {
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2,
                }
              }
            }}
          >
            <CalendarHeatmap
              startDate={startDate}
              endDate={endDate}
              values={heatmapValues}
              classForValue={getColorClass}
              titleForValue={getTitleForValue}
              showWeekdayLabels
              gutterSize={2}
              onClick={(value: HeatmapCallbackValue) => {
                if (!value?.date || !value?.count) return
                setAnchorPos(pendingAnchor.current)
                setSelectedDate(value.date)
                setPopoverOpen(true)
              }}
            />
            <div className="mt-2 flex items-center justify-end gap-1 text-xs text-muted-foreground">
              <span>Less</span>
              <span className="heatmap-legend-box legend-empty" />
              <span className="heatmap-legend-box legend-1" />
              <span className="heatmap-legend-box legend-2" />
              <span className="heatmap-legend-box legend-3" />
              <span className="heatmap-legend-box legend-4" />
              <span>More</span>
            </div>
          </div>
        )}
      </CardContent>
      <GarminDayActivitiesPopover
        date={selectedDate}
        open={popoverOpen}
        onOpenChange={setPopoverOpen}
        anchorPos={anchorPos}
      />
    </Card>
  )
}
