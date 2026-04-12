// frontend/src/plugins/session_view/session_view.tsx
import React, { useEffect, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
  EuiFlexGroup,
  EuiFlexItem,
  EuiText,
  EuiBadge,
  EuiIcon,
  EuiHorizontalRule,
  EuiButtonIcon,
  EuiFieldSearch,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

interface ProcessNode {
  pid: number;
  ppid: number;
  name: string;
  args: string;
  user: string;
  start_time: string;
  exit_code?: number;
  children: ProcessNode[];
  suspicious?: boolean;
}

const PROCESS_TREE: ProcessNode = {
  pid: 1,
  ppid: 0,
  name: 'explorer.exe',
  args: 'C:\\Windows\\Explorer.EXE',
  user: 'jsmith',
  start_time: new Date(Date.now() - 3600000 * 8).toISOString(),
  children: [
    {
      pid: 1234,
      ppid: 1,
      name: 'cmd.exe',
      args: 'cmd.exe /c powershell.exe -enc ...',
      user: 'jsmith',
      start_time: new Date(Date.now() - 3600000).toISOString(),
      suspicious: true,
      children: [
        {
          pid: 1456,
          ppid: 1234,
          name: 'powershell.exe',
          args: 'powershell.exe -ExecutionPolicy Bypass -enc JABjAGw...',
          user: 'jsmith',
          start_time: new Date(Date.now() - 3500000).toISOString(),
          suspicious: true,
          children: [
            {
              pid: 1789,
              ppid: 1456,
              name: 'net.exe',
              args: 'net user /domain',
              user: 'jsmith',
              start_time: new Date(Date.now() - 3400000).toISOString(),
              exit_code: 0,
              children: [],
            },
          ],
        },
      ],
    },
    {
      pid: 2000,
      ppid: 1,
      name: 'chrome.exe',
      args: 'chrome.exe --profile-directory=Default',
      user: 'jsmith',
      start_time: new Date(Date.now() - 7200000).toISOString(),
      children: [],
    },
  ],
};

interface ProcessRowProps {
  node: ProcessNode;
  depth: number;
  search: string;
}

function ProcessRow({ node, depth, search }: ProcessRowProps) {
  const [expanded, setExpanded] = useState(true);
  const matchesSearch =
    !search ||
    node.name.toLowerCase().includes(search.toLowerCase()) ||
    node.args.toLowerCase().includes(search.toLowerCase());

  return (
    <>
      {matchesSearch && (
        <EuiFlexGroup
          alignItems="center"
          gutterSize="s"
          style={{
            paddingLeft: depth * 24,
            paddingTop: 4,
            paddingBottom: 4,
            background: node.suspicious ? 'rgba(189, 39, 30, 0.05)' : undefined,
            borderLeft: node.suspicious ? '3px solid #bd271e' : '3px solid transparent',
          }}
        >
          <EuiFlexItem grow={false} style={{ width: 20 }}>
            {node.children.length > 0 && (
              <EuiButtonIcon
                iconType={expanded ? 'arrowDown' : 'arrowRight'}
                onClick={() => setExpanded(!expanded)}
                size="xs"
                aria-label="toggle"
              />
            )}
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiIcon type="compute" color={node.suspicious ? 'danger' : 'primary'} />
          </EuiFlexItem>
          <EuiFlexItem>
            <EuiText size="s">
              <strong style={{ color: node.suspicious ? '#bd271e' : undefined }}>{node.name}</strong>
              <span style={{ color: '#69707d', marginLeft: 8 }}>{node.args.slice(0, 80)}</span>
            </EuiText>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiBadge color="hollow">PID {node.pid}</EuiBadge>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiBadge color="default">{node.user}</EuiBadge>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiText size="xs" color="subdued">
              {new Date(node.start_time).toLocaleTimeString()}
            </EuiText>
          </EuiFlexItem>
          {node.suspicious && (
            <EuiFlexItem grow={false}>
              <EuiBadge color="danger">suspicious</EuiBadge>
            </EuiFlexItem>
          )}
          {node.exit_code !== undefined && (
            <EuiFlexItem grow={false}>
              <EuiBadge color={node.exit_code === 0 ? 'success' : 'danger'}>
                exit: {node.exit_code}
              </EuiBadge>
            </EuiFlexItem>
          )}
        </EuiFlexGroup>
      )}
      {expanded &&
        node.children.map((child) => (
          <ProcessRow key={child.pid} node={child} depth={depth + 1} search={search} />
        ))}
    </>
  );
}

export default function SessionViewPage() {
  const { setBreadcrumbs } = useChrome();
  const [search, setSearch] = useState('');

  useEffect(() => {
    setBreadcrumbs([{ text: 'Security' }, { text: 'Session View' }]);
  }, [setBreadcrumbs]);

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l"><h1>Session View</h1></EuiTitle>
      <EuiText color="subdued">
        <p>Process tree for session on <strong>workstation-01</strong> — user <strong>jsmith</strong></p>
      </EuiText>
      <EuiSpacer size="l" />

      <EuiPanel hasBorder paddingSize="l">
        <EuiFlexGroup alignItems="center" justifyContent="spaceBetween">
          <EuiFlexItem>
            <EuiTitle size="s"><h3>Process Tree</h3></EuiTitle>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiFieldSearch
              placeholder="Filter processes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              compressed
            />
          </EuiFlexItem>
        </EuiFlexGroup>
        <EuiHorizontalRule margin="s" />
        <ProcessRow node={PROCESS_TREE} depth={0} search={search} />
      </EuiPanel>
    </EuiPageTemplate.Section>
  );
}
