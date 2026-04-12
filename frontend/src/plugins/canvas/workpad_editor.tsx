import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  EuiFlexGroup,
  EuiFlexItem,
  EuiLoadingSpinner,
  EuiButton,
  EuiButtonIcon,
  EuiFieldText,
  EuiTitle,
  EuiSpacer,
  EuiPanel,
  EuiText,
  EuiToolTip,
  EuiFormRow,
  EuiTextArea,
  EuiRange,
  EuiSplitPanel,
} from '@elastic/eui';
import { getWorkpad, saveWorkpad } from './service';
import { Workpad, WorkpadPage, WorkpadElement, ElementPosition } from './types';
import { CanvasElement } from './canvas_element';
import { PageManager } from './page_manager';
import { ElementPicker } from './element_picker';
import { useChrome } from '../../services/chrome';
import { useToasts } from '../../services/notifications';

let elementIdCounter = 1;
function generateElementId(): string {
  return `element-${Date.now()}-${elementIdCounter++}`;
}

let pageIdCounter = 1;
function generatePageId(): string {
  return `page-${Date.now()}-${pageIdCounter++}`;
}

function createDefaultWorkpad(): Workpad {
  const pageId = generatePageId();
  return {
    id: '',
    name: 'New Workpad',
    width: 1080,
    height: 720,
    pages: [{ id: pageId, elements: [] }],
  };
}

export default function WorkpadEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setBreadcrumbs } = useChrome();
  const toasts = useToasts();

  const isNew = id === 'new';

  const { data: loadedWorkpad, isLoading } = useQuery({
    queryKey: ['canvas-workpad', id],
    queryFn: () => getWorkpad(id!),
    enabled: !isNew,
  });

  const [workpad, setWorkpad] = useState<Workpad | null>(null);
  const [activePageId, setActivePageId] = useState<string>('');
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [isPresentMode, setIsPresentMode] = useState(false);

  useEffect(() => {
    if (isNew) {
      const def = createDefaultWorkpad();
      setWorkpad(def);
      setActivePageId(def.pages[0].id);
    }
  }, [isNew]);

  useEffect(() => {
    if (loadedWorkpad) {
      setWorkpad(loadedWorkpad);
      setActivePageId(loadedWorkpad.pages[0]?.id ?? '');
    }
  }, [loadedWorkpad]);

  useEffect(() => {
    if (workpad) {
      setBreadcrumbs([
        { text: 'Canvas', href: '/app/canvas' },
        { text: workpad.name },
      ]);
    }
  }, [workpad, setBreadcrumbs]);

  const saveMutation = useMutation({
    mutationFn: saveWorkpad,
    onSuccess: () => {
      toasts.addSuccess('Workpad saved');
      if (isNew && workpad) {
        navigate('/app/canvas', { replace: true });
      }
    },
    onError: (err: Error) => toasts.addError(err, { title: 'Save failed' }),
  });

  const activePage = workpad?.pages.find((p) => p.id === activePageId) ?? null;
  const selectedElement = activePage?.elements.find((e) => e.id === selectedElementId) ?? null;

  const updateWorkpad = useCallback((updater: (w: Workpad) => Workpad) => {
    setWorkpad((prev) => (prev ? updater(prev) : prev));
  }, []);

  const handleAddElement = useCallback(
    (partial: Omit<WorkpadElement, 'id'>) => {
      const newEl: WorkpadElement = { ...partial, id: generateElementId() };
      updateWorkpad((w) => ({
        ...w,
        pages: w.pages.map((p) =>
          p.id === activePageId ? { ...p, elements: [...p.elements, newEl] } : p
        ),
      }));
      setSelectedElementId(newEl.id);
    },
    [activePageId, updateWorkpad]
  );

  const handlePositionChange = useCallback(
    (elId: string, posUpdate: Partial<ElementPosition>) => {
      updateWorkpad((w) => ({
        ...w,
        pages: w.pages.map((p) =>
          p.id === activePageId
            ? {
                ...p,
                elements: p.elements.map((e) =>
                  e.id === elId ? { ...e, position: { ...e.position, ...posUpdate } } : e
                ),
              }
            : p
        ),
      }));
    },
    [activePageId, updateWorkpad]
  );

  const handleExpressionChange = useCallback(
    (elId: string, expression: string) => {
      updateWorkpad((w) => ({
        ...w,
        pages: w.pages.map((p) =>
          p.id === activePageId
            ? {
                ...p,
                elements: p.elements.map((e) =>
                  e.id === elId ? { ...e, expression } : e
                ),
              }
            : p
        ),
      }));
    },
    [activePageId, updateWorkpad]
  );

  const handleDeleteElement = useCallback(
    (elId: string) => {
      updateWorkpad((w) => ({
        ...w,
        pages: w.pages.map((p) =>
          p.id === activePageId
            ? { ...p, elements: p.elements.filter((e) => e.id !== elId) }
            : p
        ),
      }));
      setSelectedElementId(null);
    },
    [activePageId, updateWorkpad]
  );

  const handleAddPage = useCallback(() => {
    const newPage: WorkpadPage = { id: generatePageId(), elements: [] };
    updateWorkpad((w) => ({ ...w, pages: [...w.pages, newPage] }));
    setActivePageId(newPage.id);
  }, [updateWorkpad]);

  const handleRemovePage = useCallback(
    (pageId: string) => {
      updateWorkpad((w) => {
        const remaining = w.pages.filter((p) => p.id !== pageId);
        return { ...w, pages: remaining };
      });
      setWorkpad((prev) => {
        if (!prev) return prev;
        const remaining = prev.pages.filter((p) => p.id !== pageId);
        if (activePageId === pageId && remaining.length > 0) {
          setActivePageId(remaining[0].id);
        }
        return prev;
      });
    },
    [activePageId, updateWorkpad]
  );

  if (isLoading || !workpad) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <EuiLoadingSpinner size="xl" />
      </div>
    );
  }

  if (isPresentMode && activePage) {
    return (
      <div style={{ position: 'fixed', inset: 0, background: '#000', zIndex: 9999 }}>
        <div
          style={{
            width: workpad.width,
            height: workpad.height,
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%) scale(1)',
            background: '#fff',
          }}
        >
          {activePage.elements.map((el) => (
            <CanvasElement
              key={el.id}
              element={el}
              isSelected={false}
              onSelect={() => {}}
              onPositionChange={() => {}}
            />
          ))}
        </div>
        <EuiButton
          style={{ position: 'fixed', top: 16, right: 16, zIndex: 10000 }}
          color="text"
          onClick={() => setIsPresentMode(false)}
        >
          Exit
        </EuiButton>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      {/* Top toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '8px 16px', borderBottom: '1px solid #D3DAE6', background: '#fff', gap: 12 }}>
        <EuiButtonIcon iconType="arrowLeft" aria-label="Back" onClick={() => navigate('/app/canvas')} />
        <EuiFieldText
          value={workpad.name}
          onChange={(e) => updateWorkpad((w) => ({ ...w, name: e.target.value }))}
          compressed
          style={{ width: 220 }}
          aria-label="Workpad name"
        />
        <div style={{ flex: 1 }} />
        <EuiText size="xs" color="subdued" style={{ whiteSpace: 'nowrap' }}>
          Zoom
        </EuiText>
        <div style={{ width: 100 }}>
          <EuiRange
            min={0.25}
            max={2}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(parseFloat((e as React.ChangeEvent<HTMLInputElement>).target.value))}
            compressed
            showInput={false}
            aria-label="Zoom level"
          />
        </div>
        <EuiText size="xs">{Math.round(zoom * 100)}%</EuiText>
        <EuiToolTip content="Present">
          <EuiButtonIcon iconType="fullScreen" aria-label="Present" onClick={() => setIsPresentMode(true)} />
        </EuiToolTip>
        <EuiButton
          fill
          size="s"
          onClick={() => saveMutation.mutate(workpad)}
          isLoading={saveMutation.isPending}
        >
          Save
        </EuiButton>
      </div>

      {/* Main content area */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left sidebar: element picker */}
        <div style={{ width: 200, borderRight: '1px solid #D3DAE6', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <ElementPicker onAddElement={handleAddElement} />
        </div>

        {/* Center: canvas */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#C5CDD4' }}>
          <div
            style={{ flex: 1, overflow: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
            onClick={() => setSelectedElementId(null)}
          >
            {activePage && (
              <div
                style={{
                  position: 'relative',
                  width: workpad.width,
                  height: workpad.height,
                  background: '#fff',
                  transform: `scale(${zoom})`,
                  transformOrigin: 'center center',
                  flexShrink: 0,
                  boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
                }}
              >
                {activePage.elements.map((el) => (
                  <CanvasElement
                    key={el.id}
                    element={el}
                    isSelected={selectedElementId === el.id}
                    onSelect={setSelectedElementId}
                    onPositionChange={handlePositionChange}
                  />
                ))}
              </div>
            )}
          </div>
          {/* Page manager at bottom */}
          <PageManager
            pages={workpad.pages}
            activePageId={activePageId}
            onSelectPage={setActivePageId}
            onAddPage={handleAddPage}
            onRemovePage={handleRemovePage}
          />
        </div>

        {/* Right sidebar: element settings */}
        <div style={{ width: 260, borderLeft: '1px solid #D3DAE6', overflow: 'auto', background: '#fff' }}>
          {selectedElement ? (
            <ElementSettings
              element={selectedElement}
              onExpressionChange={(expr) => handleExpressionChange(selectedElement.id, expr)}
              onPositionChange={(pos) => handlePositionChange(selectedElement.id, pos)}
              onDelete={() => handleDeleteElement(selectedElement.id)}
            />
          ) : (
            <div style={{ padding: 16 }}>
              <EuiText size="s" color="subdued">
                <p>Select an element to edit its settings.</p>
              </EuiText>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface ElementSettingsProps {
  element: WorkpadElement;
  onExpressionChange: (expr: string) => void;
  onPositionChange: (pos: Partial<ElementPosition>) => void;
  onDelete: () => void;
}

function ElementSettings({ element, onExpressionChange, onPositionChange, onDelete }: ElementSettingsProps) {
  const { position } = element;

  return (
    <div style={{ padding: 16 }}>
      <EuiFlexGroup justifyContent="spaceBetween" alignItems="center" gutterSize="s">
        <EuiFlexItem>
          <EuiTitle size="xs">
            <h4>Element</h4>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButtonIcon
            iconType="trash"
            color="danger"
            aria-label="Delete element"
            onClick={onDelete}
            size="s"
          />
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="m" />
      <EuiFormRow label="Expression" fullWidth>
        <EuiTextArea
          value={element.expression}
          onChange={(e) => onExpressionChange(e.target.value)}
          rows={4}
          fullWidth
          compressed
        />
      </EuiFormRow>
      <EuiSpacer size="m" />
      <EuiTitle size="xxs">
        <h5>Position</h5>
      </EuiTitle>
      <EuiSpacer size="s" />
      <EuiFlexGroup gutterSize="s">
        <EuiFlexItem>
          <EuiFormRow label="X" compressed>
            <EuiFieldText
              value={String(Math.round(position.left))}
              onChange={(e) => onPositionChange({ left: Number(e.target.value) || 0 })}
              compressed
            />
          </EuiFormRow>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiFormRow label="Y" compressed>
            <EuiFieldText
              value={String(Math.round(position.top))}
              onChange={(e) => onPositionChange({ top: Number(e.target.value) || 0 })}
              compressed
            />
          </EuiFormRow>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiFlexGroup gutterSize="s">
        <EuiFlexItem>
          <EuiFormRow label="W" compressed>
            <EuiFieldText
              value={String(Math.round(position.width))}
              onChange={(e) => onPositionChange({ width: Number(e.target.value) || 1 })}
              compressed
            />
          </EuiFormRow>
        </EuiFlexItem>
        <EuiFlexItem>
          <EuiFormRow label="H" compressed>
            <EuiFieldText
              value={String(Math.round(position.height))}
              onChange={(e) => onPositionChange({ height: Number(e.target.value) || 1 })}
              compressed
            />
          </EuiFormRow>
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiFormRow label="Rotation (deg)" compressed>
        <EuiFieldText
          value={String(position.angle)}
          onChange={(e) => onPositionChange({ angle: Number(e.target.value) || 0 })}
          compressed
        />
      </EuiFormRow>
    </div>
  );
}
