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
  EuiSwitch,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSpacer,
} from '@elastic/eui';
import { useMutation } from '@tanstack/react-query';
import { putRemoteCluster, RemoteCluster } from './service';
import { useToasts } from '../../services/notifications';

interface Props {
  cluster?: RemoteCluster;
  onClose: () => void;
  onSuccess: () => void;
}

export function RemoteClusterFlyout({ cluster, onClose, onSuccess }: Props) {
  const toasts = useToasts();
  const isEdit = Boolean(cluster);
  const [name, setName] = useState(cluster?.name ?? '');
  const [useProxy, setUseProxy] = useState(Boolean(cluster?.proxy_address));
  const [seeds, setSeeds] = useState(cluster?.seeds?.join(', ') ?? '');
  const [proxyAddress, setProxyAddress] = useState(cluster?.proxy_address ?? '');

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body: Omit<RemoteCluster, 'name' | 'connected'> = useProxy
        ? { proxy_address: proxyAddress }
        : { seeds: seeds.split(',').map((s) => s.trim()).filter(Boolean) };
      await putRemoteCluster(name, body);
    },
    onSuccess,
    onError: (err: Error) => toasts.addError(err, { title: 'Failed to save remote cluster' }),
  });

  return (
    <EuiFlyout onClose={onClose} size="m">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2>{isEdit ? `Edit cluster: ${cluster!.name}` : 'Add remote cluster'}</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Name" fullWidth>
            <EuiFieldText
              fullWidth
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="my-remote-cluster"
              disabled={isEdit}
            />
          </EuiFormRow>
          <EuiSpacer size="m" />
          <EuiSwitch
            label="Use proxy mode"
            checked={useProxy}
            onChange={(e) => setUseProxy(e.target.checked)}
          />
          <EuiSpacer size="m" />
          {useProxy ? (
            <EuiFormRow label="Proxy address" fullWidth>
              <EuiFieldText
                fullWidth
                value={proxyAddress}
                onChange={(e) => setProxyAddress(e.target.value)}
                placeholder="192.168.1.1:9300"
              />
            </EuiFormRow>
          ) : (
            <EuiFormRow label="Seed nodes (comma-separated)" fullWidth>
              <EuiFieldText
                fullWidth
                value={seeds}
                onChange={(e) => setSeeds(e.target.value)}
                placeholder="192.168.1.1:9300, 192.168.1.2:9300"
              />
            </EuiFormRow>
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
              isDisabled={!name || (useProxy ? !proxyAddress : !seeds)}
            >
              Save
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
