import clsx from 'clsx';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon.jsx';

const compare = (a, b) =>
  typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b));

/**
 * Sortable table with a sticky header and row hover.
 * `columns` is [{ key, header, sortable, align, render(row) }]; `rows` are plain objects with an `id`.
 */
export function Table({ caption, columns, rows, maxHeight = 360 }) {
  const { t } = useTranslation();
  const [sort, setSort] = useState(null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const direction = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => direction * compare(a[sort.key], b[sort.key]));
  }, [rows, sort]);

  const toggle = (key) =>
    setSort((current) =>
      current?.key === key
        ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' },
    );

  return (
    <div className="overflow-auto rounded-card border border-line bg-surface" style={{ maxHeight }}>
      <table className="w-full border-collapse text-body-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 z-10 bg-surface shadow-[0_1px_0_rgb(var(--color-line))]">
          <tr>
            {columns.map((column) => {
              const active = sort?.key === column.key;
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={
                    active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined
                  }
                  className={clsx(
                    'px-4 py-3 font-semibold text-ink',
                    column.align === 'end' ? 'text-end' : 'text-start',
                  )}
                >
                  {column.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggle(column.key)}
                      aria-label={t('table.sortBy', { column: column.header })}
                      className="inline-flex min-h-touch items-center gap-1 rounded-ctl"
                    >
                      {column.header}
                      <Icon
                        icon={
                          active ? (sort.direction === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown
                        }
                        size={16}
                      />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr
              key={row.id}
              className="border-t border-line transition-colors duration-instant hover:bg-ink/5"
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={clsx(
                    'px-4 py-3 text-ink',
                    column.align === 'end' ? 'text-end' : 'text-start',
                  )}
                >
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
