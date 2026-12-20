import { useEffect, useState } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import {
  adminEmailFilter,
  auth,
  isFirebaseConfigured,
} from '../firebase'
import {
  createProject,
  deleteProject,
  seedDefaultProjects,
  updateProject,
} from '../services/projectsService'
import './AdminPanel.css'

const SELECTED_THEMES = [
  { value: 'p-one', label: 'Electric Blue & Cyan' },
  { value: 'p-two', label: 'Navy & Ember Orange' },
  { value: 'p-three', label: 'Deep Ocean Blue' },
  { value: 'p-four', label: 'Emerald & Teal' },
  { value: 'p-five', label: 'Royal Violet & Magenta' },
]

const FEATURED_THEMES = [
  { value: 'theme-ocean', label: 'Ocean Blue' },
  { value: 'theme-sunset', label: 'Navy & Sunset Orange' },
  { value: 'theme-violet', label: 'Violet & Indigo' },
  { value: 'theme-emerald', label: 'Emerald & Cyan' },
]

const FEATURED_VISUAL_TYPES = [
  { value: 'custom', label: 'Modern Custom Card (Recommended)' },
  { value: 'gym', label: 'Gym ERP Layout' },
  { value: 'grievance', label: 'Portal Status Layout' },
  { value: 'erp', label: 'Enterprise Table Layout' },
]

function buildInitialForm(section = 'featured', nextOrder = 4, nextNumber = '04') {
  return {
    section,
    order: String(nextOrder),
    number: nextNumber,
    title: '',
    badge: '',
    description: '',
    featuresText: '',
    tech: '',
    type: 'custom',
    theme: section === 'selected' ? 'p-four' : 'theme-ocean',
    mockTag: '',
    mockHeadline: '',
    visualTag: '',
    visualTitle: '',
    visualSubtitle: '',
    visualChipsText: '',
    liveUrl: '',
    codeUrl: '',
  }
}

function getFriendlyAuthError(err) {
  const code = err?.code || ''
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Please check the admin credentials in Firebase Auth.'
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed attempts. Please wait a moment and try again.'
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Enable Email/Password sign-in in Firebase Console -> Authentication -> Sign-in method.'
  }
  return err?.message || 'Authentication failed. Please try again.'
}

function AdminPanel({
  isOpen,
  onClose,
  selectedProjects,
  featuredProjects,
  isUsingDefaults,
  dataError,
}) {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(Boolean(isFirebaseConfigured && auth))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState('')
  const [signingIn, setSigningIn] = useState(false)

  const [form, setForm] = useState(() =>
    buildInitialForm('featured', featuredProjects.length + 1, String(featuredProjects.length + 1).padStart(2, '0')),
  )
  const [editingId, setEditingId] = useState(null)
  const [includeDefaults, setIncludeDefaults] = useState(true)
  const [saving, setSaving] = useState(false)
  const [syncingDefaults, setSyncingDefaults] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [filterSection, setFilterSection] = useState('all')
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return undefined
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setAuthLoading(false)
    })
    return unsubscribe
  }, [])

  if (!isOpen) return null

  const isAuthorizedAdmin =
    Boolean(user) &&
    (!adminEmailFilter || user.email?.toLowerCase() === adminEmailFilter)

  const resetFormToNew = (targetSection = form.section) => {
    const list = targetSection === 'selected' ? selectedProjects : featuredProjects
    const nextOrder = list.length + 1
    const nextNum = String(nextOrder).padStart(2, '0')
    setEditingId(null)
    setForm(buildInitialForm(targetSection, nextOrder, nextNum))
  }

  const handleSectionChange = (newSection) => {
    if (editingId) return
    const list = newSection === 'selected' ? selectedProjects : featuredProjects
    const nextOrder = list.length + 1
    setForm((prev) => ({
      ...prev,
      section: newSection,
      order: String(nextOrder),
      number: String(nextOrder).padStart(2, '0'),
      theme: newSection === 'selected' ? 'p-four' : 'theme-ocean',
    }))
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!auth) return
    setAuthError('')
    setSigningIn(true)
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
      setPassword('')
    } catch (err) {
      setAuthError(getFriendlyAuthError(err))
    } finally {
      setSigningIn(false)
    }
  }

  const handleLogout = async () => {
    if (!auth) return
    await signOut(auth)
    setFeedback(null)
  }

  const handleSyncDefaults = async () => {
    setSyncingDefaults(true)
    setFeedback(null)
    try {
      await seedDefaultProjects()
      setFeedback({
        type: 'success',
        message: 'Existing 6 projects synced to Firebase. You can now edit or delete any project.',
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to sync default projects. Please check Firestore rules.',
      })
    } finally {
      setSyncingDefaults(false)
    }
  }

  const handleEditClick = (project) => {
    setFeedback(null)
    setConfirmDeleteId(null)
    setEditingId(project.id)
    setForm({
      section: project.section || 'featured',
      order: String(project.order ?? 1),
      number: project.number || '01',
      title: project.title || '',
      badge: project.badge || '',
      description: project.description || '',
      featuresText: Array.isArray(project.features) ? project.features.join('\n') : '',
      tech: project.tech || '',
      type: project.type || 'custom',
      theme: project.theme || (project.section === 'selected' ? 'p-one' : 'theme-ocean'),
      mockTag: project.mockTag || '',
      mockHeadline: project.mockHeadline || '',
      visualTag: project.visualTag || '',
      visualTitle: project.visualTitle || '',
      visualSubtitle: project.visualSubtitle || '',
      visualChipsText: Array.isArray(project.visualChips) ? project.visualChips.join(', ') : '',
      liveUrl: project.liveUrl || '',
      codeUrl: project.codeUrl || '',
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFeedback(null)

    if (!form.title.trim() || !form.tech.trim()) {
      setFeedback({ type: 'error', message: 'Project Title and Technologies are required.' })
      return
    }
    if (form.section === 'featured' && !form.description.trim()) {
      setFeedback({ type: 'error', message: 'A short description is required for Featured projects.' })
      return
    }

    setSaving(true)
    try {
      const payload = {
        section: form.section,
        order: Number(form.order) || 1,
        number: form.number,
        title: form.title,
        badge: form.badge,
        description: form.description,
        features: form.featuresText,
        tech: form.tech,
        type: form.type,
        theme: form.theme,
        mockTag: form.mockTag,
        mockHeadline: form.mockHeadline,
        visualTag: form.visualTag,
        visualTitle: form.visualTitle,
        visualSubtitle: form.visualSubtitle,
        visualChips: form.visualChipsText,
        liveUrl: form.liveUrl,
        codeUrl: form.codeUrl,
      }

      if (editingId) {
        await updateProject(editingId, payload)
        setFeedback({ type: 'success', message: `"${form.title.trim()}" updated successfully.` })
        resetFormToNew(form.section)
      } else {
        await createProject(payload, {
          includeDefaultsIfEmpty: includeDefaults,
          currentlyUsingDefaults: isUsingDefaults,
        })
        setFeedback({
          type: 'success',
          message: `"${form.title.trim()}" added to your live portfolio.`,
        })
        resetFormToNew(form.section)
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to save project. Please check your login session and Firestore rules.',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (project) => {
    setDeletingId(project.id)
    setFeedback(null)
    try {
      await deleteProject(project.id)
      if (editingId === project.id) {
        resetFormToNew(form.section)
      }
      setConfirmDeleteId(null)
      setFeedback({ type: 'success', message: `"${project.title}" deleted.` })
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to delete project.',
      })
    } finally {
      setDeletingId(null)
    }
  }

  const combinedProjects = [
    ...featuredProjects.map((item) => ({ ...item, section: 'featured' })),
    ...selectedProjects.map((item) => ({ ...item, section: 'selected' })),
  ].filter((item) => (filterSection === 'all' ? true : item.section === filterSection))

  return (
    <div className="admin-overlay" role="dialog" aria-modal="true" aria-label="Portfolio Admin Manager">
      <div className="admin-backdrop" onClick={onClose} />

      <div className="admin-modal">
        <header className="admin-header">
          <div className="admin-title-group">
            <h2>Portfolio Manager</h2>
            <span className={`admin-status-badge ${!isFirebaseConfigured || isUsingDefaults ? 'warning' : ''}`}>
              {!isFirebaseConfigured
                ? 'Firebase Setup Pending'
                : isUsingDefaults
                  ? 'Default Fallback Active'
                  : 'Firebase Live Sync'}
            </span>
          </div>

          <div className="admin-header-actions">
            {user && <span className="admin-user-email">{user.email}</span>}
            {user && (
              <button type="button" className="admin-signout-btn" onClick={handleLogout}>
                Sign Out
              </button>
            )}
            <button type="button" className="admin-close-btn" onClick={onClose}>
              ✕ Close
            </button>
          </div>
        </header>

        <div className="admin-body">
          {dataError && (
            <div className="admin-alert error">
              <span>Firebase connection warning: {dataError}</span>
            </div>
          )}

          {!isFirebaseConfigured ? (
            <div className="admin-setup-card">
              <h3>Firebase Setup Required</h3>
              <p>
                To save and manage projects from the frontend, add your Firebase project credentials to{' '}
                <code>Portfolio/.env.local</code> and restart or redeploy the app.
              </p>
              <ol className="admin-setup-steps">
                <li>Create a Firebase project in the Firebase Console and register a Web App.</li>
                <li>Enable Cloud Firestore and publish <code>firestore.rules</code>.</li>
                <li>Enable Email/Password in Firebase Authentication and create your admin user.</li>
                <li>Copy <code>.env.example</code> to <code>.env.local</code> and fill in your Firebase keys.</li>
              </ol>
              <pre className="admin-setup-code">{`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_ADMIN_EMAIL=your_admin_email@gmail.com`}</pre>
            </div>
          ) : authLoading ? (
            <div className="admin-auth-card">
              <h3>Checking Admin Session...</h3>
              <p>Verifying Firebase authentication...</p>
            </div>
          ) : !user ? (
            <form className="admin-auth-card" onSubmit={handleLogin}>
              <h3>Admin Login</h3>
              <p>
                Only the authorized portfolio owner can add, edit, or delete projects.
              </p>

              {authError && (
                <div className="admin-alert error">
                  <span>{authError}</span>
                </div>
              )}

              <div className="admin-form-grid">
                <div className="admin-field full">
                  <label htmlFor="admin-email">Admin Email</label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="admin-field full">
                  <label htmlFor="admin-password">Password</label>
                  <div className="admin-password-row">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="admin-toggle-pw"
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="admin-form-actions">
                <button type="submit" className="admin-primary-btn" disabled={signingIn}>
                  {signingIn ? 'Signing in...' : 'Login to Manage Portfolio'}
                </button>
              </div>
            </form>
          ) : !isAuthorizedAdmin ? (
            <div className="admin-auth-card">
              <h3>Unauthorized Account</h3>
              <p>
                This account (<code>{user.email}</code>) does not match <code>VITE_ADMIN_EMAIL</code>.
                Please sign in with the authorized admin account.
              </p>
              <button type="button" className="admin-primary-btn" onClick={handleLogout}>
                Switch Account
              </button>
            </div>
          ) : (
            <>
              {feedback && (
                <div className={`admin-alert ${feedback.type}`}>
                  <span>{feedback.message}</span>
                </div>
              )}

              {isUsingDefaults && (
                <div className="admin-alert info">
                  <span>
                    Default projects are currently displayed. Sync them to Firebase so you can edit or
                    delete existing projects as well.
                  </span>
                  <button
                    type="button"
                    className="admin-primary-btn"
                    onClick={handleSyncDefaults}
                    disabled={syncingDefaults}
                  >
                    {syncingDefaults ? 'Syncing...' : 'Sync Existing 6 Projects'}
                  </button>
                </div>
              )}

              <div className="admin-workspace">
                <section className="admin-panel-box">
                  <div className="admin-box-header">
                    <h3>{editingId ? 'Edit Project' : 'Add New Project'}</h3>
                    {editingId && (
                      <button
                        type="button"
                        className="admin-secondary-btn"
                        onClick={() => resetFormToNew(form.section)}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <div className="admin-section-tabs">
                    <button
                      type="button"
                      className={`admin-tab-btn ${form.section === 'featured' ? 'active' : ''}`}
                      onClick={() => handleSectionChange('featured')}
                      disabled={Boolean(editingId)}
                    >
                      Featured Projects
                    </button>
                    <button
                      type="button"
                      className={`admin-tab-btn ${form.section === 'selected' ? 'active' : ''}`}
                      onClick={() => handleSectionChange('selected')}
                      disabled={Boolean(editingId)}
                    >
                      Selected Work
                    </button>
                  </div>

                  <form onSubmit={handleSubmit}>
                    <div className="admin-form-grid">
                      <div className="admin-field full">
                        <label htmlFor="proj-title">Project Title *</label>
                        <input
                          id="proj-title"
                          type="text"
                          required
                          value={form.title}
                          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                        />
                      </div>

                      <div className="admin-field full">
                        <label htmlFor="proj-tech">Technologies *</label>
                        <input
                          id="proj-tech"
                          type="text"
                          required
                          value={form.tech}
                          onChange={(e) => setForm((p) => ({ ...p, tech: e.target.value }))}
                        />
                      </div>

                      <div className="admin-field">
                        <label htmlFor="proj-live">Live Demo URL</label>
                        <input
                          id="proj-live"
                          type="url"
                          value={form.liveUrl}
                          onChange={(e) => setForm((p) => ({ ...p, liveUrl: e.target.value }))}
                        />
                      </div>

                      <div className="admin-field">
                        <label htmlFor="proj-code">GitHub / Code URL</label>
                        <input
                          id="proj-code"
                          type="url"
                          value={form.codeUrl}
                          onChange={(e) => setForm((p) => ({ ...p, codeUrl: e.target.value }))}
                        />
                      </div>

                      <div className="admin-field">
                        <label htmlFor="proj-order">Display Order</label>
                        <input
                          id="proj-order"
                          type="number"
                          min="1"
                          value={form.order}
                          onChange={(e) => setForm((p) => ({ ...p, order: e.target.value }))}
                        />
                      </div>

                      {form.section === 'selected' ? (
                        <>
                          <div className="admin-field">
                            <label htmlFor="proj-theme-selected">Card Color Theme</label>
                            <select
                              id="proj-theme-selected"
                              value={form.theme}
                              onChange={(e) => setForm((p) => ({ ...p, theme: e.target.value }))}
                            >
                              {SELECTED_THEMES.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="admin-field full">
                            <label htmlFor="proj-mock-tag">Card Top Label</label>
                            <input
                              id="proj-mock-tag"
                              type="text"
                              value={form.mockTag}
                              onChange={(e) => setForm((p) => ({ ...p, mockTag: e.target.value }))}
                            />
                          </div>

                          <div className="admin-field full">
                            <label htmlFor="proj-mock-headline">Banner Headline (2 short lines)</label>
                            <textarea
                              id="proj-mock-headline"
                              value={form.mockHeadline}
                              onChange={(e) => setForm((p) => ({ ...p, mockHeadline: e.target.value }))}
                            />
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="admin-field">
                            <label htmlFor="proj-number">Project Number</label>
                            <input
                              id="proj-number"
                              type="text"
                              value={form.number}
                              onChange={(e) => setForm((p) => ({ ...p, number: e.target.value }))}
                            />
                          </div>

                          <div className="admin-field full">
                            <label htmlFor="proj-badge">Badge Label</label>
                            <input
                              id="proj-badge"
                              type="text"
                              value={form.badge}
                              onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))}
                            />
                          </div>

                          <div className="admin-field full">
                            <label htmlFor="proj-desc">Description *</label>
                            <textarea
                              id="proj-desc"
                              required
                              value={form.description}
                              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                            />
                          </div>

                          <div className="admin-field full">
                            <label htmlFor="proj-features">Key Features (1 feature per line)</label>
                            <textarea
                              id="proj-features"
                              value={form.featuresText}
                              onChange={(e) => setForm((p) => ({ ...p, featuresText: e.target.value }))}
                            />
                          </div>

                          <div className="admin-field">
                            <label htmlFor="proj-visual-type">Banner Layout</label>
                            <select
                              id="proj-visual-type"
                              value={form.type}
                              onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                            >
                              {FEATURED_VISUAL_TYPES.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="admin-field">
                            <label htmlFor="proj-theme-featured">Banner Color Theme</label>
                            <select
                              id="proj-theme-featured"
                              value={form.theme}
                              onChange={(e) => setForm((p) => ({ ...p, theme: e.target.value }))}
                            >
                              {FEATURED_THEMES.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {form.type === 'custom' && (
                            <>
                              <div className="admin-field">
                                <label htmlFor="proj-vis-tag">Banner Top Tag</label>
                                <input
                                  id="proj-vis-tag"
                                  type="text"
                                  value={form.visualTag}
                                  onChange={(e) => setForm((p) => ({ ...p, visualTag: e.target.value }))}
                                />
                              </div>

                              <div className="admin-field">
                                <label htmlFor="proj-vis-title">Banner Card Title</label>
                                <input
                                  id="proj-vis-title"
                                  type="text"
                                  value={form.visualTitle}
                                  onChange={(e) => setForm((p) => ({ ...p, visualTitle: e.target.value }))}
                                />
                              </div>

                              <div className="admin-field full">
                                <label htmlFor="proj-vis-sub">Banner Card Subtitle</label>
                                <input
                                  id="proj-vis-sub"
                                  type="text"
                                  value={form.visualSubtitle}
                                  onChange={(e) => setForm((p) => ({ ...p, visualSubtitle: e.target.value }))}
                                />
                              </div>

                              <div className="admin-field full">
                                <label htmlFor="proj-vis-chips">Banner Pills (comma separated)</label>
                                <input
                                  id="proj-vis-chips"
                                  type="text"
                                  value={form.visualChipsText}
                                  onChange={(e) => setForm((p) => ({ ...p, visualChipsText: e.target.value }))}
                                />
                              </div>
                            </>
                          )}
                        </>
                      )}

                      {isUsingDefaults && !editingId && (
                        <label className="admin-checkbox-row">
                          <input
                            type="checkbox"
                            checked={includeDefaults}
                            onChange={(e) => setIncludeDefaults(e.target.checked)}
                          />
                          <span>
                            Include existing 6 portfolio projects when saving my first project
                          </span>
                        </label>
                      )}
                    </div>

                    <div className="admin-form-actions">
                      <button type="submit" className="admin-primary-btn" disabled={saving}>
                        {saving
                          ? 'Saving...'
                          : editingId
                            ? 'Save Changes'
                            : 'Add Project to Live Site'}
                      </button>
                      {!editingId && (
                        <button
                          type="button"
                          className="admin-secondary-btn"
                          onClick={() => resetFormToNew(form.section)}
                        >
                          Clear Form
                        </button>
                      )}
                    </div>
                  </form>
                </section>

                <section className="admin-panel-box">
                  <div className="admin-box-header">
                    <h3>Current Projects ({combinedProjects.length})</h3>
                    <div className="admin-filter-pills">
                      <button
                        type="button"
                        className={`admin-filter-pill ${filterSection === 'all' ? 'active' : ''}`}
                        onClick={() => setFilterSection('all')}
                      >
                        All
                      </button>
                      <button
                        type="button"
                        className={`admin-filter-pill ${filterSection === 'featured' ? 'active' : ''}`}
                        onClick={() => setFilterSection('featured')}
                      >
                        Featured
                      </button>
                      <button
                        type="button"
                        className={`admin-filter-pill ${filterSection === 'selected' ? 'active' : ''}`}
                        onClick={() => setFilterSection('selected')}
                      >
                        Selected
                      </button>
                    </div>
                  </div>

                  {combinedProjects.length === 0 ? (
                    <p className="admin-empty-text">
                      No projects in this filter yet. Use the form on the left to add a project.
                    </p>
                  ) : (
                    <div className="admin-project-list">
                      {combinedProjects.map((item) => {
                        const isDefaultItem = String(item.id).startsWith('default-')
                        return (
                          <article key={item.id} className="admin-project-item">
                            <div className="admin-item-top">
                              <div>
                                <div className="admin-item-meta">
                                  <span className={`admin-section-tag ${item.section}`}>
                                    {item.section === 'featured' ? 'Featured' : 'Selected Work'}
                                  </span>
                                  <span className="admin-order-tag">
                                    Order #{item.order || 1}
                                    {item.number ? ` · ${item.number}` : ''}
                                  </span>
                                </div>
                                <h4>{item.title}</h4>
                                <p>{item.tech}</p>
                              </div>
                            </div>

                            <div className="admin-item-actions">
                              {isDefaultItem ? (
                                <span className="admin-order-tag">
                                  Default item — click &ldquo;Sync Existing 6 Projects&rdquo; above to edit
                                </span>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="admin-mini-btn"
                                    onClick={() => handleEditClick(item)}
                                  >
                                    Edit
                                  </button>
                                  {confirmDeleteId === item.id ? (
                                    <>
                                      <button
                                        type="button"
                                        className="admin-mini-btn danger"
                                        disabled={deletingId === item.id}
                                        onClick={() => handleDelete(item)}
                                      >
                                        {deletingId === item.id ? 'Deleting...' : 'Confirm Delete'}
                                      </button>
                                      <button
                                        type="button"
                                        className="admin-mini-btn"
                                        onClick={() => setConfirmDeleteId(null)}
                                      >
                                        Cancel
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      className="admin-mini-btn danger"
                                      onClick={() => setConfirmDeleteId(item.id)}
                                    >
                                      Delete
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </article>
                        )
                      })}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default AdminPanel
