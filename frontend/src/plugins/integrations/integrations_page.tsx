import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiFieldSearch,
  EuiFlexGroup,
  EuiFlexItem,
  EuiCard,
  EuiIcon,
  EuiBadge,
  EuiText,
} from '@elastic/eui';
import { INTEGRATIONS, Integration } from './integrations_data';
import { useChrome } from '../../services/chrome';

export default function IntegrationsPage() {
  const { setBreadcrumbs } = useChrome();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  useEffect(() => {
    setBreadcrumbs([{ text: 'Integrations' }]);
  }, [setBreadcrumbs]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return INTEGRATIONS;
    return INTEGRATIONS.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.categories.some((c) => c.includes(q))
    );
  }, [search]);

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>Integrations</h1></EuiTitle>
      <EuiSpacer size="s" />
      <EuiText color="subdued" size="s">
        <p>Browse and install integrations to collect data from popular services and systems.</p>
      </EuiText>
      <EuiSpacer />
      <EuiFieldSearch
        placeholder="Search integrations..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        fullWidth
      />
      <EuiSpacer />
      <EuiFlexGroup wrap>
        {filtered.map((integration) => (
          <EuiFlexItem key={integration.name} style={{ minWidth: 240, maxWidth: 300 }}>
            <EuiCard
              icon={
                <EuiIcon
                  size="xl"
                  type={integration.iconType || 'package'}
                />
              }
              title={integration.title}
              description={integration.description}
              footer={
                <EuiFlexGroup gutterSize="xs" wrap>
                  {integration.categories.slice(0, 2).map((cat) => (
                    <EuiFlexItem key={cat} grow={false}>
                      <EuiBadge color="hollow">{cat.replace(/_/g, ' ')}</EuiBadge>
                    </EuiFlexItem>
                  ))}
                </EuiFlexGroup>
              }
              onClick={() => navigate(`/app/integrations/detail/${integration.name}`)}
            />
          </EuiFlexItem>
        ))}
      </EuiFlexGroup>
      {filtered.length === 0 && (
        <EuiText textAlign="center" color="subdued">
          <p>No integrations match your search.</p>
        </EuiText>
      )}
    </EuiPageTemplate.Section>
  );
}
