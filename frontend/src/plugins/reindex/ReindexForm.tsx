import React, { useState } from 'react';
import {
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiTextArea,
  EuiButton,
  EuiSpacer,
  EuiCallOut,
  EuiDescriptionList,
} from '@elastic/eui';
import { useMutation } from '@tanstack/react-query';
import { reindex, ReindexResponse } from './service';
import { useToasts } from '../../services/notifications';

export function ReindexForm() {
  const toasts = useToasts();
  const [sourceIndex, setSourceIndex] = useState('');
  const [destIndex, setDestIndex] = useState('');
  const [queryJson, setQueryJson] = useState('');
  const [result, setResult] = useState<ReindexResponse | null>(null);

  const reindexMutation = useMutation({
    mutationFn: async () => {
      let query: Record<string, any> | undefined;
      if (queryJson.trim()) {
        query = JSON.parse(queryJson);
      }
      return reindex({ source_index: sourceIndex, dest_index: destIndex, query });
    },
    onSuccess: (data) => {
      setResult(data);
      toasts.addSuccess(`Reindex complete: ${data.created} created, ${data.updated} updated`);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Reindex failed' }),
  });

  return (
    <EuiForm>
      <EuiFormRow label="Source index" fullWidth>
        <EuiFieldText
          fullWidth
          value={sourceIndex}
          onChange={(e) => setSourceIndex(e.target.value)}
          placeholder="source-index"
        />
      </EuiFormRow>
      <EuiFormRow label="Destination index" fullWidth>
        <EuiFieldText
          fullWidth
          value={destIndex}
          onChange={(e) => setDestIndex(e.target.value)}
          placeholder="dest-index"
        />
      </EuiFormRow>
      <EuiFormRow
        label="Query filter (optional JSON)"
        helpText="Leave empty to copy all documents"
        fullWidth
      >
        <EuiTextArea
          fullWidth
          value={queryJson}
          onChange={(e) => setQueryJson(e.target.value)}
          rows={4}
          style={{ fontFamily: 'monospace' }}
          placeholder='{"match_all": {}}'
        />
      </EuiFormRow>
      <EuiSpacer />
      <EuiButton
        fill
        onClick={() => reindexMutation.mutate()}
        isLoading={reindexMutation.isPending}
        isDisabled={!sourceIndex || !destIndex}
      >
        Reindex
      </EuiButton>

      {result && (
        <>
          <EuiSpacer />
          <EuiCallOut title="Reindex complete" color="success" iconType="check">
            <EuiDescriptionList
              type="inline"
              listItems={[
                { title: 'Total', description: result.total },
                { title: 'Created', description: result.created },
                { title: 'Updated', description: result.updated },
                { title: 'Deleted', description: result.deleted },
                { title: 'Batches', description: result.batches },
                ...(result.failures?.length ? [{ title: 'Failures', description: result.failures.length }] : []),
              ]}
            />
          </EuiCallOut>
        </>
      )}
    </EuiForm>
  );
}
