// frontend/src/core/Chrome.tsx
import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EuiHeader,
  EuiHeaderSection,
  EuiHeaderSectionItem,
  EuiHeaderLogo,
  EuiCollapsibleNav,
  EuiCollapsibleNavGroup,
  EuiListGroup,
  EuiPageTemplate,
  EuiGlobalToastList,
  EuiBreadcrumbs,
  EuiPopover,
  EuiAvatar,
  EuiText,
  EuiFlexGroup,
  EuiFlexItem,
} from '@elastic/eui';
import { useChrome } from '../services/chrome';
import { Toast } from '../services/notifications';
import { listSpaces } from '../plugins/spaces/service';
import { useSpace } from '../services/spaces';

interface ChromeProps {
  toasts: Toast[];
  onDismissToast: (id: string) => void;
}

export function Chrome({ toasts, onDismissToast }: ChromeProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { breadcrumbs, navIsOpen, setNavIsOpen } = useChrome();
  const { current: currentSpace, setCurrent: setCurrentSpace } = useSpace();
  const [spacePopoverOpen, setSpacePopoverOpen] = React.useState(false);

  const { data: spaces = [] } = useQuery({
    queryKey: ['spaces'],
    queryFn: listSpaces,
  });

  const activeSpace = spaces.find(s => s.id === currentSpace);
  const disabledFeatures = activeSpace?.disabledFeatures || [];

  const allNavItems = [
    { id: 'home', label: 'Home', iconType: 'home', onClick: () => navigate('/app/home'), isActive: location.pathname === '/app/home' },
    { id: 'discover', label: 'Discover', iconType: 'discoverApp', onClick: () => navigate('/app/discover'), isActive: location.pathname === '/app/discover' },
    { id: 'dashboard', label: 'Dashboard', iconType: 'dashboardApp', onClick: () => navigate('/app/dashboards'), isActive: location.pathname.startsWith('/app/dashboards') },
    { id: 'visualize', label: 'Visualize', iconType: 'visualizeApp', onClick: () => navigate('/app/visualize'), isActive: location.pathname.startsWith('/app/visualize') },
    { id: 'dev_tools', label: 'Dev Tools', iconType: 'devToolsApp', onClick: () => navigate('/app/dev_tools'), isActive: location.pathname === '/app/dev_tools' },
    { id: 'logs', label: 'Logs', iconType: 'logsApp', onClick: () => navigate('/app/observability/logs'), isActive: location.pathname.startsWith('/app/observability/logs') },
    { id: 'uptime', label: 'Uptime', iconType: 'uptimeApp', onClick: () => navigate('/app/observability/uptime'), isActive: location.pathname.startsWith('/app/observability/uptime') },
    { id: 'cases', label: 'Cases', iconType: 'casesApp', onClick: () => navigate('/app/cases'), isActive: location.pathname.startsWith('/app/cases') },
  ];

  const allManagementItems = [
    { id: 'data_views', label: 'Data Views', iconType: 'indexPatternApp', onClick: () => navigate('/app/management/kibana/dataViews'), isActive: location.pathname.includes('dataViews') },
    { id: 'index_management', label: 'Index Management', iconType: 'indexSettings', onClick: () => navigate('/app/management/data/index_management'), isActive: location.pathname.includes('/index_management') },
    { id: 'saved_objects', label: 'Saved Objects', iconType: 'save', onClick: () => navigate('/app/management/kibana/objects'), isActive: location.pathname.includes('/objects') },
    { id: 'spaces', label: 'Spaces', iconType: 'spacesApp', onClick: () => navigate('/app/management/kibana/spaces'), isActive: location.pathname.includes('/spaces') },
    { id: 'advanced_settings', label: 'Advanced Settings', iconType: 'gear', onClick: () => navigate('/app/management/kibana/settings'), isActive: location.pathname.includes('/kibana/settings') },
    { id: 'users', label: 'Users', iconType: 'user', onClick: () => navigate('/app/management/security/users'), isActive: location.pathname.includes('/security/users') },
    { id: 'roles', label: 'Roles', iconType: 'users', onClick: () => navigate('/app/management/security/roles'), isActive: location.pathname.includes('/security/roles') },
    { id: 'monitoring', label: 'Monitoring', iconType: 'monitoringApp', onClick: () => navigate('/app/management/monitoring'), isActive: location.pathname.includes('/monitoring') },
    { id: 'alerts', label: 'Alerts', iconType: 'bell', onClick: () => navigate('/app/alerts'), isActive: location.pathname.startsWith('/app/alerts') },
  ];

  const navItems = allNavItems.filter(item => !disabledFeatures.includes(item.id));
  const managementItems = allManagementItems.filter(item => !disabledFeatures.includes(item.id));

  return (
    <>
      <EuiHeader position="fixed">
        <EuiHeaderSection grow={false}>
          <EuiHeaderSectionItem>
            <EuiCollapsibleNav
              isOpen={navIsOpen}
              onClose={() => setNavIsOpen(false)}
              button={
                <EuiHeaderLogo iconType="logoKibana" onClick={() => setNavIsOpen(!navIsOpen)}>
                  Kibana
                </EuiHeaderLogo>
              }
            >
              <EuiCollapsibleNavGroup title="Analytics" iconType="logoKibana" isCollapsible>
                <EuiListGroup listItems={navItems} size="s" />
              </EuiCollapsibleNavGroup>
              <EuiCollapsibleNavGroup title="Management" iconType="managementApp" isCollapsible>
                <EuiListGroup listItems={managementItems} size="s" />
              </EuiCollapsibleNavGroup>
            </EuiCollapsibleNav>
          </EuiHeaderSectionItem>
          <EuiHeaderSectionItem>
            {breadcrumbs.length > 0 && (
              <EuiBreadcrumbs breadcrumbs={breadcrumbs} max={4} truncate />
            )}
          </EuiHeaderSectionItem>
        </EuiHeaderSection>
        <EuiHeaderSection side="right">
          <EuiHeaderSectionItem>
            <EuiPopover
              isOpen={spacePopoverOpen}
              closePopover={() => setSpacePopoverOpen(false)}
              button={
                <EuiAvatar
                  name={activeSpace?.name || currentSpace}
                  size="s"
                  initials={activeSpace?.initials || currentSpace.charAt(0).toUpperCase()}
                  color={activeSpace?.color || '#00BFB3'}
                  onClick={() => setSpacePopoverOpen(!spacePopoverOpen)}
                  style={{ cursor: 'pointer', marginRight: 8 }}
                />
              }
            >
              <div style={{ minWidth: 220 }}>
                <EuiText size="xs" color="subdued" style={{ padding: 8 }}>Current space</EuiText>
                {spaces.map(sp => (
                  <div
                    key={sp.id}
                    style={{
                      padding: 8,
                      cursor: 'pointer',
                      background: sp.id === currentSpace ? '#f5f7fa' : 'transparent',
                      borderBottom: '1px solid #eee',
                    }}
                    onClick={() => {
                      setCurrentSpace(sp.id);
                      setSpacePopoverOpen(false);
                      window.location.reload();
                    }}
                  >
                    <EuiFlexGroup gutterSize="s" alignItems="center" responsive={false}>
                      <EuiFlexItem grow={false}>
                        <EuiAvatar
                          name={sp.name}
                          size="s"
                          initials={sp.initials || sp.name.charAt(0).toUpperCase()}
                          color={sp.color || '#00BFB3'}
                        />
                      </EuiFlexItem>
                      <EuiFlexItem>
                        <EuiText size="s"><strong>{sp.name}</strong></EuiText>
                      </EuiFlexItem>
                    </EuiFlexGroup>
                  </div>
                ))}
                <div
                  style={{ padding: 8, cursor: 'pointer', textAlign: 'center', borderTop: '1px solid #eee' }}
                  onClick={() => {
                    navigate('/app/management/kibana/spaces');
                    setSpacePopoverOpen(false);
                  }}
                >
                  <EuiText size="xs">Manage spaces</EuiText>
                </div>
              </div>
            </EuiPopover>
          </EuiHeaderSectionItem>
        </EuiHeaderSection>
      </EuiHeader>

      <EuiPageTemplate offset={48} grow>
        <Outlet />
      </EuiPageTemplate>

      <EuiGlobalToastList
        toasts={toasts.map(t => ({
          id: t.id,
          title: t.title,
          color: t.color,
          text: t.text ? <p>{t.text}</p> : undefined,
        }))}
        dismissToast={({ id }) => onDismissToast(id)}
        toastLifeTimeMs={5000}
      />
    </>
  );
}
