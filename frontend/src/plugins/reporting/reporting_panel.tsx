// frontend/src/plugins/reporting/reporting_panel.tsx
import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFlyout,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiFlyoutHeader,
  EuiFormRow,
  EuiRadioGroup,
  EuiTitle,
} from '@elastic/eui';
import { generateReport } from './service';
import { useToasts } from '../../services/notifications';

interface Props {
  title: string;
  objectId?: string;
  onClose: () => void;
}

export function ReportingPanel({ title, objectId, onClose }: Props) {
  const toasts = useToasts();
  const [reportType, setReportType] = useState('pdf');

  const mutation = useMutation({
    mutationFn: () => generateReport(title, reportType, objectId),
    onSuccess: () => {
      toasts.addSuccess('Report queued. Check Reporting > Jobs for status.');
      onClose();
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Failed to queue report' }),
  });

  const options = [
    { id: 'pdf', label: 'PDF' },
    { id: 'csv', label: 'CSV' },
  ];

  return (
    <EuiFlyout onClose={onClose} size="s" aria-labelledby="reportingPanelTitle">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="s"><h2 id="reportingPanelTitle">Share / Export</h2></EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiFormRow label="Export format">
          <EuiRadioGroup
            options={options}
            idSelected={reportType}
            onChange={(id) => setReportType(id)}
          />
        </EuiFormRow>
      </EuiFlyoutBody>
      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose}>Cancel</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={() => mutation.mutate()} isLoading={mutation.isPending}>
              Generate report
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
