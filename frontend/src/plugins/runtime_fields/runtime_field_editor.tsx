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
  EuiSelect,
  EuiTextArea,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiCode,
  EuiText,
  EuiSpacer,
} from '@elastic/eui';

export interface RuntimeField {
  name: string;
  type: RuntimeFieldType;
  script?: string;
}

export type RuntimeFieldType =
  | 'boolean'
  | 'date'
  | 'double'
  | 'geo_point'
  | 'ip'
  | 'keyword'
  | 'long'
  | 'lookup';

const FIELD_TYPES: Array<{ value: RuntimeFieldType; text: string }> = [
  { value: 'boolean', text: 'Boolean' },
  { value: 'date', text: 'Date' },
  { value: 'double', text: 'Double' },
  { value: 'geo_point', text: 'Geo point' },
  { value: 'ip', text: 'IP' },
  { value: 'keyword', text: 'Keyword' },
  { value: 'long', text: 'Long' },
  { value: 'lookup', text: 'Lookup' },
];

interface Props {
  field?: RuntimeField;
  onClose: () => void;
  onSave: (field: RuntimeField) => void;
}

export function RuntimeFieldEditor({ field, onClose, onSave }: Props) {
  const isEdit = Boolean(field);
  const [name, setName] = useState(field?.name ?? '');
  const [type, setType] = useState<RuntimeFieldType>(field?.type ?? 'keyword');
  const [script, setScript] = useState(field?.script ?? "emit(doc['field_name'].value)");

  const handleSave = () => {
    onSave({ name, type, script });
  };

  return (
    <EuiFlyout onClose={onClose} size="m">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2>{isEdit ? `Edit runtime field: ${field!.name}` : 'Create runtime field'}</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Name" fullWidth>
            <EuiFieldText
              fullWidth
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="my_runtime_field"
              disabled={isEdit}
            />
          </EuiFormRow>
          <EuiFormRow label="Type" fullWidth>
            <EuiSelect
              fullWidth
              options={FIELD_TYPES}
              value={type}
              onChange={(e) => setType(e.target.value as RuntimeFieldType)}
            />
          </EuiFormRow>
          <EuiFormRow
            label="Painless script"
            helpText={
              <EuiText size="xs">
                <p>
                  Use <EuiCode>emit(value)</EuiCode> to output values. Access source fields with{' '}
                  <EuiCode>{"doc['field'].value"}</EuiCode> or{' '}
                  <EuiCode>params._source.field</EuiCode>.
                </p>
              </EuiText>
            }
            fullWidth
          >
            <EuiTextArea
              fullWidth
              value={script}
              onChange={(e) => setScript(e.target.value)}
              rows={8}
              style={{ fontFamily: 'monospace' }}
            />
          </EuiFormRow>
          <EuiSpacer size="s" />
        </EuiForm>
      </EuiFlyoutBody>
      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose}>Cancel</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={handleSave} isDisabled={!name}>
              Save field
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
