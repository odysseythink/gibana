// frontend/src/plugins/dashboard/DashboardPage.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import GridLayout from 'react-grid-layout/legacy';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import {
  EuiPageTemplate,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFieldText,
  EuiFieldSearch,
  EuiButton,
  EuiButtonEmpty,
  EuiSuperDatePicker,
  EuiSpacer,
  EuiEmptyPrompt,
} from '@elastic/eui';
import { getDashboard, saveDashboard } from './service';
import { Dashboard, Panel } from './types';
import { PanelContainer } from './PanelContainer';
import { AddPanelFlyout } from './AddPanelFlyout';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

interface Props {
  mode: 'view' | 'edit';
}

export default function DashboardPage({ mode }: Props) {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();

  const [dash, setDash] = useState<Dashboard>({
    title: '',
    panels: [],
    timeRange: { from: 'now-15m', to: 'now' },
  });
  const [addOpen, setAddOpen] = useState(false);
  const [gridWidth, setGridWidth] = useState(1200);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Dashboards', href: '/app/dashboards' },
      { text: isNew ? 'Create' : dash.title || '(loading)' },
    ]);
  }, [setBreadcrumbs, isNew, dash.title]);

  useEffect(() => {
    const updateWidth = () => {
      const el = document.querySelector('.dashboard-grid-wrapper');
      if (el) setGridWidth(el.clientWidth);
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const { data: existing } = useQuery({
    queryKey: ['dashboard', id],
    queryFn: () => getDashboard(id!),
    enabled: !isNew,
  });

  useEffect(() => {
    if (existing) setDash(existing);
  }, [existing]);

  const saveMutation = useMutation({
    mutationFn: saveDashboard,
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
      toasts.addSuccess('Dashboard saved');
      navigate(`/app/dashboards/view/${saved.id}`);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  const handleSave = () => {
    if (!dash.title.trim()) {
      toasts.addWarning('Title is required');
      return;
    }
    saveMutation.mutate(dash);
  };

  const handleAddPanel = (panel: Panel) => {
    // Place new panels at the bottom
    const maxY = dash.panels.reduce((m, p) => Math.max(m, p.layout.y + p.layout.h), 0);
    panel.layout.y = maxY;
    setDash(d => ({ ...d, panels: [...d.panels, panel] }));
    setAddOpen(false);
  };

  const handleRemovePanel = (panelId: string) => {
    setDash(d => ({ ...d, panels: d.panels.filter(p => p.id !== panelId) }));
  };

  const handleLayoutChange = (layouts: readonly any[]) => {
    setDash(d => ({
      ...d,
      panels: d.panels.map(p => {
        const l = layouts.find(x => x.i === p.id);
        if (!l) return p;
        return { ...p, layout: { x: l.x, y: l.y, w: l.w, h: l.h } };
      }),
    }));
  };

  const editMode = mode === 'edit';

  return (
    <EuiPageTemplate.Section paddingSize="s">
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween" gutterSize="s">
        <EuiFlexItem>
          {editMode ? (
            <EuiFieldText
              placeholder="Dashboard title"
              value={dash.title}
              onChange={e => setDash(d => ({ ...d, title: e.target.value }))}
              fullWidth
            />
          ) : (
            <h1 style={{ margin: 0, fontSize: 20 }}>{dash.title}</h1>
          )}
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiSuperDatePicker
            start={dash.timeRange?.from || 'now-15m'}
            end={dash.timeRange?.to || 'now'}
            onTimeChange={({ start, end }) => setDash(d => ({ ...d, timeRange: { from: start, to: end } }))}
            showUpdateButton={false}
            width="auto"
          />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s">
            {editMode && (
              <>
                <EuiFlexItem grow={false}>
                  <EuiButton iconType="plus" onClick={() => setAddOpen(true)}>Add panel</EuiButton>
                </EuiFlexItem>
                <EuiFlexItem grow={false}>
                  <EuiButtonEmpty onClick={() => navigate(`/app/dashboards/view/${id === 'new' ? '' : id}`)}>Cancel</EuiButtonEmpty>
                </EuiFlexItem>
                <EuiFlexItem grow={false}>
                  <EuiButton fill onClick={handleSave} isLoading={saveMutation.isPending}>Save</EuiButton>
                </EuiFlexItem>
              </>
            )}
            {!editMode && (
              <EuiFlexItem grow={false}>
                <EuiButton iconType="fullScreen" onClick={toggleFullscreen}>
                  {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                </EuiButton>
              </EuiFlexItem>
            )}
            {!editMode && !isNew && (
              <EuiFlexItem grow={false}>
                <EuiButton iconType="pencil" onClick={() => navigate(`/app/dashboards/edit/${id}`)}>Edit</EuiButton>
              </EuiFlexItem>
            )}
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="s" />
      <EuiFieldSearch
        placeholder="Dashboard query (applies to all panels)"
        value={dash.query || ''}
        onChange={e => setDash(d => ({ ...d, query: e.target.value }))}
        fullWidth
      />
      <EuiSpacer size="s" />
      <div className="dashboard-grid-wrapper">
        {dash.panels.length === 0 ? (
          <EuiEmptyPrompt
            iconType="dashboardApp"
            title={<h2>Empty dashboard</h2>}
            body={<p>{editMode ? 'Click "Add panel" to add your first visualization.' : 'This dashboard has no panels yet.'}</p>}
            actions={editMode ? <EuiButton fill onClick={() => setAddOpen(true)}>Add panel</EuiButton> : undefined}
          />
        ) : (
          <GridLayout
            className="layout"
            layout={dash.panels.map(p => ({ i: p.id, ...p.layout }))}
            cols={12}
            rowHeight={60}
            width={gridWidth}
            isDraggable={editMode}
            isResizable={editMode}
            draggableHandle=".panel-drag-handle"
            onLayoutChange={handleLayoutChange}
          >
            {dash.panels.map(panel => (
              <div key={panel.id}>
                <PanelContainer
                  panel={panel}
                  editMode={editMode}
                  timeRange={dash.timeRange}
                  query={dash.query}
                  onRemove={() => handleRemovePanel(panel.id)}
                />
              </div>
            ))}
          </GridLayout>
        )}
      </div>

      {addOpen && (
        <AddPanelFlyout onClose={() => setAddOpen(false)} onAdd={handleAddPanel} />
      )}
    </EuiPageTemplate.Section>
  );
}
