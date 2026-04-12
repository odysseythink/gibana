import React, { useState } from 'react';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiTitle,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiFieldNumber,
  EuiTextArea,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiCallOut,
} from '@elastic/eui';
import { useMutation } from '@tanstack/react-query';
import { putTemplate, Template } from './service';
import { useToasts } from '../../services/notifications';

interface Props {
  initial: Template | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function TemplateEditor({ initial, onClose, onSuccess }: Props) {
  const toasts = useToasts();
  const [name, setName] = useState(initial?.name || '');
  const [patterns, setPatterns] = useState((initial?.index_patterns || []).join(', '));
  const [order, setOrder] = useState<number>(initial?.order || 0);
  const [settingsText, setSettingsText] = useState(
    JSON.stringify(initial?.settings || { number_of_shards: 1 }, null, 2)
  );
  const [mappingsText, setMappingsText] = useState(
    JSON.stringify(initial?.mappings || { properties: {} }, null, 2)
  );
  const [err, setErr] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: putTemplate,
    onSuccess,
    onError: (e: Error) => toasts.addError(e, { title: 'Save failed' }),
  });

  const handleSubmit = () => {
    setErr(null);
    let settings, mappings;
    try {
      settings = JSON.parse(settingsText);
    } catch (e: any) {
      setErr('Settings: ' + e.message);
      return;
    }
    try {
      mappings = JSON.parse(mappingsText);
    } catch (e: any) {
      setErr('Mappings: ' + e.message);
      return;
    }

    mutation.mutate({
      name,
      index_patterns: patterns
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean),
      order,
      settings,
      mappings,
    });
  };

  return (
    <EuiFlyout onClose={onClose} size="m">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2>{initial ? 'Edit template' : 'Create template'}</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Name">
            <EuiFieldText
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!!initial}
            />
          </EuiFormRow>
          <EuiFormRow label="Index patterns (comma separated)">
            <EuiFieldText
              value={patterns}
              onChange={(e) => setPatterns(e.target.value)}
              placeholder="logs-*, metrics-*"
            />
          </EuiFormRow>
          <EuiFormRow label="Order">
            <EuiFieldNumber
              value={order}
              onChange={(e) => setOrder(Number(e.target.value) || 0)}
            />
          </EuiFormRow>
          <EuiFormRow label="Settings (JSON)">
            <EuiTextArea
              value={settingsText}
              onChange={(e) => setSettingsText(e.target.value)}
              rows={6}
              style={{ fontFamily: 'monospace', fontSize: 12 }}
            />
          </EuiFormRow>
          <EuiFormRow label="Mappings (JSON)">
            <EuiTextArea
              value={mappingsText}
              onChange={(e) => setMappingsText(e.target.value)}
              rows={10}
              style={{ fontFamily: 'monospace', fontSize: 12 }}
            />
          </EuiFormRow>
          {err && (
            <>
              <EuiSpacer size="s" />
              <EuiCallOut color="danger" title="Invalid JSON" size="s">
                <p>{err}</p>
              </EuiCallOut>
            </>
          )}
        </EuiForm>
      </EuiFlyoutBody>
      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose}>Cancel</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton
              fill
              onClick={handleSubmit}
              isLoading={mutation.isPending}
              isDisabled={!name.trim() || !patterns.trim()}
            >
              Save
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
