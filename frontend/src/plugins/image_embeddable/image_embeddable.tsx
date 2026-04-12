import React, { useState } from 'react';
import {
  EuiEmptyPrompt,
  EuiIcon,
  EuiText,
} from '@elastic/eui';
import type { ImageEmbeddableState, ImageSizing } from './types';

interface ImageEmbeddableProps {
  state: ImageEmbeddableState;
}

const sizingToObjectFit: Record<ImageSizing, React.CSSProperties['objectFit']> = {
  contain: 'contain',
  cover: 'cover',
  stretch: 'fill',
};

export function ImageEmbeddable({ state }: ImageEmbeddableProps) {
  const { imageUrl, sizing, altText, title } = state;
  const [error, setError] = useState(false);

  if (!imageUrl) {
    return (
      <EuiEmptyPrompt
        iconType="image"
        title={<h3>No image configured</h3>}
        body={<p>Edit this panel to set an image URL.</p>}
        style={{ height: '100%' }}
      />
    );
  }

  if (error) {
    return (
      <div
        style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          color: '#BD271E',
        }}
      >
        <EuiIcon type="warning" size="xl" color="danger" />
        <EuiText size="s" color="danger">
          <p>Failed to load image.</p>
        </EuiText>
      </div>
    );
  }

  return (
    <div
      style={{
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {title && (
        <div
          style={{
            padding: '4px 8px',
            fontSize: 13,
            fontWeight: 600,
            borderBottom: '1px solid #D3DAE6',
            flexShrink: 0,
          }}
        >
          {title}
        </div>
      )}
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        <img
          src={imageUrl}
          alt={altText ?? title ?? 'Panel image'}
          onError={() => setError(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: sizingToObjectFit[sizing] ?? 'contain',
          }}
        />
      </div>
    </div>
  );
}
