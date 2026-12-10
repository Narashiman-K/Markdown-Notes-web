/**
 * Annotate → Search highlights and notes, in the web app: the Markdown files
 * of a folder chosen once (Chrome and Edge remember it), keeping those that
 * carry annotations. Nothing leaves the browser.
 */
type FileHandle = { kind: 'file'; name: string; getFile: () => Promise<File> }
type DirHandle = {
  kind: 'directory'
  name: string
  values: () => AsyncIterable<DirHandle | FileHandle>
  queryPermission?: (o: { mode: 'read' }) => Promise<PermissionState>
  requestPermission?: (o: { mode: 'read' }) => Promise<PermissionState>
}

const DB = 'mn-notes-folder'
const STORE = 'folder'

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE)
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}
async function save(dir: DirHandle): Promise<void> {
  const d = await db()
  await new Promise<void>((res, rej) => {
    const t = d.transaction(STORE, 'readwrite')
    t.objectStore(STORE).put(dir, 'dir')
    t.oncomplete = () => res()
    t.onerror = () => rej(t.error)
  })
}
async function load(): Promise<DirHandle | undefined> {
  const d = await db()
  return new Promise((res, rej) => {
    const r = d.transaction(STORE).objectStore(STORE).get('dir')
    r.onsuccess = () => res(r.result as DirHandle | undefined)
    r.onerror = () => rej(r.error)
  })
}

/** Files found, by the key the search hands back to open them. */
export const notesFiles = new Map<string, FileHandle>()

export async function scanNotesWeb(choose: boolean): Promise<{ folder: string | null; docs: Array<{ name: string; path: string; text: string }>; scanned: number } | null> {
  const picker = (window as unknown as { showDirectoryPicker?: (o?: unknown) => Promise<DirHandle> }).showDirectoryPicker
  let dir = choose ? undefined : await load().catch(() => undefined)
  if (dir?.queryPermission && (await dir.queryPermission({ mode: 'read' })) !== 'granted') {
    // Asking again needs the click that opened this; otherwise it waits for "Choose folder…".
    if (!dir.requestPermission || (await dir.requestPermission({ mode: 'read' }).catch(() => 'denied')) !== 'granted') dir = undefined
  }
  if (!dir) {
    if (!choose) return { folder: null, docs: [], scanned: 0 }
    if (!picker) throw new Error('This browser cannot open a folder. Use Chrome or Edge to search a whole folder; the open document is searched either way.')
    try {
      dir = await picker({ id: 'notes', mode: 'read' })
    } catch {
      return null
    }
    await save(dir).catch(() => undefined)
  }
  notesFiles.clear()
  const docs: Array<{ name: string; path: string; text: string }> = []
  let scanned = 0
  const walk = async (d: DirHandle, path: string, depth: number): Promise<void> => {
    if (depth > 6) return
    for await (const e of d.values()) {
      if (e.kind === 'directory') {
        if (!e.name.startsWith('.') && e.name !== 'node_modules') await walk(e, `${path}${e.name}/`, depth + 1)
        continue
      }
      if (!/\.(md|markdown)$/i.test(e.name) || scanned >= 5000) continue
      scanned++
      try {
        const file = await e.getFile()
        if (file.size > 50 * 1024 * 1024) continue
        const text = await file.text()
        if (!text.includes('data-mn-id="')) continue
        const key = `${path}${e.name}`
        notesFiles.set(key, e)
        docs.push({ name: e.name, path: key, text })
      } catch {
        /* unreadable: skipped */
      }
    }
  }
  await walk(dir, '', 0)
  return { folder: dir.name, docs, scanned }
}
