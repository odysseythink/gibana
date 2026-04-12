import React, { useState } from 'react';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiTitle,
  EuiFilePicker,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
  EuiCallOut,
  EuiText,
} from '@elastic/eui';
import { importNdjson } from './service';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export function ImportFlyout({ onClose, onSuccess }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleImport = async () => {
    if (!file) return;
    setImporting(true);
    setError(null);
    try {
      const r = await importNdjson(file);
      setResult(r);
      if (r.success) {
        setTimeout(onSuccess, 1500);
      }
    } catch (err: any) {
      setError(err.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  return (
    <EuiFlyout onClose={onClose} size="m">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m"><h2>Import saved objects</h2></EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiText size="s">
          <p>Upload an <code>.ndjson</code> file exported from another Kibana-Go instance (or real Kibana).</p>
        </EuiText>
        <EuiSpacer />
        <EuiFilePicker
          initialPromptText="Select or drag and drop a .ndjson file"
          onChange={(files) => setFile(files && files.length > 0 ? files[0] : null)}
          display="large"
          accept=".ndjson,application/x-ndjson"
        />
        {error && (
          <>
            <EuiSpacer />
            <EuiCallOut title="Import failed" color="danger" iconType="alert">
              <p>{error}</p>
            </EuiCallOut>
          </>
        )}
        {result && (
          <>
            <EuiSpacer />
            <EuiCallOut
              title={result.success ? 'Import successful' : 'Import completed with errors'}
              color={result.success ? 'success' : 'warning'}
            >
              <p>{result.successCount} object(s) imported successfully.</p>
              {result.errors && result.errors.length > 0 && (
                <>
                  <p>{result.errors.length} error(s):</p>
                  <ul>
                    {result.errors.slice(0, 5).map((e: any, i: number) => (
                      <li key={i}>{e.type}/{e.id}: {e.error?.message || 'Unknown error'}</li>
                    ))}
                  </ul>
                </>
              )}
            </EuiCallOut>
          </>
        )}
      </EuiFlyoutBody>
      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose}>Close</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={handleImport} isLoading={importing} isDisabled={!file}>
              Import
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
