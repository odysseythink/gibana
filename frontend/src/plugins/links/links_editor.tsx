import React, { useState } from 'react';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiTitle,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFormRow,
  EuiFieldText,
  EuiSelect,
  EuiSpacer,
  EuiPanel,
  EuiText,
  EuiButtonIcon,
  EuiDragDropContext,
  EuiDraggable,
  EuiDroppable,
  euiDragDropReorder,
  EuiIcon,
} from '@elastic/eui';
import type { DropResult } from '@elastic/eui';
import type { LinksConfig, LinkItem, LinkType } from './types';

interface LinksEditorProps {
  config: LinksConfig;
  onSave: (config: LinksConfig) => void;
  onClose: () => void;
}

const linkTypeOptions: Array<{ value: LinkType; text: string }> = [
  { value: 'dashboardLink', text: 'Dashboard' },
  { value: 'externalLink', text: 'External URL' },
];

function generateId() {
  return `link_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

export function LinksEditor({ config, onSave, onClose }: LinksEditorProps) {
  const [links, setLinks] = useState<LinkItem[]>(() =>
    config.links.map((l) => ({ ...l }))
  );
  const [title, setTitle] = useState(config.title ?? '');
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  const handleAddLink = () => {
    setEditingLink({ id: generateId(), type: 'dashboardLink', label: '', destination: '' });
    setIsAddingNew(true);
  };

  const handleSaveLink = () => {
    if (!editingLink) return;
    if (isAddingNew) {
      setLinks([...links, editingLink]);
    } else {
      setLinks(links.map((l) => (l.id === editingLink.id ? editingLink : l)));
    }
    setEditingLink(null);
    setIsAddingNew(false);
  };

  const handleDeleteLink = (id: string) => {
    setLinks(links.filter((l) => l.id !== id));
  };

  const handleDragEnd = ({ source, destination }: DropResult) => {
    if (!destination) return;
    setLinks(euiDragDropReorder(links, source.index, destination.index));
  };

  const handleSaveAll = () => {
    onSave({ ...config, title, links });
  };

  return (
    <EuiFlyout onClose={onClose} size="m" aria-labelledby="links-editor-title">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="s">
          <h2 id="links-editor-title">Edit Links Panel</h2>
        </EuiTitle>
      </EuiFlyoutHeader>

      <EuiFlyoutBody>
        <EuiFormRow label="Panel Title (optional)">
          <EuiFieldText
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Links"
          />
        </EuiFormRow>

        <EuiSpacer size="m" />

        {editingLink ? (
          <>
            <EuiTitle size="xs">
              <h3>{isAddingNew ? 'Add Link' : 'Edit Link'}</h3>
            </EuiTitle>
            <EuiSpacer size="s" />

            <EuiFormRow label="Type">
              <EuiSelect
                options={linkTypeOptions}
                value={editingLink.type}
                onChange={(e) =>
                  setEditingLink({ ...editingLink, type: e.target.value as LinkType })
                }
              />
            </EuiFormRow>

            <EuiFormRow label="Label">
              <EuiFieldText
                value={editingLink.label}
                onChange={(e) => setEditingLink({ ...editingLink, label: e.target.value })}
                placeholder="My Dashboard"
              />
            </EuiFormRow>

            <EuiFormRow
              label={editingLink.type === 'dashboardLink' ? 'Dashboard ID' : 'URL'}
              helpText={
                editingLink.type === 'dashboardLink'
                  ? 'The ID of the target dashboard saved object.'
                  : 'Full URL including https://...'
              }
            >
              <EuiFieldText
                value={editingLink.destination}
                onChange={(e) => setEditingLink({ ...editingLink, destination: e.target.value })}
                placeholder={
                  editingLink.type === 'dashboardLink'
                    ? 'abc123-dashboard-id'
                    : 'https://example.com'
                }
              />
            </EuiFormRow>

            <EuiSpacer />
            <EuiFlexGroup>
              <EuiFlexItem>
                <EuiButton
                  fill
                  onClick={handleSaveLink}
                  disabled={!editingLink.label || !editingLink.destination}
                >
                  {isAddingNew ? 'Add Link' : 'Update Link'}
                </EuiButton>
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiButtonEmpty
                  onClick={() => {
                    setEditingLink(null);
                    setIsAddingNew(false);
                  }}
                >
                  Cancel
                </EuiButtonEmpty>
              </EuiFlexItem>
            </EuiFlexGroup>
          </>
        ) : (
          <>
            <EuiButton iconType="plus" onClick={handleAddLink} fullWidth>
              Add Link
            </EuiButton>
            <EuiSpacer size="m" />

            {links.length === 0 ? (
              <EuiText color="subdued" textAlign="center" size="s">
                <p>No links yet. Add one above.</p>
              </EuiText>
            ) : (
              <EuiDragDropContext onDragEnd={handleDragEnd}>
                <EuiDroppable droppableId="links-list" spacing="s">
                  {links.map((link, idx) => (
                    <EuiDraggable
                      key={link.id}
                      index={idx}
                      draggableId={link.id}
                      hasInteractiveChildren
                    >
                      {(provided) => (
                        <EuiPanel paddingSize="s">
                          <EuiFlexGroup alignItems="center" gutterSize="s">
                            <EuiFlexItem grow={false}>
                              <EuiIcon type="grab" {...provided.dragHandleProps} />
                            </EuiFlexItem>
                            <EuiFlexItem>
                              <EuiText size="s">
                                <strong>{link.label}</strong>
                                <br />
                                <span style={{ color: '#69707D', fontSize: 12 }}>
                                  {link.type === 'dashboardLink' ? 'Dashboard: ' : ''}
                                  {link.destination}
                                </span>
                              </EuiText>
                            </EuiFlexItem>
                            <EuiFlexItem grow={false}>
                              <EuiButtonIcon
                                iconType="pencil"
                                aria-label="Edit link"
                                onClick={() => {
                                  setEditingLink(link);
                                  setIsAddingNew(false);
                                }}
                              />
                            </EuiFlexItem>
                            <EuiFlexItem grow={false}>
                              <EuiButtonIcon
                                iconType="trash"
                                color="danger"
                                aria-label="Delete link"
                                onClick={() => handleDeleteLink(link.id)}
                              />
                            </EuiFlexItem>
                          </EuiFlexGroup>
                        </EuiPanel>
                      )}
                    </EuiDraggable>
                  ))}
                </EuiDroppable>
              </EuiDragDropContext>
            )}
          </>
        )}
      </EuiFlyoutBody>

      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose}>Cancel</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={handleSaveAll}>
              Save
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
