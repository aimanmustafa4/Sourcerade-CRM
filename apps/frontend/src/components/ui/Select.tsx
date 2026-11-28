import React from 'react'
import { cn } from '../../lib/utils'

export interface SelectOption {
  label: string
  value: string
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: SelectOption[]
  placeholder?: string
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, options, placeholder, id, ...props }, ref) => {
    const selectId = id || props.name

    return (
      <div className="w-full space-y-1.5 text-left">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider"
          >
            {label}
          </label>
        )}
        <select
          id={selectId}
          ref={ref}
          aria-invalid={!!error}
          className={cn(
            'w-full px-3 py-2 text-sm rounded-lg border bg-[var(--bg-surface)] text-[var(--text-main)] transition-colors focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:opacity-50',
            error
              ? 'border-red-500 focus:border-red-500 focus:ring-red-400/40'
              : 'border-[var(--border-strong)] focus:border-[#8B5CF6] focus:ring-[#8B5CF6]/25',
            className
          )}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
      </div>
    )
  }
)

Select.displayName = 'Select'
