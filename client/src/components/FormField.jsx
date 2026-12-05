import { useState } from 'react';

export function FormField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  hint,
  required = false,
  autoComplete,
  maxLength,
  minLength,
  rows = 3,
  options,
}) {
  const [showPassword, setShowPassword] = useState(false);

  const hintId = hint ? `${id}-hint` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;
  const invalidClass = error ? 'is-invalid' : '';

  const sharedProps = {
    id,
    name: name || id,
    value,
    onChange,
    onBlur,
    required,
    'aria-invalid': error ? 'true' : 'false',
    'aria-describedby': describedBy,
    className: invalidClass,
  };

  return (
    <div className="field">
      <label htmlFor={id}>
        {label} {required && <span aria-hidden="true">*</span>}
      </label>

      {hint && (
        <span id={hintId} className="hint">
          {hint}
        </span>
      )}

      {type === 'textarea' ? (
        <textarea {...sharedProps} rows={rows} maxLength={maxLength} autoComplete={autoComplete} />
      ) : type === 'select' ? (
        <select {...sharedProps}>
          {options?.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : isPassword ? (
        <div className="input-wrap">
          <input
            {...sharedProps}
            type={inputType}
            autoComplete={autoComplete}
            minLength={minLength}
            maxLength={maxLength}
          />
          <button
            type="button"
            className="toggle-pw-btn"
            aria-pressed={showPassword}
            aria-label={showPassword ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            onClick={() => setShowPassword((prev) => !prev)}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
      ) : (
        <input
          {...sharedProps}
          type={inputType}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={maxLength}
          autoCorrect={type === 'email' ? 'off' : undefined}
          autoCapitalize={type === 'email' ? 'none' : undefined}
          spellCheck={type === 'email' ? false : undefined}
        />
      )}

      {error && (
        <div id={errorId} className="error-msg">
          <span aria-hidden="true">⚠ </span>
          {error}
        </div>
      )}
    </div>
  );
}
