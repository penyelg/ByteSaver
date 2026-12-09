import React, { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export default function ListingSpecDropdown({ name, value: controlledValue, defaultValue = '', options, placeholder, onChange, disabled = false, required = false }) {
  const [open, setOpen] = useState(false)
  const [internalValue, setInternalValue] = useState(defaultValue)
  const value = controlledValue ?? internalValue
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const optionRefs = useRef([])
  const selectedIndex = options.findIndex((option) => option.value === value)
  const [activeIndex, setActiveIndex] = useState(Math.max(selectedIndex, 0))

  useEffect(() => {
    if (!open) return undefined
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    optionRefs.current[activeIndex]?.focus()
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [open])

  const choose = (option) => {
    setInternalValue(option.value)
    onChange?.({ target: { name, value: option.value } })
    setOpen(false)
    triggerRef.current?.focus()
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setActiveIndex(Math.max(selectedIndex, 0))
        setOpen(true)
        return
      }
      const direction = event.key === 'ArrowDown' ? 1 : -1
      const nextIndex = (activeIndex + direction + options.length) % options.length
      setActiveIndex(nextIndex)
      optionRefs.current[nextIndex]?.focus()
    }
  }

  const selectedLabel = options.find((option) => option.value === value)?.label

  return (
    <div className={`listing-spec-dropdown${open ? ' is-open' : ''}`} ref={rootRef} onKeyDown={handleKeyDown}>
      <input
        className="listing-spec-dropdown-validation"
        type="text"
        tabIndex={-1}
        aria-hidden="true"
        value={value ?? ''}
        required={required}
        disabled={disabled}
        onChange={() => {}}
        onInvalid={(event) => {
          event.preventDefault()
          triggerRef.current?.focus()
          setOpen(true)
        }}
      />
      <input type="hidden" name={name} value={value ?? ''} disabled={disabled} />
      <button
        className={`listing-spec-dropdown-trigger${selectedLabel ? ' has-value' : ''}`}
        type="button"
        ref={triggerRef}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={placeholder}
        disabled={disabled}
        onClick={() => {
          if (!open) setActiveIndex(Math.max(selectedIndex, 0))
          setOpen((current) => !current)
        }}
      >
        <span>{selectedLabel || placeholder}</span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      {open && <div className="listing-spec-dropdown-panel" role="listbox" aria-label={placeholder}>
        <div className="listing-spec-dropdown-heading">CHOOSE AN OPTION</div>
        {options.map((option, index) => (
          <button
            key={option.value}
            type="button"
            role="option"
            aria-selected={option.value === value}
            ref={(element) => { optionRefs.current[index] = element }}
            className="listing-spec-dropdown-option"
            onMouseEnter={() => setActiveIndex(index)}
            onClick={() => choose(option)}
          >
            <span className="listing-spec-dropdown-option-label">{option.label}</span>
            <span className="listing-spec-dropdown-option-end">
              {Number.isFinite(Number(option.count)) && <span className="listing-spec-dropdown-count">{option.count}</span>}
              {option.value === value && <Check size={15} aria-hidden="true" />}
            </span>
          </button>
        ))}
      </div>}
    </div>
  )
}
