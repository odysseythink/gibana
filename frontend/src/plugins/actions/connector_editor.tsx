// frontend/src/plugins/actions/connector_editor.tsx
import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiButton,
  EuiButtonEmpty,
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
  EuiSelect,
  EuiSpacer,
  EuiTitle,
} from '@elastic/eui';
import {
  listActionTypes,
  createConnector,
  updateConnector,
} from './service';
import type { Connector } from './types';
import { useToasts } from '../../services/notifications';

interface ConnectorEditorProps {
  connector?: Connector | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ConnectorEditor({ connector, onClose, onSaved }: ConnectorEditorProps) {
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const isEdit = !!connector;

  const [name, setName] = useState(connector?.name ?? '');
  const [actionTypeId, setActionTypeId] = useState(connector?.actionTypeId ?? '');
  const [webhookUrl, setWebhookUrl] = useState(
    (connector?.config?.['webhookUrl'] as string) ?? ''
  );
  const [message, setMessage] = useState('');

  const { data: actionTypes = [], isLoading: typesLoading } = useQuery({
    queryKey: ['action-types'],
    queryFn: listActionTypes,
  });

  useEffect(() => {
    if (!isEdit && actionTypes.length > 0 && !actionTypeId) {
      setActionTypeId(actionTypes[0].id);
    }
  }, [actionTypes, isEdit, actionTypeId]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const config: Record<string, unknown> = {};
      const secrets: Record<string, unknown> = {};

      if (actionTypeId === '.slack' || actionTypeId === '.webhook') {
        config['url'] = webhookUrl;
        secrets['webhookUrl'] = webhookUrl;
      }

      const payload = { name, actionTypeId, config, secrets };
      return isEdit
        ? updateConnector(connector!.id, payload)
        : createConnector(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connectors'] });
      toasts.addSuccess(isEdit ? 'Connector updated' : 'Connector created');
      onSaved();
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  if (typesLoading) {
    return (
      <EuiFlyout onClose={onClose} size="s">
        <EuiFlyoutBody><EuiLoadingSpinner /></EuiFlyoutBody>
      </EuiFlyout>
    );
  }

  const typeOptions = actionTypes.map((t) => ({ value: t.id, text: t.name || t.id }));
  const showWebhookUrl =
    actionTypeId === '.slack' ||
    actionTypeId === '.webhook' ||
    actionTypeId === '.pagerduty';

  return (
    <EuiFlyout onClose={onClose} size="m" aria-labelledby="connectorEditorTitle">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="s">
          <h2 id="connectorEditorTitle">{isEdit ? 'Edit connector' : 'Create connector'}</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Connector name" fullWidth>
            <EuiFieldText
              value={name}
              onChange={(e) => setName(e.target.value)}
              fullWidth
              placeholder="My connector"
            />
          </EuiFormRow>
          {!isEdit && (
            <EuiFormRow label="Connector type" fullWidth>
              <EuiSelect
                options={typeOptions}
                value={actionTypeId}
                onChange={(e) => setActionTypeId(e.target.value)}
                fullWidth
              />
            </EuiFormRow>
          )}
          {showWebhookUrl && (
            <EuiFormRow label="Webhook URL" fullWidth>
              <EuiFieldText
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                fullWidth
                placeholder="https://hooks.example.com/..."
              />
            </EuiFormRow>
          )}
          {message && <p style={{ color: 'red' }}>{message}</p>}
        </EuiForm>
        <EuiSpacer />
      </EuiFlyoutBody>
      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose}>Cancel</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton
              fill
              onClick={() => {
                if (!name.trim()) { setMessage('Name is required'); return; }
                setMessage('');
                saveMutation.mutate();
              }}
              isLoading={saveMutation.isPending}
            >
              {isEdit ? 'Save' : 'Create'}
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
