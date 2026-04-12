import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
  EuiText,
  EuiButton,
  EuiFlexGroup,
  EuiFlexItem,
  EuiIcon,
  EuiProgress,
  EuiCallOut,
  EuiFieldText,
  EuiFormRow,
  EuiBasicTable,
  EuiCodeBlock,
  EuiStat,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';
import { http } from '../../services/http';

type ParsedRow = Record<string, string | number | null>;

function parseCSV(content: string): { headers: string[]; rows: ParsedRow[] } {
  const lines = content.trim().split('\n');
  if (lines.length < 2) return { headers: [], rows: [] };
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const rows: ParsedRow[] = lines.slice(1, 6).map((line) => {
    const values = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
    const row: ParsedRow = {};
    headers.forEach((h, i) => {
      const v = values[i] ?? '';
      row[h] = isNaN(Number(v)) || v === '' ? v : Number(v);
    });
    return row;
  });
  return { headers, rows };
}

function parseNDJSON(content: string): { headers: string[]; rows: ParsedRow[] } {
  const lines = content.trim().split('\n').slice(0, 5);
  const rows: ParsedRow[] = [];
  const headerSet = new Set<string>();
  for (const line of lines) {
    try {
      const obj = JSON.parse(line);
      Object.keys(obj).forEach((k) => headerSet.add(k));
      rows.push(obj);
    } catch { /* skip */ }
  }
  return { headers: Array.from(headerSet), rows };
}

export default function FileUploadPage() {
  const { setBreadcrumbs } = useChrome();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [preview, setPreview] = useState<{ headers: string[]; rows: ParsedRow[] } | null>(null);
  const [indexName, setIndexName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setBreadcrumbs([{ text: 'File Upload' }]);
  }, [setBreadcrumbs]);

  const processFile = useCallback((f: File) => {
    setFile(f);
    setUploadSuccess(false);
    setUploadError('');
    setPreview(null);

    // Auto-suggest index name from filename
    const basename = f.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    setIndexName(basename);

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = (e.target?.result as string) ?? '';
      setFileContent(content);
      const ext = f.name.split('.').pop()?.toLowerCase();
      if (ext === 'csv') {
        setPreview(parseCSV(content));
      } else if (ext === 'ndjson' || ext === 'jsonl') {
        setPreview(parseNDJSON(content));
      } else if (ext === 'json') {
        try {
          const parsed = JSON.parse(content);
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          const headers = Array.from(new Set(arr.flatMap((o: ParsedRow) => Object.keys(o))));
          setPreview({ headers, rows: arr.slice(0, 5) });
        } catch {
          setPreview({ headers: [], rows: [] });
        }
      }
    };
    reader.readAsText(f);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const f = e.dataTransfer.files[0];
      if (f) processFile(f);
    },
    [processFile]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
  };

  const handleUpload = async () => {
    if (!file || !indexName.trim()) return;
    setUploading(true);
    setUploadError('');
    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      let docs: ParsedRow[] = [];

      if (ext === 'csv') {
        const { headers, rows: _rows } = parseCSV(fileContent);
        // Parse all rows
        const lines = fileContent.trim().split('\n').slice(1);
        docs = lines.map((line) => {
          const values = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
          const row: ParsedRow = {};
          headers.forEach((h, i) => {
            const v = values[i] ?? '';
            row[h] = isNaN(Number(v)) || v === '' ? v : Number(v);
          });
          return row;
        });
      } else if (ext === 'ndjson' || ext === 'jsonl') {
        docs = fileContent.trim().split('\n').map((line) => {
          try { return JSON.parse(line); } catch { return null; }
        }).filter((d): d is ParsedRow => d !== null);
      } else if (ext === 'json') {
        try {
          const parsed = JSON.parse(fileContent);
          docs = Array.isArray(parsed) ? parsed : [parsed];
        } catch { throw new Error('Invalid JSON file'); }
      }

      // Bulk index
      let bulkBody = '';
      for (const doc of docs) {
        bulkBody += JSON.stringify({ index: { _index: indexName } }) + '\n';
        bulkBody += JSON.stringify(doc) + '\n';
      }

      await http.fetch('/api/console/proxy?path=_bulk&method=POST', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-ndjson' },
        body: bulkBody,
      });
      setUploadSuccess(true);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const previewColumns = preview?.headers.map((h) => ({
    field: h,
    name: h,
    truncateText: true,
    width: '150px',
  })) ?? [];

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>File Upload</h1></EuiTitle>
      <EuiSpacer size="s" />
      <EuiText color="subdued" size="s">
        <p>Upload CSV, JSON, or NDJSON files to create a new Elasticsearch index.</p>
      </EuiText>
      <EuiSpacer />

      {/* Drop zone */}
      <EuiPanel
        style={{
          border: `2px dashed ${isDragging ? '#0079a5' : '#d3dae6'}`,
          background: isDragging ? '#f0f8ff' : 'transparent',
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'all 0.2s',
        }}
        onDragOver={(e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <EuiIcon type="importAction" size="xxl" color="subdued" />
        <EuiSpacer size="m" />
        <EuiTitle size="s"><h2>Drag and drop your file here</h2></EuiTitle>
        <EuiSpacer size="s" />
        <EuiText color="subdued" size="s">
          <p>Supports CSV, JSON, and NDJSON formats</p>
        </EuiText>
        <EuiSpacer size="m" />
        <EuiButton>Select a file</EuiButton>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.json,.ndjson,.jsonl"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
      </EuiPanel>

      {file && (
        <>
          <EuiSpacer />
          <EuiPanel>
            <EuiFlexGroup>
              <EuiFlexItem>
                <EuiStat title={file.name} description="File name" titleSize="s" />
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiStat
                  title={`${(file.size / 1024).toFixed(1)} KB`}
                  description="File size"
                  titleSize="s"
                />
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiStat
                  title={file.name.split('.').pop()?.toUpperCase() ?? '?'}
                  description="Format"
                  titleSize="s"
                />
              </EuiFlexItem>
            </EuiFlexGroup>
          </EuiPanel>

          {preview && preview.headers.length > 0 && (
            <>
              <EuiSpacer />
              <EuiTitle size="s"><h3>Preview (first 5 rows)</h3></EuiTitle>
              <EuiSpacer size="s" />
              <EuiBasicTable items={preview.rows} columns={previewColumns as any} />
            </>
          )}

          <EuiSpacer />
          <EuiFormRow label="Index name" helpText="Name for the Elasticsearch index to create">
            <EuiFieldText
              value={indexName}
              onChange={(e) => setIndexName(e.target.value)}
              placeholder="my-data-index"
            />
          </EuiFormRow>
          <EuiSpacer size="m" />

          {uploadSuccess && (
            <>
              <EuiCallOut title="Upload successful" color="success" iconType="check">
                <p>Data indexed to <strong>{indexName}</strong>.</p>
              </EuiCallOut>
              <EuiSpacer size="m" />
            </>
          )}
          {uploadError && (
            <>
              <EuiCallOut title="Upload failed" color="danger" iconType="alert">
                <p>{uploadError}</p>
              </EuiCallOut>
              <EuiSpacer size="m" />
            </>
          )}

          <EuiFlexGroup>
            <EuiFlexItem grow={false}>
              <EuiButton
                fill
                isLoading={uploading}
                isDisabled={!indexName.trim()}
                onClick={handleUpload}
              >
                Upload and import
              </EuiButton>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButton
                onClick={() => {
                  setFile(null);
                  setFileContent('');
                  setPreview(null);
                  setUploadSuccess(false);
                  setUploadError('');
                }}
              >
                Clear
              </EuiButton>
            </EuiFlexItem>
          </EuiFlexGroup>
        </>
      )}
    </EuiPageTemplate.Section>
  );
}
