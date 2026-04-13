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
import type { PluginRegistry } from './plugin-registry';

interface ChromeProps {
  registry: PluginRegistry;
  toasts: Toast[];
  onDismissToast: (id: string) => void;
}

export function Chrome({ registry, toasts, onDismissToast }: ChromeProps) {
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

  // Build nav lists from the plugin registry, filtered by disabledFeatures
  const allRegistryNavItems = registry.getNavItems();

  const toListItem = (item: ReturnType<PluginRegistry['getNavItems']>[number]) => ({
    id: item.id,
    label: item.label,
    iconType: item.icon,
    onClick: () => navigate(item.path),
    isActive: location.pathname.startsWith(item.path),
  });

  const navItems = allRegistryNavItems
    .filter((item) => item.group === 'analytics' && !disabledFeatures.includes(item.id))
    .map(toListItem);

  const managementItems = allRegistryNavItems
    .filter((item) => item.group === 'management' && !disabledFeatures.includes(item.id))
    .map(toListItem);

  return (
    <>
      <EuiHeader position="fixed">
        <EuiHeaderSection grow={false}>
          <EuiHeaderSectionItem>
            <EuiCollapsibleNav
              isOpen={navIsOpen}
              onClose={() => setNavIsOpen(false)}
              button={
                <EuiHeaderLogo iconType="logoGibana" onClick={() => setNavIsOpen(!navIsOpen)}>
                  Gibana
                </EuiHeaderLogo>
              }
            >
              <EuiCollapsibleNavGroup title="Analytics" iconType="logoGibana" isCollapsible>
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
                    navigate('/app/management/Gibana/spaces');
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
