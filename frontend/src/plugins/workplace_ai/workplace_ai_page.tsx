// frontend/src/plugins/workplace_ai/workplace_ai_page.tsx
import React, { useEffect } from 'react';
import {
  EuiButton,
  EuiEmptyPrompt,
  EuiPageTemplate,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

export default function WorkplaceAIPage() {
  const { setBreadcrumbs } = useChrome();
  useEffect(() => {
    setBreadcrumbs([{ text: 'Workplace AI' }]);
  }, [setBreadcrumbs]);

  return (
    <EuiPageTemplate.Section>
      <EuiEmptyPrompt
        iconType="sparkles"
        iconColor="accent"
        title={<h1>Workplace AI</h1>}
        body={
          <p>
            Workplace AI brings the power of large language models to your Elastic data.
            Ask questions in natural language, get instant answers from your indexed content,
            and automate workflows with AI-powered actions.
          </p>
        }
        actions={[
          <EuiButton fill href="https://www.elastic.co/enterprise-search" target="_blank">
            Learn more
          </EuiButton>,
        ]}
      />
    </EuiPageTemplate.Section>
  );
}
