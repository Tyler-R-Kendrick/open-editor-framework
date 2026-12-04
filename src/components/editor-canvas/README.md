# Editor Canvas

An HTML5 Canvas-based editor panel for rendering and manipulating components.

## Features

- **Canvas Rendering**: High-performance component rendering using HTML5 Canvas
- **Touch Support**: Drag components with touch and pinch to zoom
- **Keyboard Accessible**: Full keyboard navigation and shortcuts
- **Component Manipulation**: Select, move, resize, delete components
- **Zoom & Pan**: Smooth zooming and panning for detailed work
- **High DPI Support**: Crisp rendering on retina displays

## Usage

```typescript
import { EditorCanvas } from './editor-canvas/component.js';

// Use in HTML
<editor-canvas theme="light"></editor-canvas>
```

## Properties

| Property     | Type          | Default     | Description                                                         |
| ------------ | ------------- | ----------- | ------------------------------------------------------------------- |
| `theme`      | `EditorTheme` | `'light'`   | Visual theme (light/dark)                                           |
| `resolution` | `Resolution`  | `undefined` | Fixed canvas dimensions; omit for a canvas that fills its container |

## Events

| Event              | Detail                                          | Description                            |
| ------------------ | ----------------------------------------------- | -------------------------------------- |
| `selection-change` | `{selectedComponents: string[]}`                | Fired when component selection changes |
| `context-menu`     | `{point: Point, components: EditorComponent}`   | Fired on long press/right click        |
| `component-move`   | `{component: EditorComponent, position: Point}` | Fired when component is moved          |
| `component-resize` | `{component: EditorComponent, bounds: Bounds}`  | Fired when component is resized        |

## Keyboard Shortcuts

- **Delete/Backspace**: Delete selected components
- **Escape**: Clear selection
- **Ctrl+A**: Select all components
- **Ctrl+C**: Copy selected components
- **Ctrl+V**: Paste components
- **Ctrl+Z**: Undo
- **Ctrl+Shift+Z**: Redo

## Touch Gestures

- **Drag**: Move a component using its transparent draggable handle
- **Pinch**: Zoom canvas
- **Drag empty canvas**: Pan the view without changing document history

Zoom and pan live in the Redux viewport state, separate from undoable component edits.
On the canvas, touch gestures control the editor rather than browser scrolling or
browser pinch zoom; the zoom buttons provide an alternative way to adjust the view.

Drag interactions use `@dnd-kit` pointer, touch, and keyboard sensors. A
transparent, keyboard-focusable draggable handle is rendered for each
component. The mobile touch end-to-end test exercises a touch gesture in
Chromium and verifies that the component moves in both axes.

## Structure

The component follows the modular structure:

- `component.ts`: Main component logic, canvas rendering, touch/mouse interactions
- `editor-canvas.styles.ts`: Component-specific styles with canvas layout and theme support
- `index.ts`: Public exports
- `README.md`: Documentation
- `editor-canvas.stories.ts`: Storybook stories

## Accessibility

- Full keyboard navigation support
- Screen reader compatible with ARIA labels
- High contrast mode support
- Touch targets optimized for accessibility (minimum 44px)
- Haptic feedback on supported devices

## Canvas State

The component maintains internal state for:

- **Zoom Level**: 0.1x to 5x zoom
- **Pan Position**: X/Y offset for canvas viewport
- **Clipboard**: Copied components for paste operations

Selected component IDs live in the shared Redux canvas state so the control
panel can use the same selection. Selection-only changes do not add entries to
the undo/redo history. The canvas continues to emit `selection-change` events.

## Rendering Pipeline

1. **Clear Canvas**: Reset canvas for new frame
2. **Apply Transforms**: Apply zoom and pan transformations
3. **Render Components**: Draw each component based on type
4. **Render Selections**: Draw selection indicators and resize handles
5. **Render Overlays**: Draw any additional UI elements

## Performance Considerations

- Uses `requestAnimationFrame` for smooth 60fps rendering
- High DPI display optimization with `devicePixelRatio`
- Efficient hit testing for component selection
- Canvas pooling for complex operations
