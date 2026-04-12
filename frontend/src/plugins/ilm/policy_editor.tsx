import React, { useState } from 'react';
import {
  EuiFlyout,
  EuiFlyoutHeader,
  EuiFlyoutBody,
  EuiFlyoutFooter,
  EuiTitle,
  EuiButton,
  EuiButtonEmpty,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiSwitch,
  EuiSpacer,
  EuiPanel,
  EuiText,
} from '@elastic/eui';
import { putPolicy } from './service';
import type { ILMPolicy, ILMPhase } from './types';

interface Props {
  policy?: ILMPolicy;
  onClose: () => void;
  onSuccess: () => void;
}

const PHASES = ['hot', 'warm', 'cold', 'frozen', 'delete'] as const;
type PhaseName = typeof PHASES[number];

const DEFAULT_PHASE: ILMPhase = { min_age: '0d', actions: {} };

export function PolicyEditor({ policy, onClose, onSuccess }: Props) {
  const isEdit = !!policy;
  const [name, setName] = useState(policy?.name ?? '');
  const [enabledPhases, setEnabledPhases] = useState<Record<PhaseName, boolean>>({
    hot: !!policy?.policy?.phases?.hot,
    warm: !!policy?.policy?.phases?.warm,
    cold: !!policy?.policy?.phases?.cold,
    frozen: !!policy?.policy?.phases?.frozen,
    delete: !!policy?.policy?.phases?.delete,
  });
  const [phaseMinAge, setPhaseMinAge] = useState<Record<PhaseName, string>>({
    hot: policy?.policy?.phases?.hot?.min_age ?? '0d',
    warm: policy?.policy?.phases?.warm?.min_age ?? '7d',
    cold: policy?.policy?.phases?.cold?.min_age ?? '30d',
    frozen: policy?.policy?.phases?.frozen?.min_age ?? '60d',
    delete: policy?.policy?.phases?.delete?.min_age ?? '90d',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const togglePhase = (phase: PhaseName) => {
    setEnabledPhases((prev) => ({ ...prev, [phase]: !prev[phase] }));
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Policy name is required');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const phases: Record<string, ILMPhase> = {};
      for (const phase of PHASES) {
        if (enabledPhases[phase]) {
          phases[phase] = { ...DEFAULT_PHASE, min_age: phaseMinAge[phase] };
        }
      }
      await putPolicy(name, { phases });
      onSuccess();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save policy');
    } finally {
      setSaving(false);
    }
  };

  return (
    <EuiFlyout onClose={onClose} size="m" aria-labelledby="ilm-policy-editor-title">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m">
          <h2 id="ilm-policy-editor-title">{isEdit ? `Edit ${policy!.name}` : 'Create ILM Policy'}</h2>
        </EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Policy name" isInvalid={!!error && !name.trim()} error={error ?? undefined}>
            <EuiFieldText
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isEdit}
              placeholder="my-ilm-policy"
            />
          </EuiFormRow>
          <EuiSpacer />
          <EuiTitle size="s"><h3>Phases</h3></EuiTitle>
          <EuiSpacer size="s" />
          {PHASES.map((phase) => (
            <EuiPanel key={phase} paddingSize="m" hasShadow={false} hasBorder style={{ marginBottom: 12 }}>
              <EuiFlexGroup alignItems="center">
                <EuiFlexItem>
                  <EuiText><strong>{phase.charAt(0).toUpperCase() + phase.slice(1)} phase</strong></EuiText>
                </EuiFlexItem>
                <EuiFlexItem grow={false}>
                  <EuiSwitch
                    label={enabledPhases[phase] ? 'Enabled' : 'Disabled'}
                    checked={enabledPhases[phase]}
                    onChange={() => togglePhase(phase)}
                  />
                </EuiFlexItem>
              </EuiFlexGroup>
              {enabledPhases[phase] && (
                <>
                  <EuiSpacer size="s" />
                  <EuiFormRow label="Minimum age">
                    <EuiFieldText
                      value={phaseMinAge[phase]}
                      onChange={(e) =>
                        setPhaseMinAge((prev) => ({ ...prev, [phase]: e.target.value }))
                      }
                      placeholder="e.g. 7d"
                    />
                  </EuiFormRow>
                </>
              )}
            </EuiPanel>
          ))}
          {error && name.trim() && (
            <>
              <EuiSpacer />
              <EuiText color="danger">{error}</EuiText>
            </>
          )}
        </EuiForm>
      </EuiFlyoutBody>
      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose}>Cancel</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton fill onClick={handleSave} isLoading={saving}>
              {isEdit ? 'Update policy' : 'Create policy'}
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
