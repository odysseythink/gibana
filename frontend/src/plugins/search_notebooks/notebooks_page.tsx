// frontend/src/plugins/search_notebooks/notebooks_page.tsx
import React, { useEffect, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
  EuiFlexGroup,
  EuiFlexItem,
  EuiButton,
  EuiButtonIcon,
  EuiText,
  EuiCode,
  EuiTextArea,
  EuiHorizontalRule,
  EuiBadge,
  EuiSelect,
  EuiCallOut,
  EuiMarkdownFormat,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';
import { http } from '../../services/http';

type CellType = 'markdown' | 'query';

interface Cell {
  id: string;
  type: CellType;
  content: string;
  output?: string;
  error?: string;
  running?: boolean;
}

const DEFAULT_CELLS: Cell[] = [
  {
    id: '1',
    type: 'markdown',
    content:
      '# Search Notebook\n\nUse this notebook to run Elasticsearch queries and document your findings.\n\nCells can be either **markdown** (documentation) or **query** (ES JSON body).',
  },
  {
    id: '2',
    type: 'query',
    content: JSON.stringify({ query: { match_all: {} }, size: 5 }, null, 2),
  },
];

let nextId = 3;

export default function NotebooksPage() {
  const { setBreadcrumbs } = useChrome();
  const [cells, setCells] = useState<Cell[]>(DEFAULT_CELLS);
  const [index, setIndex] = useState('');

  useEffect(() => {
    setBreadcrumbs([{ text: 'Search' }, { text: 'Notebooks' }]);
  }, [setBreadcrumbs]);

  const updateCell = (id: string, changes: Partial<Cell>) =>
    setCells((prev) => prev.map((c) => (c.id === id ? { ...c, ...changes } : c)));

  const addCell = (type: CellType) => {
    const id = String(nextId++);
    const content =
      type === 'markdown'
        ? '## New section\n\nAdd documentation here.'
        : JSON.stringify({ query: { match_all: {} }, size: 10 }, null, 2);
    setCells((prev) => [...prev, { id, type, content }]);
  };

  const removeCell = (id: string) =>
    setCells((prev) => prev.filter((c) => c.id !== id));

  const runCell = async (cell: Cell) => {
    if (cell.type !== 'query' || !index) return;
    updateCell(cell.id, { running: true, output: undefined, error: undefined });
    try {
      let body: Record<string, unknown>;
      try {
        body = JSON.parse(cell.content);
      } catch {
        updateCell(cell.id, { running: false, error: 'Invalid JSON in cell' });
        return;
      }
      const resp = await http.fetch<{ hits: unknown; took: number }>(
        '/internal/search/es',
        { method: 'POST', body: { index, body } }
      );
      updateCell(cell.id, { running: false, output: JSON.stringify(resp, null, 2) });
    } catch (e: unknown) {
      updateCell(cell.id, {
        running: false,
        error: e instanceof Error ? e.message : 'Query failed',
      });
    }
  };

  const runAll = () => cells.filter((c) => c.type === 'query').forEach(runCell);

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle size="l"><h1>Search Notebooks</h1></EuiTitle>
          <EuiText color="subdued">
            <p>Interactively explore and document your Elasticsearch queries.</p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s" alignItems="center">
            <EuiFlexItem grow={false}>
              <EuiText size="s">Index:</EuiText>
            </EuiFlexItem>
            <EuiFlexItem>
              <input
                className="euiFieldText euiFieldText--compressed"
                style={{ minWidth: 180 }}
                placeholder="my-index"
                value={index}
                onChange={(e) => setIndex(e.target.value)}
              />
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButton size="s" iconType="play" onClick={runAll} isDisabled={!index}>
                Run all
              </EuiButton>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="l" />

      {cells.map((cell) => (
        <EuiPanel key={cell.id} hasBorder paddingSize="m" style={{ marginBottom: 12 }}>
          <EuiFlexGroup alignItems="center" gutterSize="s">
            <EuiFlexItem grow={false}>
              <EuiBadge color={cell.type === 'markdown' ? 'default' : 'primary'}>
                {cell.type}
              </EuiBadge>
            </EuiFlexItem>
            <EuiFlexItem />
            {cell.type === 'query' && (
              <EuiFlexItem grow={false}>
                <EuiButton
                  size="s"
                  iconType="play"
                  isLoading={cell.running}
                  isDisabled={!index}
                  onClick={() => runCell(cell)}
                >
                  Run
                </EuiButton>
              </EuiFlexItem>
            )}
            <EuiFlexItem grow={false}>
              <EuiButtonIcon
                iconType="trash"
                color="danger"
                aria-label="Remove cell"
                onClick={() => removeCell(cell.id)}
              />
            </EuiFlexItem>
          </EuiFlexGroup>
          <EuiSpacer size="s" />

          {cell.type === 'markdown' ? (
            <EuiMarkdownFormat>{cell.content}</EuiMarkdownFormat>
          ) : (
            <EuiTextArea
              fullWidth
              rows={Math.max(4, cell.content.split('\n').length)}
              value={cell.content}
              onChange={(e) => updateCell(cell.id, { content: e.target.value })}
              compressed
            />
          )}

          {cell.error && (
            <>
              <EuiSpacer size="s" />
              <EuiCallOut title="Error" color="danger" iconType="alert" size="s">
                <p>{cell.error}</p>
              </EuiCallOut>
            </>
          )}

          {cell.output && (
            <>
              <EuiHorizontalRule margin="s" />
              <EuiCode language="json">{cell.output}</EuiCode>
            </>
          )}
        </EuiPanel>
      ))}

      <EuiSpacer size="m" />
      <EuiFlexGroup gutterSize="s">
        <EuiFlexItem grow={false}>
          <EuiButton iconType="plusInCircle" size="s" onClick={() => addCell('query')}>
            Add query cell
          </EuiButton>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton iconType="plusInCircle" size="s" color="text" onClick={() => addCell('markdown')}>
            Add markdown cell
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}
