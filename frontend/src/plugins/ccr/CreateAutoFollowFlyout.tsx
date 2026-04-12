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
import { putAutoFollowPattern } from './service';
import { useToasts } from '../../services/notifications';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateAutoFollowFlyout({ onClose, onSuccess }: Props) {
  const toasts = useToasts();
  const [name, setName] = useState('');
  const [remoteCluster, setRemoteCluster] = useState('');
  const [leaderPatterns, setLeaderPatterns] = useState('');
  const [followPattern, setFollowPattern] = useState('');

  const createMutation = useMutation({
    mutationFn: async () => {
      const patterns = leaderPatterns.split(',').map((p) => p.trim()).filter(Boolean);
      await putAutoFollowPattern(name, {
        remote_cluster: remoteCluster,
        leader_index_patterns: patterns,
        follow_index_pattern: followPattern || undefined,
      });
    },
    onSuccess,
    onError: (err: Error) => toasts.addError(err, { title: 'Failed to create auto-follow pattern' }),
  });

  return (
    <EuiFlyout onClose={onClose} size="m">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m"><h2>Create auto-follow pattern</h2></EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Name" fullWidth>
            <EuiFieldText fullWidth value={name} onChange={(e) => setName(e.target.value)} placeholder="my-pattern" />
          </EuiFormRow>
          <EuiFormRow label="Remote cluster" fullWidth>
            <EuiFieldText fullWidth value={remoteCluster} onChange={(e) => setRemoteCluster(e.target.value)} placeholder="remote-cluster-name" />
          </EuiFormRow>
          <EuiFormRow label="Leader index patterns (comma-separated)" fullWidth>
            <EuiFieldText fullWidth value={leaderPatterns} onChange={(e) => setLeaderPatterns(e.target.value)} placeholder="logs-*, metrics-*" />
          </EuiFormRow>
          <EuiFormRow label="Follow index pattern (optional)" fullWidth>
            <EuiFieldText fullWidth value={followPattern} onChange={(e) => setFollowPattern(e.target.value)} placeholder="copy-{{leader_index}}" />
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
              isDisabled={!name || !remoteCluster || !leaderPatterns}
            >
              Create
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
