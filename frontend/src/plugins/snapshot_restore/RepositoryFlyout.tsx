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
  EuiSelect,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
} from '@elastic/eui';
import { useMutation } from '@tanstack/react-query';
import { putRepository } from './service';
import { useToasts } from '../../services/notifications';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

const REPO_TYPES = [
  { value: 'fs', text: 'Shared file system' },
  { value: 's3', text: 'AWS S3' },
  { value: 'gcs', text: 'Google Cloud Storage' },
  { value: 'azure', text: 'Azure' },
  { value: 'hdfs', text: 'HDFS' },
];

export function RepositoryFlyout({ onClose, onSuccess }: Props) {
  const toasts = useToasts();
  const [name, setName] = useState('');
  const [type, setType] = useState('fs');
  const [location, setLocation] = useState('');

  const saveMutation = useMutation({
    mutationFn: async () => {
      await putRepository(name, { type, settings: { location } });
    },
    onSuccess,
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to register repository' });
    },
  });

  return (
    <EuiFlyout onClose={onClose} size="m">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2>Register repository</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Name" fullWidth>
            <EuiFieldText fullWidth value={name} onChange={(e) => setName(e.target.value)} placeholder="my-repository" />
          </EuiFormRow>
          <EuiFormRow label="Type" fullWidth>
            <EuiSelect
              fullWidth
              options={REPO_TYPES}
              value={type}
              onChange={(e) => setType(e.target.value)}
            />
          </EuiFormRow>
          <EuiFormRow label="Location" fullWidth>
            <EuiFieldText fullWidth value={location} onChange={(e) => setLocation(e.target.value)} placeholder="/mnt/backups" />
          </EuiFormRow>
        </EuiForm>
      </EuiFlyoutBody>
      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose}>Cancel</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={() => saveMutation.mutate()} isLoading={saveMutation.isPending} isDisabled={!name}>
              Register
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
