import React, { useState } from 'react';
import {
  EuiButton,
  EuiPopover,
  EuiFieldText,
  EuiFormRow,
  EuiSpacer,
  EuiButtonIcon,
  EuiFlexGroup,
  EuiFlexItem,
} from '@elastic/eui';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  listSavedSearches,
  saveSearch,
  deleteSavedSearch,
  SavedSearch,
} from './service';
import { DiscoverState } from './state';
import { useToasts } from '../../services/notifications';

interface SavedSearchMenuProps {
  state: DiscoverState;
  currentSavedSearchId: string | null;
  currentTitle: string;
  onLoad: (ss: SavedSearch) => void;
  onTitleChange: (title: string) => void;
}

export function SavedSearchMenu({
  state,
  currentSavedSearchId,
  currentTitle,
  onLoad,
  onTitleChange,
}: SavedSearchMenuProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(currentTitle);
  const toasts = useToasts();
  const queryClient = useQueryClient();

  const { data: searches = [] } = useQuery({
    queryKey: ['savedSearches'],
    queryFn: listSavedSearches,
  });

  const saveMutation = useMutation({
    mutationFn: saveSearch,
    onSuccess: ss => {
      queryClient.invalidateQueries({ queryKey: ['savedSearches'] });
      toasts.addSuccess(`Saved: ${ss.title}`);
      onTitleChange(ss.title);
      setSaving(false);
      setOpen(false);
    },
    onError: (err: Error) => {
      toasts.addError(err, { title: 'Save failed' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSavedSearch,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savedSearches'] });
      toasts.addSuccess('Saved search deleted');
    },
  });

  const handleSave = () => {
    if (!title.trim() || !state.dataViewId) return;
    saveMutation.mutate({
      id: currentSavedSearchId || undefined,
      title: title.trim(),
      query: state.query,
      filters: state.filters,
      columns: state.columns,
      sort: state.sort,
      dataViewId: state.dataViewId,
      timeRange: state.timeRange,
    });
  };

  return (
    <EuiPopover
      button={
        <EuiButton
          iconType="save"
          onClick={() => setOpen(!open)}
          size="s"
        >
          {currentTitle || 'Save'}
        </EuiButton>
      }
      isOpen={open}
      closePopover={() => setOpen(false)}
      panelPaddingSize="s"
    >
      <div style={{ width: 300 }}>
        {saving ? (
          <>
            <EuiFormRow label="Title">
              <EuiFieldText value={title} onChange={e => setTitle(e.target.value)} />
            </EuiFormRow>
            <EuiSpacer size="s" />
            <EuiButton fill fullWidth onClick={handleSave} isLoading={saveMutation.isPending}>
              Save
            </EuiButton>
          </>
        ) : (
          <>
            <EuiButton fullWidth onClick={() => setSaving(true)} iconType="save">
              Save current search
            </EuiButton>
            <EuiSpacer size="s" />
            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
              {searches.map(s => (
                <EuiFlexGroup
                  key={s.id}
                  gutterSize="xs"
                  alignItems="center"
                  responsive={false}
                  style={{ padding: 4 }}
                >
                  <EuiFlexItem>
                    <a onClick={() => { onLoad(s); setOpen(false); }}>{s.title}</a>
                  </EuiFlexItem>
                  <EuiFlexItem grow={false}>
                    <EuiButtonIcon
                      iconType="trash"
                      color="danger"
                      size="xs"
                      onClick={() => deleteMutation.mutate(s.id!)}
                      aria-label="Delete saved search"
                    />
                  </EuiFlexItem>
                </EuiFlexGroup>
              ))}
            </div>
          </>
        )}
      </div>
    </EuiPopover>
  );
}
