import { useEffect, useState } from 'react';

function SortArrow({ direction }) {
  return (
    <svg
      className="sort-icon"
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="currentColor"
    >
      {direction === 'asc' ? (
        <path d="M8 3l5 6H3l5-6z" />
      ) : direction === 'desc' ? (
        <path d="M8 13L3 7h10l-5 6z" />
      ) : (
        <>
          <path d="M8 2l3.5 4h-7L8 2z" />
          <path d="M8 14l-3.5-4h7L8 14z" />
        </>
      )}
    </svg>
  );
}

export function SortableTable({
  id,
  caption,
  columns,
  rows,
  sortBy,
  sortDir,
  onSort,
  emptyMessage = 'No matching records found.',
  rowKey = (row) => row.id,
}) {
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    const activeCol = columns.find((c) => c.key === sortBy);
    if (!activeCol) return;
    const directionWord = sortDir === 'desc' ? 'descending' : 'ascending';
    setAnnouncement(`Sorted by ${activeCol.label}, ${directionWord}, ${rows.length} rows`);
  }, [sortBy, sortDir, rows.length, columns]);

  function handleSortClick(col) {
    const nextDir = sortBy === col.key && sortDir === 'asc' ? 'desc' : 'asc';
    onSort(col.key, nextDir);
  }

  const captionId = `${id}-caption`;

  return (
    <>
      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="table-wrapper"
      >
        <table className="data-table">
          <caption id={captionId}>{caption}</caption>
          <thead>
            <tr>
              {columns.map((col) => {
                const isActive = sortBy === col.key;
                const ariaSort = isActive
                  ? sortDir === 'desc'
                    ? 'descending'
                    : 'ascending'
                  : undefined;

                return (
                  <th key={col.key} scope="col" aria-sort={ariaSort}>
                    {col.sortable ? (
                      <button
                        type="button"
                        className="sort-btn"
                        aria-description="Sortable"
                        onClick={() => handleSortClick(col)}
                      >
                        <span>{col.label}</span>
                        <SortArrow direction={isActive ? sortDir : null} />
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="empty-state">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={rowKey(row)}>
                  {columns.map((col) => (
                    <td key={col.key} className={col.cellClassName}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div role="status" className="visually-hidden">
        {announcement}
      </div>
    </>
  );
}
