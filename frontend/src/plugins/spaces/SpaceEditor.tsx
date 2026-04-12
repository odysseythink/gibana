import React, { useState } from 'react';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiTitle,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiTextArea,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiColorPicker,
  EuiSpacer,
  EuiCheckboxGroup,
  EuiText,
} from '@elastic/eui';
import { useMutation } from '@tanstack/react-query';
import { createSpace, updateSpace, Space } from './service';
import { useToasts } from '../../services/notifications';

interface Props {
  initial: Space | null;
  onClose: () => void;
  onSuccess: () => void;
}

const AVAILABLE_FEATURES = [
  { id: 'discover', label: 'Discover' },
  { id: 'dev_tools', label: 'Dev Tools' },
  { id: 'index_management', label: 'Index Management' },
  { id: 'data_views', label: 'Data Views' },
  { id: 'saved_objects', label: 'Saved Objects' },
];

export function SpaceEditor({ initial, onClose, onSuccess }: Props) {
  const toasts = useToasts();
  const [id, setId] = useState(initial?.id || '');
  const [name, setName] = useState(initial?.name || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [color, setColor] = useState(initial?.color || '#00BFB3');
  const [initials, setInitials] = useState(initial?.initials || '');
  const [disabledMap, setDisabledMap] = useState<Record<string, boolean>>(() => {
    const m: Record<string, boolean> = {};
    (initial?.disabledFeatures || []).forEach(f => { m[f] = true; });
    return m;
  });

  const mutation = useMutation({
    mutationFn: (sp: Space) => initial ? updateSpace(sp) : createSpace(sp),
    onSuccess,
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  const handleSubmit = () => {
    const disabledFeatures = Object.keys(disabledMap).filter(k => disabledMap[k]);
    mutation.mutate({
      id,
      name,
      description,
      color,
      initials: initials || name.charAt(0).toUpperCase(),
      disabledFeatures,
    });
  };

  return (
    <EuiFlyout onClose={onClose} size="m">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m"><h2>{initial ? 'Edit space' : 'Create space'}</h2></EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="ID" helpText="Unique identifier, lowercase, no spaces">
            <EuiFieldText value={id} onChange={e => setId(e.target.value.toLowerCase().replace(/\s/g, '-'))} disabled={!!initial} />
          </EuiFormRow>
          <EuiFormRow label="Name">
            <EuiFieldText value={name} onChange={e => setName(e.target.value)} />
          </EuiFormRow>
          <EuiFormRow label="Description">
            <EuiTextArea value={description} onChange={e => setDescription(e.target.value)} rows={2} />
          </EuiFormRow>
          <EuiFormRow label="Initials (1-2 chars)">
            <EuiFieldText value={initials} onChange={e => setInitials(e.target.value.slice(0, 2).toUpperCase())} />
          </EuiFormRow>
          <EuiFormRow label="Color">
            <EuiColorPicker color={color} onChange={c => setColor(c)} />
          </EuiFormRow>
          <EuiSpacer />
          <EuiText size="s"><strong>Feature visibility</strong></EuiText>
          <EuiSpacer size="xs" />
          <EuiText size="xs" color="subdued">Check features to hide them in this space.</EuiText>
          <EuiSpacer size="xs" />
          <EuiCheckboxGroup
            options={AVAILABLE_FEATURES.map(f => ({ id: f.id, label: `Hide ${f.label}` }))}
            idToSelectedMap={disabledMap}
            onChange={fid => setDisabledMap(prev => ({ ...prev, [fid]: !prev[fid] }))}
          />
        </EuiForm>
      </EuiFlyoutBody>
      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose}>Cancel</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={handleSubmit} isLoading={mutation.isPending} isDisabled={!id.trim() || !name.trim()}>
              Save
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
