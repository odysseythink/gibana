import React from 'react';
import {
  EuiTabs,
  EuiTab,
  EuiButtonIcon,
  EuiFlexGroup,
  EuiFlexItem,
  EuiToolTip,
} from '@elastic/eui';
import { WorkpadPage } from './types';

interface PageManagerProps {
  pages: WorkpadPage[];
  activePageId: string;
  onSelectPage: (id: string) => void;
  onAddPage: () => void;
  onRemovePage: (id: string) => void;
}

export function PageManager({
  pages,
  activePageId,
  onSelectPage,
  onAddPage,
  onRemovePage,
}: PageManagerProps) {
  return (
    <EuiFlexGroup gutterSize="none" alignItems="center" style={{ borderTop: '1px solid #D3DAE6', background: '#F5F7FA', padding: '0 8px' }}>
      <EuiFlexItem>
        <EuiTabs size="s" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
          {pages.map((page, index) => (
            <EuiFlexGroup key={page.id} gutterSize="xs" alignItems="center" style={{ display: 'inline-flex' }}>
              <EuiFlexItem grow={false}>
                <EuiTab
                  isSelected={page.id === activePageId}
                  onClick={() => onSelectPage(page.id)}
                >
                  Page {index + 1}
                </EuiTab>
              </EuiFlexItem>
              {pages.length > 1 && (
                <EuiFlexItem grow={false}>
                  <EuiToolTip content="Remove page">
                    <EuiButtonIcon
                      iconType="cross"
                      size="xs"
                      color="text"
                      aria-label={`Remove page ${index + 1}`}
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation();
                        onRemovePage(page.id);
                      }}
                    />
                  </EuiToolTip>
                </EuiFlexItem>
              )}
            </EuiFlexGroup>
          ))}
        </EuiTabs>
      </EuiFlexItem>
      <EuiFlexItem grow={false}>
        <EuiToolTip content="Add page">
          <EuiButtonIcon
            iconType="plus"
            size="s"
            aria-label="Add page"
            onClick={onAddPage}
          />
        </EuiToolTip>
      </EuiFlexItem>
    </EuiFlexGroup>
  );
}
