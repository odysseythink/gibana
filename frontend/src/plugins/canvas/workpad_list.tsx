import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiButton,
  EuiSpacer,
  EuiFlexGroup,
  EuiFlexItem,
  EuiCard,
  EuiConfirmModal,
  EuiLoadingSpinner,
  EuiEmptyPrompt,
  EuiButtonIcon,
  EuiText,
} from '@elastic/eui';
import { listWorkpads, deleteWorkpad } from './service';
import { Workpad } from './types';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

export default function WorkpadListPage() {
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Canvas' }]);
  }, [setBreadcrumbs]);

  const { data: workpads = [], isLoading } = useQuery({
    queryKey: ['canvas-workpads'],
    queryFn: listWorkpads,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteWorkpad,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['canvas-workpads'] });
      toasts.addSuccess('Workpad deleted');
      setDeleteId(null);
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Delete failed' }),
  });

  if (isLoading) {
    return (
      <EuiPageTemplate.Section>
        <EuiLoadingSpinner size="xl" />
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle>
            <h1>Canvas</h1>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton
            fill
            iconType="plus"
            onClick={() => navigate('/app/canvas/workpad/new')}
          >
            Create workpad
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />
      {workpads.length === 0 ? (
        <EuiEmptyPrompt
          iconType="canvasApp"
          title={<h2>No workpads yet</h2>}
          body={<p>Create a workpad to start building your presentation.</p>}
          actions={
            <EuiButton fill onClick={() => navigate('/app/canvas/workpad/new')}>
              Create workpad
            </EuiButton>
          }
        />
      ) : (
        <EuiFlexGroup wrap gutterSize="m">
          {workpads.map((workpad) => (
            <EuiFlexItem key={workpad.id} grow={false} style={{ width: 280 }}>
              <EuiCard
                title={workpad.name}
                description={
                  <EuiText size="xs" color="subdued">
                    {workpad.pages.length} page{workpad.pages.length !== 1 ? 's' : ''} &bull; {workpad.width} &times; {workpad.height}
                  </EuiText>
                }
                footer={
                  <EuiFlexGroup gutterSize="s" justifyContent="flexEnd">
                    <EuiFlexItem grow={false}>
                      <EuiButtonIcon
                        iconType="pencil"
                        aria-label="Edit workpad"
                        onClick={() => navigate(`/app/canvas/workpad/${workpad.id}`)}
                      />
                    </EuiFlexItem>
                    <EuiFlexItem grow={false}>
                      <EuiButtonIcon
                        iconType="trash"
                        color="danger"
                        aria-label="Delete workpad"
                        onClick={() => setDeleteId(workpad.id)}
                      />
                    </EuiFlexItem>
                  </EuiFlexGroup>
                }
                onClick={() => navigate(`/app/canvas/workpad/${workpad.id}`)}
              />
            </EuiFlexItem>
          ))}
        </EuiFlexGroup>
      )}
      {deleteId && (
        <EuiConfirmModal
          title="Delete workpad?"
          onCancel={() => setDeleteId(null)}
          onConfirm={() => deleteMutation.mutate(deleteId)}
          cancelButtonText="Cancel"
          confirmButtonText="Delete"
          buttonColor="danger"
        >
          <p>This action cannot be undone.</p>
        </EuiConfirmModal>
      )}
    </EuiPageTemplate.Section>
  );
}
