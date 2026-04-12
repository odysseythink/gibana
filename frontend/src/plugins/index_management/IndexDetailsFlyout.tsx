import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiTitle,
  EuiTabbedContent,
  EuiCodeBlock,
  EuiLoadingSpinner,
  EuiCallOut,
} from '@elastic/eui';
import { getIndex } from './service';

interface Props {
  name: string;
  onClose: () => void;
}

export function IndexDetailsFlyout({ name, onClose }: Props) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['index-detail', name],
    queryFn: () => getIndex(name),
  });

  return (
    <EuiFlyout onClose={onClose} size="m" aria-labelledby={`flyout-${name}`}>
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2 id={`flyout-${name}`}>{name}</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        {isLoading && <EuiLoadingSpinner size="xl" />}
        {error && (
          <EuiCallOut color="danger" title="Failed to load">
            <p>{(error as Error).message}</p>
          </EuiCallOut>
        )}
        {data && (
          <EuiTabbedContent
            tabs={[
              {
                id: 'settings',
                name: 'Settings',
                content: (
                  <EuiCodeBlock language="json" paddingSize="m" isCopyable>
                    {JSON.stringify(data.settings, null, 2)}
                  </EuiCodeBlock>
                ),
              },
              {
                id: 'mappings',
                name: 'Mappings',
                content: (
                  <EuiCodeBlock language="json" paddingSize="m" isCopyable>
                    {JSON.stringify(data.mappings, null, 2)}
                  </EuiCodeBlock>
                ),
              },
              {
                id: 'aliases',
                name: 'Aliases',
                content: (
                  <EuiCodeBlock language="json" paddingSize="m" isCopyable>
                    {JSON.stringify(data.aliases, null, 2)}
                  </EuiCodeBlock>
                ),
              },
            ]}
          />
        )}
      </EuiFlyoutBody>
    </EuiFlyout>
  );
}
