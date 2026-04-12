import React, { useEffect, useRef, useState } from 'react';
import { EuiLoadingSpinner, EuiCallOut } from '@elastic/eui';
import { ExpressionExecutor } from './executor';
import type { ExpressionsRegistry, ExpressionRendererDef } from './registry';
import type { ExpressionValueRender } from './types';

interface ReactExpressionRendererProps {
  expression: string;
  registry: ExpressionsRegistry;
  input?: unknown;
  onData?: (data: unknown) => void;
  onError?: (error: Error) => void;
}

export function ReactExpressionRenderer({
  expression,
  registry,
  input,
  onData,
  onError,
}: ReactExpressionRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [renderResult, setRenderResult] = useState<ExpressionValueRender | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setRenderResult(null);

    const executor = new ExpressionExecutor(registry);

    executor
      .execute(expression, input)
      .then((result) => {
        if (cancelled) return;
        setLoading(false);
        if (
          result !== null &&
          typeof result === 'object' &&
          (result as ExpressionValueRender).type === 'render'
        ) {
          setRenderResult(result as ExpressionValueRender);
          onData?.(result);
        } else {
          onData?.(result);
        }
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setLoading(false);
        setError(err);
        onError?.(err);
      });

    return () => {
      cancelled = true;
    };
  }, [expression, registry, input]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!renderResult || !containerRef.current) return;

    const rendererDef: ExpressionRendererDef | undefined = registry.getRenderer(
      renderResult.as
    );
    if (!rendererDef) return;

    const domNode = containerRef.current;
    let isDone = false;

    rendererDef.render(domNode, renderResult.value, {
      done: () => {
        isDone = true;
      },
      reload: () => {
        // Trigger re-render by forcing a state update if needed
      },
      event: (data: unknown) => {
        onData?.(data);
      },
    });

    return () => {
      if (!isDone) {
        // cleanup if needed
      }
    };
  }, [renderResult, registry, onData]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '16px' }}>
        <EuiLoadingSpinner size="l" />
      </div>
    );
  }

  if (error) {
    return (
      <EuiCallOut
        title="Expression error"
        color="danger"
        iconType="error"
      >
        <p>{error.message}</p>
      </EuiCallOut>
    );
  }

  return <div ref={containerRef} />;
}
