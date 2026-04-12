import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  EuiListGroup,
  EuiListGroupItem,
  EuiText,
  EuiPanel,
} from '@elastic/eui';
import type { LinksConfig, LinkItem } from './types';

interface LinksEmbeddableProps {
  config: LinksConfig;
}

export function LinksEmbeddable({ config }: LinksEmbeddableProps) {
  const navigate = useNavigate();
  const { links = [], layout = 'vertical' } = config;

  const handleClick = (link: LinkItem) => {
    if (link.type === 'dashboardLink') {
      navigate(`/app/dashboards/view/${link.destination}`);
    } else {
      window.open(link.destination, '_blank', 'noopener,noreferrer');
    }
  };

  if (links.length === 0) {
    return (
      <EuiPanel paddingSize="s" style={{ height: '100%' }}>
        <EuiText color="subdued" textAlign="center" size="s">
          <p>No links configured.</p>
        </EuiText>
      </EuiPanel>
    );
  }

  if (layout === 'horizontal') {
    return (
      <EuiPanel paddingSize="s" style={{ height: '100%', overflowX: 'auto' }}>
        <div style={{ display: 'flex', flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {links.map((link) => (
            <button
              key={link.id}
              onClick={() => handleClick(link)}
              style={{
                background: 'none',
                border: '1px solid #D3DAE6',
                borderRadius: 4,
                padding: '4px 12px',
                cursor: 'pointer',
                color: '#0077CC',
                fontSize: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              {link.type === 'externalLink' && (
                <span style={{ fontSize: 12 }}>&#x2197;</span>
              )}
              {link.label}
            </button>
          ))}
        </div>
      </EuiPanel>
    );
  }

  return (
    <EuiPanel paddingSize="s" style={{ height: '100%', overflowY: 'auto' }}>
      <EuiListGroup flush bordered={false}>
        {links.map((link) => (
          <EuiListGroupItem
            key={link.id}
            label={link.label}
            iconType={link.type === 'externalLink' ? 'popout' : 'dashboardApp'}
            onClick={() => handleClick(link)}
            size="s"
          />
        ))}
      </EuiListGroup>
    </EuiPanel>
  );
}
