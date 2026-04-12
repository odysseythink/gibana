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
  EuiFieldNumber,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiText,
} from '@elastic/eui';
import { putJob } from './service';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export function RollupEditor({ onClose, onSuccess }: Props) {
  const [id, setId] = useState('');
  const [indexPattern, setIndexPattern] = useState('');
  const [rollupIndex, setRollupIndex] = useState('');
  const [cron, setCron] = useState('*/30 * * * * ?');
  const [pageSize, setPageSize] = useState(1000);
  const [dateField, setDateField] = useState('@timestamp');
  const [interval, setInterval] = useState('1h');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!id.trim()) {
      setError('Rollup job ID is required');
      return;
    }
    if (!indexPattern.trim()) {
      setError('Index pattern is required');
      return;
    }
    if (!rollupIndex.trim()) {
      setError('Rollup index is required');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await putJob(id, {
        index_pattern: indexPattern,
        rollup_index: rollupIndex,
        cron,
        page_size: pageSize,
        groups: {
          date_histogram: {
            field: dateField,
            interval,
          },
        },
        metrics: [],
      });
      onSuccess();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create rollup job');
    } finally {
      setSaving(false);
    }
  };

  return (
    <EuiFlyout onClose={onClose} size="m" aria-labelledby="rollup-editor-title">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2 id="rollup-editor-title">Create Rollup Job</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Job ID" isInvalid={!!error && !id.trim()}>
            <EuiFieldText
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="my-rollup-job"
            />
          </EuiFormRow>
          <EuiSpacer size="m" />
          <EuiFormRow label="Index pattern" isInvalid={!!error && !indexPattern.trim()}>
            <EuiFieldText
              value={indexPattern}
              onChange={(e) => setIndexPattern(e.target.value)}
              placeholder="logs-*"
            />
          </EuiFormRow>
          <EuiSpacer size="m" />
          <EuiFormRow label="Rollup index" isInvalid={!!error && !rollupIndex.trim()}>
            <EuiFieldText
              value={rollupIndex}
              onChange={(e) => setRollupIndex(e.target.value)}
              placeholder="logs-rollup"
            />
          </EuiFormRow>
          <EuiSpacer size="m" />
          <EuiFormRow label="Cron schedule">
            <EuiFieldText
              value={cron}
              onChange={(e) => setCron(e.target.value)}
              placeholder="*/30 * * * * ?"
            />
          </EuiFormRow>
          <EuiSpacer size="m" />
          <EuiFormRow label="Page size">
            <EuiFieldNumber
              value={pageSize}
              onChange={(e) => setPageSize(parseInt(e.target.value, 10) || 1000)}
              min={1}
            />
          </EuiFormRow>
          <EuiSpacer size="m" />
          <EuiTitle size="xs"><h4>Date Histogram</h4></EuiTitle>
          <EuiSpacer size="s" />
          <EuiFormRow label="Date field">
            <EuiFieldText
              value={dateField}
              onChange={(e) => setDateField(e.target.value)}
              placeholder="@timestamp"
            />
          </EuiFormRow>
          <EuiSpacer size="m" />
          <EuiFormRow label="Interval">
            <EuiFieldText
              value={interval}
              onChange={(e) => setInterval(e.target.value)}
              placeholder="1h"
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
              Create rollup job
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
