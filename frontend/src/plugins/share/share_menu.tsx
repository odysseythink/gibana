// frontend/src/plugins/share/share_menu.tsx
import React, { useState } from 'react';
import {
  EuiButton,
  EuiButtonEmpty,
  EuiCallOut,
  EuiCode,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFlyout,
  EuiFlyoutBody,
  EuiFlyoutHeader,
  EuiFormRow,
  EuiSpacer,
  EuiTab,
  EuiTabs,
  EuiTextArea,
  EuiTitle,
} from '@elastic/eui';
import { useToasts } from '../../services/notifications';

interface Props {
  url?: string;
  title?: string;
  onClose: () => void;
}

export function ShareMenu({ url, title, onClose }: Props) {
  const toasts = useToasts();
  const [selectedTab, setSelectedTab] = useState<'link' | 'embed'>('link');
  const currentUrl = url ?? window.location.href;

  const embedCode = `<iframe src="${currentUrl}" width="1000" height="600" style="border: none;"></iframe>`;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toasts.addSuccess('Copied to clipboard');
    }).catch((err: Error) => {
      toasts.addError(err, { title: 'Failed to copy' });
    });
  };

  return (
    <EuiFlyout onClose={onClose} size="m" aria-labelledby="shareMenuTitle">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="s">
          <h2 id="shareMenuTitle">Share{title ? `: ${title}` : ''}</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiTabs>
          <EuiTab isSelected={selectedTab === 'link'} onClick={() => setSelectedTab('link')}>
            Link
          </EuiTab>
          <EuiTab isSelected={selectedTab === 'embed'} onClick={() => setSelectedTab('embed')}>
            Embed code
          </EuiTab>
        </EuiTabs>
        <EuiSpacer />
        {selectedTab === 'link' && (
          <>
            <EuiCallOut title="Shareable URL" iconType="link" size="s">
              <p>Share this URL with others to view the current state.</p>
            </EuiCallOut>
            <EuiSpacer size="s" />
            <EuiFormRow label="URL" fullWidth>
              <EuiFlexGroup gutterSize="s">
                <EuiFlexItem>
                  <EuiFieldText value={currentUrl} readOnly fullWidth />
                </EuiFlexItem>
                <EuiFlexItem grow={false}>
                  <EuiButton onClick={() => copyToClipboard(currentUrl)}>
                    Copy
                  </EuiButton>
                </EuiFlexItem>
              </EuiFlexGroup>
            </EuiFormRow>
          </>
        )}
        {selectedTab === 'embed' && (
          <>
            <EuiCallOut title="Embed code" iconType="editorCodeBlock" size="s">
              <p>Use this code to embed the content in another web page.</p>
            </EuiCallOut>
            <EuiSpacer size="s" />
            <EuiFormRow label="HTML embed code" fullWidth>
              <EuiTextArea value={embedCode} readOnly rows={4} fullWidth />
            </EuiFormRow>
            <EuiSpacer size="s" />
            <EuiButton onClick={() => copyToClipboard(embedCode)}>
              Copy embed code
            </EuiButton>
          </>
        )}
      </EuiFlyoutBody>
    </EuiFlyout>
  );
}
