// frontend/src/plugins/search_assistant/chat_panel.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  EuiPageTemplate,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
  EuiFlexGroup,
  EuiFlexItem,
  EuiText,
  EuiFieldText,
  EuiButton,
  EuiAvatar,
  EuiHorizontalRule,
  EuiCallOut,
  EuiBadge,
  EuiCode,
} from '@elastic/eui';
import { useChrome } from '../../services/chrome';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const SUGGESTIONS = [
  'How do I create a semantic search index?',
  'What is the difference between BM25 and ELSER?',
  'How do I use query rules to pin documents?',
  'Show me an example hybrid search query',
  'How do I configure synonyms for my index?',
];

const RESPONSES: Record<string, string> = {
  default:
    "I'm the Search Assistant, a placeholder AI sidebar for search help. In a full implementation I would answer questions about Elasticsearch search features, help you build queries, and guide you through setting up semantic search.\n\nFor now, explore the Search tools using the navigation above.",
};

let msgId = 1;

export default function ChatPanel() {
  const { setBreadcrumbs } = useChrome();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: String(msgId++),
      role: 'assistant',
      content:
        "Hello! I'm your Search Assistant. Ask me anything about Elasticsearch search features, query building, or how to get started with semantic search.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBreadcrumbs([{ text: 'Search' }, { text: 'Search Assistant' }]);
  }, [setBreadcrumbs]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = (text: string) => {
    if (!text.trim()) return;
    const userMsg: Message = {
      id: String(msgId++),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };
    const assistantMsg: Message = {
      id: String(msgId++),
      role: 'assistant',
      content: RESPONSES.default,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
  };

  return (
    <EuiPageTemplate.Section>
      <EuiTitle size="l"><h1>Search Assistant</h1></EuiTitle>
      <EuiText color="subdued">
        <p>AI-powered chat sidebar for search help and query building.</p>
      </EuiText>
      <EuiSpacer size="m" />

      <EuiCallOut title="Placeholder UI" color="primary" iconType="iInCircle" size="s">
        <p>
          This is a placeholder for the AI Search Assistant. In a production deployment this
          would connect to an LLM backend for real-time search guidance.
        </p>
      </EuiCallOut>
      <EuiSpacer size="l" />

      <EuiFlexGroup>
        <EuiFlexItem grow={3}>
          <EuiPanel hasBorder paddingSize="none" style={{ height: 520, display: 'flex', flexDirection: 'column' }}>
            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    marginBottom: 16,
                    display: 'flex',
                    flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                    alignItems: 'flex-start',
                    gap: 8,
                  }}
                >
                  <EuiAvatar
                    size="s"
                    name={msg.role === 'user' ? 'User' : 'AI'}
                    color={msg.role === 'user' ? '#006BB4' : '#017D73'}
                  />
                  <div
                    style={{
                      maxWidth: '80%',
                      background: msg.role === 'user' ? '#E6F4FF' : '#F5F7FA',
                      borderRadius: 8,
                      padding: '8px 12px',
                    }}
                  >
                    <EuiText size="s" style={{ whiteSpace: 'pre-wrap' }}>
                      {msg.content}
                    </EuiText>
                    <EuiText size="xs" color="subdued">
                      {msg.timestamp.toLocaleTimeString()}
                    </EuiText>
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            <EuiHorizontalRule margin="none" />
            {/* Input */}
            <div style={{ padding: 12 }}>
              <EuiFlexGroup gutterSize="s">
                <EuiFlexItem>
                  <EuiFieldText
                    fullWidth
                    placeholder="Ask a question about search..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') send(input);
                    }}
                  />
                </EuiFlexItem>
                <EuiFlexItem grow={false}>
                  <EuiButton fill onClick={() => send(input)} isDisabled={!input.trim()}>
                    Send
                  </EuiButton>
                </EuiFlexItem>
              </EuiFlexGroup>
            </div>
          </EuiPanel>
        </EuiFlexItem>

        {/* Suggestions sidebar */}
        <EuiFlexItem grow={1}>
          <EuiPanel hasBorder paddingSize="m">
            <EuiTitle size="xs"><h4>Suggested questions</h4></EuiTitle>
            <EuiSpacer size="s" />
            <EuiFlexGroup direction="column" gutterSize="s">
              {SUGGESTIONS.map((s) => (
                <EuiFlexItem key={s}>
                  <EuiButton
                    size="s"
                    color="text"
                    fullWidth
                    onClick={() => send(s)}
                    style={{ textAlign: 'left', justifyContent: 'flex-start' }}
                  >
                    {s}
                  </EuiButton>
                </EuiFlexItem>
              ))}
            </EuiFlexGroup>
          </EuiPanel>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPageTemplate.Section>
  );
}
