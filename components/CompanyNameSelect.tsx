'use client'

import { Check, ChevronDown, Plus, Search } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cleanCompanyName, companyNameKey, dedupeCompanyNames } from '@/lib/companyNames'

type BaseProps = {
  companyNames: string[]
  placeholder?: string
  /** Show a search field that can also add a company that is not in the list. */
  allowCustom?: boolean
}

type SingleSelectProps = BaseProps & {
  multiple?: false
  value: string
  onChange: (value: string) => void
}

type MultiSelectProps = BaseProps & {
  multiple: true
  value: string[]
  onChange: (value: string[]) => void
}

const MENU_GAP = 8
const MENU_MAX_HEIGHT = 320
const MENU_MIN_HEIGHT = 220

type MenuPosition = {
  left: number
  width: number
  maxHeight: number
  top?: number
  bottom?: number
}

export type CompanyNameSelectProps = SingleSelectProps | MultiSelectProps

export function CompanyNameSelect(props: CompanyNameSelectProps) {
  const {
    companyNames,
    placeholder = 'Select company',
    multiple = false,
    allowCustom = false,
    value,
    onChange,
  } = props

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const selected = useMemo(() => {
    if (multiple) return value as string[]
    const single = (value as string).trim()
    return single ? [single] : []
  }, [multiple, value])

  const options = useMemo(
    () => dedupeCompanyNames([...companyNames, ...selected]),
    [companyNames, selected],
  )

  // Saved values may use a different spelling than the merged option, so compare by key.
  const selectedKeys = useMemo(() => new Set(selected.map(companyNameKey)), [selected])

  // Commas separate multiple companies in stored values, so a single name can't contain one.
  const typedName = cleanCompanyName(query.replace(/,/g, ' '))
  const typedKey = companyNameKey(typedName)
  const visibleOptions = typedKey
    ? options.filter((name) => companyNameKey(name).includes(typedKey))
    : options
  const exactMatch = options.find((name) => companyNameKey(name) === typedKey)
  const canAddTyped = Boolean(typedName) && !exactMatch

  // The menu is portaled so the modal's scroll area can't clip it; keep it attached to the trigger.
  const updateMenuPosition = useCallback(() => {
    const rect = rootRef.current?.getBoundingClientRect()
    if (!rect) return

    const below = window.innerHeight - rect.bottom - MENU_GAP * 2
    const above = rect.top - MENU_GAP * 2
    const openUp = below < MENU_MIN_HEIGHT && above > below
    setMenuPosition({
      left: rect.left,
      width: rect.width,
      maxHeight: Math.min(MENU_MAX_HEIGHT, openUp ? above : below),
      ...(openUp
        ? { bottom: window.innerHeight - rect.top + MENU_GAP }
        : { top: rect.bottom + MENU_GAP }),
    })
  }, [])

  useEffect(() => {
    if (!open) {
      setMenuPosition(null)
      setQuery('')
      return
    }

    updateMenuPosition()
    window.addEventListener('resize', updateMenuPosition)
    window.addEventListener('scroll', updateMenuPosition, true)
    return () => {
      window.removeEventListener('resize', updateMenuPosition)
      window.removeEventListener('scroll', updateMenuPosition, true)
    }
  }, [open, updateMenuPosition])

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const toggleOption = (name: string) => {
    if (multiple) {
      const current = value as string[]
      const key = companyNameKey(name)
      const next = selectedKeys.has(key)
        ? current.filter((item) => companyNameKey(item) !== key)
        : [...current, name]
      ;(onChange as (next: string[]) => void)(next)
      return
    }

    ;(onChange as (next: string) => void)(name)
    setOpen(false)
  }

  const selectTyped = () => {
    if (!typedName) return
    const name = exactMatch ?? typedName
    if (!selectedKeys.has(companyNameKey(name))) toggleOption(name)
    setQuery('')
  }

  const clearSelection = () => {
    if (multiple) {
      ;(onChange as (next: string[]) => void)([])
      return
    }
    ;(onChange as (next: string) => void)('')
    setOpen(false)
  }

  const triggerLabel = useMemo(() => {
    if (selected.length === 0) return placeholder
    if (!multiple) return selected[0]
    return selected.join(', ')
  }, [multiple, placeholder, selected])

  if (options.length === 0 && !allowCustom) {
    const textValue = multiple ? selected.join(', ') : (value as string)
    return (
      <input
        className="wyra-input"
        value={textValue}
        onChange={(e) => {
          if (multiple) {
            const next = e.target.value
              .split(',')
              .map((item) => item.trim())
              .filter(Boolean)
            ;(onChange as (next: string[]) => void)(next)
            return
          }
          ;(onChange as (next: string) => void)(e.target.value)
        }}
        placeholder="Company name"
      />
    )
  }

  const menu =
    open && menuPosition ? (
      <div
        ref={menuRef}
        className="fixed z-[200] flex flex-col wyra-dropdown-panel shadow-lg"
        style={menuPosition}
      >
        {allowCustom ? (
          <div className="flex shrink-0 items-center gap-2 border-b border-theme px-3">
            <Search size={16} className="shrink-0 text-theme-muted" />
            <input
              type="text"
              autoFocus
              className="min-w-0 flex-1 bg-transparent py-3 text-sm text-theme-fg outline-none placeholder:text-theme-muted"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return
                e.preventDefault()
                // With partial matches on screen, make the user pick rather than guess.
                if (exactMatch || visibleOptions.length === 0) selectTyped()
              }}
              placeholder="Search or add company"
              aria-label="Search or add company"
              aria-controls={listId}
            />
          </div>
        ) : null}

        {canAddTyped && allowCustom ? (
          <button
            type="button"
            className="flex w-full shrink-0 items-center gap-2 border-b border-theme px-3 py-2.5 text-left text-sm font-medium text-aqua hover:bg-theme-hover"
            onClick={selectTyped}
          >
            <Plus size={16} className="shrink-0" />
            <span className="truncate">Add &quot;{typedName}&quot;</span>
          </button>
        ) : null}

        <div
          id={listId}
          role="listbox"
          aria-multiselectable={multiple}
          className="wyra-dropdown-menu min-h-0 flex-1"
        >
          {!multiple && !typedKey ? (
            <button
              type="button"
              role="option"
              aria-selected={selected.length === 0}
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-theme-muted hover:bg-theme-hover"
              onClick={clearSelection}
            >
              <span className="w-4" />
              {placeholder}
            </button>
          ) : null}

          {visibleOptions.map((name) => {
            const isSelected = selectedKeys.has(companyNameKey(name))
            return (
              <button
                key={name}
                type="button"
                role="option"
                aria-selected={isSelected}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-theme-fg hover:bg-theme-hover"
                onClick={() => toggleOption(name)}
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                  {isSelected ? <Check size={14} className="text-aqua" /> : null}
                </span>
                <span className="truncate">{name}</span>
              </button>
            )
          })}

          {visibleOptions.length === 0 ? (
            <p className="px-3 py-2.5 text-sm text-theme-muted">
              {typedName ? 'No matching companies' : 'No companies yet. Type a name to add one.'}
            </p>
          ) : null}
        </div>
      </div>
    ) : null

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="wyra-input flex items-center justify-between gap-2 text-left"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={selected.length === 0 ? 'text-theme-muted opacity-70' : 'truncate'}>
          {triggerLabel}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-theme-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {menu ? createPortal(menu, document.body) : null}
    </div>
  )
}

export type WyraSelectOption = {
  value: string
  label: string
}

interface WyraSelectProps {
  value: string
  onChange: (value: string) => void
  options: WyraSelectOption[]
  placeholder?: string
  className?: string
  id?: string
  allowEmpty?: boolean
}

export function WyraSelect({
  value,
  onChange,
  options,
  placeholder = 'Select...',
  className = '',
  id,
  allowEmpty = true,
}: WyraSelectProps) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [menuStyle, setMenuStyle] = useState<{
    top: number
    left: number
    width: number
  } | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const selectedLabel = options.find((option) => option.value === value)?.label

  useEffect(() => {
    setMounted(true)
  }, [])

  const updateMenuPosition = useCallback(() => {
    const trigger = rootRef.current
    if (!trigger) return

    const rect = trigger.getBoundingClientRect()
    setMenuStyle({
      top: rect.bottom + 8,
      left: rect.left,
      width: rect.width,
    })
  }, [])

  useEffect(() => {
    if (!open) {
      setMenuStyle(null)
      return
    }

    updateMenuPosition()

    const handleReposition = () => updateMenuPosition()
    window.addEventListener('resize', handleReposition)
    window.addEventListener('scroll', handleReposition, true)

    return () => {
      window.removeEventListener('resize', handleReposition)
      window.removeEventListener('scroll', handleReposition, true)
    }
  }, [open, updateMenuPosition])

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const menu = open && menuStyle ? (
    <div
      ref={menuRef}
      id={listId}
      role="listbox"
      className="fixed z-[200] wyra-dropdown-panel shadow-lg"
      style={{
        top: menuStyle.top,
        left: menuStyle.left,
        width: menuStyle.width,
      }}
    >
      <div className="wyra-dropdown-menu">
        {allowEmpty ? (
          <button
            type="button"
            role="option"
            aria-selected={!value}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-theme-muted hover:bg-theme-hover"
            onClick={() => {
              onChange('')
              setOpen(false)
            }}
          >
            <span className="w-4" />
            {placeholder}
          </button>
        ) : null}

        {options.map((option) => {
          const isSelected = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-theme-fg hover:bg-theme-hover"
              onClick={() => {
                onChange(option.value)
                setOpen(false)
              }}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                {isSelected ? <Check size={14} className="text-aqua" /> : null}
              </span>
              <span className="truncate">{option.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  ) : null

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        className="wyra-input flex w-full items-center justify-between gap-2 text-left"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={selectedLabel ? 'truncate' : 'truncate text-theme-muted opacity-70'}>
          {selectedLabel ?? placeholder}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-theme-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {mounted && menu ? createPortal(menu, document.body) : null}
    </div>
  )
}
