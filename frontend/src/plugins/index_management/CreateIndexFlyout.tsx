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
import { createIndex } from './service';
import { useToasts } from '../../services/notifications';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateIndexFlyout({ onClose, onSuccess }: Props) {
  const toasts = useToasts();
  const [name, setName] = useState('');
  const [shards, setShards] = useState<number>(1);
  const [replicas, setReplicas] = useState<number>(0);
  const [mappingsText, setMappingsText] = useState('{\n  "properties": {}\n}');
  const [mappingError, setMappingError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: createIndex,
    onSuccess,
    onError: (err: Error) => toasts.addError(err, { title: 'Failed to create index' }),
  });

  const handleSubmit = () => {
    setMappingError(null);
    let mappings;
    try {
      mappings = JSON.parse(mappingsText);
    } catch (e: any) {
      setMappingError(`Invalid JSON: ${e.message}`);
      return;
    }
    mutation.mutate({
      name,
      settings: { number_of_shards: shards, number_of_replicas: replicas },
      mappings,
    });
  };

  return (
    <EuiFlyout onClose={onClose} size="m">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2>Create index</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Name" helpText="Lowercase, no spaces, e.g., logs-2026">
            <EuiFieldText value={name} onChange={(e) => setName(e.target.value)} />
          </EuiFormRow>
          <EuiFormRow label="Primary shards">
            <EuiFieldNumber
              value={shards}
              onChange={(e) => setShards(Number(e.target.value) || 1)}
              min={1}
            />
          </EuiFormRow>
          <EuiFormRow label="Replicas">
            <EuiFieldNumber
              value={replicas}
              onChange={(e) => setReplicas(Number(e.target.value) || 0)}
              min={0}
            />
          </EuiFormRow>
          <EuiFormRow
            label="Mappings (JSON)"
            helpText='Example: {"properties":{"title":{"type":"text"}}}'
          >
            <EuiTextArea
              value={mappingsText}
              onChange={(e) => setMappingsText(e.target.value)}
              rows={10}
              style={{ fontFamily: 'monospace', fontSize: 12 }}
            />
          </EuiFormRow>
          {mappingError && (
            <>
              <EuiSpacer size="s" />
              <EuiCallOut color="danger" title="Mapping error" size="s">
                <p>{mappingError}</p>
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
              isDisabled={!name.trim()}
            >
              Create
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
