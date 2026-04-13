// frontend/src/plugins/login/LoginPage.tsx
import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  EuiPage,
  EuiPageBody,
  EuiPanel,
  EuiForm,
  EuiFormRow,
  EuiFieldText,
  EuiFieldPassword,
  EuiButton,
  EuiCallOut,
  EuiSpacer,
  EuiText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiIcon,
} from '@elastic/eui';
import { http } from '../../services/http';

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await http.fetch('/api/security/login', {
        method: 'POST',
        body: { username, password },
      });
      const next = searchParams.get('next') || '/app/home';
      navigate(next);
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <EuiPage
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1a1c2c 0%, #2d3561 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <EuiPageBody>
        <EuiPanel style={{ maxWidth: 400, margin: '0 auto', padding: 32 }}>
          <EuiFlexGroup justifyContent="center" gutterSize="s" alignItems="center">
            <EuiFlexItem grow={false}>
              <EuiIcon type="logoGibana" size="xl" />
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiText>
                <h2>Gibana</h2>
              </EuiText>
            </EuiFlexItem>
          </EuiFlexGroup>

          <EuiSpacer size="l" />

          {error && (
            <>
              <EuiCallOut title={error} color="danger" iconType="alert" size="s" />
              <EuiSpacer size="m" />
            </>
          )}

          <EuiForm component="form" onSubmit={handleSubmit}>
            <EuiFormRow label="Username">
              <EuiFieldText
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                autoFocus
              />
            </EuiFormRow>
            <EuiFormRow label="Password">
              <EuiFieldPassword
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                type="dual"
              />
            </EuiFormRow>
            <EuiSpacer size="m" />
            <EuiButton type="submit" fill fullWidth isLoading={loading}>
              Log in
            </EuiButton>
          </EuiForm>

          <EuiSpacer size="l" />
          <EuiText textAlign="center" size="xs" color="subdued">
            Powered by Elastigo
          </EuiText>
        </EuiPanel>
      </EuiPageBody>
    </EuiPage>
  );
}
