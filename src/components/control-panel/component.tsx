import React, { useState, useMemo, useEffect, useRef } from 'react';
import { EditorTheme } from '../../types/editor-types';
import {
  BaseComponent,
  ComponentPropertyValue
} from '../../types/component-base';
import {
  removeComponent,
  setSelectedComponents,
  useAppDispatch,
  useAppSelector,
  updateComponent
} from '../../store';
import type { RootState } from '../../store';
import { useStore } from 'react-redux';
import {
  PropertyField,
  ControlPanelConfig,
  FieldRendererMap,
  PropertySection
} from './types';
import { defaultFieldRenderers } from './field-renderers';
import { defaultSections } from './config';
import {
  AnalyticsEvents,
  ExperimentFlags,
  resolvePropertyEditMode,
  track
} from '../../analytics';
import { useFeatureFlag } from '../../hooks/useFeatureFlag';
import { validatePropertyValue } from '../../utils/propertyValidation';
import { useMessageFormatter } from '@react-aria/i18n';
import propertyValidationMessages from '../../i18n/propertyValidationMessages';

interface ControlPanelProps {
  theme: EditorTheme;
  'aria-label'?: string;
  config?: ControlPanelConfig;
}

/**
 * Control panel for editing component properties
 * Features:
 * - Dynamic property forms based on selected components
 * - Live preview of changes
 * - Grouped property categories
 * - Keyboard navigation support
 * - Touch-friendly controls
 * - Configurable field renderers and sections
 */
export const ControlPanel: React.FC<ControlPanelProps> = ({
  theme,
  'aria-label': ariaLabel,
  config = {}
}) => {
  const dispatch = useAppDispatch();
  const reduxStore = useStore<RootState>();
  const formatValidationMessage = useMessageFormatter(
    propertyValidationMessages
  );
  const components = useAppSelector((state) => state.canvas.present.components);
  const selectedComponents = useAppSelector(
    (state) => state.canvas.present.selectedComponents
  );
  const propertyFlag = useFeatureFlag(ExperimentFlags.PROPERTY_LIVE_PREVIEW);
  const editMode = resolvePropertyEditMode(propertyFlag);
  const selectedComponentId =
    selectedComponents.length === 1 ? selectedComponents[0] : null;
  const [selectedComponentName, setSelectedComponentName] =
    useState<string>('');
  const [properties, setProperties] = useState<PropertyField[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const dirtyFields = useRef(new Set<string>());

  useEffect(() => {
    dirtyFields.current.clear();
  }, [selectedComponentId]);

  // Merge provided config with defaults
  const fieldRenderers: FieldRendererMap = useMemo(() => {
    return {
      ...(defaultFieldRenderers as FieldRendererMap),
      ...(config.fieldRenderers || {})
    };
  }, [config.fieldRenderers]);

  const baseSections = useMemo(
    () => config.sections || defaultSections,
    [config.sections]
  );

  const sections: PropertySection[] = useMemo(() => {
    const known = new Set(baseSections.flatMap((s) => s.fields));
    const extras = properties.map((p) => p.key).filter((k) => !known.has(k));
    return extras.length > 0
      ? [...baseSections, { title: 'Other', fields: extras }]
      : baseSections;
  }, [baseSections, properties]);

  const loadComponentProperties = (component: BaseComponent | undefined) => {
    if (!component) {
      setProperties([]);
      setSelectedComponentName('');
      return;
    }
    setSelectedComponentName(component.name);
    const fields: PropertyField[] = Object.entries(component.properties).map(
      ([key, value]) => {
        let type: string = 'text';
        if (typeof value === 'number') type = 'number';
        else if (typeof value === 'boolean') type = 'checkbox';
        else if (key.toLowerCase().includes('color')) type = 'color';
        return {
          key,
          label: key
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, (s) => s.toUpperCase()),
          type,
          value
        };
      }
    );
    setProperties(fields);
  };

  useEffect(() => {
    const handleSelection = (event: InstanceType<typeof globalThis.Event>) => {
      const detail: unknown = (
        event as InstanceType<typeof globalThis.CustomEvent>
      ).detail;
      const ids =
        detail && typeof detail === 'object' && 'selectedComponents' in detail
          ? detail.selectedComponents
          : undefined;
      if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string'))
        return;
      const current = reduxStore.getState().canvas.present.selectedComponents;
      if (
        ids.length !== current.length ||
        ids.some((id, index) => id !== current[index])
      ) {
        dispatch(setSelectedComponents(ids));
      }
    };
    window.addEventListener('selection-change', handleSelection);
    return () =>
      window.removeEventListener('selection-change', handleSelection);
  }, [dispatch, reduxStore]);

  useEffect(() => {
    if (selectedComponentId) {
      loadComponentProperties(
        components.find((c) => c.id === selectedComponentId)
      );
    } else {
      loadComponentProperties(undefined);
    }
  }, [components, selectedComponentId]);

  const commitProperty = (
    key: string,
    value: ComponentPropertyValue,
    options: { validate: boolean; update: boolean; emit: boolean }
  ) => {
    if (!selectedComponentId) return;
    const component = components.find((c) => c.id === selectedComponentId);
    if (!component) return;

    let nextValue = value;
    if (options.validate) {
      const result = validatePropertyValue(key, value, {
        type: properties.find((p) => p.key === key)?.type as
          | 'text'
          | 'number'
          | 'color'
          | 'checkbox'
          | 'select'
          | 'range'
          | undefined,
        min: properties.find((p) => p.key === key)?.min,
        max: properties.find((p) => p.key === key)?.max
      });
      if (!result.valid) {
        setFieldErrors((prev) => ({
          ...prev,
          [key]: formatValidationMessage(result.error ?? 'invalid')
        }));
        return;
      }
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      nextValue = result.value as ComponentPropertyValue;
    }

    if (options.update) {
      const updated = new BaseComponent({
        ...component,
        properties: { ...component.properties, [key]: nextValue }
      });
      dispatch(updateComponent(updated));
    }
    if (options.emit) {
      track(AnalyticsEvents.COMPONENT_PROPERTY_CHANGED, {
        component_id: selectedComponentId,
        property_key: key,
        panel: 'control-panel',
        edit_mode: editMode
      });
    }
  };

  const handlePropertyChange = (key: string, value: ComponentPropertyValue) => {
    dirtyFields.current.add(key);
    setProperties((prev) =>
      prev.map((prop) => (prop.key === key ? { ...prop, value } : prop))
    );
    if (editMode === 'blur') {
      return;
    }
    commitProperty(key, value, {
      validate: editMode === 'live-validated',
      update: true,
      emit: false
    });
  };

  const handlePropertyCommit = (key: string, value: ComponentPropertyValue) => {
    setProperties((prev) =>
      prev.map((prop) => (prop.key === key ? { ...prop, value } : prop))
    );
    if (!dirtyFields.current.has(key)) return;
    commitProperty(key, value, {
      validate: editMode === 'live-validated',
      update: editMode === 'blur',
      emit: true
    });
    dirtyFields.current.delete(key);
  };

  const renderPropertyField = (property: PropertyField) => {
    const FieldRenderer = fieldRenderers[property.type];

    if (!FieldRenderer) {
      console.warn(`No renderer found for field type: ${property.type}`);
      return null;
    }

    return (
      <FieldRenderer
        property={property}
        theme={theme}
        onChange={handlePropertyChange}
        onCommit={handlePropertyCommit}
        error={fieldErrors[property.key]}
      />
    );
  };

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: theme === 'dark' ? '#374151' : 'white',
        overflow: 'hidden'
      }}
      aria-label={ariaLabel || 'Properties Panel'}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px',
          borderBottom: `1px solid ${theme === 'dark' ? '#4b5563' : '#e2e8f0'}`
        }}
      >
        <h2
          style={{
            margin: '0 0 8px 0',
            fontSize: '18px',
            fontWeight: '600',
            color: theme === 'dark' ? '#f8fafc' : '#1e293b'
          }}
        >
          Properties
        </h2>
        {selectedComponentId ? (
          <p
            data-testid="selected-component-name"
            style={{
              margin: 0,
              fontSize: '14px',
              color: theme === 'dark' ? '#9ca3af' : '#6b7280'
            }}
          >
            {selectedComponentName}
          </p>
        ) : (
          <p
            style={{
              margin: 0,
              fontSize: '14px',
              color: theme === 'dark' ? '#9ca3af' : '#6b7280'
            }}
          >
            No component selected
          </p>
        )}
      </div>

      {/* Properties form */}
      {selectedComponentId ? (
        <div
          style={{
            flex: 1,
            overflow: 'auto',
            padding: '16px'
          }}
        >
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
          >
            {sections.map((section) => {
              const sectionFields = properties.filter((p) =>
                section.fields.includes(p.key)
              );

              if (sectionFields.length === 0) {
                return null;
              }

              return (
                <section key={section.title}>
                  <h3
                    style={{
                      margin: '0 0 12px 0',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: theme === 'dark' ? '#d1d5db' : '#374151',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}
                  >
                    {section.title}
                  </h3>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '16px'
                    }}
                  >
                    {sectionFields.map((property) => (
                      <div key={property.key}>
                        <label
                          style={{
                            display: 'block',
                            marginBottom: '6px',
                            fontSize: '14px',
                            fontWeight: '500',
                            color: theme === 'dark' ? '#f8fafc' : '#1e293b'
                          }}
                        >
                          {property.label}
                        </label>
                        {renderPropertyField(property)}
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '32px',
            textAlign: 'center',
            color: theme === 'dark' ? '#9ca3af' : '#6b7280'
          }}
        >
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎯</div>
          <h3
            style={{
              margin: '0 0 8px 0',
              fontSize: '18px',
              fontWeight: '600',
              color: theme === 'dark' ? '#d1d5db' : '#374151'
            }}
          >
            No Component Selected
          </h3>
          <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.5' }}>
            Select a component on the canvas to edit its properties
          </p>
        </div>
      )}

      {/* Actions */}
      {selectedComponentId && (
        <div
          style={{
            padding: '16px',
            borderTop: `1px solid ${theme === 'dark' ? '#4b5563' : '#e2e8f0'}`,
            background: theme === 'dark' ? '#4b5563' : '#f8fafc'
          }}
        >
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => console.log('Reset properties')}
              style={{
                flex: 1,
                padding: '8px 16px',
                border: `1px solid ${theme === 'dark' ? '#6b7280' : '#d1d5db'}`,
                borderRadius: '6px',
                background: 'transparent',
                color: theme === 'dark' ? '#d1d5db' : '#374151',
                cursor: 'pointer',
                fontSize: '14px',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background =
                  theme === 'dark' ? '#6b7280' : '#f3f4f6';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              Reset
            </button>
            <button
              onClick={() => {
                if (selectedComponentId)
                  dispatch(removeComponent(selectedComponentId));
              }}
              style={{
                flex: 1,
                padding: '8px 16px',
                border: '1px solid #dc2626',
                borderRadius: '6px',
                background: '#dc2626',
                color: '#ffffff',
                cursor: 'pointer',
                fontSize: '14px',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#b91c1c';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#dc2626';
              }}
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
