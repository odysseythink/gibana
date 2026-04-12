// frontend/src/plugins/stack_management/UserEditorFlyout.tsx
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
  EuiFieldPassword,
  EuiComboBox,
  EuiButton,
  EuiButtonEmpty,
  EuiFlexGroup,
  EuiFlexItem,
} from '@elastic/eui';
import { useMutation } from '@tanstack/react-query';
import { putUser, User, CreateUserRequest } from './service';
import { useToasts } from '../../services/notifications';

interface Props {
  initial: User | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function UserEditorFlyout({ initial, onClose, onSuccess }: Props) {
  const toasts = useToasts();
  const [username, setUsername] = useState(initial?.username || '');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState(initial?.full_name || '');
  const [email, setEmail] = useState(initial?.email || '');
  const [roles, setRoles] = useState<Array<{ label: string }>>(
    (initial?.roles || []).map(r => ({ label: r }))
  );

  const mutation = useMutation({
    mutationFn: putUser,
    onSuccess,
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  const handleSubmit = () => {
    const req: CreateUserRequest = {
      username,
      full_name: fullName,
      email,
      roles: roles.map(r => r.label),
    };
    if (password.trim()) {
      req.password = password;
    }
    mutation.mutate(req);
  };

  return (
    <EuiFlyout onClose={onClose} size="m">
      <EuiFlyoutHeader hasBorder>
        <EuiTitle size="m"><h2>{initial ? 'Edit user' : 'Create user'}</h2></EuiTitle>
      </EuiFlyoutHeader>
      <EuiFlyoutBody>
        <EuiForm>
          <EuiFormRow label="Username">
            <EuiFieldText
              value={username}
              onChange={e => setUsername(e.target.value)}
              disabled={!!initial}
            />
          </EuiFormRow>
          <EuiFormRow label={initial ? 'New password (leave blank to keep)' : 'Password'}>
            <EuiFieldPassword
              value={password}
              onChange={e => setPassword(e.target.value)}
              type="dual"
            />
          </EuiFormRow>
          <EuiFormRow label="Full name">
            <EuiFieldText value={fullName} onChange={e => setFullName(e.target.value)} />
          </EuiFormRow>
          <EuiFormRow label="Email">
            <EuiFieldText value={email} onChange={e => setEmail(e.target.value)} />
          </EuiFormRow>
          <EuiFormRow label="Roles" helpText="Enter role names (e.g., superuser)">
            <EuiComboBox
              noSuggestions
              placeholder="Add roles"
              selectedOptions={roles}
              onCreateOption={(val) => setRoles([...roles, { label: val }])}
              onChange={(opts) => setRoles(opts as Array<{ label: string }>)}
            />
          </EuiFormRow>
        </EuiForm>
      </EuiFlyoutBody>
      <EuiFlyoutFooter>
        <EuiFlexGroup justifyContent="spaceBetween">
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty onClick={onClose}>Cancel</EuiButtonEmpty>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButton
              fill
              onClick={handleSubmit}
              isLoading={mutation.isPending}
              isDisabled={!username.trim() || (!initial && !password.trim())}
            >
              Save
            </EuiButton>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiFlyoutFooter>
    </EuiFlyout>
  );
}
