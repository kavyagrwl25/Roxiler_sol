export function RatingBadge({ value, count }) {
  if (value === null || value === undefined) {
    return <span className="rating-muted">No ratings yet</span>;
  }

  return (
    <span className="rating-display">
      <span className="star-glyph" aria-hidden="true">★</span>
      <span>{Number(value).toFixed(1)}</span>
      {typeof count === 'number' && (
        <span className="rating-muted">({count})</span>
      )}
    </span>
  );
}

export function StarPicker({ name = 'rating', value, onChange }) {
  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
      <legend style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.35rem' }}>
        Choose a rating from 1 to 5
      </legend>
      <div className="star-picker">
        {[1, 2, 3, 4, 5].map((num) => {
          const id = `${name}-${num}`;
          return (
            <div key={num} className="star-option">
              <input
                type="radio"
                id={id}
                name={name}
                value={num}
                checked={Number(value) === num}
                onChange={() => onChange(num)}
              />
              <label htmlFor={id}>
                <span>{num}</span>
                <span className="star-glyph" aria-hidden="true">★</span>
              </label>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
