import React, { useState, useEffect, useCallback } from 'react';
import { EuiFieldText, EuiButtonEmpty } from '@elastic/eui';
import type { QueryStringInputProps } from './types';
import type { Query } from '../data/types';

export function QueryStringInput({
  query,
  onChange,
  onSubmit,
  placeholder,
  isLoading,
}: QueryStringInputProps) {
  const [localValue, setLocalValue] = useState(query.query);

  // Sync external query changes
  useEffect(() => {
    setLocalValue(query.query);
  }, [query.query]);

  const toggleLanguage = useCallback(() => {
    const newLang: Query['language'] = query.language === 'kuery' ? 'lucene' : 'kuery';
    const newQuery: Query = { ...query, language: newLang };
    onChange(newQuery);
  }, [query, onChange]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setLocalValue(val);
      onChange({ ...query, query: val });
    },
    [query, onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        onSubmit({ ...query, query: localValue });
      }
    },
    [query, localValue, onSubmit]
  );

  const languageButton = (
    <EuiButtonEmpty size="xs" onClick={toggleLanguage} data-test-subj="queryLanguageToggle">
      {query.language === 'kuery' ? 'KQL' : 'Lucene'}
    </EuiButtonEmpty>
  );

  return (
    <EuiFieldText
      fullWidth
      value={localValue}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      placeholder={placeholder ?? `Search (${query.language === 'kuery' ? 'KQL' : 'Lucene'})`}
      isLoading={isLoading}
      prepend={languageButton}
      data-test-subj="queryInput"
      aria-label="Search query input"
    />
  );
}
