import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { SearchBar } from './search_bar';

describe('SearchBar', () => {
  it('renders QueryStringInput by default', () => {
    const { container } = render(<SearchBar />);
    expect(container.querySelector('[data-test-subj="queryInput"]')).toBeInTheDocument();
  });

  it('renders FilterBar by default', () => {
    const { container } = render(<SearchBar />);
    expect(container.querySelector('[data-test-subj="filterBar"]')).toBeInTheDocument();
  });

  it('does not render filter bar when showFilterBar is false', () => {
    const { container } = render(<SearchBar showFilterBar={false} />);
    expect(container.querySelector('[data-test-subj="filterBar"]')).not.toBeInTheDocument();
  });

  it('does not render query input when showQueryInput is false', () => {
    const { container } = render(<SearchBar showQueryInput={false} />);
    expect(container.querySelector('[data-test-subj="queryInput"]')).not.toBeInTheDocument();
  });
});
