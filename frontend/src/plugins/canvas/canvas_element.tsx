import React, { useRef, useState, useCallback } from 'react';
import { EuiText, EuiIcon } from '@elastic/eui';
import { WorkpadElement, ElementPosition } from './types';

interface CanvasElementProps {
  element: WorkpadElement;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onPositionChange: (id: string, position: Partial<ElementPosition>) => void;
}

export function CanvasElement({ element, isSelected, onSelect, onPositionChange }: CanvasElementProps) {
  const { position } = element;
  const elRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; left: number; top: number } | null>(null);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onSelect(element.id);

      dragStartRef.current = {
        mouseX: e.clientX,
        mouseY: e.clientY,
        left: position.left,
        top: position.top,
      };
      setIsDragging(true);

      const handleMouseMove = (moveEvent: MouseEvent) => {
        if (!dragStartRef.current) return;
        const dx = moveEvent.clientX - dragStartRef.current.mouseX;
        const dy = moveEvent.clientY - dragStartRef.current.mouseY;
        onPositionChange(element.id, {
          left: dragStartRef.current.left + dx,
          top: dragStartRef.current.top + dy,
        });
      };

      const handleMouseUp = () => {
        setIsDragging(false);
        dragStartRef.current = null;
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    },
    [element.id, position.left, position.top, onSelect, onPositionChange]
  );

  const style: React.CSSProperties = {
    position: 'absolute',
    left: position.left,
    top: position.top,
    width: position.width,
    height: position.height,
    transform: position.angle ? `rotate(${position.angle}deg)` : undefined,
    border: isSelected ? '2px solid #0071c2' : '1px solid transparent',
    boxSizing: 'border-box',
    cursor: isDragging ? 'grabbing' : 'grab',
    overflow: 'hidden',
    background: '#fff',
    userSelect: 'none',
  };

  return (
    <div
      ref={elRef}
      style={style}
      onMouseDown={handleMouseDown}
    >
      <ExpressionRenderer expression={element.expression} />
      {isSelected && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            pointerEvents: 'none',
            outline: '2px solid #0071c2',
          }}
        />
      )}
    </div>
  );
}

interface ExpressionRendererProps {
  expression: string;
}

function ExpressionRenderer({ expression }: ExpressionRendererProps) {
  // Determine render type from expression prefix
  const trimmed = expression.trim();

  if (trimmed.startsWith('markdown')) {
    const content = trimmed.replace(/^markdown\s+/, '').replace(/^"(.*)"$/s, '$1');
    return (
      <div style={{ padding: 8, height: '100%', overflow: 'auto' }}>
        <EuiText size="s">
          <p style={{ whiteSpace: 'pre-wrap' }}>{content || 'Markdown element'}</p>
        </EuiText>
      </div>
    );
  }

  if (trimmed.startsWith('image')) {
    const srcMatch = trimmed.match(/dataurl="([^"]+)"/);
    if (srcMatch) {
      return (
        <img
          src={srcMatch[1]}
          alt="canvas image"
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      );
    }
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: '#f5f7fa' }}>
        <EuiIcon type="image" size="xl" />
      </div>
    );
  }

  if (trimmed.startsWith('shape')) {
    const shapeMatch = trimmed.match(/shape="([^"]+)"/);
    const colorMatch = trimmed.match(/fill="([^"]+)"/);
    const shape = shapeMatch ? shapeMatch[1] : 'rectangle';
    const fill = colorMatch ? colorMatch[1] : '#69707D';
    return <ShapeRenderer shape={shape} fill={fill} />;
  }

  if (trimmed.startsWith('metric')) {
    const labelMatch = trimmed.match(/label="([^"]+)"/);
    const valueMatch = trimmed.match(/value=(\S+)/);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: 8 }}>
        <EuiText size="xl">
          <strong>{valueMatch ? valueMatch[1] : '—'}</strong>
        </EuiText>
        {labelMatch && (
          <EuiText size="s" color="subdued">
            <span>{labelMatch[1]}</span>
          </EuiText>
        )}
      </div>
    );
  }

  // Default: show expression as text
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        padding: 8,
        background: '#f5f7fa',
        overflow: 'hidden',
      }}
    >
      <EuiText size="xs" color="subdued">
        <code style={{ wordBreak: 'break-all' }}>{expression || '(empty expression)'}</code>
      </EuiText>
    </div>
  );
}

interface ShapeRendererProps {
  shape: string;
  fill: string;
}

function ShapeRenderer({ shape, fill }: ShapeRendererProps) {
  if (shape === 'circle') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <circle cx="50" cy="50" r="50" fill={fill} />
      </svg>
    );
  }
  if (shape === 'triangle') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <polygon points="50,0 100,100 0,100" fill={fill} />
      </svg>
    );
  }
  // Default: rectangle
  return (
    <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
      <rect width="100" height="100" fill={fill} />
    </svg>
  );
}
