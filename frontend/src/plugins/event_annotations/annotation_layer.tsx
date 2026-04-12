import React from 'react';
import { EuiToolTip, EuiIcon } from '@elastic/eui';
import type { EventAnnotation } from './types';

interface AnnotationLayerProps {
  annotations: EventAnnotation[];
  /**
   * Maps a timestamp to an x-pixel position within the chart container.
   * Provided by the chart that integrates this layer.
   */
  timeToPixel: (time: string) => number | null;
  height?: number;
  style?: React.CSSProperties;
}

interface AnnotationLineProps {
  annotation: EventAnnotation;
  x: number;
  height: number;
}

function AnnotationLine({ annotation, x, height }: AnnotationLineProps) {
  const color = annotation.color ?? '#E7664C';
  const icon = annotation.icon ?? 'flag';

  return (
    <EuiToolTip
      position="top"
      content={
        <div>
          <strong>{annotation.label}</strong>
          {annotation.description && (
            <div style={{ marginTop: 4, fontSize: 12 }}>{annotation.description}</div>
          )}
          <div style={{ fontSize: 11, color: '#98A2B3', marginTop: 2 }}>{annotation.time}</div>
        </div>
      }
    >
      <g
        style={{ cursor: 'pointer' }}
        transform={`translate(${x}, 0)`}
      >
        {/* Vertical line */}
        <line
          x1={0}
          y1={0}
          x2={0}
          y2={height}
          stroke={color}
          strokeWidth={1.5}
          strokeDasharray="4 2"
          opacity={0.85}
        />
        {/* Icon marker at the top */}
        <foreignObject x={-8} y={-20} width={16} height={16}>
          <EuiIcon type={icon} size="s" color={color} />
        </foreignObject>
      </g>
    </EuiToolTip>
  );
}

/**
 * Renders vertical annotation lines on an XY chart.
 *
 * This component is intended to be rendered as an SVG overlay on top of
 * a chart. The parent is responsible for sizing and providing the
 * timeToPixel mapping function.
 *
 * Usage example (simplified):
 *   <div style={{ position: 'relative' }}>
 *     <MyChart />
 *     <svg style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
 *       <AnnotationLayer
 *         annotations={annotations}
 *         timeToPixel={myTimeScale}
 *         height={chartHeight}
 *       />
 *     </svg>
 *   </div>
 */
export function AnnotationLayer({
  annotations,
  timeToPixel,
  height = 200,
  style,
}: AnnotationLayerProps) {
  const visible = annotations.filter((a) => !a.hidden);

  return (
    <g style={style}>
      {visible.map((annotation) => {
        const x = timeToPixel(annotation.time);
        if (x === null || isNaN(x)) return null;
        return (
          <AnnotationLine
            key={annotation.id}
            annotation={annotation}
            x={x}
            height={height}
          />
        );
      })}
    </g>
  );
}

/**
 * Standalone (non-SVG) version that renders annotation markers as absolutely
 * positioned elements. Useful when you cannot overlay SVG.
 */
interface StandaloneAnnotationLayerProps {
  annotations: EventAnnotation[];
  timeToPercent: (time: string) => number | null;
  height?: number | string;
  style?: React.CSSProperties;
}

export function StandaloneAnnotationLayer({
  annotations,
  timeToPercent,
  height = '100%',
  style,
}: StandaloneAnnotationLayerProps) {
  const visible = annotations.filter((a) => !a.hidden);

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height,
        pointerEvents: 'none',
        ...style,
      }}
    >
      {visible.map((annotation) => {
        const pct = timeToPercent(annotation.time);
        if (pct === null || isNaN(pct) || pct < 0 || pct > 100) return null;
        const color = annotation.color ?? '#E7664C';

        return (
          <div
            key={annotation.id}
            style={{
              position: 'absolute',
              left: `${pct}%`,
              top: 0,
              bottom: 0,
              width: 0,
              pointerEvents: 'auto',
            }}
          >
            <EuiToolTip
              position="top"
              content={
                <div>
                  <strong>{annotation.label}</strong>
                  {annotation.description && (
                    <div style={{ marginTop: 4, fontSize: 12 }}>{annotation.description}</div>
                  )}
                  <div style={{ fontSize: 11, color: '#98A2B3', marginTop: 2 }}>
                    {annotation.time}
                  </div>
                </div>
              }
            >
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: 0,
                  width: 1.5,
                  background: color,
                  opacity: 0.85,
                  borderLeft: `1.5px dashed ${color}`,
                  cursor: 'pointer',
                }}
              />
            </EuiToolTip>
          </div>
        );
      })}
    </div>
  );
}
