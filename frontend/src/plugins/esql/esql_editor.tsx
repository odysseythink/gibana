import React, { useCallback, useRef } from 'react';
import {
  EuiTextArea,
  EuiCallOut,
  EuiSpacer,
  EuiFormRow,
} from '@elastic/eui';
import type { ESQLEditorProps } from './types';

export function ESQLEditor({
  query,
  onQueryChange,
  onQuerySubmit,
  errors,
  isLoading,
  warning,
}: ESQLEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onQueryChange({ esql: e.target.value });
    },
    [onQueryChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform);
      const submitKey = isMac ? e.metaKey : e.ctrlKey;
      if (submitKey && e.key === 'Enter') {
        e.preventDefault();
        onQuerySubmit(query);
      }
    },
    [onQuerySubmit, query]
  );

  const hasErrors = errors && errors.length > 0;

  return (
    <div>
      <EuiFormRow fullWidth>
        <EuiTextArea
          inputRef={textareaRef}
          fullWidth
          resize="vertical"
          value={query.esql}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          isInvalid={hasErrors}
          disabled={isLoading}
          placeholder="FROM index | LIMIT 10"
          aria-label="ES|QL query editor"
          style={{ fontFamily: 'monospace', minHeight: '120px' }}
        />
      </EuiFormRow>

      {hasErrors && (
        <>
          <EuiSpacer size="s" />
          {errors!.map((error, idx) => (
            <EuiCallOut
              key={idx}
              color="danger"
              iconType="error"
              title={
                error.startLineNumber != null
                  ? `Line ${error.startLineNumber}${error.startColumn != null ? `, Col ${error.startColumn}` : ''}`
                  : 'Error'
              }
            >
              <p>{error.message}</p>
            </EuiCallOut>
          ))}
        </>
      )}

      {warning && (
        <>
          <EuiSpacer size="s" />
          <EuiCallOut color="warning" iconType="warning" title="Warning">
            <p>{warning}</p>
          </EuiCallOut>
        </>
      )}
    </div>
  );
}
