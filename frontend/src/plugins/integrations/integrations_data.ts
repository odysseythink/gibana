export interface Integration {
  name: string;
  title: string;
  description: string;
  categories: string[];
  iconUrl?: string;
  iconType?: string;
  version: string;
  installed?: boolean;
}

export const INTEGRATIONS: Integration[] = [
  {
    name: 'nginx',
    title: 'Nginx',
    description: 'Collect logs and metrics from Nginx HTTP servers.',
    categories: ['web'],
    iconType: 'logoNginx',
    version: '1.18.0',
  },
  {
    name: 'apache',
    title: 'Apache HTTP Server',
    description: 'Collect logs and metrics from Apache HTTP servers.',
    categories: ['web'],
    iconType: 'logoApache',
    version: '1.13.0',
  },
  {
    name: 'mysql',
    title: 'MySQL',
    description: 'Collect logs and metrics from MySQL database servers.',
    categories: ['datastore'],
    iconType: 'logoMySQL',
    version: '1.15.0',
  },
  {
    name: 'postgresql',
    title: 'PostgreSQL',
    description: 'Collect logs and metrics from PostgreSQL database servers.',
    categories: ['datastore'],
    iconType: 'logoPostgres',
    version: '1.12.0',
  },
  {
    name: 'kubernetes',
    title: 'Kubernetes',
    description: 'Collect logs and metrics from Kubernetes clusters.',
    categories: ['containers', 'kubernetes_orchestration'],
    iconType: 'logoKubernetes',
    version: '1.48.0',
  },
  {
    name: 'docker',
    title: 'Docker',
    description: 'Collect logs and metrics from Docker containers.',
    categories: ['containers'],
    iconType: 'logoDocker',
    version: '2.5.0',
  },
  {
    name: 'aws',
    title: 'AWS',
    description: 'Collect logs and metrics from Amazon Web Services.',
    categories: ['cloud'],
    iconType: 'logoAWS',
    version: '2.19.1',
  },
  {
    name: 'gcp',
    title: 'Google Cloud',
    description: 'Collect logs and metrics from Google Cloud Platform.',
    categories: ['cloud'],
    iconType: 'logoGCP',
    version: '2.25.0',
  },
  {
    name: 'azure',
    title: 'Microsoft Azure',
    description: 'Collect logs and metrics from Microsoft Azure.',
    categories: ['cloud'],
    iconType: 'logoAzure',
    version: '1.5.39',
  },
  {
    name: 'elasticsearch',
    title: 'Elasticsearch',
    description: 'Collect logs and metrics from Elasticsearch clusters.',
    categories: ['datastore', 'elastic_stack'],
    iconType: 'logoElasticsearch',
    version: '1.7.0',
  },
  {
    name: 'windows',
    title: 'Windows',
    description: 'Collect logs and metrics from Windows hosts.',
    categories: ['os_system'],
    iconType: 'logoWindows',
    version: '1.43.0',
  },
  {
    name: 'linux',
    title: 'Linux',
    description: 'Collect system logs and metrics from Linux hosts.',
    categories: ['os_system'],
    iconType: 'logoLinux',
    version: '1.7.0',
  },
];
