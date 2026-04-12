import React, { useState, useEffect } from 'react';
import { EuiFieldSearch } from '@elastic/eui';

interface QueryBarProps {
  value: string;
  onSubmit: (query: string) => void;
}

export function QueryBar({ value, onSubmit }: QueryBarProps) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <EuiFieldSearch
      placeholder='Search... (e.g., "error" or "status:500")'
      value={draft}
      onChange={e => setDraft(e.target.value)}
      onSearch={q => onSubmit(q)}
      fullWidth
      isClearable
      aria-label="Search query"
    />
  );
}
