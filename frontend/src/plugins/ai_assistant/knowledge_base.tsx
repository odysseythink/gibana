import React, { useEffect, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiButton,
  EuiFlexGroup,
  EuiFlexItem,
  EuiModal,
  EuiModalBody,
  EuiModalFooter,
  EuiModalHeader,
  EuiModalHeaderTitle,
  EuiFieldText,
  EuiTextArea,
  EuiFormRow,
  EuiBasicTable,
  EuiButtonIcon,
  EuiEmptyPrompt,
  EuiBadge,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

interface KnowledgeEntry {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
}

let entryCounter = 0;
const makeEntry = (title: string, content: string, tags: string[]): KnowledgeEntry => ({
  id: `entry-${++entryCounter}`,
  title,
  content,
  tags,
  createdAt: new Date().toISOString(),
});

export default function KnowledgeBasePage() {
  const { setBreadcrumbs } = useChrome();
  const [entries, setEntries] = useState<KnowledgeEntry[]>([
    makeEntry(
      'Common KQL Patterns',
      'Use field:value for exact match, field:* for existence check, and field:[start TO end] for ranges.',
      ['kql', 'query']
    ),
  ]);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newTags, setNewTags] = useState('');

  useEffect(() => {
    setBreadcrumbs([
      { text: 'AI Assistant', href: '/app/ai_assistant' },
      { text: 'Knowledge Base' },
    ]);
  }, [setBreadcrumbs]);

  const handleCreate = () => {
    const tags = newTags.split(',').map((t) => t.trim()).filter(Boolean);
    setEntries((prev) => [...prev, makeEntry(newTitle, newContent, tags)]);
    setShowCreate(false);
    setNewTitle('');
    setNewContent('');
    setNewTags('');
  };

  const handleDelete = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const columns = [
    { field: 'title', name: 'Title', sortable: true },
    {
      field: 'content',
      name: 'Content',
      render: (v: string) => v.length > 80 ? v.slice(0, 80) + '…' : v,
    },
    {
      field: 'tags',
      name: 'Tags',
      render: (tags: string[]) => (
        <EuiFlexGroup gutterSize="xs" wrap>
          {tags.map((t) => (
            <EuiFlexItem key={t} grow={false}>
              <EuiBadge color="hollow">{t}</EuiBadge>
            </EuiFlexItem>
          ))}
        </EuiFlexGroup>
      ),
    },
    {
      name: 'Actions',
      render: (entry: KnowledgeEntry) => (
        <EuiButtonIcon
          iconType="trash"
          color="danger"
          aria-label="Delete entry"
          onClick={() => handleDelete(entry.id)}
        />
      ),
      width: '70px',
    },
  ];

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup justifyContent="spaceBetween" alignItems="center">
        <EuiFlexItem>
          <EuiTitle><h1>Knowledge Base</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plusInCircle" onClick={() => setShowCreate(true)}>
            Add entry
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      {entries.length === 0 ? (
        <EuiEmptyPrompt
          iconType="sparkles"
          title={<h2>No knowledge base entries</h2>}
          body={<p>Add entries to help the AI assistant provide more accurate and context-aware responses.</p>}
        />
      ) : (
        <EuiBasicTable items={entries} columns={columns as any} />
      )}

      {showCreate && (
        <EuiModal onClose={() => setShowCreate(false)}>
          <EuiModalHeader>
            <EuiModalHeaderTitle>Add Knowledge Entry</EuiModalHeaderTitle>
          </EuiModalHeader>
          <EuiModalBody>
            <EuiFormRow label="Title">
              <EuiFieldText value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
            </EuiFormRow>
            <EuiSpacer size="m" />
            <EuiFormRow label="Content">
              <EuiTextArea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                rows={5}
              />
            </EuiFormRow>
            <EuiSpacer size="m" />
            <EuiFormRow label="Tags" helpText="Comma-separated tags">
              <EuiFieldText
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
                placeholder="kql, query, logs"
              />
            </EuiFormRow>
          </EuiModalBody>
          <EuiModalFooter>
            <EuiButton onClick={() => setShowCreate(false)}>Cancel</EuiButton>
            <EuiButton fill isDisabled={!newTitle.trim() || !newContent.trim()} onClick={handleCreate}>
              Add
            </EuiButton>
          </EuiModalFooter>
        </EuiModal>
      )}
    </EuiPageTemplate.Section>
  );
}
