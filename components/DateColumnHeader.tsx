'use client'

import { ArrowDown, ArrowUp, Filter, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { WyraSelect } from '@/components/CompanyNameSelect'
import { MONTH_OPTIONS } from '@/lib/dashboardAnalytics'
import { cn } from '@/lib/utils'

export type DateSort = 'newest' | 'oldest'

const PANEL_WIDTH = 240

/** Table heading for a date column: click to sort, filter icon for month and year. */
export function DateColumnHeader({
  label,
  sort,
  onSortChange,
  month,
  year,
  years,
  onFilterChange,
}: {
  label: string
  sort: DateSort
  onSortChange: (sort: DateSort) => void
  /** '01'–'12', or empty for all months. */
  month: string
  year: string
  years: string[]
  onFilterChange: (month: string, year: string) => void
}) {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const open = position !== null
  const filtered = Boolean(month || year)

  const place = () => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (!rect) return
    setPosition({
      top: rect.bottom + 8,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - PANEL_WIDTH - 8)),
    })
  }

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      // The month and year menus open outside the panel.
      if (target.closest('.wyra-dropdown-panel')) return
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return
      setPosition(null)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPosition(null)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])

  const showThisMonth = () => {
    const now = new Date()
    onFilterChange(String(now.getMonth() + 1).padStart(2, '0'), String(now.getFullYear()))
    setPosition(null)
  }

  const SortIcon = sort === 'newest' ? ArrowDown : ArrowUp

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => onSortChange(sort === 'newest' ? 'oldest' : 'newest')}
        title={sort === 'newest' ? 'Newest first. Click for oldest first' : 'Oldest first. Click for newest first'}
        className="inline-flex items-center gap-1 uppercase tracking-wider transition hover:text-theme-fg"
      >
        {label}
        <SortIcon size={13} className="text-aqua" aria-hidden />
      </button>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? setPosition(null) : place())}
        title="Filter by month"
        aria-label={`Filter ${label} by month`}
        aria-expanded={open}
        className={cn(
          'rounded p-1 transition',
          filtered ? 'bg-aqua/15 text-aqua' : 'text-theme-muted hover:text-theme-fg',
        )}
      >
        <Filter size={13} />
      </button>

      {position
        ? createPortal(
            <div
              ref={panelRef}
              role="dialog"
              aria-label={`Filter ${label}`}
              className="fixed z-[150] space-y-3 rounded-xl border border-theme bg-theme-modal p-3 text-sm shadow-lg"
              style={{ ...position, width: PANEL_WIDTH }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-theme-muted">{label}</span>
                {filtered ? (
                  <button
                    type="button"
                    onClick={() => {
                      onFilterChange('', '')
                      setPosition(null)
                    }}
                    className="flex items-center gap-1 text-xs text-aqua hover:underline"
                  >
                    <X size={11} /> Clear
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                onClick={showThisMonth}
                className="w-full rounded-xl border border-aqua/40 px-3 py-2 font-semibold text-theme-fg transition hover:bg-aqua/10"
              >
                This month
              </button>
              <div>
                <p className="mb-1 text-xs font-medium text-theme-muted">Month</p>
                <WyraSelect
                  value={month}
                  onChange={(value) => onFilterChange(value, year)}
                  placeholder="All months"
                  options={MONTH_OPTIONS}
                />
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-theme-muted">Year</p>
                <WyraSelect
                  value={year}
                  onChange={(value) => onFilterChange(month, value)}
                  placeholder="All years"
                  options={(year && !years.includes(year) ? [year, ...years] : years).map((y) => ({
                    value: y,
                    label: y,
                  }))}
                />
              </div>
            </div>,
            document.body,
          )
        : null}
    </span>
  )
}
