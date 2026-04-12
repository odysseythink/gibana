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
import { createSnapshot, Repository } from './service';
import { useToasts } from '../../services/notifications';

interface Props {
  repositories: Repository[];
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateSnapshotFlyout({ repositories, onClose, onSuccess }: Props) {
  const toasts = useToasts();
  const [snapshotName, setSnapshotName] = useState(`snapshot-${Date.now()}`);
  const [repository, setRepository] = useState(repositories[0]?.name ?? '');

  const createMutation = useMutation({
    mutationFn: async () => {
      await createSnapshot({ repository, snapshot: snapshotName });
    },
    onSuccess,
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Failed to create snapshot' });
    },
  });

  const repoOptions = repositories.map((r) => ({ value: r.name, text: r.name }));

  return (
    <EuiFlyout onClose={onClose} size="m">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2>Take snapshot</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Repository" fullWidth>
            <EuiSelect
              fullWidth
              options={repoOptions}
              value={repository}
              onChange={(e) => setRepository(e.target.value)}
            />
          </EuiFormRow>
          <EuiFormRow label="Snapshot name" fullWidth>
            <EuiFieldText
              fullWidth
              value={snapshotName}
              onChange={(e) => setSnapshotName(e.target.value)}
            />
          </EuiFormRow>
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
              onClick={() => createMutation.mutate()}
              isLoading={createMutation.isPending}
              isDisabled={!snapshotName || !repository}
            >
              Take snapshot
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
