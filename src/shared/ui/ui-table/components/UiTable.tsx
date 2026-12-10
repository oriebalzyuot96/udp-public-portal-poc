import { downloadCsv } from '../../utils/csv.util';
import { nodeText } from '../../utils/node-text.util';
import { useState, type CSSProperties } from 'react';
import { UiEmptyState } from '../../ui-empty-state/components/UiEmptyState';
import { IconName } from '../../ui-icon/enums/icon-name.enum';
import { UiSortIcon } from '../../ui-sort-icon/components/UiSortIcon';
import { UiSortDirection } from '../../ui-sort-icon/enums/ui-sort-direction.enum';
import { useNarrowScreen } from '../../hooks/use-narrow-screen.hook';
import { useTableFit } from '../hooks/use-table-fit.hook';
import { useTableQuery } from '../hooks/use-table-query.hook';
import { UiTableView } from '../enums/ui-table-view.enum';
import { UiTableToolbar } from './UiTableToolbar';
import '../styles/ui-table.scss';
import type { UiTableProps } from '../interfaces/ui-table-props.interface';

/** Rows below this index rise in one after another; the rest appear with them (a long list must not crawl). */
const STAGGER_ROWS = 12;

/**
 * Rows as a table, or as cards (always on a phone, where the columns do not fit), one per row: the first
 * column is the card's title and the others are label / value pairs. With labels it also offers search,
 * advanced filters, sorting and a column picker. The caption is for screen readers.
 */
export function UiTable<T>({ caption, columns, rows, rowKey, view = UiTableView.Table, onViewChange, viewLabels, exportName, exportGuard }: UiTableProps<T>) {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const toggleColumn = (id: string): void =>
    setHidden((h) => {
      const next = new Set(h);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const q = useTableQuery(rows, columns);
  const optional = columns.some((c, i) => i > 0 && c.primary !== true);
  const visible = columns.filter((c, i) => i === 0 || c.primary === true || !hidden.has(c.id));
  const [title, ...rest] = visible;
  // Nothing scrolls sideways: rows are cards on a phone, and anywhere else the columns do not fit their box.
  const narrow = useNarrowScreen();
  const fit = useTableFit(visible.map((c) => c.id).join('|'));
  const forced = narrow || fit.tooWide;
  const cards = (forced || view === UiTableView.Cards) && title !== undefined;
  const direction = (id: string): UiSortDirection => (q.sort?.id !== id ? UiSortDirection.None : q.sort.desc ? UiSortDirection.Descending : UiSortDirection.Ascending);
  const rise = (i: number): CSSProperties => ({ '--i': Math.min(i, STAGGER_ROWS) }) as CSSProperties;

  return (
    <div className="ui-table-wrap" ref={fit.wrap}>
      {viewLabels && (
        <UiTableToolbar<T>
          labels={viewLabels}
          columns={columns}
          hidden={hidden}
          onToggleColumn={toggleColumn}
          showColumnPicker={optional}
          search={q.search}
          onSearch={q.setSearch}
          columnText={q.columnText}
          onColumnText={q.setText}
          choices={q.choices}
          onChoice={q.setChoice}
          dates={q.dates}
          onDate={q.setDate}
          filters={q.filters}
          advancedCount={q.advancedCount}
          filtered={q.filtered}
          onClear={q.clear}
          view={view}
          onViewChange={forced ? undefined : onViewChange}
          shown={q.result.length}
          total={rows.length}
          onExport={exportName ? () => (exportGuard?.(q.result.length) ?? true) && downloadCsv(exportName, visible.map((c) => c.header), q.result.map((row) => visible.map((c) => nodeText(c.cell(row)).trim()))) : undefined}
        />
      )}

      {cards && viewLabels && (
        <div className="ui-sortbar" role="group" aria-label={viewLabels.sortBy}>
          <span className="ui-sortbar__label">{viewLabels.sortBy}</span>
          {visible.filter((c) => c.unsortable !== true).map((c) => (
            <button key={c.id} type="button" className="ui-sortbar__chip" aria-pressed={q.sort?.id === c.id} onClick={() => q.pick(c.id)}>
              {c.header}
              <UiSortIcon direction={direction(c.id)} />
              {q.sort?.id === c.id && <span className="u-visually-hidden">{q.sort.desc ? viewLabels.descending : viewLabels.ascending}</span>}
            </button>
          ))}
        </div>
      )}

      {/* The content is keyed by the view, so switching table and cards plays the entrance again. */}
      <div key={cards ? UiTableView.Cards : UiTableView.Table} className="ui-table-wrap__content">
        {q.result.length === 0 && viewLabels ? (
          <UiEmptyState icon={IconName.Search} text={viewLabels.noResults} />
        ) : cards ? (
          <ul className="ui-cards" aria-label={caption}>
            {q.result.map((row, i) => (
              <li key={rowKey(row)} className="ui-cards__card" style={rise(i)}>
                <h3 className="ui-cards__title">{title.cell(row)}</h3>
                <dl className="ui-cards__list">
                  {rest.map((c) => (
                    <div key={c.id} className="ui-cards__item">
                      <dt>{c.header}</dt>
                      <dd>{c.cell(row)}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        ) : (
          <div className="ui-table" ref={fit.region} role="region" aria-label={caption} tabIndex={0}>
            <table className="ui-table__table">
              <caption className="u-visually-hidden">{caption}</caption>
              <thead>
                <tr>
                  {visible.map((c) => (
                    <th key={c.id} scope="col" aria-sort={q.sort?.id === c.id ? direction(c.id) : undefined}>
                      {c.unsortable !== true && viewLabels ? (
                        <button type="button" className="ui-table__sort" onClick={() => q.pick(c.id)}>
                          {c.header}
                          <UiSortIcon direction={direction(c.id)} />
                        </button>
                      ) : c.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {q.result.map((row, i) => (
                  <tr key={rowKey(row)} style={rise(i)}>
                    {visible.map((c) => (c.rowHeader ? <th key={c.id} scope="row">{c.cell(row)}</th> : <td key={c.id}>{c.cell(row)}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
