import { platform } from '../platform'
import { useEffect, useRef, useState } from 'react'
import { analyticsOn } from '../lib/analytics'
import { PRIVACY_URL, REPO_URL, featureRequestUrl } from '../shared/brand'

/**
 * In-app menu bar.
 *
 * The desktop build used the native Windows menu, which does not exist in a
 * browser. This reproduces the same commands and shortcuts. On touch devices it
 * collapses to a single button, since a menu bar is unusable on a phone.
 */

interface MenuItem {
  label: string
  action?: string
  accelerator?: string
  separator?: boolean
  href?: string
}

interface Menu {
  label: string
  items: MenuItem[]
}

const MENUS: Menu[] = [
  {
    label: 'File',
    items: [
      { label: 'New', action: 'file:new', accelerator: 'Ctrl+N' },
      { label: 'Open…', action: 'file:open', accelerator: 'Ctrl+O' },
      { label: 'My documents', action: 'file:library' },
      { separator: true, label: '' },
      { label: 'Save', action: 'file:save', accelerator: 'Ctrl+S' },
      { label: 'Save as…', action: 'file:saveAs', accelerator: 'Ctrl+Shift+S' },
      { label: 'Version history…', action: 'file:versions' },
      { label: 'AutoSave every 30 seconds', action: 'file:autosave' },
      { separator: true, label: '' },
      { label: 'Export as HTML…', action: 'file:export:html' },
      { label: 'Export as PDF…', action: 'file:export:pdf' },
        { label: 'Export as Word (.docx)…', action: 'file:export:docx' },
      { label: 'Export without annotations…', action: 'file:export:clean' },
      { label: 'Export annotations…', action: 'file:export:annotations' },
      { label: 'Export annotation summary…', action: 'file:export:annotationSummary' },
      { label: 'Load annotations…', action: 'file:importAnnotations' },
      { separator: true, label: '' },
      { label: 'Convert to Markdown…', action: 'convert:open', accelerator: 'Ctrl+Shift+M' },
      { label: 'Merge files…', action: 'file:merge' },
      { label: 'Compare documents…', action: 'file:compare' },
      { separator: true, label: '' },
      { label: 'Page setup…', action: 'file:pageSetup' },
      { label: 'Print…', action: 'file:print', accelerator: 'Ctrl+P' }
    ]
  },
  {
    label: 'Edit',
    items: [
      { label: 'Undo', action: 'edit:undo', accelerator: 'Ctrl+Z' },
      { label: 'Redo', action: 'edit:redo', accelerator: 'Ctrl+Y' },
      { separator: true, label: '' },
      { separator: true, label: '' },
      { label: 'Cut', action: 'edit:cut', accelerator: 'Ctrl+X' },
      { label: 'Copy', action: 'edit:copy', accelerator: 'Ctrl+C' },
      { label: 'Paste', action: 'edit:paste', accelerator: 'Ctrl+V' },
      { label: 'Select all', action: 'edit:selectAll', accelerator: 'Ctrl+A' },
      { separator: true, label: '' },
      { label: 'Find…', action: 'edit:find', accelerator: 'Ctrl+F' },
      { label: 'Paste picture: ask each time', action: 'edit:pasteImageAsk' },
      { label: 'Dictation (voice typing)…', action: 'edit:dictate', accelerator: 'Ctrl+Shift+D' },
      { separator: true, label: '' },
      { label: 'Remove original page pictures', action: 'edit:removeScans' }
    ]
  },
  {
    label: 'View',
    items: [
      { label: 'View mode', action: 'view:mode:view', accelerator: 'Ctrl+Shift+V' },
      { label: 'Edit mode', action: 'view:mode:edit', accelerator: 'Ctrl+E' },
      { label: 'Reader mode', action: 'view:reader', accelerator: 'F9' },
      { label: 'Mind map', action: 'view:mindmap', accelerator: 'Alt+M' },
      { label: 'Read aloud', action: 'view:readAloud', accelerator: 'Ctrl+Shift+Space' },
      { label: 'Page view', action: 'view:pages' },
      { label: 'Original page pictures', action: 'view:scans' },
      { separator: true, label: '' },
      { label: 'Zoom in', action: 'view:zoom:in', accelerator: 'Ctrl+=' },
      { label: 'Zoom out', action: 'view:zoom:out', accelerator: 'Ctrl+-' },
      { label: 'Reset zoom', action: 'view:zoom:reset', accelerator: 'Ctrl+0' },
      { separator: true, label: '' },
      { label: 'Outline panel', action: 'view:sidebar:outline', accelerator: 'Ctrl+Shift+O' },
      { label: 'Annotations panel', action: 'view:sidebar:comments', accelerator: 'Ctrl+Shift+C' },
      { label: 'Show formatting tags (Edit mode)', action: 'view:formatTags' },
      { separator: true, label: '' },
      { label: 'Light theme', action: 'view:theme:light' },
      { label: 'Dark theme', action: 'view:theme:dark' },
      { label: 'Follow system', action: 'view:theme:system' }
    ]
  },
  {
    label: 'Insert',
    items: [
      { label: 'Bold', action: 'insert:bold', accelerator: 'Ctrl+B' },
      { label: 'Italic', action: 'insert:italic', accelerator: 'Ctrl+I' },
      { label: 'Inline code', action: 'insert:code' },
      { separator: true, label: '' },
      { label: 'Heading 1', action: 'insert:h1' },
      { label: 'Heading 2', action: 'insert:h2' },
      { label: 'Heading 3', action: 'insert:h3' },
      { separator: true, label: '' },
      { label: 'Bullet list', action: 'insert:ul' },
      { label: 'Numbered list', action: 'insert:ol' },
      { label: 'Task list item', action: 'insert:task' },
      { label: 'Block quote', action: 'insert:quote' },
      { separator: true, label: '' },
      { label: 'Link…', action: 'insert:link', accelerator: 'Ctrl+K' },
      { label: 'Image…', action: 'insert:image' },
      { label: 'Table', action: 'insert:table' },
      { label: 'Table of contents', action: 'insert:toc' },
      { label: 'Diagram (Mermaid)', action: 'insert:diagram' },
      { label: 'Code block', action: 'insert:codeblock' },
      { label: 'Horizontal rule', action: 'insert:hr' }
    ]
  },
  {
    label: 'Annotate',
    items: [
      { label: 'Highlight yellow', action: 'annot:highlight:yellow' },
      { label: 'Highlight green', action: 'annot:highlight:green' },
      { label: 'Highlight blue', action: 'annot:highlight:blue' },
      { label: 'Highlight pink', action: 'annot:highlight:pink' },
      { separator: true, label: '' },
      { label: 'Underline', action: 'annot:underline' },
      { label: 'Strikethrough', action: 'annot:strike' },
      { label: 'Add comment…', action: 'annot:comment' },
      { separator: true, label: '' },
      { label: 'Study sheet of my highlights and notes', action: 'annotate:studySheet' },
      { label: 'Search highlights and notes in all documents…', action: 'annotate:search' },
      { separator: true, label: '' },
      { label: 'Bold emphasis', action: 'annot:bold', accelerator: 'Ctrl+Alt+B' },
      { label: 'Remove selected annotation', action: 'annot:remove' },
      { label: 'Remove all annotations…', action: 'annot:clearAll' }
    ]
  },
  {
    label: 'AI',
    items: [
      { label: 'Ask your documents', action: 'ai:toggle', accelerator: 'Ctrl+Shift+A' },
      { separator: true, label: '' },
      // Also chips inside the panel. `ai:quick:*` opens the panel and runs the
      // matching action, so these work whether or not it is already open.
      { label: 'Summarise', action: 'ai:quick:summarise' },
      { label: 'Compare loaded documents (AI)', action: 'ai:quick:compare' },
      { label: 'Explain selection', action: 'ai:quick:explain' },
      { label: 'Suggest annotations', action: 'ai:quick:annotate' },
      { separator: true, label: '' },
      { label: 'Distil this book…', action: 'ai:tool:distil' },
      { label: 'Remove repeated content…', action: 'ai:tool:dedupe' },
      { label: 'Website to documentation…', action: 'ai:tool:site' },
      { label: 'Project folder to documentation…', action: 'ai:tool:project' }
    ]
  },
  {
    label: 'Help',
    items: [
      { label: 'Keyboard shortcuts', action: 'help:shortcuts', accelerator: 'F1' },
      { label: 'Markdown guide', href: 'https://commonmark.org/help/' },
      { separator: true, label: '' },
      { label: 'Request a feature', action: 'help:featureVote' },
      { label: 'Project on GitHub', href: REPO_URL },
      { label: 'Privacy policy', href: PRIVACY_URL },
      { separator: true, label: '' },
      { label: 'Send anonymous usage statistics', action: 'help:analytics' },
      { label: 'About', action: 'help:about' }
    ]
  }
]

interface Props {
  onAction: (action: string) => void
  compact: boolean
  /** Ticks View > Page view. */
  pageView?: boolean
  /** Ticks View > Original page pictures. */
  scansShown?: boolean
  /** Ticks File > AutoSave. */
  autosave?: boolean
}

export default function MenuBar({ onAction, compact, pageView, scansShown, autosave }: Props): React.JSX.Element {
  const [open, setOpen] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent): void => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null)
    }
    const esc = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setOpen(null)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  const tick = (item: MenuItem): string =>
    (item.action === 'view:pages' && pageView) ||
    (item.action === 'view:scans' && scansShown) ||
    (item.action === 'file:autosave' && autosave) ||
    (item.action === 'help:analytics' && analyticsOn())
      ? '✓ '
      : ''

  const run = (item: MenuItem): void => {
    setOpen(null)
    if (item.href) platform.openExternal(item.href)
    else if (item.action === 'help:featureVote') platform.openExternal(featureRequestUrl())
    else if (item.action) onAction(item.action)
  }

  const dropdown = (menu: Menu): React.JSX.Element => (
    <div className="menu-dropdown" role="menu">
      {menu.items.map((item, i) =>
        item.separator ? (
          <div key={i} className="menu-sep" />
        ) : (
          <button
            key={i}
            className="menu-item"
            role="menuitem"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(item)}
          >
            <span>{tick(item)}{item.label}</span>
            {item.accelerator && <span className="menu-accel">{item.accelerator}</span>}
          </button>
        )
      )}
    </div>
  )

  // On a phone a menu bar is unusable; collapse everything behind one button.
  if (compact) {
    return (
      <div className="menubar compact" ref={ref}>
        <button
          className="menu-title"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setOpen(open ? null : 'all')}
          aria-label="Menu"
        >
          ☰
        </button>
        {open && (
          <div className="menu-dropdown sheet" role="menu">
            {MENUS.map((menu) => (
              <div key={menu.label}>
                <div className="menu-group-label">{menu.label}</div>
                {menu.items
                  .filter((i) => !i.separator)
                  .map((item, i) => (
                    <button
            key={i}
            className="menu-item"
            role="menuitem"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(item)}
          >
                      <span>{tick(item)}{item.label}</span>
                    </button>
                  ))}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="menubar" ref={ref}>
      {MENUS.map((menu) => (
        <div key={menu.label} className="menu-root">
          <button
            className={`menu-title${open === menu.label ? ' on' : ''}`}
            /*
             * Never take focus. Cut, paste and select all act on whatever is
             * focused, and clicking a menu button would move focus to the
             * button, leaving the caret behind.
             */
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOpen(open === menu.label ? null : menu.label)}
            onMouseEnter={() => open && setOpen(menu.label)}
          >
            {menu.label}
          </button>
          {open === menu.label && dropdown(menu)}
        </div>
      ))}
    </div>
  )
}
