// frontend/src/plugins/security_solution/pages/asset_inventory.tsx
import React, { useEffect, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
  EuiFlexGroup,
  EuiFlexItem,
  EuiStat,
  EuiBasicTable,
  EuiBadge,
  EuiFieldSearch,
  EuiSelect,
  EuiHorizontalRule,
  EuiIcon,
} from '@elastic/eui';
import { useChrome } from '../../../services/chrome';

type AssetType = 'host' | 'user' | 'cloud_resource';

interface Asset {
  id: string;
  name: string;
  type: AssetType;
  category: string;
  risk_score: number;
  last_seen: string;
  tags: string[];
}

const ASSETS: Asset[] = [
  { id: '1', name: 'workstation-01', type: 'host', category: 'Endpoint', risk_score: 75, last_seen: new Date(Date.now() - 60000).toISOString(), tags: ['windows', 'corporate'] },
  { id: '2', name: 'server-web-01', type: 'host', category: 'Server', risk_score: 20, last_seen: new Date(Date.now() - 120000).toISOString(), tags: ['linux', 'production'] },
  { id: '3', name: 'jsmith', type: 'user', category: 'Human', risk_score: 82, last_seen: new Date(Date.now() - 300000).toISOString(), tags: ['privileged'] },
  { id: '4', name: 'admin', type: 'user', category: 'Admin', risk_score: 55, last_seen: new Date(Date.now() - 600000).toISOString(), tags: ['privileged', 'admin'] },
  { id: '5', name: 'prod-s3-bucket', type: 'cloud_resource', category: 'S3 Bucket', risk_score: 30, last_seen: new Date(Date.now() - 1800000).toISOString(), tags: ['aws', 'production'] },
  { id: '6', name: 'dev-eks-cluster', type: 'cloud_resource', category: 'Kubernetes', risk_score: 15, last_seen: new Date(Date.now() - 3600000).toISOString(), tags: ['aws', 'dev'] },
  { id: '7', name: 'laptop-dev-05', type: 'host', category: 'Endpoint', risk_score: 10, last_seen: new Date(Date.now() - 3600000).toISOString(), tags: ['macos', 'dev'] },
];

const ASSET_ICONS: Record<AssetType, string> = {
  host: 'desktop',
  user: 'user',
  cloud_resource: 'cloud',
};

export default function AssetInventoryPage() {
  const { setBreadcrumbs } = useChrome();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<AssetType | ''>('');

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Asset Inventory' }]);
  }, [setBreadcrumbs]);

  const filtered = ASSETS.filter((a) => {
    const matchesSearch =
      !search || a.name.toLowerCase().includes(search.toLowerCase()) || a.category.toLowerCase().includes(search.toLowerCase());
    const matchesType = !typeFilter || a.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const columns = [
    {
      field: 'name',
      name: 'Asset',
      render: (name: string, item: Asset) => (
        <EuiFlexGroup alignItems="center" gutterSize="s">
          <EuiFlexItem grow={false}>
            <EuiIcon type={ASSET_ICONS[item.type]} />
          </EuiFlexItem>
          <EuiFlexItem>
            <strong>{name}</strong>
          </EuiFlexItem>
        </EuiFlexGroup>
      ),
    },
    {
      field: 'type',
      name: 'Type',
      width: '120px',
      render: (t: string) => <EuiBadge color="hollow">{t.replace('_', ' ')}</EuiBadge>,
    },
    { field: 'category', name: 'Category', width: '120px' },
    {
      field: 'risk_score',
      name: 'Risk Score',
      width: '110px',
      render: (s: number) => (
        <EuiBadge color={s > 70 ? 'danger' : s > 40 ? 'warning' : 'success'}>{s}</EuiBadge>
      ),
    },
    {
      field: 'tags',
      name: 'Tags',
      render: (tags: string[]) => (
        <EuiFlexGroup gutterSize="xs" wrap>
          {tags.map((t) => (
            <EuiFlexItem key={t} grow={false}>
              <EuiBadge color="default">{t}</EuiBadge>
            </EuiFlexItem>
          ))}
        </EuiFlexGroup>
      ),
    },
    {
      field: 'last_seen',
      name: 'Last Seen',
      width: '180px',
      render: (t: string) => new Date(t).toLocaleString(),
    },
  ];

  const byType = (type: AssetType) => ASSETS.filter((a) => a.type === type).length;

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l"><h1>Asset Inventory</h1></EuiTitle>
      <EuiSpacer size="l" />

      <EuiFlexGroup>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={ASSETS.length} description="Total Assets" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={byType('host')} description="Hosts" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={byType('user')} description="Users" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiPanel hasBorder paddingSize="l">
            <EuiStat title={byType('cloud_resource')} description="Cloud Resources" textAlign="left" />
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="l" />

      <EuiPanel hasBorder paddingSize="l">
        <EuiFlexGroup alignItems="center">
          <EuiFlexItem>
            <EuiTitle size="s"><h3>All Assets</h3></EuiTitle>
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiFieldSearch
              placeholder="Search assets..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              compressed
            />
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiSelect
              options={[
                { value: '', text: 'All types' },
                { value: 'host', text: 'Hosts' },
                { value: 'user', text: 'Users' },
                { value: 'cloud_resource', text: 'Cloud Resources' },
              ]}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as AssetType | '')}
              compressed
            />
          </EuiFlexItem>
        </EuiFlexGroup>
        <EuiHorizontalRule margin="s" />
        <EuiBasicTable items={filtered} columns={columns as any} />
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}
