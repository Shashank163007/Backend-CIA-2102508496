import { useRef } from 'react'
import { OTP_LENGTH } from '../../config/env.js'

export function OtpInput({ value = '', onChange, length = OTP_LENGTH, disabled = false }) {
  const inputsRef = useRef([])
  const digits = Array.from({ length }, (_, idx) => value[idx]?.trim() || '')

  function updateAt(index, char) {
    const next = [...digits]
    next[index] = char
    // Preserve empty slots so editing a middle digit doesn't shift the rest.
    onChange(next.map((digit) => digit || ' ').join('').trimEnd())
  }

  function handleChange(index, e) {
    if (e.target.value && !/\d/.test(e.target.value)) return
    const raw = e.target.value.replace(/\D/g, '')
    if (!raw) {
      updateAt(index, '')
      return
    }
    if (raw.length > 1) {
      const pasted = raw.slice(0, length)
      onChange(pasted)
      const focusIdx = Math.min(length - 1, pasted.length)
      inputsRef.current[focusIdx]?.focus()
      return
    }
    updateAt(index, raw)
    if (index < length - 1) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  function handleKeyDown(index, e) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      e.preventDefault()
      inputsRef.current[index - 1]?.focus()
      updateAt(index - 1, '')
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault()
      inputsRef.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      e.preventDefault()
      inputsRef.current[index + 1]?.focus()
    }
  }

  function handlePaste(e) {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!pasted) return
    onChange(pasted)
    inputsRef.current[Math.min(length - 1, pasted.length)]?.focus()
  }

  return (
    <div className="flex w-full items-center justify-between gap-1 sm:gap-sm" role="group" aria-label="One-time verification code">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={index === 0 ? length : 1}
          onFocus={(e) => e.target.select()}
          onClick={(e) => e.target.select()}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          aria-label={`Verification digit ${index + 1} of ${length}`}
          className="min-w-0 flex-1 max-w-11 h-12 px-0 text-center rounded-md border border-border bg-surface font-mono text-headline-md text-text-primary tabular-nums focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-50"
        />
      ))}
    </div>
  )
}
