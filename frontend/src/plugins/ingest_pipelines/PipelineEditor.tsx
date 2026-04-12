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
  EuiTextArea,
  EuiCodeEditor,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
} from '@elastic/eui';
import { useMutation } from '@tanstack/react-query';
import { putPipeline, simulatePipeline, Pipeline } from './service';
import { useToasts } from '../../services/notifications';

interface Props {
  pipeline?: Pipeline;
  onClose: () => void;
  onSuccess: () => void;
}

export function PipelineEditor({ pipeline, onClose, onSuccess }: Props) {
  const toasts = useToasts();
  const [name, setName] = useState(pipeline?.name ?? '');
  const [description, setDescription] = useState(pipeline?.description ?? '');
  const [processorsJson, setProcessorsJson] = useState(
    JSON.stringify(pipeline?.processors ?? [], null, 2)
  );
  const [simulateDocs, setSimulateDocs] = useState(
    JSON.stringify([{ _index: 'test', _id: '1', _source: {} }], null, 2)
  );
  const [simulateResult, setSimulateResult] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const processors = JSON.parse(processorsJson);
      await putPipeline(name, { description, processors });
    },
    onSuccess,
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to save pipeline' });
    },
  });

  const handleSimulate = async () => {
    try {
      const processors = JSON.parse(processorsJson);
      const docs = JSON.parse(simulateDocs);
      const result = await simulatePipeline({ pipeline: { processors, description }, docs });
      setSimulateResult(JSON.stringify(result, null, 2));
    } catch (err) {
      toasts.addError(err as Error, { title: 'Simulation failed' });
    }
  };

  const isEdit = Boolean(pipeline);

  return (
    <EuiFlyout onClose={onClose} size="l">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2>{isEdit ? `Edit pipeline: ${pipeline!.name}` : 'Create pipeline'}</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          {!isEdit && (
            <EuiFormRow label="Name" fullWidth>
              <EuiFieldText
                fullWidth
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="my-pipeline"
              />
            </EuiFormRow>
          )}
          <EuiFormRow label="Description" fullWidth>
            <EuiFieldText
              fullWidth
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
            />
          </EuiFormRow>
          <EuiFormRow label="Processors (JSON)" fullWidth>
            <EuiTextArea
              fullWidth
              value={processorsJson}
              onChange={(e) => setProcessorsJson(e.target.value)}
              rows={10}
              style={{ fontFamily: 'monospace' }}
            />
          </EuiFormRow>
          <EuiSpacer />
          <EuiTitle size="xs">
            <h3>Simulate</h3>
          </EuiTitle>
          <EuiSpacer size="s" />
          <EuiFormRow label="Test documents (JSON array)" fullWidth>
            <EuiTextArea
              fullWidth
              value={simulateDocs}
              onChange={(e) => setSimulateDocs(e.target.value)}
              rows={5}
              style={{ fontFamily: 'monospace' }}
            />
          </EuiFormRow>
          <EuiButton onClick={handleSimulate} size="s">
            Simulate
          </EuiButton>
          {simulateResult && (
            <>
              <EuiSpacer size="s" />
              <EuiFormRow label="Result" fullWidth>
                <EuiTextArea
                  fullWidth
                  readOnly
                  value={simulateResult}
                  rows={8}
                  style={{ fontFamily: 'monospace' }}
                />
              </EuiFormRow>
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
              onClick={() => saveMutation.mutate()}
              isLoading={saveMutation.isPending}
              isDisabled={!name && !isEdit}
            >
              Save pipeline
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
