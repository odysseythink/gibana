// frontend/src/plugins/saved_objects_tagging/tags_page.tsx
import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiBadge,
  EuiButton,
  EuiButtonEmpty,
  EuiColorPicker,
  EuiConfirmModal,
  EuiEmptyPrompt,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFlyout,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiFlyoutHeader,
  EuiForm,
  EuiFormRow,
  EuiLoadingSpinner,
  EuiPageTemplate,
  EuiSpacer,
  EuiTitle,
  useColorPickerState,
} from '@elastic/eui';
import { listTags, createTag, deleteTag, type Tag } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function TagsPage() {
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor, colorErrors] = useColorPickerState('#069C8E');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Stack Management', href: '/app/management' },
      { text: 'Tags' },
    ]);
  }, [setBreadcrumbs]);

  const { data: tags = [], isLoading } = useQuery({
    queryKey: ['saved-object-tags'],
    queryFn: listTags,
  });

  const createMutation = useMutation({
    mutationFn: () => createTag({ name, description, color }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-object-tags'] });
      toasts.addSuccess('Tag created');
      setShowCreate(false);
      setName('');
      setDescription('');
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Create failed' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteTag(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-object-tags'] });
      toasts.addSuccess('Tag deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem><EuiTitle><h1>Tags</h1></EuiTitle></EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton fill iconType="plus" onClick={() => setShowCreate(true)}>
            Create tag
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {isLoading ? (
        <EuiLoadingSpinner size="xl" />
      ) : tags.length === 0 ? (
        <EuiEmptyPrompt
          iconType="tag"
          title={<h2>No tags yet</h2>}
          body={<p>Create tags to organize your saved objects.</p>}
          actions={<EuiButton fill onClick={() => setShowCreate(true)}>Create tag</EuiButton>}
        />
      ) : (
        <div>
          {tags.map((tag: Tag) => (
            <EuiFlexGroup key={tag.id} alignItems="center" gutterSize="s" style={{ marginBottom: 8 }}>
              <EuiFlexItem grow={false}>
                <EuiBadge color={tag.color}>{tag.name}</EuiBadge>
              </EuiFlexItem>
              <EuiFlexItem>
                <span style={{ color: '#69707D', fontSize: 13 }}>{tag.description}</span>
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiButtonEmpty
                  size="s"
                  iconType="trash"
                  color="danger"
                  onClick={() => setDeleteId(tag.id)}
                >
                  Delete
                </EuiButtonEmpty>
              </EuiFlexItem>
            </EuiFlexGroup>
          ))}
        </div>
      )}

      {showCreate && (
        <EuiFlyout onClose={() => setShowCreate(false)} size="s" aria-labelledby="createTagTitle">
          <EuiFlyoutHeader hasBorder>
            <EuiTitle size="s"><h2 id="createTagTitle">Create tag</h2></EuiTitle>
          </EuiFlyoutHeader>
          <EuiFlyoutBody>
            <EuiForm>
              <EuiFormRow label="Name" fullWidth>
                <EuiFieldText
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  fullWidth
                />
              </EuiFormRow>
              <EuiFormRow label="Description" fullWidth>
                <EuiFieldText
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  fullWidth
                />
              </EuiFormRow>
              <EuiFormRow label="Color" fullWidth>
                <EuiColorPicker
                  color={color}
                  onChange={setColor}
                  isInvalid={!!colorErrors}
                />
              </EuiFormRow>
            </EuiForm>
          </EuiFlyoutBody>
          <EuiFlyoutFooter>
            <EuiFlexGroup justifyContent="spaceBetween">
              <EuiFlexItem grow={false}>
                <EuiButtonEmpty onClick={() => setShowCreate(false)}>Cancel</EuiButtonEmpty>
              </EuiFlexItem>
              <EuiFlexItem grow={false}>
                <EuiButton
                  fill
                  onClick={() => createMutation.mutate()}
                  isLoading={createMutation.isPending}
                  disabled={!name}
                >
                  Create
                </EuiButton>
              </EuiFlexItem>
            </EuiFlexGroup>
          </EuiFlyoutFooter>
        </EuiFlyout>
      )}

      {deleteId && (
        <EuiConfirmModal
          title="Delete tag?"
          onCancel={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId!)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>This will remove the tag from all saved objects. This cannot be undone.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}
