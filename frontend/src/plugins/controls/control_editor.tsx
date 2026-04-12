import React, { useState, useEffect } from 'react';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiTitle,
  EuiForm,
  EuiFormRow,
  EuiSelect,
  EuiFieldText,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
  EuiFieldNumber,
  EuiSwitch,
} from '@elastic/eui';
import type { ControlConfig, ControlType } from './types';
import { http } from '../../services/http';

interface DataView {
  id: string;
  title: string;
}

interface FieldInfo {
  name: string;
  type: string;
  aggregatable: boolean;
}

interface ControlEditorProps {
  /** If provided, the editor is in edit mode; otherwise it adds a new control. */
  initial?: Partial<ControlConfig>;
  onSave: (config: ControlConfig) => void;
  onClose: () => void;
}

function generateId() {
  return `control_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function ControlEditor({ initial, onSave, onClose }: ControlEditorProps) {
  const [id] = useState(() => initial?.id ?? generateId());
  const [type, setType] = useState<ControlType>(initial?.type ?? 'options_list');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [dataViewId, setDataViewId] = useState(initial?.dataViewId ?? '');
  const [fieldName, setFieldName] = useState(initial?.fieldName ?? '');
  const [width, setWidth] = useState<ControlConfig['width']>(initial?.width ?? 'medium');
  const [grow, setGrow] = useState(initial?.grow ?? false);

  // Type-specific options
  const [min, setMin] = useState<string>(String(initial?.options?.min ?? ''));
  const [max, setMax] = useState<string>(String(initial?.options?.max ?? ''));
  const [step, setStep] = useState<string>(String(initial?.options?.step ?? ''));
  const [singleSelect, setSingleSelect] = useState(initial?.options?.singleSelect ?? false);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>(initial?.options?.sortOrder ?? 'desc');
  const [exclude, setExclude] = useState(initial?.options?.exclude ?? false);

  const [dataViews, setDataViews] = useState<DataView[]>([]);
  const [fields, setFields] = useState<FieldInfo[]>([]);
  const [loadingDataViews, setLoadingDataViews] = useState(true);
  const [loadingFields, setLoadingFields] = useState(false);

  // Load data views
  useEffect(() => {
    const load = async () => {
      try {
        const resp = await http.fetch<{ data_view: Array<{ id: string; title: string }> }>(
          '/api/data_views'
        );
        setDataViews((resp.data_view ?? []).map((dv) => ({ id: dv.id, title: dv.title })));
      } catch {
        setDataViews([]);
      } finally {
        setLoadingDataViews(false);
      }
    };
    load();
  }, []);

  // Load fields when data view changes
  useEffect(() => {
    if (!dataViewId) {
      setFields([]);
      return;
    }
    const load = async () => {
      setLoadingFields(true);
      try {
        const resp = await http.fetch<{ fields: FieldInfo[] }>(
          `/api/data_views/${dataViewId}/fields`
        );
        const aggregatableFields = (resp.fields ?? []).filter(
          (f) =>
            f.aggregatable &&
            (type === 'range_slider'
              ? ['number', 'integer', 'float', 'long', 'short', 'byte', 'double'].includes(f.type)
              : true)
        );
        setFields(aggregatableFields);
      } catch {
        setFields([]);
      } finally {
        setLoadingFields(false);
      }
    };
    load();
  }, [dataViewId, type]);

  const handleSave = () => {
    const config: ControlConfig = {
      id,
      type,
      title: title || fieldName,
      fieldName,
      dataViewId,
      width,
      grow,
      options:
        type === 'range_slider'
          ? {
              min: min !== '' ? Number(min) : undefined,
              max: max !== '' ? Number(max) : undefined,
              step: step !== '' ? Number(step) : undefined,
            }
          : {
              singleSelect,
              sortOrder,
              exclude,
            },
    };
    onSave(config);
  };

  const isValid = dataViewId !== '' && fieldName !== '';

  const dataViewSelectOptions = [
    { value: '', text: 'Select a data view...' },
    ...dataViews.map((dv) => ({ value: dv.id, text: dv.title })),
  ];

  const fieldSelectOptions = [
    { value: '', text: loadingFields ? 'Loading fields...' : 'Select a field...' },
    ...fields.map((f) => ({ value: f.name, text: `${f.name} (${f.type})` })),
  ];

  return (
    <EuiFlyout onClose={onClose} size="s" data-test-subj="controlEditor">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2>{initial?.id ? 'Edit control' : 'Add control'}</h2>
        </EuiTitle>
      </EuiFlyoutHeader>

      <EuiFlyoutBody>
        <EuiForm>
          {/* Control type */}
          <EuiFormRow label="Control type">
            <EuiSelect
              options={[
                { value: 'options_list', text: 'Options list' },
                { value: 'range_slider', text: 'Range slider' },
              ]}
              value={type}
              onChange={(e) => setType(e.target.value as ControlType)}
              data-test-subj="controlEditor-controlType"
            />
          </EuiFormRow>

          {/* Data view */}
          <EuiFormRow label="Data view">
            <EuiSelect
              options={dataViewSelectOptions}
              value={dataViewId}
              onChange={(e) => {
                setDataViewId(e.target.value);
                setFieldName('');
              }}
              isLoading={loadingDataViews}
              data-test-subj="controlEditor-dataView"
            />
          </EuiFormRow>

          {/* Field */}
          <EuiFormRow label="Field">
            <EuiSelect
              options={fieldSelectOptions}
              value={fieldName}
              onChange={(e) => {
                setFieldName(e.target.value);
                if (!title) setTitle(e.target.value);
              }}
              disabled={!dataViewId}
              isLoading={loadingFields}
              data-test-subj="controlEditor-field"
            />
          </EuiFormRow>

          {/* Title */}
          <EuiFormRow label="Label">
            <EuiFieldText
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Control label"
              data-test-subj="controlEditor-title"
            />
          </EuiFormRow>

          {/* Width */}
          <EuiFormRow label="Width">
            <EuiSelect
              options={[
                { value: 'small', text: 'Small' },
                { value: 'medium', text: 'Medium' },
                { value: 'large', text: 'Large' },
              ]}
              value={width}
              onChange={(e) => setWidth(e.target.value as ControlConfig['width'])}
              data-test-subj="controlEditor-width"
            />
          </EuiFormRow>

          {/* Grow */}
          <EuiFormRow label=" " hasEmptyLabelSpace>
            <EuiSwitch
              label="Expand to fill available width"
              checked={grow}
              onChange={(e) => setGrow(e.target.checked)}
              data-test-subj="controlEditor-grow"
            />
          </EuiFormRow>

          {/* Range-slider-specific options */}
          {type === 'range_slider' && (
            <>
              <EuiFormRow label="Min (optional)">
                <EuiFieldNumber
                  value={min}
                  onChange={(e) => setMin(e.target.value)}
                  placeholder="Auto"
                  data-test-subj="controlEditor-min"
                />
              </EuiFormRow>
              <EuiFormRow label="Max (optional)">
                <EuiFieldNumber
                  value={max}
                  onChange={(e) => setMax(e.target.value)}
                  placeholder="Auto"
                  data-test-subj="controlEditor-max"
                />
              </EuiFormRow>
              <EuiFormRow label="Step (optional)">
                <EuiFieldNumber
                  value={step}
                  onChange={(e) => setStep(e.target.value)}
                  placeholder="1"
                  data-test-subj="controlEditor-step"
                />
              </EuiFormRow>
            </>
          )}

          {/* Options-list-specific options */}
          {type === 'options_list' && (
            <>
              <EuiFormRow label="Sort order">
                <EuiSelect
                  options={[
                    { value: 'desc', text: 'Document count (descending)' },
                    { value: 'asc', text: 'Document count (ascending)' },
                  ]}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
                  data-test-subj="controlEditor-sortOrder"
                />
              </EuiFormRow>
              <EuiFormRow label=" " hasEmptyLabelSpace>
                <EuiSwitch
                  label="Single selection"
                  checked={singleSelect}
                  onChange={(e) => setSingleSelect(e.target.checked)}
                  data-test-subj="controlEditor-singleSelect"
                />
              </EuiFormRow>
              <EuiFormRow label=" " hasEmptyLabelSpace>
                <EuiSwitch
                  label="Exclude selected options"
                  checked={exclude}
                  onChange={(e) => setExclude(e.target.checked)}
                  data-test-subj="controlEditor-exclude"
                />
              </EuiFormRow>
            </>
          )}
        </EuiForm>
      </EuiFlyoutBody>

      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose} data-test-subj="controlEditor-cancel">
              Cancel
            </EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton
              fill
              onClick={handleSave}
              disabled={!isValid}
              data-test-subj="controlEditor-save"
            >
              {initial?.id ? 'Update' : 'Add control'}
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
