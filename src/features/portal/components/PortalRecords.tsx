import type { Decision } from '../../../core/authz/interfaces/decision.interface';
import type { UdpRecord } from '../../../core/data/interfaces/udp-record.interface';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { IconName, maskEmiratesIdsIn, UiEmptyState, UiIcon, UiTag } from '../../../shared/ui';
import { DataTable } from '../../layout/components/DataTable';

interface Row { record: UdpRecord; decision: Decision }

/**
 * The records a customer may read, as a table like the assignment table of wireframe B-05. A field the person may not
 * read shows as hidden on screen and in the export alike (FR-DP-02, AS-FLD-03); an Emirates ID shows its last 4 digits (NFR-09).
 */
export function PortalRecords({ items, caption }: { items: Row[]; caption: string }) {
  const { t, local } = useI18n();
  const { sel } = useAccessStore();
  if (items.length === 0) return <UiEmptyState icon={IconName.Inbox} text={t('portal.empty')} />;

  const details = ({ record, decision }: Row) => {
    const masked = new Set(decision.masked.map((f) => f.name));
    const fields = sel.findResource(record.resource)?.fields ?? [];
    if (fields.length === 0) return '—';
    return (
      <ul className="portal-fields">
        {fields.map((f) => (
          <li key={f.name}>
            <span className="portal-fields__label">{local(f.label)}: </span>
            {masked.has(f.name) ? (
              <span className="masked"><UiIcon name={IconName.EyeOff} />{t('portal.hidden')}</span>
            ) : (
              <bdi dir="ltr">{maskEmiratesIdsIn(record.fields[f.name] ?? '—')}</bdi>
            )}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <DataTable<Row>
      caption={caption}
      rows={items}
      rowKey={(r) => r.record.id}
      columns={[
        { id: 'record', header: t('portal.col.record'), rowHeader: true, primary: true, cell: (r) => local(r.record.title), sortValue: (r) => local(r.record.title) },
        { id: 'id', header: t('portal.col.id'), cell: (r) => <UiTag>{r.record.id}</UiTag>, sortValue: (r) => r.record.id },
        { id: 'type', header: t('portal.type'), cell: (r) => { const res = sel.findResource(r.record.resource); return res ? local(res.name) : r.record.resource; } },
        { id: 'details', header: t('portal.col.details'), cell: details, unsortable: true },
      ]}
    />
  );
}
