import React from 'react';
import {
  EuiTitle,
  EuiSpacer,
  EuiListGroup,
  EuiListGroupItem,
  EuiText,
} from '@elastic/eui';
import { WorkpadElement, ElementPosition } from './types';

interface ElementTemplate {
  label: string;
  icon: string;
  category: string;
  expression: string;
  defaultSize: { width: number; height: number };
}

const ELEMENT_TEMPLATES: ElementTemplate[] = [
  {
    label: 'Text',
    icon: 'visText',
    category: 'Text',
    expression: 'markdown "Enter your text here"',
    defaultSize: { width: 300, height: 100 },
  },
  {
    label: 'Metric',
    icon: 'visMetric',
    category: 'Charts',
    expression: 'metric value=0 label="Metric"',
    defaultSize: { width: 200, height: 120 },
  },
  {
    label: 'Image',
    icon: 'image',
    category: 'Images',
    expression: 'image',
    defaultSize: { width: 300, height: 200 },
  },
  {
    label: 'Rectangle',
    icon: 'vector',
    category: 'Shapes',
    expression: 'shape shape="rectangle" fill="#69707D"',
    defaultSize: { width: 200, height: 100 },
  },
  {
    label: 'Circle',
    icon: 'dot',
    category: 'Shapes',
    expression: 'shape shape="circle" fill="#69707D"',
    defaultSize: { width: 100, height: 100 },
  },
  {
    label: 'Triangle',
    icon: 'sortUp',
    category: 'Shapes',
    expression: 'shape shape="triangle" fill="#69707D"',
    defaultSize: { width: 100, height: 100 },
  },
  {
    label: 'Markdown',
    icon: 'editorCodeBlock',
    category: 'Text',
    expression: 'markdown "## Hello\nEnter **markdown** content here."',
    defaultSize: { width: 400, height: 200 },
  },
  {
    label: 'Bar Chart',
    icon: 'visBarVertical',
    category: 'Charts',
    expression: 'filters | essql query="SELECT * FROM indexName" | pointseries x="column1" y="column2" | plot',
    defaultSize: { width: 400, height: 300 },
  },
];

const CATEGORIES = ['Charts', 'Text', 'Images', 'Shapes'];

interface ElementPickerProps {
  onAddElement: (element: Omit<WorkpadElement, 'id'>) => void;
}

export function ElementPicker({ onAddElement }: ElementPickerProps) {
  const defaultPosition: Omit<ElementPosition, 'left' | 'top'> = {
    angle: 0,
    width: 0,
    height: 0,
  };

  const handleAdd = (template: ElementTemplate) => {
    onAddElement({
      expression: template.expression,
      position: {
        ...defaultPosition,
        left: 50,
        top: 50,
        width: template.defaultSize.width,
        height: template.defaultSize.height,
      },
    });
  };

  return (
    <div style={{ padding: '12px', overflowY: 'auto', height: '100%' }}>
      <EuiTitle size="xs">
        <h3>Add Element</h3>
      </EuiTitle>
      <EuiSpacer size="s" />
      {CATEGORIES.map((category) => {
        const items = ELEMENT_TEMPLATES.filter((t) => t.category === category);
        if (items.length === 0) return null;
        return (
          <div key={category}>
            <EuiText size="xs" color="subdued">
              <strong>{category}</strong>
            </EuiText>
            <EuiSpacer size="xs" />
            <EuiListGroup gutterSize="none" flush>
              {items.map((template) => (
                <EuiListGroupItem
                  key={template.label}
                  iconType={template.icon}
                  label={template.label}
                  size="xs"
                  onClick={() => handleAdd(template)}
                  style={{ cursor: 'pointer' }}
                />
              ))}
            </EuiListGroup>
            <EuiSpacer size="s" />
          </div>
        );
      })}
    </div>
  );
}
