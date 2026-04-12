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
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
} from '@elastic/eui';
import { useMutation } from '@tanstack/react-query';
import { createFollowerIndex } from './service';
import { useToasts } from '../../services/notifications';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateFollowerFlyout({ onClose, onSuccess }: Props) {
  const toasts = useToasts();
  const [name, setName] = useState('');
  const [remoteCluster, setRemoteCluster] = useState('');
  const [leaderIndex, setLeaderIndex] = useState('');

  const createMutation = useMutation({
    mutationFn: async () => {
      await createFollowerIndex({ name, remote_cluster: remoteCluster, leader_index: leaderIndex });
    },
    onSuccess,
    onError: (err: Error) => toasts.addError(err, { title: 'Failed to create follower index' }),
  });

  return (
    <EuiFlyout onClose={onClose} size="m">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m"><h2>Add follower index</h2></EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Follower index name" fullWidth>
            <EuiFieldText fullWidth value={name} onChange={(e) => setName(e.target.value)} placeholder="my-follower-index" />
          </EuiFormRow>
          <EuiFormRow label="Remote cluster" fullWidth>
            <EuiFieldText fullWidth value={remoteCluster} onChange={(e) => setRemoteCluster(e.target.value)} placeholder="remote-cluster-name" />
          </EuiFormRow>
          <EuiFormRow label="Leader index" fullWidth>
            <EuiFieldText fullWidth value={leaderIndex} onChange={(e) => setLeaderIndex(e.target.value)} placeholder="leader-index-name" />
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
              isDisabled={!name || !remoteCluster || !leaderIndex}
            >
              Create
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
