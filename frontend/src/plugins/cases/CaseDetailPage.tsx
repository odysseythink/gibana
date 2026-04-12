// frontend/src/plugins/cases/CaseDetailPage.tsx
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiFlexGroup,
  EuiFlexItem,
  EuiButton,
  EuiSpacer,
  EuiPanel,
  EuiHealth,
  EuiBadge,
  EuiText,
  EuiTextArea,
  EuiButtonEmpty,
  EuiLoadingSpinner,
  EuiCallOut,
  EuiDescriptionList,
  EuiAvatar,
  EuiButtonIcon,
} from '@elastic/eui';
import { getCase, listComments, addComment, deleteComment, updateCase, CaseStatus } from './service';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

const STATUS_COLOR: Record<CaseStatus, 'success' | 'warning' | 'subdued'> = {
  'open': 'warning',
  'in-progress': 'success',
  'closed': 'subdued',
};

export default function CaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();
  const queryClient = useQueryClient();

  const [commentBody, setCommentBody] = useState('');

  const { data: caseData, isLoading: loadingCase, error } = useQuery({
    queryKey: ['case', id],
    queryFn: () => getCase(id!),
    enabled: !!id,
  });

  const { data: comments = [], isLoading: loadingComments } = useQuery({
    queryKey: ['case-comments', id],
    queryFn: () => listComments(id!),
    enabled: !!id,
  });

  useEffect(() => {
    setBreadcrumbs([
      { text: 'Cases', href: '/app/cases' },
      { text: caseData?.title || '(loading)' },
    ]);
  }, [setBreadcrumbs, caseData?.title]);

  const addCommentMutation = useMutation({
    mutationFn: (body: string) => addComment(id!, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['case-comments', id] });
      queryClient.invalidateQueries({ queryKey: ['case', id] });
      setCommentBody('');
      toasts.addSuccess('Comment added');
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Failed to add comment' }),
  });

  const deleteCommentMutation = useMutation({
    mutationFn: deleteComment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['case-comments', id] });
      toasts.addSuccess('Comment deleted');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (status: CaseStatus) => updateCase(id!, { ...caseData, status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['case', id] });
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      toasts.addSuccess('Status updated');
    },
  });

  if (loadingCase) return <EuiPageTemplate.Section><EuiLoadingSpinner size="xl" /></EuiPageTemplate.Section>;
  if (error || !caseData) {
    return (
      <EuiPageTemplate.Section>
        <EuiCallOut color="danger" title="Case not found"><p>{error ? (error as Error).message : 'Unknown error'}</p></EuiCallOut>
      </EuiPageTemplate.Section>
    );
  }

  return (
    <EuiPageTemplate.Section>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
        <EuiFlexItem>
          <EuiTitle><h1>{caseData.title}</h1></EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s">
            {caseData.status !== 'closed' && (
              <EuiFlexItem grow={false}>
                <EuiButton color="success" onClick={() => updateMutation.mutate('closed')}>
                  Close case
                </EuiButton>
              </EuiFlexItem>
            )}
            {caseData.status === 'closed' && (
              <EuiFlexItem grow={false}>
                <EuiButton onClick={() => updateMutation.mutate('open')}>Reopen</EuiButton>
              </EuiFlexItem>
            )}
            <EuiFlexItem grow={false}>
              <EuiButton iconType="pencil" onClick={() => navigate(`/app/cases/edit/${id}`)}>
                Edit
              </EuiButton>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer />

      <EuiPanel hasBorder>
        <EuiDescriptionList
          type="column"
          listItems={[
            { title: 'Status', description: <EuiHealth color={STATUS_COLOR[caseData.status] || 'subdued'}>{caseData.status}</EuiHealth> },
            { title: 'Severity', description: <EuiBadge color={caseData.severity === 'critical' ? 'danger' : caseData.severity === 'high' ? 'warning' : 'hollow'}>{caseData.severity}</EuiBadge> },
            { title: 'Author', description: caseData.createdBy || '-' },
            { title: 'Created', description: new Date(caseData.createdAt).toLocaleString() },
            { title: 'Updated', description: new Date(caseData.updatedAt).toLocaleString() },
            ...(caseData.tags && caseData.tags.length > 0 ? [{ title: 'Tags', description: caseData.tags.map(t => <EuiBadge key={t} color="hollow" style={{ marginRight: 4 }}>{t}</EuiBadge>) }] : []),
          ] as any}
        />
        {caseData.description && (
          <>
            <EuiSpacer size="s" />
            <EuiText size="s" color="subdued"><strong>Description</strong></EuiText>
            <EuiSpacer size="xs" />
            <EuiText size="s"><p>{caseData.description}</p></EuiText>
          </>
        )}
      </EuiPanel>

      <EuiSpacer />
      <EuiTitle size="s"><h2>Comments ({comments.length})</h2></EuiTitle>
      <EuiSpacer size="s" />

      {loadingComments && <EuiLoadingSpinner size="m" />}
      {comments.length === 0 && !loadingComments && (
        <EuiText size="s" color="subdued">No comments yet. Be the first to add one.</EuiText>
      )}

      {comments.map(cm => (
        <EuiPanel key={cm.id} paddingSize="m" hasBorder style={{ marginBottom: 8 }}>
          <EuiFlexGroup gutterSize="s" alignItems="flexStart">
            <EuiFlexItem grow={false}>
              <EuiAvatar name={cm.author || '?'} size="m" />
            </EuiFlexItem>
            <EuiFlexItem>
              <EuiFlexGroup gutterSize="s" alignItems="center">
                <EuiFlexItem>
                  <EuiText size="s"><strong>{cm.author || 'anonymous'}</strong></EuiText>
                </EuiFlexItem>
                <EuiFlexItem grow={false}>
                  <EuiText size="xs" color="subdued">{new Date(cm.createdAt).toLocaleString()}</EuiText>
                </EuiFlexItem>
                <EuiFlexItem grow={false}>
                  <EuiButtonIcon
                    iconType="trash"
                    color="danger"
                    size="xs"
                    onClick={() => deleteCommentMutation.mutate(cm.id)}
                    aria-label="Delete comment"
                  />
                </EuiFlexItem>
              </EuiFlexGroup>
              <EuiSpacer size="xs" />
              <div style={{ fontSize: 14 }}>
                <ReactMarkdown>{cm.body}</ReactMarkdown>
              </div>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiPanel>
      ))}

      <EuiSpacer />
      <EuiPanel paddingSize="m" hasBorder>
        <EuiText size="s"><strong>Add a comment</strong> (supports markdown)</EuiText>
        <EuiSpacer size="xs" />
        <EuiTextArea
          value={commentBody}
          onChange={e => setCommentBody(e.target.value)}
          placeholder="Add details, observations, next steps..."
          rows={4}
          fullWidth
        />
        <EuiSpacer size="s" />
        <EuiFlexGroup justifyContent="flexEnd">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={() => setCommentBody('')}>Clear</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton
              fill
              iconType="comment"
              onClick={() => addCommentMutation.mutate(commentBody)}
              isLoading={addCommentMutation.isPending}
              isDisabled={!commentBody.trim()}
            >
              Add comment
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}
