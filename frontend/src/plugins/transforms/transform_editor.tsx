import React, { useState } from 'react';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiTitle,
  EuiButton,
  EuiButtonEmpty,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiText,
} from '@elastic/eui';
import { putTransform } from './service';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export function TransformEditor({ onClose, onSuccess }: Props) {
  const [id, setId] = useState('');
  const [sourceIndex, setSourceIndex] = useState('');
  const [destIndex, setDestIndex] = useState('');
  const [groupByField, setGroupByField] = useState('@timestamp');
  const [frequency, setFrequency] = useState('1m');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!id.trim()) {
      setError('Transform ID is required');
      return;
    }
    if (!sourceIndex.trim()) {
      setError('Source index is required');
      return;
    }
    if (!destIndex.trim()) {
      setError('Destination index is required');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await putTransform(id, {
        source: { index: [sourceIndex] },
        dest: { index: destIndex },
        frequency,
        pivot: {
          group_by: {
            [groupByField]: {
              date_histogram: {
                field: groupByField,
                calendar_interval: '1d',
              },
            },
          },
          aggregations: {
            doc_count: { value_count: { field: '_index' } },
          },
        },
      });
      onSuccess();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create transform');
    } finally {
      setSaving(false);
    }
  };

  return (
    <EuiFlyout onClose={onClose} size="m" aria-labelledby="transform-editor-title">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2 id="transform-editor-title">Create Transform</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Transform ID" isInvalid={!!error && !id.trim()}>
            <EuiFieldText
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="my-transform"
            />
          </EuiFormRow>
          <EuiSpacer size="m" />
          <EuiFormRow label="Source index pattern" isInvalid={!!error && !sourceIndex.trim()}>
            <EuiFieldText
              value={sourceIndex}
              onChange={(e) => setSourceIndex(e.target.value)}
              placeholder="logs-*"
            />
          </EuiFormRow>
          <EuiSpacer size="m" />
          <EuiFormRow label="Destination index" isInvalid={!!error && !destIndex.trim()}>
            <EuiFieldText
              value={destIndex}
              onChange={(e) => setDestIndex(e.target.value)}
              placeholder="logs-summary"
            />
          </EuiFormRow>
          <EuiSpacer size="m" />
          <EuiFormRow label="Group by field">
            <EuiFieldText
              value={groupByField}
              onChange={(e) => setGroupByField(e.target.value)}
              placeholder="@timestamp"
            />
          </EuiFormRow>
          <EuiSpacer size="m" />
          <EuiFormRow label="Frequency">
            <EuiFieldText
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              placeholder="1m"
            />
          </EuiFormRow>
          {error && (
            <>
              <EuiSpacer />
              <EuiText color="danger">{error}</EuiText>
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
            <EuiButton fill onClick={handleSave} isLoading={saving}>
              Create transform
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
