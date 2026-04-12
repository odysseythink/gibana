// frontend/src/plugins/newsfeed/newsfeed_panel.tsx
import React, { useState } from 'react';
import {
  EuiBadge,
  EuiButtonIcon,
  EuiLink,
  EuiPopover,
  EuiText,
  EuiTitle,
  EuiSpacer,
} from '@elastic/eui';

interface NewsItem {
  id: string;
  title: string;
  description: string;
  link: string;
  date: string;
  badge?: string;
}

const MOCK_NEWS: NewsItem[] = [
  {
    id: '1',
    title: 'Elasticsearch 9.3 is now available',
    description: 'This release includes improved vector search, new ESQL functions, and performance improvements.',
    link: 'https://www.elastic.co/blog',
    date: '2025-12-01',
    badge: 'New',
  },
  {
    id: '2',
    title: 'Elastic AI Assistant enhancements',
    description: 'The Elastic AI Assistant now supports multi-turn conversations and context-aware suggestions.',
    link: 'https://www.elastic.co/blog',
    date: '2025-11-15',
    badge: 'Feature',
  },
  {
    id: '3',
    title: 'Security alerting improvements',
    description: 'New detection rules and improved rule management in Security.',
    link: 'https://www.elastic.co/blog',
    date: '2025-11-01',
  },
];

export function NewsfeedPanel() {
  const [isOpen, setIsOpen] = useState(false);

  const button = (
    <EuiButtonIcon
      iconType="bell"
      aria-label="News"
      onClick={() => setIsOpen((v) => !v)}
    />
  );

  return (
    <EuiPopover
      button={button}
      isOpen={isOpen}
      closePopover={() => setIsOpen(false)}
      anchorPosition="downRight"
      panelPaddingSize="l"
      style={{ minWidth: 340 }}
    >
      <EuiTitle size="s"><h2>What&apos;s new in Elastic</h2></EuiTitle>
      <EuiSpacer size="s" />
      {MOCK_NEWS.map((item) => (
        <div key={item.id} style={{ marginBottom: 12 }}>
          <EuiText size="s">
            <strong>
              <EuiLink href={item.link} target="_blank">{item.title}</EuiLink>
            </strong>
            {item.badge && (
              <> <EuiBadge color="primary">{item.badge}</EuiBadge></>
            )}
          </EuiText>
          <EuiText size="xs" color="subdued">
            <p style={{ marginBottom: 2 }}>{item.description}</p>
            <span>{new Date(item.date).toLocaleDateString()}</span>
          </EuiText>
        </div>
      ))}
    </EuiPopover>
  );
}
