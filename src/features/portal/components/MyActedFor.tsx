import { AUDIT_MODE_LABEL } from '../constants/audit-mode-label.constants';
import { AuditMode } from '../../../core/data/enums/audit-mode.enum';
import type { AuditEvent } from '../../../core/data/interfaces/audit-event.interface';
import type { Person } from '../../../core/data/interfaces/person.interface';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { IconName, UiEmptyState, UiSection, UiTable } from '../../../shared/ui';
import { actedForActionLabel } from '../utils/acted-for-action-label.util';

/** FR-AST-03: the customer sees in their own portal what was done on their behalf, by whom and when. */
export function MyActedFor({ person }: { person: Person }) {
  const { t, local, formatDateTime } = useI18n();
  const { audit, sel } = useAccessStore();
  const rows = audit.filter((e) => e.actedFor === person.id && e.actorId !== person.id);
  const title = t('myData.onBehalf.title');
  const actor = (e: AuditEvent): string => { const p = sel.findPerson(e.actorId); return p ? local(p.name) : e.actorId; };
  return (
    <UiSection title={title} icon={IconName.Users} lead={t('myData.onBehalf.lead')}>
      {rows.length === 0 ? (
        <UiEmptyState icon={IconName.Users} text={t('myData.onBehalf.none')} />
      ) : (
        <UiTable<AuditEvent>
          caption={title}
          rows={rows}
          rowKey={(e) => e.id}
          columns={[
            { id: 'at', header: t('audit.at'), rowHeader: true, cell: (e) => formatDateTime(e.at) },
            { id: 'who', header: t('myData.onBehalf.who'), primary: true, cell: actor },
            { id: 'how', header: t('audit.mode'), cell: (e) => t(AUDIT_MODE_LABEL[e.mode ?? AuditMode.Assisted]) },
            { id: 'what', header: t('myData.onBehalf.what'), cell: (e) => t(actedForActionLabel(e.subject)) },
            { id: 'ref', header: t('audit.detail'), cell: (e) => e.detail },
          ]}
        />
      )}
    </UiSection>
  );
}
