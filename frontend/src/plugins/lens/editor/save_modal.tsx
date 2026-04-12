import React, { useState } from 'react';
import {
  EuiModal,
  EuiModalHeader,
  EuiModalHeaderTitle,
  EuiModalBody,
  EuiModalFooter,
  EuiButton,
  EuiButtonEmpty,
  EuiFormRow,
  EuiFieldText,
  EuiTextArea,
  EuiSpacer,
} from '@elastic/eui';
import type { LensAttributes } from '../types';

interface SaveModalProps {
  initialTitle?: string;
  initialDescription?: string;
  onSave: (attrs: Pick<LensAttributes, 'title' | 'description'>) => void;
  onClose: () => void;
  isSaving?: boolean;
}

export function SaveModal({
  initialTitle = '',
  initialDescription = '',
  onSave,
  onClose,
  isSaving = false,
}: SaveModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [titleError, setTitleError] = useState<string | undefined>();

  function handleSave() {
    if (!title.trim()) {
      setTitleError('A title is required.');
      return;
    }
    onSave({ title: title.trim(), description: description.trim() || undefined });
  }

  return (
    <EuiModal onClose={onClose} style={{ minWidth: 400 }}>
      <EuiModalHeader>
        <EuiModalHeaderTitle>Save visualization</EuiModalHeaderTitle>
      </EuiModalHeader>

      <EuiModalBody>
        <EuiFormRow
          label="Title"
          isInvalid={Boolean(titleError)}
          error={titleError}
          fullWidth
        >
          <EuiFieldText
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (titleError && e.target.value.trim()) {
                setTitleError(undefined);
              }
            }}
            isInvalid={Boolean(titleError)}
            placeholder="Enter a title"
            fullWidth
            data-test-subj="lnsSaveModalTitle"
            autoFocus
          />
        </EuiFormRow>

        <EuiSpacer size="m" />

        <EuiFormRow label="Description" fullWidth>
          <EuiTextArea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
            fullWidth
            rows={3}
            data-test-subj="lnsSaveModalDescription"
          />
        </EuiFormRow>
      </EuiModalBody>

      <EuiModalFooter>
        <EuiButtonEmpty onClick={onClose} disabled={isSaving}>
          Cancel
        </EuiButtonEmpty>
        <EuiButton
          fill
          onClick={handleSave}
          isLoading={isSaving}
          data-test-subj="lnsSaveModalConfirm"
        >
          Save
        </EuiButton>
      </EuiModalFooter>
    </EuiModal>
  );
}
