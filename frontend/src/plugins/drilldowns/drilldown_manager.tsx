import React, { useState, useEffect } from 'react';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiTitle,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFormRow,
  EuiFieldText,
  EuiSelect,
  EuiSwitch,
  EuiSpacer,
  EuiPanel,
  EuiText,
  EuiButtonIcon,
  EuiBadge,
  EuiEmptyPrompt,
} from '@elastic/eui';
import type {
  DrilldownConfig,
  DrilldownTrigger,
  DrilldownActionType,
  UrlActionConfig,
  DashboardActionConfig,
} from './types';
import { getDrilldowns, saveDrilldown, deleteDrilldown, generateDrilldownId } from './service';

interface DrilldownManagerProps {
  panelId: string;
  onClose: () => void;
}

const triggerOptions: Array<{ value: DrilldownTrigger; text: string }> = [
  { value: 'VALUE_CLICK', text: 'Value Click' },
  { value: 'SELECT_RANGE', text: 'Select Range' },
];

const actionTypeOptions: Array<{ value: DrilldownActionType; text: string }> = [
  { value: 'url', text: 'Go to URL' },
  { value: 'dashboard', text: 'Go to Dashboard' },
];

function newUrlAction(): UrlActionConfig {
  return { type: 'url', urlTemplate: '', openInNewTab: true };
}

function newDashboardAction(): DashboardActionConfig {
  return {
    type: 'dashboard',
    dashboardId: '',
    useCurrentFilters: true,
    useCurrentDateRange: true,
  };
}

export function DrilldownManager({ panelId, onClose }: DrilldownManagerProps) {
  const [drilldowns, setDrilldowns] = useState<DrilldownConfig[]>([]);
  const [editing, setEditing] = useState<DrilldownConfig | null>(null);

  useEffect(() => {
    setDrilldowns(getDrilldowns(panelId));
  }, [panelId]);

  const handleNew = () => {
    setEditing({
      id: generateDrilldownId(),
      name: '',
      trigger: 'VALUE_CLICK',
      action: newUrlAction(),
      panelId,
    });
  };

  const handleSave = () => {
    if (!editing) return;
    saveDrilldown(panelId, editing);
    setDrilldowns(getDrilldowns(panelId));
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    deleteDrilldown(panelId, id);
    setDrilldowns(getDrilldowns(panelId));
  };

  const handleActionTypeChange = (type: DrilldownActionType) => {
    if (!editing) return;
    setEditing({
      ...editing,
      action: type === 'url' ? newUrlAction() : newDashboardAction(),
    });
  };

  return (
    <EuiFlyout onClose={onClose} size="m" aria-labelledby="drilldown-manager-title">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="s">
          <h2 id="drilldown-manager-title">Drilldowns</h2>
        </EuiTitle>
      </EuiFlyoutHeader>

      <EuiFlyoutBody>
        {editing ? (
          <>
            <EuiFormRow label="Name" helpText="Give this drilldown a descriptive name.">
              <EuiFieldText
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="My Drilldown"
              />
            </EuiFormRow>

            <EuiFormRow label="Trigger" helpText="When should this drilldown fire?">
              <EuiSelect
                options={triggerOptions}
                value={editing.trigger}
                onChange={(e) =>
                  setEditing({ ...editing, trigger: e.target.value as DrilldownTrigger })
                }
              />
            </EuiFormRow>

            <EuiFormRow label="Action Type">
              <EuiSelect
                options={actionTypeOptions}
                value={editing.action.type}
                onChange={(e) => handleActionTypeChange(e.target.value as DrilldownActionType)}
              />
            </EuiFormRow>

            <EuiSpacer size="m" />

            {editing.action.type === 'url' && (
              <>
                <EuiFormRow
                  label="URL Template"
                  helpText="Use {{event.value}}, {{time.from}}, {{time.to}} as variables."
                >
                  <EuiFieldText
                    value={(editing.action as UrlActionConfig).urlTemplate}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        action: {
                          ...(editing.action as UrlActionConfig),
                          urlTemplate: e.target.value,
                        },
                      })
                    }
                    placeholder="https://example.com/search?q={{event.value}}"
                  />
                </EuiFormRow>
                <EuiFormRow>
                  <EuiSwitch
                    label="Open in new tab"
                    checked={(editing.action as UrlActionConfig).openInNewTab}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        action: {
                          ...(editing.action as UrlActionConfig),
                          openInNewTab: e.target.checked,
                        },
                      })
                    }
                  />
                </EuiFormRow>
              </>
            )}

            {editing.action.type === 'dashboard' && (
              <>
                <EuiFormRow label="Dashboard ID" helpText="The ID of the target dashboard.">
                  <EuiFieldText
                    value={(editing.action as DashboardActionConfig).dashboardId}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        action: {
                          ...(editing.action as DashboardActionConfig),
                          dashboardId: e.target.value,
                        },
                      })
                    }
                    placeholder="dashboard-id"
                  />
                </EuiFormRow>
                <EuiFormRow>
                  <EuiSwitch
                    label="Use current filters"
                    checked={(editing.action as DashboardActionConfig).useCurrentFilters}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        action: {
                          ...(editing.action as DashboardActionConfig),
                          useCurrentFilters: e.target.checked,
                        },
                      })
                    }
                  />
                </EuiFormRow>
                <EuiFormRow>
                  <EuiSwitch
                    label="Use current date range"
                    checked={(editing.action as DashboardActionConfig).useCurrentDateRange}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        action: {
                          ...(editing.action as DashboardActionConfig),
                          useCurrentDateRange: e.target.checked,
                        },
                      })
                    }
                  />
                </EuiFormRow>
              </>
            )}

            <EuiSpacer />
            <EuiFlexGroup>
              <EuiFlexItem>
                <EuiButton fill onClick={handleSave} disabled={!editing.name}>
                  Save Drilldown
                </EuiButton>
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiButtonEmpty onClick={() => setEditing(null)}>Cancel</EuiButtonEmpty>
              </EuiFlexItem>
            </EuiFlexGroup>
          </>
        ) : (
          <>
            <EuiButton iconType="plus" onClick={handleNew} fullWidth>
              Create Drilldown
            </EuiButton>
            <EuiSpacer size="m" />

            {drilldowns.length === 0 ? (
              <EuiEmptyPrompt
                iconType="visBarHorizontal"
                title={<h3>No drilldowns</h3>}
                body={<p>Create a drilldown to enable custom navigation from this panel.</p>}
              />
            ) : (
              drilldowns.map((d) => (
                <EuiPanel key={d.id} paddingSize="s" style={{ marginBottom: 8 }}>
                  <EuiFlexGroup alignItems="center" gutterSize="s">
                    <EuiFlexItem>
                      <EuiText size="s">
                        <strong>{d.name}</strong>
                      </EuiText>
                      <EuiFlexGroup gutterSize="xs" style={{ marginTop: 4 }}>
                        <EuiFlexItem grow={false}>
                          <EuiBadge color="hollow">{d.trigger}</EuiBadge>
                        </EuiFlexItem>
                        <EuiFlexItem grow={false}>
                          <EuiBadge color="primary">{d.action.type}</EuiBadge>
                        </EuiFlexItem>
                      </EuiFlexGroup>
                    </EuiFlexItem>
                    <EuiFlexItem grow={false}>
                      <EuiButtonIcon
                        iconType="pencil"
                        aria-label="Edit drilldown"
                        onClick={() => setEditing(d)}
                      />
                    </EuiFlexItem>
                    <EuiFlexItem grow={false}>
                      <EuiButtonIcon
                        iconType="trash"
                        color="danger"
                        aria-label="Delete drilldown"
                        onClick={() => handleDelete(d.id)}
                      />
                    </EuiFlexItem>
                  </EuiFlexGroup>
                </EuiPanel>
              ))
            )}
          </>
        )}
      </EuiFlyoutBody>

      <EuiFlyoutFooter>
        <EuiButtonEmpty onClick={onClose}>Close</EuiButtonEmpty>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
