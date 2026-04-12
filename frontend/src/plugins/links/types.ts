export type LinkType = 'dashboardLink' | 'externalLink';

export interface LinkItem {
  id: string;
  type: LinkType;
  label: string;
  /** For dashboardLink: the dashboard ID. For externalLink: the full URL. */
  destination: string;
}

export interface LinksConfig {
  id?: string;
  title?: string;
  links: LinkItem[];
  layout?: 'vertical' | 'horizontal';
}
