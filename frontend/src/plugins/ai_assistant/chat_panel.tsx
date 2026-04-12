import React, { useEffect, useRef, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
  EuiFlexGroup,
  EuiFlexItem,
  EuiAvatar,
  EuiText,
  EuiFieldText,
  EuiButtonIcon,
  EuiCommentList,
  EuiComment,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

let msgCounter = 0;
const makeId = () => `msg-${++msgCounter}`;

const ASSISTANT_GREETINGS = [
  "Hello! I'm the Elastic AI Assistant. How can I help you today?",
  "I can help you with Elasticsearch queries, data analysis, and more.",
];

const MOCK_RESPONSES: Array<[RegExp, string]> = [
  [/anomal/i, "Anomaly detection in Elastic ML uses unsupervised machine learning to detect unusual data points. You can create an anomaly detection job under Machine Learning > Anomaly Detection."],
  [/fleet/i, "Fleet lets you manage Elastic Agents at scale. You can enroll agents, assign policies, and monitor agent status from the Fleet section."],
  [/kql/i, "KQL (Kibana Query Language) syntax example: `status:200 AND method:GET`. Use wildcards like `host.name:web-*` to match multiple hosts."],
  [/log/i, "To analyze logs, try the Logs section or use Discover with a logs-* data view. You can also use Log Rate Analysis in AIOps to find unusual spikes."],
  [/esql|es\|ql/i, "ES|QL is Elasticsearch's new piped query language. Example: `FROM logs-* | WHERE status >= 400 | STATS count = COUNT() BY host.name | SORT count DESC`"],
];

export default function ChatPanelPage() {
  const { setBreadcrumbs } = useChrome();
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: makeId(), role: 'assistant', content: ASSISTANT_GREETINGS[0], timestamp: new Date() },
  ]);
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBreadcrumbs([{ text: 'AI Assistant' }]);
  }, [setBreadcrumbs]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    const text = input.trim();
    if (!text) return;

    const userMsg: ChatMessage = { id: makeId(), role: 'user', content: text, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    // Generate a mock response
    setTimeout(() => {
      let response = "I understand your question. In a production deployment, I would connect to a large language model to provide detailed assistance. For now, I can share that Elastic has excellent documentation at elastic.co/docs.";
      for (const [pattern, resp] of MOCK_RESPONSES) {
        if (pattern.test(text)) {
          response = resp;
          break;
        }
      }
      const assistantMsg: ChatMessage = {
        id: makeId(),
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    }, 600);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <EuiPageTemplate.Section>
      <EuiTitle><h1>AI Assistant</h1></EuiTitle>
      <EuiSpacer />

      <EuiPanel style={{ maxHeight: 520, overflowY: 'auto' }}>
        <EuiCommentList>
          {messages.map((msg) => (
            <EuiComment
              key={msg.id}
              username={msg.role === 'user' ? 'You' : 'Elastic AI Assistant'}
              timestamp={msg.timestamp.toLocaleTimeString()}
              event="said"
              timelineAvatar={
                msg.role === 'assistant' ? (
                  <EuiAvatar size="s" name="AI" color="primary" iconType="sparkles" />
                ) : (
                  <EuiAvatar size="s" name="You" color="plain" />
                )
              }
            >
              <EuiText size="s"><p>{msg.content}</p></EuiText>
            </EuiComment>
          ))}
        </EuiCommentList>
        <div ref={bottomRef} />
      </EuiPanel>

      <EuiSpacer size="m" />

      <EuiFlexGroup gutterSize="s" alignItems="center">
        <EuiFlexItem>
          <EuiFieldText
            fullWidth
            placeholder="Ask me anything about your Elastic data..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButtonIcon
            display="fill"
            size="m"
            iconType="sortUp"
            aria-label="Send message"
            onClick={sendMessage}
            isDisabled={!input.trim()}
          />
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}
