// frontend/src/plugins/security_solution/timeline_editor.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiTextArea,
  EuiButton,
  EuiButtonEmpty,
  EuiLoadingSpinner,
  EuiText,
  EuiHorizontalRule,
  EuiBasicTable,
  EuiIcon,
} from '@elastic/eui';
import { getTimeline, createTimeline, updateTimeline, Timeline } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

interface EventRow {
  id: string;
  timestamp: string;
  event_action: string;
  host_name: string;
  user_name: string;
  message: string;
}

export default function TimelineEditor() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'create';
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<Partial<Timeline>>({ title: '', description: '', notes: '' });
  const [dateFrom, setDateFrom] = useState('now-24h');
  const [dateTo, setDateTo] = useState('now');
  const [filterField, setFilterField] = useState('');
  const [filterValue, setFilterValue] = useState('');

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Security' },
      { text: 'Timelines', href: '/app/security/timelines' },
      { text: isNew ? 'New Timeline' : 'Edit Timeline' },
    ]);
  }, [setBreadcrumbs, isNew]);

  const { isLoading } = useQuery({
    queryKey: ['siem-timeline', id],
    queryFn: () => getTimeline(id!),
    enabled: !isNew,
    onSuccess: (data: Timeline) => setForm(data),
  } as any);

  const saveMutation = useMutation({
    mutationFn: () =>
      isNew
        ? createTimeline({ ...form, date_range: { start: dateFrom, end: dateTo } } as any)
        : updateTimeline(id!, { ...form, date_range: { start: dateFrom, end: dateTo } } as any),
    onSuccess: (data: Timeline) => {
      queryClient.invalidateQueries({ queryKey: ['siem-timelines'] });
      toasts.addSuccess(isNew ? 'Timeline created' : 'Timeline saved');
      if (isNew) navigate(`/app/security/timelines/${data.id}`);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  // Mock events for display in timeline view mode
  const mockEvents: EventRow[] = isNew
    ? []
    : [
        {
          id: '1',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          event_action: 'process_started',
          host_name: 'workstation-01',
          user_name: 'jsmith',
          message: 'powershell.exe launched by explorer.exe',
        },
        {
          id: '2',
          timestamp: new Date(Date.now() - 3000000).toISOString(),
          event_action: 'network_connection',
          host_name: 'workstation-01',
          user_name: 'jsmith',
          message: 'Outbound connection to 185.243.96.107:443',
        },
        {
          id: '3',
          timestamp: new Date(Date.now() - 2400000).toISOString(),
          event_action: 'file_created',
          host_name: 'workstation-01',
          user_name: 'jsmith',
          message: 'C:\\Users\\jsmith\\AppData\\Local\\Temp\\payload.exe created',
        },
      ];

  const filteredEvents = mockEvents.filter((e) => {
    if (!filterField || !filterValue) return true;
    const val = (e as any)[filterField];
    return val && String(val).toLowerCase().includes(filterValue.toLowerCase());
  });

  const eventColumns = [
    { field: 'timestamp', name: 'Time', width: '180px', render: (t: string) => new Date(t).toLocaleString() },
    {
      field: 'event_action',
      name: 'Event',
      width: '160px',
      render: (a: string) => (
        <EuiFlexGroup gutterSize="xs" alignItems="center">
          <EuiFlexItem grow={false}><EuiIcon type="dot" /></EuiFlexItem>
          <EuiFlexItem>{a}</EuiFlexItem>
        </EuiFlexGroup>
      ),
    },
    { field: 'host_name', name: 'Host', width: '140px' },
    { field: 'user_name', name: 'User', width: '100px' },
    { field: 'message', name: 'Description' },
  ];

  if (!isNew && isLoading) {
    return (
      <EuiPageTemplate.Section>
        <EuiLoadingSpinner size="xl" />
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle>
            <h1>{form.title || 'Untitled Timeline'}</h1>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s">
            <EuiFlexItem>
              <EuiButton
                fill
                isLoading={saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
                disabled={!form.title}
              >
                Save
              </EuiButton>
            </EuiFlexItem>
            <EuiFlexItem>
              <EuiButtonEmpty onClick={() => navigate('/app/security/timelines')}>
                Close
              </EuiButtonEmpty>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      <EuiFlexGroup>
        {/* Timeline canvas */}
        <EuiFlexItem grow={3}>
          <EuiPanel hasBorder paddingSize="m">
            <EuiTitle size="xs"><h4>Event Timeline</h4></EuiTitle>
            <EuiSpacer size="s" />
            <EuiFlexGroup gutterSize="s">
              <EuiFlexItem>
                <EuiFieldText
                  placeholder="Filter field (e.g. host_name)"
                  value={filterField}
                  onChange={(e) => setFilterField(e.target.value)}
                  prepend="Field"
                  compressed
                />
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiFieldText
                  placeholder="Value"
                  value={filterValue}
                  onChange={(e) => setFilterValue(e.target.value)}
                  compressed
                />
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiFieldText
                  placeholder="From"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  prepend="From"
                  compressed
                />
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiFieldText
                  placeholder="To"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  prepend="To"
                  compressed
                />
              </EuiFlexItem>
            </EuiFlexGroup>
            <EuiSpacer size="m" />
            {filteredEvents.length === 0 ? (
              <EuiText size="s" color="subdued">
                <p>
                  {isNew
                    ? 'Save this timeline to start adding events.'
                    : 'No events match your current filter.'}
                </p>
              </EuiText>
            ) : (
              <EuiBasicTable items={filteredEvents} columns={eventColumns as any} />
            )}
          </EuiPanel>
        </EuiFlexItem>

        {/* Sidebar */}
        <EuiFlexItem grow={1}>
          <EuiPanel hasBorder paddingSize="m">
            <EuiForm>
              <EuiFormRow label="Timeline title">
                <EuiFieldText
                  value={form.title || ''}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                />
              </EuiFormRow>
              <EuiFormRow label="Description">
                <EuiTextArea
                  value={form.description || ''}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  rows={2}
                />
              </EuiFormRow>
            </EuiForm>
            <EuiHorizontalRule margin="m" />
            <EuiTitle size="xs"><h4>Notes</h4></EuiTitle>
            <EuiSpacer size="s" />
            <EuiTextArea
              value={form.notes || ''}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              rows={6}
              placeholder="Add investigation notes here..."
            />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}
