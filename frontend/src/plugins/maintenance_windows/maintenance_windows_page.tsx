// frontend/src/plugins/maintenance_windows/maintenance_windows_page.tsx
import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiBasicTable,
  EuiButton,
  EuiButtonEmpty,
  EuiConfirmModal,
  EuiEmptyPrompt,
  EuiFieldNumber,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFlyout,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiFlyoutHeader,
  EuiForm,
  EuiFormRow,
  EuiLoadingSpinner,
  EuiPageTemplate,
  EuiSelect,
  EuiSpacer,
  EuiTitle,
  EuiBadge,
} from '@elastic/eui';
import {
  listMaintenanceWindows,
  createMaintenanceWindow,
  updateMaintenanceWindow,
  deleteMaintenanceWindow,
} from './service';
import type { MaintenanceWindow, ScheduleType } from './types';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

function WindowEditor({
  window: win,
  onClose,
  onSaved,
}: {
  window?: MaintenanceWindow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const isEdit = !!win;

  const [title, setTitle] = useState(win?.title ?? '');
  const [scheduleType, setScheduleType] = useState<ScheduleType>(win?.scheduleType ?? 'once');
  const [startDate, setStartDate] = useState(win?.startDate ?? '');
  const [endDate, setEndDate] = useState(win?.endDate ?? '');
  const [cronExpression, setCronExpression] = useState(win?.cronExpression ?? '0 0 * * *');
  const [durationMinutes, setDurationMinutes] = useState(win?.durationMinutes ?? 60);

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Partial<MaintenanceWindow> = {
        title,
        scheduleType,
        durationMinutes,
        enabled: true,
      };
      if (scheduleType === 'once') {
        payload.startDate = startDate;
        payload.endDate = endDate;
      } else {
        payload.cronExpression = cronExpression;
      }
      return isEdit
        ? updateMaintenanceWindow(win!.id, payload)
        : createMaintenanceWindow(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-windows'] });
      toasts.addSuccess(isEdit ? 'Window updated' : 'Window created');
      onSaved();
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  return (
    <EuiFlyout onClose={onClose} size="m" aria-labelledby="mwEditorTitle">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="s">
          <h2 id="mwEditorTitle">{isEdit ? 'Edit maintenance window' : 'Create maintenance window'}</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Title" fullWidth>
            <EuiFieldText value={title} onChange={(e) => setTitle(e.target.value)} fullWidth placeholder="Scheduled maintenance" />
          </EuiFormRow>
          <EuiFormRow label="Schedule type" fullWidth>
            <EuiSelect
              options={[
                { value: 'once', text: 'One-time' },
                { value: 'recurring', text: 'Recurring (cron)' },
              ]}
              value={scheduleType}
              onChange={(e) => setScheduleType(e.target.value as ScheduleType)}
              fullWidth
            />
          </EuiFormRow>
          {scheduleType === 'once' ? (
            <>
              <EuiFormRow label="Start date (ISO)" fullWidth>
                <EuiFieldText value={startDate} onChange={(e) => setStartDate(e.target.value)} fullWidth placeholder="2026-01-01T00:00:00Z" />
              </EuiFormRow>
              <EuiFormRow label="End date (ISO)" fullWidth>
                <EuiFieldText value={endDate} onChange={(e) => setEndDate(e.target.value)} fullWidth placeholder="2026-01-01T02:00:00Z" />
              </EuiFormRow>
            </>
          ) : (
            <EuiFormRow label="Cron expression" fullWidth helpText="Standard 5-part cron (minute hour day month weekday)">
              <EuiFieldText value={cronExpression} onChange={(e) => setCronExpression(e.target.value)} fullWidth />
            </EuiFormRow>
          )}
          <EuiFormRow label="Duration (minutes)" fullWidth>
            <EuiFieldNumber
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              min={1}
              fullWidth
            />
          </EuiFormRow>
        </EuiForm>
      </EuiFlyoutBody>
      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}><EuiButtonEmpty onClick={onClose}>Cancel</EuiButtonEmpty></EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={() => saveMutation.mutate()} isLoading={saveMutation.isPending}>
              {isEdit ? 'Save' : 'Create'}
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}

export default function MaintenanceWindowsPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [editWindow, setEditWindow] = useState<MaintenanceWindow | null | undefined>(undefined);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Maintenance Windows' },
    ]);
  }, [setBreadcrumbs]);

  const { data: windows = [], isLoading } = useQuery({
    queryKey: ['maintenance-windows'],
    queryFn: listMaintenanceWindows,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMaintenanceWindow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-windows'] });
      toasts.addSuccess('Window deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  const columns = [
    {
      field: 'title',
      name: 'Title',
      render: (title: string, item: MaintenanceWindow) => (
        <a onClick={() => setEditWindow(item)} style={{ cursor: 'pointer' }}>{title}</a>
      ),
    },
    {
      field: 'scheduleType',
      name: 'Type',
      render: (t: string) => <EuiBadge>{t}</EuiBadge>,
      width: '110px',
    },
    {
      field: 'durationMinutes',
      name: 'Duration',
      render: (d: number) => `${d} min`,
      width: '110px',
    },
    {
      field: 'enabled',
      name: 'Enabled',
      render: (e: boolean) => <EuiBadge color={e ? 'success' : 'default'}>{e ? 'yes' : 'no'}</EuiBadge>,
      width: '90px',
    },
    {
      name: 'Actions',
      actions: [
        {
          name: 'Edit',
          description: 'Edit window',
          icon: 'pencil',
          type: 'icon' as const,
          onClick: (item: MaintenanceWindow) => setEditWindow(item),
        },
        {
          name: 'Delete',
          description: 'Delete window',
          icon: 'trash',
          color: 'danger' as const,
          type: 'icon' as const,
          onClick: (item: MaintenanceWindow) => setDeleteId(item.id),
        },
      ],
    },
  ];

  if (isLoading) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>Maintenance Windows</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => setEditWindow(null)}>
            Create window
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {windows.length === 0 ? (
        <EuiEmptyPrompt
          iconType="calendar"
          title={<h2>No maintenance windows</h2>}
          body={<p>Schedule maintenance windows to suppress alert notifications during planned downtime.</p>}
          actions={<EuiButton fill onClick={() => setEditWindow(null)}>Create window</EuiButton>}
        />
      ) : (
        <EuiBasicTable items={windows} columns={columns as any} rowHeader="title" />
      )}

      {editWindow !== undefined && (
        <WindowEditor
          window={editWindow}
          onClose={() => setEditWindow(undefined)}
          onSaved={() => setEditWindow(undefined)}
        />
      )}

      {deleteId && (
        <EuiConfirmModal
          title="Delete maintenance window?"
          onCancel={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId!)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>This action cannot be undone.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}
