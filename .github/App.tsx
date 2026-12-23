import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronRight, Cloud, Copy,
  Download, Folder, FolderPlus, HardDrive, Image, Images, Info, Layers3,
  LockKeyhole, Plus, ScanLine, Settings2, ShieldCheck, Sparkles, Trash2,
  Upload, WandSparkles, X,
} from 'lucide-react'
import './App.css'

type Category = 'screenshots' | 'duplicates' | 'similar' | 'large' | 'keep'
type Filter = 'all' | Category
type View = 'home' | 'cleanup' | 'folders' | 'settings'
type Modal = 'review' | 'delete' | 'folder' | 'google' | 'reset' | null

type Photo = {
  id: string
  title: string
  src: string
  size: number
  category: Category
  date: string
  recommended: boolean
  folderId?: string
  imported?: boolean
}

type PhotoFolder = { id: string; name: string; custom?: boolean }

const starterFolders: PhotoFolder[] = [
  { id: 'family', name: 'Family' },
  { id: 'travel', name: 'Travel' },
  { id: 'work', name: 'Work' },
]

const initialPhotos: Photo[] = [
  { id: 's1', title: 'Grocery receipt', src: './photos/receipt.png', size: 2.4, category: 'screenshots', date: 'Today', recommended: true },
  { id: 's2', title: 'Hardware list', src: './photos/list.png', size: 1.7, category: 'screenshots', date: 'Yesterday', recommended: true },
  { id: 's3', title: 'Boarding pass', src: './photos/ticket.png', size: 3.1, category: 'screenshots', date: 'Dec 12', recommended: true },
  { id: 's4', title: 'Family message', src: './photos/message.png', size: 1.3, category: 'screenshots', date: 'Dec 08', recommended: false },
  { id: 'd1', title: 'Milo original', src: './photos/dog.jpg', size: 4.8, category: 'keep', date: 'Dec 18', recommended: false },
  { id: 'd2', title: 'Milo duplicate', src: './photos/dog.jpg', size: 4.8, category: 'duplicates', date: 'Dec 18', recommended: true },
  { id: 'b1', title: 'Beach original', src: './photos/beach.jpg', size: 6.2, category: 'keep', date: 'Nov 24', recommended: false },
  { id: 'b2', title: 'Beach duplicate', src: './photos/beach.jpg', size: 6.2, category: 'duplicates', date: 'Nov 24', recommended: true },
  { id: 'm1', title: 'Blue ridge', src: './photos/mountain.jpg', size: 8.4, category: 'similar', date: 'Nov 19', recommended: false },
  { id: 'm2', title: 'Alpine lake', src: './photos/lake.jpg', size: 7.9, category: 'similar', date: 'Nov 19', recommended: false },
  { id: 'm3', title: 'Valley light', src: './photos/valley.jpg', size: 9.1, category: 'similar', date: 'Nov 19', recommended: false },
  { id: 'l1', title: 'Portrait full resolution', src: './photos/portrait.jpg', size: 18.6, category: 'large', date: 'Oct 30', recommended: false },
  { id: 'l2', title: 'Dinner full resolution', src: './photos/food.jpg', size: 22.4, category: 'large', date: 'Oct 22', recommended: false },
  { id: 'p1', title: 'Friends together', src: './photos/friends.jpg', size: 7.4, category: 'keep', date: 'Oct 16', recommended: false, folderId: 'family' },
  { id: 'p2', title: 'Morning coffee', src: './photos/coffee.jpg', size: 5.2, category: 'keep', date: 'Oct 11', recommended: false },
  { id: 'p3', title: 'Luna', src: './photos/cat.jpg', size: 9.2, category: 'large', date: 'Oct 02', recommended: false, folderId: 'family' },
]

const categoryMeta: Record<Exclude<Category, 'keep'>, { label: string; description: string }> = {
  screenshots: { label: 'Screenshots', description: 'Receipts, lists & tickets' },
  duplicates: { label: 'Duplicates', description: 'Exact copies, original kept' },
  similar: { label: 'Similar photos', description: 'Compare and keep favorites' },
  large: { label: 'Large photos', description: 'Heaviest files in your library' },
}

function formatSize(size: number) {
  if (size >= 1024) return `${(size / 1024).toFixed(1)} GB`
  return `${size.toFixed(size < 10 ? 1 : 0)} MB`
}

function loadFolders(): PhotoFolder[] {
  try {
    const saved = localStorage.getItem('apex-declutter-order-folders')
    return saved ? [...starterFolders, ...JSON.parse(saved)] : starterFolders
  } catch {
    return starterFolders
  }
}

export default function App() {
  const [view, setView] = useState<View>('home')
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos)
  const [selected, setSelected] = useState<Set<string>>(() => new Set(initialPhotos.filter(p => p.recommended).map(p => p.id)))
  const [filter, setFilter] = useState<Filter>('all')
  const [modal, setModal] = useState<Modal>(null)
  const [folders, setFolders] = useState<PhotoFolder[]>(loadFolders)
  const [openFolder, setOpenFolder] = useState<string | null>(null)
  const [newFolderName, setNewFolderName] = useState('')
  const [moveFolder, setMoveFolder] = useState('family')
  const [folderError, setFolderError] = useState('')
  const [toast, setToast] = useState('')
  const [lastDeleted, setLastDeleted] = useState<Photo[]>([])
  const [importing, setImporting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const selectedPhotos = useMemo(() => photos.filter(p => selected.has(p.id)), [photos, selected])
  const selectedSize = selectedPhotos.reduce((sum, p) => sum + p.size, 0)
  const suggested = photos.filter(p => p.recommended)
  const visiblePhotos = filter === 'all' ? photos : photos.filter(p => p.category === filter)
  const currentFolder = folders.find(f => f.id === openFolder)

  useEffect(() => {
    localStorage.setItem('apex-declutter-order-folders', JSON.stringify(folders.filter(f => f.custom)))
  }, [folders])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 5000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setModal(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function navigate(next: View) {
    setView(next)
    setOpenFolder(null)
    setModal(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function togglePhoto(id: string) {
    setSelected(previous => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function openCategory(category: Category) {
    setFilter(category)
    navigate('cleanup')
    setFilter(category)
  }

  function selectSuggested() {
    const ids = visiblePhotos.filter(p => p.recommended).map(p => p.id)
    setSelected(previous => {
      const next = new Set(previous)
      const allSelected = ids.length > 0 && ids.every(id => next.has(id))
      ids.forEach(id => allSelected ? next.delete(id) : next.add(id))
      return next
    })
  }

  function createFolder() {
    const name = newFolderName.trim()
    if (!name) {
      setFolderError('Give your folder a name first.')
      return
    }
    if (folders.some(f => f.name.toLowerCase() === name.toLowerCase())) {
      setFolderError('That folder already exists.')
      return
    }
    const folder = { id: `custom-${Date.now()}`, name, custom: true }
    setFolders(previous => [...previous, folder])
    setMoveFolder(folder.id)
    setNewFolderName('')
    setFolderError('')
    setModal(null)
    setToast(`${name} is ready for photos.`)
  }

  function moveSelected() {
    const destination = folders.find(f => f.id === moveFolder)
    if (!destination || selected.size === 0) return
    setPhotos(previous => previous.map(p => selected.has(p.id) ? { ...p, folderId: moveFolder } : p))
    setSelected(new Set())
    setModal(null)
    setToast(`${selectedPhotos.length} photos moved to ${destination.name}.`)
  }

  function deleteSelected() {
    const removed = photos.filter(p => selected.has(p.id))
    setLastDeleted(removed)
    setPhotos(previous => previous.filter(p => !selected.has(p.id)))
    setSelected(new Set())
    setModal(null)
    setToast(`${removed.length} items removed from this workspace.`)
  }

  function undoDelete() {
    if (!lastDeleted.length) return
    setPhotos(previous => [...previous, ...lastDeleted])
    setLastDeleted([])
    setToast('Cleanup undone. Your demo items are back.')
  }

  function resetDemo() {
    setPhotos(initialPhotos)
    setSelected(new Set(initialPhotos.filter(p => p.recommended).map(p => p.id)))
    setFolders(starterFolders)
    setFilter('all')
    setModal(null)
    setToast('Demo library restored.')
  }

  function exportReport() {
    const report = {
      product: 'Apex Declutter and Order prototype',
      created: new Date().toISOString(),
      note: 'Cleanup plan only. No original files were changed.',
      photos: photos.map(({ id, title, size, category, date, folderId }) => ({ id, title, sizeMB: size, category, date, folderId })),
      folders: folders.map(({ name }) => name),
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'apex-declutter-order-cleanup-plan.json'
    anchor.click()
    URL.revokeObjectURL(url)
    setToast('Cleanup plan downloaded.')
  }

  async function importPhotos(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []).filter(file => file.type.startsWith('image/'))
    event.target.value = ''
    if (!files.length) return
    setImporting(true)
    setToast(`Analyzing ${files.length} photo${files.length === 1 ? '' : 's'} on this device…`)
    const hashes = new Set<string>()
    const imported: Photo[] = []

    for (const file of files) {
      const buffer = await file.arrayBuffer()
      const digest = await crypto.subtle.digest('SHA-256', buffer)
      const hash = Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('')
      const duplicate = hashes.has(hash)
      hashes.add(hash)
      const screenshot = /screenshot|screen[ _-]?shot/i.test(file.name)
      const size = Math.max(file.size / 1024 / 1024, 0.1)
      const category: Category = duplicate ? 'duplicates' : screenshot ? 'screenshots' : size > 10 ? 'large' : 'keep'
      imported.push({
        id: `import-${Date.now()}-${imported.length}`,
        title: file.name,
        src: URL.createObjectURL(file),
        size,
        category,
        date: 'Imported now',
        recommended: duplicate || screenshot,
        imported: true,
      })
    }

    setPhotos(previous => [...imported, ...previous])
    setSelected(previous => {
      const next = new Set(previous)
      imported.filter(p => p.recommended).forEach(p => next.add(p.id))
      return next
    })
    setFilter('all')
    setView('cleanup')
    setImporting(false)
    setToast(`${files.length} photos analyzed. Originals were not changed.`)
  }

  function photoTile(photo: Photo, selectable = true) {
    const isSelected = selected.has(photo.id)
    const content = (
      <>
        <span className="photo-image-wrap">
          <img src={photo.src} alt="" className="photo-image" />
          {selectable && <span className="photo-check">{isSelected && <Check size={16} strokeWidth={3} />}</span>}
          {photo.recommended && selectable && <span className="suggested-badge">Suggested</span>}
        </span>
        <span className="photo-caption">
          <strong>{photo.title}</strong>
          <span>{formatSize(photo.size)} · {photo.date}</span>
        </span>
      </>
    )
    if (!selectable) return <div className="photo-tile" key={photo.id}>{content}</div>
    return (
      <button
        className={`photo-tile ${isSelected ? 'is-selected' : ''}`}
        key={photo.id}
        onClick={() => togglePhoto(photo.id)}
        aria-pressed={isSelected}
        aria-label={`${isSelected ? 'Deselect' : 'Select'} ${photo.title}`}
      >
        {content}
      </button>
    )
  }

  const navItems: { id: View; label: string; icon: typeof Image }[] = [
    { id: 'home', label: 'Home', icon: Image },
    { id: 'cleanup', label: 'Cleanup', icon: Sparkles },
    { id: 'folders', label: 'Folders', icon: Folder },
    { id: 'settings', label: 'Settings', icon: Settings2 },
  ]

  return (
    <div className="app-shell">
      <input ref={fileRef} className="visually-hidden" type="file" accept="image/*" multiple onChange={importPhotos} />
      <div className="apex-band"><span>APEX PRECISION LLC</span><span>DIGITAL PRODUCTS</span></div>
      <header className="topbar">
        <button className="brand" onClick={() => navigate('home')} aria-label="Apex Declutter and Order home">
          <span className="brand-mark"><Images size={22} /></span>
          <span className="brand-lockup"><strong>Apex</strong><small>Declutter and Order</small></span>
        </button>
        <span className="prototype-label">WORKING PROTOTYPE</span>
      </header>

      <main className="main-content">
        {view === 'home' && (
          <div className="page-enter">
            <section className="welcome-row">
              <div>
                <p className="overline">YOUR PHOTO LIBRARY</p>
                <h1>Make room for<br />what matters.</h1>
                <p className="brand-tagline">Clean it. Sort it. Keep what matters.</p>
              </div>
              <span className="privacy-stamp"><LockKeyhole size={17} /> Private by design</span>
            </section>

            <section className="cleanup-hero">
              <div className="hero-copy">
                <span className="demo-chip"><span /> DEMO SCAN COMPLETE</span>
                <h2>{formatSize(suggested.reduce((sum, p) => sum + p.size, 0))}</h2>
                <p>suggested for review across {suggested.length} items. You approve every move.</p>
                <button className="primary-button" onClick={() => navigate('cleanup')}>
                  Review cleanup <ArrowRight size={19} />
                </button>
              </div>
              <div className="hero-collage" aria-hidden="true">
                <img src="./photos/beach.jpg" alt="" />
                <img src="./photos/dog.jpg" alt="" />
                <span className="scan-line" />
              </div>
            </section>

            <section className="storage-section">
              <div className="section-heading compact">
                <h3>Device storage</h3>
                <span>Demo device</span>
              </div>
              <div className="storage-track" aria-label="53.4 gigabytes of 64 gigabytes used">
                <span style={{ width: '83.4%' }} />
              </div>
              <div className="storage-legend"><strong>53.4 GB used</strong><span>10.6 GB available</span></div>
            </section>

            <section>
              <div className="section-heading">
                <div><p className="overline">SMART CLEANUP</p><h2>Start with a quick win</h2></div>
                <button className="text-button" onClick={() => navigate('cleanup')}>See all <ChevronRight size={17} /></button>
              </div>
              <div className="category-grid">
                {(Object.keys(categoryMeta) as Exclude<Category, 'keep'>[]).map((category, index) => {
                  const items = photos.filter(p => p.category === category)
                  const sample = items[0]
                  return (
                    <button className={`category-card category-${index + 1}`} key={category} onClick={() => openCategory(category)}>
                      {sample && <img src={sample.src} alt="" />}
                      <span className="category-shade" />
                      <span className="category-content">
                        <span className="category-count">{items.length} items</span>
                        <strong>{categoryMeta[category].label}</strong>
                        <small>{categoryMeta[category].description}</small>
                      </span>
                      <span className="round-arrow"><ArrowRight size={17} /></span>
                    </button>
                  )
                })}
              </div>
            </section>

            <button className="import-banner" onClick={() => fileRef.current?.click()} disabled={importing}>
              <span className="import-icon"><Upload size={22} /></span>
              <span><strong>{importing ? 'Analyzing your photos…' : 'Try it with your own photos'}</strong><small>Private browser analysis · originals stay untouched</small></span>
              <ChevronRight size={20} />
            </button>
          </div>
        )}

        {view === 'cleanup' && (
          <div className="page-enter">
            <section className="page-title-row">
              <div><p className="overline">BULK REVIEW</p><h1>Cleanup</h1><p>Select what goes. Keep full control.</p></div>
              <button className="icon-button" onClick={() => fileRef.current?.click()} aria-label="Import photos"><Plus size={23} /></button>
            </section>

            <div className="filter-row" role="tablist" aria-label="Photo categories">
              {(['all', 'screenshots', 'duplicates', 'similar', 'large'] as Filter[]).map(item => (
                <button key={item} role="tab" aria-selected={filter === item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>
                  {item === 'all' ? 'All photos' : categoryMeta[item as Exclude<Category, 'keep'>].label}
                </button>
              ))}
            </div>

            <div className="list-toolbar">
              <span>{visiblePhotos.length} items</span>
              <button className="text-button" onClick={selectSuggested} disabled={!visiblePhotos.some(p => p.recommended)}><WandSparkles size={16} /> Toggle suggested</button>
            </div>

            {visiblePhotos.length ? (
              <div className="photo-grid">{visiblePhotos.map(photo => photoTile(photo))}</div>
            ) : (
              <div className="empty-state"><CheckCircle2 size={36} /><h2>This group is clear</h2><p>Nothing else needs your attention here.</p><button className="secondary-button" onClick={() => setFilter('all')}>View all photos</button></div>
            )}

            <div className="prototype-note"><Info size={17} /><p><strong>Prototype safety:</strong> Cleanup changes this demo workspace only. The native mobile app will request the phone’s confirmation before deleting original photos.</p></div>
          </div>
        )}

        {view === 'folders' && !currentFolder && (
          <div className="page-enter">
            <section className="page-title-row">
              <div><p className="overline">YOUR ORGANIZATION</p><h1>Folders</h1><p>Automatic suggestions plus your own system.</p></div>
              <button className="icon-button filled" onClick={() => setModal('folder')} aria-label="Create folder"><FolderPlus size={22} /></button>
            </section>

            <section>
              <div className="section-heading compact"><h2>Smart groups</h2><span>Created by Apex Declutter and Order</span></div>
              <div className="smart-folder-list">
                {(Object.keys(categoryMeta) as Exclude<Category, 'keep'>[]).map(category => {
                  const items = photos.filter(p => p.category === category)
                  const Icon = category === 'duplicates' ? Copy : category === 'similar' ? Layers3 : category === 'large' ? HardDrive : ScanLine
                  return (
                    <button key={category} onClick={() => openCategory(category)}>
                      <Icon size={21} /><span><strong>{categoryMeta[category].label}</strong><small>{items.length} photos · {formatSize(items.reduce((sum, p) => sum + p.size, 0))}</small></span><ChevronRight size={19} />
                    </button>
                  )
                })}
              </div>
            </section>

            <section>
              <div className="section-heading"><div><p className="overline">MADE BY YOU</p><h2>Your folders</h2></div><button className="text-button" onClick={() => setModal('folder')}><Plus size={17} /> New folder</button></div>
              <div className="folder-grid">
                {folders.map((folder, index) => {
                  const items = photos.filter(p => p.folderId === folder.id)
                  const preview = items[0]
                  return (
                    <button className="folder-card" key={folder.id} onClick={() => setOpenFolder(folder.id)}>
                      <span className={`folder-preview folder-color-${index % 3}`}>
                        {preview ? <img src={preview.src} alt="" /> : <Folder size={34} />}
                        <span>{items.length}</span>
                      </span>
                      <strong>{folder.name}</strong><small>{items.length ? `${items.length} photos` : 'Ready for photos'}</small>
                    </button>
                  )
                })}
              </div>
            </section>
          </div>
        )}

        {view === 'folders' && currentFolder && (
          <div className="page-enter">
            <button className="back-button" onClick={() => setOpenFolder(null)}><ArrowLeft size={19} /> All folders</button>
            <section className="page-title-row folder-detail-title">
              <div><p className="overline">YOUR FOLDER</p><h1>{currentFolder.name}</h1><p>{photos.filter(p => p.folderId === currentFolder.id).length} photos organized here.</p></div>
              <button className="icon-button" onClick={() => navigate('cleanup')} aria-label="Add photos"><Plus size={23} /></button>
            </section>
            {photos.some(p => p.folderId === currentFolder.id) ? (
              <div className="photo-grid">{photos.filter(p => p.folderId === currentFolder.id).map(photo => photoTile(photo, false))}</div>
            ) : (
              <div className="empty-state"><FolderPlus size={38} /><h2>Make it yours</h2><p>Select photos in Cleanup, then choose “Move to folder.”</p><button className="primary-button" onClick={() => navigate('cleanup')}>Choose photos <ArrowRight size={18} /></button></div>
            )}
          </div>
        )}

        {view === 'settings' && (
          <div className="page-enter settings-page">
            <section><p className="overline">CONTROL CENTER</p><h1>Settings</h1><p>Clear promises. No hidden access.</p></section>
            <section>
              <h2>Connections</h2>
              <button className="settings-row" onClick={() => setModal('google')}>
                <Cloud size={22} /><span><strong>Google Photos</strong><small>Learn how selected-photo import works</small></span><ChevronRight size={19} />
              </button>
              <button className="settings-row" onClick={() => fileRef.current?.click()} disabled={importing}>
                <Upload size={22} /><span><strong>Import local photos</strong><small>Analyze duplicates and screenshots privately</small></span><ChevronRight size={19} />
              </button>
            </section>
            <section>
              <h2>Privacy & data</h2>
              <div className="privacy-panel"><ShieldCheck size={30} /><div><strong>Your photos stay with you</strong><p>Imported photos are analyzed in this browser session. They are not uploaded to a server or synced across devices.</p></div></div>
              <button className="settings-row" onClick={exportReport}><Download size={22} /><span><strong>Export cleanup plan</strong><small>Download a readable JSON report</small></span><ChevronRight size={19} /></button>
            </section>
            <section>
              <h2>Brand family</h2>
              <div className="apex-brand-card"><span>APEX PRECISION LLC</span><strong>Built on discipline.<br />Delivered with precision.</strong><small>Apex Declutter and Order is an Apex digital product.</small></div>
            </section>
            <section>
              <h2>Prototype</h2>
              <button className="settings-row danger" onClick={() => setModal('reset')}><Trash2 size={22} /><span><strong>Reset demo library</strong><small>Restore sample photos and starter folders</small></span><ChevronRight size={19} /></button>
            </section>
            <p className="version-copy">Apex Declutter and Order concept 01 · Mobile-first photo care</p>
          </div>
        )}
      </main>

      {selectedPhotos.length > 0 && view === 'cleanup' && !modal && (
        <div className="selection-dock">
          <div><strong>{selectedPhotos.length} selected</strong><span>{formatSize(selectedSize)}</span></div>
          <button onClick={() => setModal('review')}>Review <ArrowRight size={18} /></button>
        </div>
      )}

      <nav className="bottom-nav" aria-label="Main navigation">
        {navItems.map(item => {
          const Icon = item.icon
          return <button key={item.id} className={view === item.id ? 'active' : ''} onClick={() => navigate(item.id)} aria-current={view === item.id ? 'page' : undefined}><Icon size={21} /><span>{item.label}</span></button>
        })}
      </nav>

      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
          {lastDeleted.length > 0 && <button onClick={undoDelete}>Undo</button>}
          <button className="toast-close" onClick={() => { setToast(''); setLastDeleted([]) }} aria-label="Dismiss notification"><X size={16} /></button>
        </div>
      )}

      {modal && (
        <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setModal(null) }}>
          <section className="bottom-sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
            <div className="sheet-handle" />
            <button className="sheet-close" onClick={() => setModal(null)} aria-label="Close dialog"><X size={21} /></button>

            {modal === 'review' && (
              <>
                <p className="overline">FINAL REVIEW</p><h2 id="sheet-title">Your call, not ours.</h2>
                <p className="sheet-intro">{selectedPhotos.length} photos selected · {formatSize(selectedSize)}</p>
                <div className="review-strip">{selectedPhotos.slice(0, 6).map(photo => <img key={photo.id} src={photo.src} alt={photo.title} />)}</div>
                <div className="sheet-actions-block">
                  <label htmlFor="destination">Organize selected photos</label>
                  <div className="move-controls">
                    <select id="destination" value={moveFolder} onChange={event => setMoveFolder(event.target.value)}>{folders.map(folder => <option value={folder.id} key={folder.id}>{folder.name}</option>)}</select>
                    <button className="secondary-button" onClick={moveSelected}><Folder size={18} /> Move</button>
                  </div>
                  <button className="text-button create-inline" onClick={() => setModal('folder')}><Plus size={16} /> Create a new folder</button>
                </div>
                <div className="danger-zone">
                  <div><strong>Remove selected items</strong><p>Originals stay untouched in this browser prototype.</p></div>
                  <button className="danger-button" onClick={() => setModal('delete')}><Trash2 size={18} /> Review removal</button>
                </div>
              </>
            )}

            {modal === 'delete' && (
              <>
                <span className="modal-symbol danger-symbol"><Trash2 size={27} /></span>
                <h2 id="sheet-title">Remove {selectedPhotos.length} items?</h2>
                <p className="sheet-intro">This removes them from the Apex Declutter and Order demo workspace. It does not delete your original files. You can undo immediately afterward.</p>
                <div className="modal-button-stack"><button className="danger-button full" onClick={deleteSelected}>Remove from workspace</button><button className="secondary-button full" onClick={() => setModal('review')}>Go back</button></div>
              </>
            )}

            {modal === 'folder' && (
              <form onSubmit={event => { event.preventDefault(); createFolder() }}>
                <span className="modal-symbol"><FolderPlus size={27} /></span>
                <h2 id="sheet-title">Create a folder</h2><p className="sheet-intro">Name it your way. You can move a whole review selection here.</p>
                <label htmlFor="folder-name">Folder name</label>
                <input id="folder-name" autoFocus value={newFolderName} onChange={event => { setNewFolderName(event.target.value); setFolderError('') }} placeholder="e.g. Kids, Recipes, Renovation" maxLength={40} />
                {folderError && <p className="form-error" role="alert">{folderError}</p>}
                <div className="modal-button-stack"><button type="submit" className="primary-button full">Create folder <ArrowRight size={18} /></button><button type="button" className="secondary-button full" onClick={() => setModal(null)}>Cancel</button></div>
              </form>
            )}

            {modal === 'google' && (
              <>
                <span className="modal-symbol"><Cloud size={27} /></span>
                <p className="overline">CONNECTION PREVIEW</p><h2 id="sheet-title">Google Photos, with clear limits.</h2>
                <p className="sheet-intro">The production mobile app will use Google’s official Photos Picker. Customers choose which cloud photos to import for analysis and organization.</p>
                <ul className="promise-list"><li><Check size={18} /> Analyze selected cloud photos</li><li><Check size={18} /> Organize imported copies in Apex Declutter and Order folders</li><li><X size={18} /> No silent access to the entire cloud library</li><li><X size={18} /> No automatic cloud-library deletion</li></ul>
                <div className="integration-note"><Info size={18} /><p>Google authorization is not connected in this frontend prototype. This panel defines the real integration boundary rather than simulating a connection.</p></div>
                <button className="primary-button full" onClick={() => setModal(null)}>Got it <Check size={18} /></button>
              </>
            )}

            {modal === 'reset' && (
              <>
                <span className="modal-symbol danger-symbol"><Trash2 size={27} /></span><h2 id="sheet-title">Restore the demo?</h2><p className="sheet-intro">This removes imported workspace items and custom folders, then restores the original sample library.</p>
                <div className="modal-button-stack"><button className="danger-button full" onClick={resetDemo}>Restore demo</button><button className="secondary-button full" onClick={() => setModal(null)}>Keep my workspace</button></div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
