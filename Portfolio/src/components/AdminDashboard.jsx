import { useEffect, useMemo, useState } from 'react'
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
import { DEFAULT_SITE_CONTENT } from '../data/defaultSiteContent'
import {
  createProject,
  deleteProject,
  reorderProjects,
  resetSiteContent,
  saveSiteContent,
  seedDefaultProjects,
  updateProject,
} from '../services/projectsService'
import './AdminDashboard.css'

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
  { value: 'custom', label: 'Modern Custom Card' },
  { value: 'gym', label: 'Gym ERP Layout' },
  { value: 'grievance', label: 'Portal Status Layout' },
  { value: 'erp', label: 'Enterprise Table Layout' },
]

function buildInitialProjectForm(section = 'featured', nextOrder = 4, nextNumber = '04') {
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
    return 'Invalid email or password. Please verify the admin account in Firebase Auth.'
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed sign-in attempts. Please wait and try again.'
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Enable Email/Password sign-in in Firebase Console -> Authentication -> Sign-in method.'
  }
  return err?.message || 'Authentication failed. Please try again.'
}

function SiteContentEditor({
  initialContent,
  isUsingDefaultContent,
  onSave,
  onReset,
}) {
  const [contentForm, setContentForm] = useState(() => ({
    ...DEFAULT_SITE_CONTENT,
    ...initialContent,
    skills: initialContent.skills?.map((s) => ({ ...s })) || DEFAULT_SITE_CONTENT.skills.map((s) => ({ ...s })),
    services: initialContent.services?.map((s) => ({ ...s })) || DEFAULT_SITE_CONTENT.services.map((s) => ({ ...s })),
  }))
  const [savingContent, setSavingContent] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const handleSkillChange = (index, field, value) => {
    setContentForm((prev) => ({
      ...prev,
      skills: prev.skills.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    }))
  }

  const handleAddSkill = () => {
    if (contentForm.skills.length >= 8) return
    setContentForm((prev) => ({
      ...prev,
      skills: [...prev.skills, { icon: '✦', title: '', description: '' }],
    }))
  }

  const handleRemoveSkill = (index) => {
    setContentForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((_, idx) => idx !== index),
    }))
  }

  const handleServiceChange = (index, field, value) => {
    setContentForm((prev) => ({
      ...prev,
      services: prev.services.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    }))
  }

  const handleAddService = () => {
    if (contentForm.services.length >= 8) return
    const nextNum = String(contentForm.services.length + 1).padStart(2, '0')
    setContentForm((prev) => ({
      ...prev,
      services: [...prev.services, { number: nextNum, title: '', description: '' }],
    }))
  }

  const handleRemoveService = (index) => {
    setContentForm((prev) => ({
      ...prev,
      services: prev.services.filter((_, idx) => idx !== index),
    }))
  }

  const handleSubmitContent = async (e) => {
    e.preventDefault()
    setSavingContent(true)
    try {
      await onSave(contentForm)
    } finally {
      setSavingContent(false)
    }
  }

  const handleResetConfirm = async () => {
    setSavingContent(true)
    try {
      await onReset()
      setConfirmReset(false)
    } finally {
      setSavingContent(false)
    }
  }

  return (
    <form className="admin-content-sections" onSubmit={handleSubmitContent}>
      <section className="admin-card">
        <div className="admin-card-header">
          <h3>Hero & Availability</h3>
          <span className={`admin-status-badge ${isUsingDefaultContent ? 'warning' : ''}`}>
            {isUsingDefaultContent ? 'Default Copy Active' : 'Custom Cloud Content'}
          </span>
        </div>

        <div className="admin-form-grid">
          <label className="admin-checkbox-row">
            <input
              type="checkbox"
              checked={contentForm.availableForWork}
              onChange={(e) => setContentForm((p) => ({ ...p, availableForWork: e.target.checked }))}
            />
            <span>Show availability badge on hero portrait</span>
          </label>

          <div className="admin-field">
            <label htmlFor="site-avail-top">Availability Top Label</label>
            <input
              id="site-avail-top"
              type="text"
              value={contentForm.availabilityTop}
              onChange={(e) => setContentForm((p) => ({ ...p, availabilityTop: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="site-avail-bottom">Availability Bottom Label</label>
            <input
              id="site-avail-bottom"
              type="text"
              value={contentForm.availabilityBottom}
              onChange={(e) => setContentForm((p) => ({ ...p, availabilityBottom: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="site-hero-eyebrow">Hero Eyebrow Tag</label>
            <input
              id="site-hero-eyebrow"
              type="text"
              required
              value={contentForm.heroEyebrow}
              onChange={(e) => setContentForm((p) => ({ ...p, heroEyebrow: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="site-hero-name">Hero Highlight Name</label>
            <input
              id="site-hero-name"
              type="text"
              required
              value={contentForm.heroName}
              onChange={(e) => setContentForm((p) => ({ ...p, heroName: e.target.value }))}
            />
          </div>

          <div className="admin-field full">
            <label htmlFor="site-hero-lead">Hero Intro Paragraph</label>
            <textarea
              id="site-hero-lead"
              required
              value={contentForm.heroLead}
              onChange={(e) => setContentForm((p) => ({ ...p, heroLead: e.target.value }))}
            />
          </div>
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card-header">
          <h3>About Section</h3>
        </div>
        <div className="admin-form-grid">
          <div className="admin-field">
            <label htmlFor="site-about-h1">About Heading Line 1</label>
            <input
              id="site-about-h1"
              type="text"
              required
              value={contentForm.aboutHeadingLine1}
              onChange={(e) => setContentForm((p) => ({ ...p, aboutHeadingLine1: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="site-about-h2">About Highlight Line</label>
            <input
              id="site-about-h2"
              type="text"
              required
              value={contentForm.aboutHeadingHighlight}
              onChange={(e) => setContentForm((p) => ({ ...p, aboutHeadingHighlight: e.target.value }))}
            />
          </div>

          <div className="admin-field full">
            <label htmlFor="site-about-bio">About Bio</label>
            <textarea
              id="site-about-bio"
              required
              value={contentForm.aboutBio}
              onChange={(e) => setContentForm((p) => ({ ...p, aboutBio: e.target.value }))}
            />
          </div>
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card-header">
          <h3>Toolkit & Skills ({contentForm.skills.length}/8)</h3>
          <button
            type="button"
            className="admin-secondary-btn"
            onClick={handleAddSkill}
            disabled={contentForm.skills.length >= 8}
          >
            + Add Skill Card
          </button>
        </div>

        <div className="admin-repeat-list">
          {contentForm.skills.map((skill, idx) => (
            <div key={`skill-${idx}`} className="admin-repeat-item">
              <div className="admin-repeat-head">
                <span>Skill #{idx + 1}</span>
                {contentForm.skills.length > 1 && (
                  <button
                    type="button"
                    className="admin-mini-btn danger"
                    onClick={() => handleRemoveSkill(idx)}
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor={`skill-icon-${idx}`}>Icon Symbol</label>
                  <input
                    id={`skill-icon-${idx}`}
                    type="text"
                    value={skill.icon}
                    onChange={(e) => handleSkillChange(idx, 'icon', e.target.value)}
                  />
                </div>
                <div className="admin-field">
                  <label htmlFor={`skill-title-${idx}`}>Category Title</label>
                  <input
                    id={`skill-title-${idx}`}
                    type="text"
                    required
                    value={skill.title}
                    onChange={(e) => handleSkillChange(idx, 'title', e.target.value)}
                  />
                </div>
                <div className="admin-field full">
                  <label htmlFor={`skill-desc-${idx}`}>Skills Summary</label>
                  <input
                    id={`skill-desc-${idx}`}
                    type="text"
                    required
                    value={skill.description}
                    onChange={(e) => handleSkillChange(idx, 'description', e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card-header">
          <h3>Services ({contentForm.services.length}/8)</h3>
          <button
            type="button"
            className="admin-secondary-btn"
            onClick={handleAddService}
            disabled={contentForm.services.length >= 8}
          >
            + Add Service
          </button>
        </div>

        <div className="admin-repeat-list">
          {contentForm.services.map((service, idx) => (
            <div key={`service-${idx}`} className="admin-repeat-item">
              <div className="admin-repeat-head">
                <span>Service #{idx + 1}</span>
                {contentForm.services.length > 1 && (
                  <button
                    type="button"
                    className="admin-mini-btn danger"
                    onClick={() => handleRemoveService(idx)}
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor={`service-num-${idx}`}>Number</label>
                  <input
                    id={`service-num-${idx}`}
                    type="text"
                    value={service.number}
                    onChange={(e) => handleServiceChange(idx, 'number', e.target.value)}
                  />
                </div>
                <div className="admin-field">
                  <label htmlFor={`service-title-${idx}`}>Service Title</label>
                  <input
                    id={`service-title-${idx}`}
                    type="text"
                    required
                    value={service.title}
                    onChange={(e) => handleServiceChange(idx, 'title', e.target.value)}
                  />
                </div>
                <div className="admin-field full">
                  <label htmlFor={`service-desc-${idx}`}>Service Description</label>
                  <input
                    id={`service-desc-${idx}`}
                    type="text"
                    required
                    value={service.description}
                    onChange={(e) => handleServiceChange(idx, 'description', e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card-header">
          <h3>Contact & Social Links</h3>
        </div>
        <div className="admin-form-grid">
          <div className="admin-field">
            <label htmlFor="site-email">Public Contact Email</label>
            <input
              id="site-email"
              type="email"
              required
              value={contentForm.contactEmail}
              onChange={(e) => setContentForm((p) => ({ ...p, contactEmail: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="site-phone">Phone Number</label>
            <input
              id="site-phone"
              type="text"
              value={contentForm.contactPhone}
              onChange={(e) => setContentForm((p) => ({ ...p, contactPhone: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="site-github">GitHub URL</label>
            <input
              id="site-github"
              type="url"
              value={contentForm.githubUrl}
              onChange={(e) => setContentForm((p) => ({ ...p, githubUrl: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="site-linkedin">LinkedIn URL</label>
            <input
              id="site-linkedin"
              type="url"
              value={contentForm.linkedinUrl}
              onChange={(e) => setContentForm((p) => ({ ...p, linkedinUrl: e.target.value }))}
            />
          </div>

          <div className="admin-field full">
            <label htmlFor="site-footer-loc">Footer Location Tag</label>
            <input
              id="site-footer-loc"
              type="text"
              required
              value={contentForm.footerLocation}
              onChange={(e) => setContentForm((p) => ({ ...p, footerLocation: e.target.value }))}
            />
          </div>
        </div>

        <div className="admin-form-actions">
          <button type="submit" className="admin-primary-btn" disabled={savingContent}>
            {savingContent ? 'Saving Content...' : 'Save Site Content'}
          </button>

          {!isUsingDefaultContent && (
            confirmReset ? (
              <>
                <button
                  type="button"
                  className="admin-danger-btn"
                  disabled={savingContent}
                  onClick={handleResetConfirm}
                >
                  Confirm Reset to Defaults
                </button>
                <button
                  type="button"
                  className="admin-secondary-btn"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                className="admin-danger-btn"
                onClick={() => setConfirmReset(true)}
              >
                Reset to Default Copy
              </button>
            )
          )}
        </div>
      </section>
    </form>
  )
}

function AdminDashboard({
  onExitDashboard,
  onRetrySync,
  selectedProjects,
  featuredProjects,
  isUsingDefaults,
  siteContent,
  isUsingDefaultContent,
  dataError,
}) {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(Boolean(isFirebaseConfigured && auth))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState('')
  const [signingIn, setSigningIn] = useState(false)

  const [activeTab, setActiveTab] = useState('overview')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterSection, setFilterSection] = useState('all')

  const [form, setForm] = useState(() =>
    buildInitialProjectForm('featured', featuredProjects.length + 1, String(featuredProjects.length + 1).padStart(2, '0')),
  )
  const [editingId, setEditingId] = useState(null)
  const [includeDefaults, setIncludeDefaults] = useState(true)
  const [saving, setSaving] = useState(false)
  const [syncingDefaults, setSyncingDefaults] = useState(false)
  const [reorderingId, setReorderingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return undefined
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setAuthLoading(false)
    })
    return unsubscribe
  }, [])

  const isAuthorizedAdmin =
    Boolean(user) &&
    (!adminEmailFilter || user.email?.toLowerCase() === adminEmailFilter)

  const allProjects = useMemo(
    () => [
      ...featuredProjects.map((item) => ({ ...item, section: 'featured' })),
      ...selectedProjects.map((item) => ({ ...item, section: 'selected' })),
    ],
    [featuredProjects, selectedProjects],
  )

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return allProjects.filter((item) => {
      if (filterSection !== 'all' && item.section !== filterSection) return false
      if (!query) return true
      return (
        String(item.title || '').toLowerCase().includes(query) ||
        String(item.tech || '').toLowerCase().includes(query) ||
        String(item.badge || '').toLowerCase().includes(query)
      )
    })
  }, [allProjects, filterSection, searchQuery])

  const uniqueCount = useMemo(() => {
    const titles = allProjects.map((item) => String(item.title || '').trim().toLowerCase()).filter(Boolean)
    return new Set(titles).size
  }, [allProjects])

  const liveDemoCount = useMemo(
    () => allProjects.filter((item) => Boolean(item.liveUrl)).length,
    [allProjects],
  )

  const missingLiveLinks = useMemo(
    () => allProjects.filter((item) => !item.liveUrl),
    [allProjects],
  )

  const resetFormToNew = (targetSection = 'featured') => {
    const list = targetSection === 'selected' ? selectedProjects : featuredProjects
    const nextOrder = list.length + 1
    const nextNum = String(nextOrder).padStart(2, '0')
    setEditingId(null)
    setForm(buildInitialProjectForm(targetSection, nextOrder, nextNum))
  }

  const openNewProjectInTab = (targetSection) => {
    resetFormToNew(targetSection)
    setActiveTab('projects')
    setMobileMenuOpen(false)
    setFeedback(null)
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
        message: 'Existing 6 projects synced to Firebase. You can now edit, reorder, or delete any project.',
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to sync default projects. Please verify Firestore rules.',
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
    setActiveTab('projects')
    setMobileMenuOpen(false)
  }

  const handleDuplicateClick = (project) => {
    const targetSection = project.section || 'featured'
    const list = targetSection === 'selected' ? selectedProjects : featuredProjects
    const nextOrder = list.length + 1
    setFeedback(null)
    setConfirmDeleteId(null)
    setEditingId(null)
    setForm({
      section: targetSection,
      order: String(nextOrder),
      number: String(nextOrder).padStart(2, '0'),
      title: `${project.title || ''} Copy`.trim(),
      badge: project.badge || '',
      description: project.description || '',
      featuresText: Array.isArray(project.features) ? project.features.join('\n') : '',
      tech: project.tech || '',
      type: project.type === 'gym' || project.type === 'grievance' || project.type === 'erp' ? 'custom' : (project.type || 'custom'),
      theme: project.theme || (targetSection === 'selected' ? 'p-four' : 'theme-ocean'),
      mockTag: project.mockTag || '',
      mockHeadline: project.mockHeadline || '',
      visualTag: project.visualTag || '',
      visualTitle: project.visualTitle || '',
      visualSubtitle: project.visualSubtitle || '',
      visualChipsText: Array.isArray(project.visualChips) ? project.visualChips.join(', ') : '',
      liveUrl: project.liveUrl || '',
      codeUrl: project.codeUrl || '',
    })
    setActiveTab('projects')
    setMobileMenuOpen(false)
  }

  const handleMoveOrder = async (project, direction) => {
    const sectionList = project.section === 'selected' ? selectedProjects : featuredProjects
    const currentIndex = sectionList.findIndex((item) => item.id === project.id)
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= sectionList.length) return

    const neighbor = sectionList[targetIndex]
    setReorderingId(project.id)
    setFeedback(null)
    try {
      await reorderProjects(project, neighbor)
      setFeedback({ type: 'success', message: `Updated display order for "${project.title}".` })
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to reorder projects.' })
    } finally {
      setReorderingId(null)
    }
  }

  const handleSubmitProject = async (e) => {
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
        message: err?.message || 'Failed to save project. Please verify your login and Firestore rules.',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteProject = async (project) => {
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
      setFeedback({ type: 'error', message: err?.message || 'Failed to delete project.' })
    } finally {
      setDeletingId(null)
    }
  }

  const handleSaveSiteContent = async (updatedContent) => {
    setFeedback(null)
    try {
      await saveSiteContent(updatedContent)
      setFeedback({ type: 'success', message: 'Portfolio site content saved and synced live.' })
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to save site content.' })
    }
  }

  const handleResetSiteContent = async () => {
    setFeedback(null)
    try {
      await resetSiteContent()
      setFeedback({ type: 'success', message: 'Site content restored to default portfolio copy.' })
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to reset site content.' })
    }
  }

  const handleExportJsonBackup = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      projectId: 'arpit-portfolio-52',
      siteContent,
      featuredProjects,
      selectedProjects,
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `arpit-portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setFeedback({ type: 'success', message: 'Portfolio JSON backup downloaded.' })
  }

  const isIpLoopback =
    typeof window !== 'undefined' && window.location.hostname === '127.0.0.1'

  if (!isFirebaseConfigured) {
    return (
      <div className="admin-auth-page">
        <div className="admin-auth-topbar">
          <button type="button" className="admin-secondary-btn" onClick={onExitDashboard}>
            ← Back to Portfolio
          </button>
          <span className="admin-status-badge warning">Firebase Setup Required</span>
        </div>

        <div className="admin-setup-card">
          <h1>Firebase Setup Required</h1>
          <p>
            To manage your portfolio from the Admin Dashboard, add your Firebase project credentials to{' '}
            <code>Portfolio/.env.local</code> and restart or redeploy the app.
          </p>
          <ol className="admin-setup-steps">
            <li>Create a Firebase project and register a Web App.</li>
            <li>Enable Cloud Firestore and deploy <code>firestore.rules</code>.</li>
            <li>Enable Email/Password sign-in and create your admin user.</li>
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
      </div>
    )
  }

  if (authLoading) {
    return (
      <div className="admin-auth-page">
        <div className="admin-auth-card">
          <h1>Checking Admin Session</h1>
          <p>Verifying Firebase authentication status...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="admin-auth-page">
        <div className="admin-auth-topbar">
          <button type="button" className="admin-secondary-btn" onClick={onExitDashboard}>
            ← Back to Portfolio
          </button>
          <span className="admin-status-badge">arpit-portfolio-52</span>
        </div>

        <form className="admin-auth-card" onSubmit={handleLogin}>
          <h1>Admin Dashboard Login</h1>
          <p>
            Sign in with your authorized Firebase admin account to open the full portfolio workspace.
          </p>

          {authError && (
            <div className="admin-alert error">
              <span>{authError}</span>
            </div>
          )}

          {isIpLoopback && (
            <div className="admin-alert info">
              <span>
                Please open <code>http://localhost:{window.location.port || '5173'}/arpit/#/admin</code>{' '}
                instead of <code>127.0.0.1</code> so Firebase API key domain restrictions allow sign-in.
              </span>
            </div>
          )}

          <div className="admin-form-grid">
            <div className="admin-field full">
              <label htmlFor="admin-login-email">Admin Email</label>
              <input
                id="admin-login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="admin-field full">
              <label htmlFor="admin-login-password">Password</label>
              <div className="admin-password-row">
                <input
                  id="admin-login-password"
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
              {signingIn ? 'Signing in...' : 'Sign In to Dashboard'}
            </button>
          </div>
        </form>
      </div>
    )
  }

  if (!isAuthorizedAdmin) {
    return (
      <div className="admin-auth-page">
        <div className="admin-auth-topbar">
          <button type="button" className="admin-secondary-btn" onClick={onExitDashboard}>
            ← Back to Portfolio
          </button>
        </div>
        <div className="admin-auth-card">
          <h1>Unauthorized Account</h1>
          <p>
            This account (<code>{user.email}</code>) does not match <code>VITE_ADMIN_EMAIL</code>.
            Please sign in with the authorized portfolio owner account.
          </p>
          <button type="button" className="admin-primary-btn" onClick={handleLogout}>
            Switch Account
          </button>
        </div>
      </div>
    )
  }

  const tabDetails = {
    overview: {
      title: 'Dashboard Overview',
      subtitle: 'Live portfolio metrics, sync status, and quick shortcuts.',
    },
    projects: {
      title: 'Projects Manager',
      subtitle: 'Add, edit, reorder, duplicate, and preview Featured & Selected Work cards.',
    },
    content: {
      title: 'Portfolio Site Content',
      subtitle: 'Update Hero text, Availability badge, About bio, Toolkit, Services, and Contact details.',
    },
    settings: {
      title: 'Settings & Backup',
      subtitle: 'Sync default data, download JSON backups, and review security status.',
    },
  }

  const previewSectionList = form.section === 'selected' ? selectedProjects : featuredProjects

  return (
    <div className="admin-shell">
      <div
        className={`admin-sidebar-backdrop ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      <aside className={`admin-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="admin-brand">
          <div className="admin-brand-mark">AR</div>
          <div className="admin-brand-text">
            <strong>Admin Console</strong>
            <span>arpit-portfolio-52</span>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Admin Navigation">
          <button
            type="button"
            className={`admin-nav-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('overview')
              setMobileMenuOpen(false)
            }}
          >
            <span className="admin-nav-label">Overview</span>
          </button>

          <button
            type="button"
            className={`admin-nav-btn ${activeTab === 'projects' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('projects')
              setMobileMenuOpen(false)
            }}
          >
            <span className="admin-nav-label">Projects</span>
            <span className="admin-nav-count">{allProjects.length}</span>
          </button>

          <button
            type="button"
            className={`admin-nav-btn ${activeTab === 'content' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('content')
              setMobileMenuOpen(false)
            }}
          >
            <span className="admin-nav-label">Site Content</span>
          </button>

          <button
            type="button"
            className={`admin-nav-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('settings')
              setMobileMenuOpen(false)
            }}
          >
            <span className="admin-nav-label">Settings & Backup</span>
          </button>
        </nav>

        <div className="admin-sidebar-footer">
          <button type="button" className="admin-secondary-btn" onClick={onExitDashboard}>
            ← View Live Portfolio
          </button>
          <button type="button" className="admin-danger-btn" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-mobile-menu-btn"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle dashboard sidebar"
            >
              ☰
            </button>
            <div className="admin-topbar-title">
              <h2>{tabDetails[activeTab].title}</h2>
              <p>{tabDetails[activeTab].subtitle}</p>
            </div>
          </div>

          <div className="admin-topbar-right">
            <span className={`admin-status-badge ${isUsingDefaults ? 'warning' : ''}`}>
              {isUsingDefaults ? 'Default Fallback Active' : 'Firebase Live Sync'}
            </span>
            <span className="admin-user-pill">{user.email}</span>
            <button
              type="button"
              className="admin-primary-btn"
              onClick={() => openNewProjectInTab('featured')}
            >
              + New Project
            </button>
          </div>
        </header>

        <main className="admin-content">
          {dataError && (
            <div className="admin-alert error">
              <span>Firebase connection warning: {dataError}</span>
              {onRetrySync && (
                <button
                  type="button"
                  className="admin-mini-btn"
                  onClick={onRetrySync}
                >
                  Retry Sync
                </button>
              )}
            </div>
          )}

          {feedback && (
            <div className={`admin-alert ${feedback.type}`}>
              <span>{feedback.message}</span>
              <button
                type="button"
                className="admin-mini-btn"
                onClick={() => setFeedback(null)}
              >
                Dismiss
              </button>
            </div>
          )}

          {isUsingDefaults && (
            <div className="admin-alert info">
              <span>
                Default hardcoded projects are currently displayed. Sync them to Firebase so all
                existing cards become editable, reorderable, and deletable.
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

          {activeTab === 'overview' && (
            <>
              <div className="admin-kpi-grid">
                <div className="admin-kpi-card">
                  <span>Unique Projects</span>
                  <strong>{uniqueCount}</strong>
                  <small>{allProjects.length} total portfolio cards</small>
                </div>

                <div className="admin-kpi-card">
                  <span>Featured Systems</span>
                  <strong>{featuredProjects.length}</strong>
                  <small>Showcase cards in section 04</small>
                </div>

                <div className="admin-kpi-card">
                  <span>Selected Work</span>
                  <strong>{selectedProjects.length}</strong>
                  <small>Quick grid cards in section 03</small>
                </div>

                <div className="admin-kpi-card">
                  <span>Live Demo Links</span>
                  <strong>{liveDemoCount}</strong>
                  <small>{missingLiveLinks.length} without live URL</small>
                </div>
              </div>

              <div className="admin-overview-grid">
                <section className="admin-card">
                  <div className="admin-card-header">
                    <h3>Quick Actions</h3>
                  </div>
                  <div className="admin-quick-actions">
                    <button
                      type="button"
                      className="admin-quick-tile"
                      onClick={() => openNewProjectInTab('featured')}
                    >
                      <b>+ Add Featured Project</b>
                      <span>Create a full case-study system card</span>
                    </button>

                    <button
                      type="button"
                      className="admin-quick-tile"
                      onClick={() => openNewProjectInTab('selected')}
                    >
                      <b>+ Add Selected Work</b>
                      <span>Add a compact card to the Selected grid</span>
                    </button>

                    <button
                      type="button"
                      className="admin-quick-tile"
                      onClick={() => setActiveTab('content')}
                    >
                      <b>Edit Portfolio Content</b>
                      <span>Update Hero, About, Skills, Services & Contact</span>
                    </button>

                    <button
                      type="button"
                      className="admin-quick-tile"
                      onClick={handleExportJsonBackup}
                    >
                      <b>Export JSON Backup</b>
                      <span>Download all projects and content locally</span>
                    </button>
                  </div>
                </section>

                <section className="admin-card">
                  <div className="admin-card-header">
                    <h3>Portfolio Health</h3>
                  </div>
                  <ul className="admin-info-list">
                    <li>
                      <span>Projects Database</span>
                      <strong>{isUsingDefaults ? 'Default Fallback' : 'Firestore Synced'}</strong>
                    </li>
                    <li>
                      <span>Site Copy Source</span>
                      <strong>{isUsingDefaultContent ? 'Default Copy' : 'Custom Firestore Copy'}</strong>
                    </li>
                    <li>
                      <span>Availability Status</span>
                      <strong>{siteContent.availableForWork ? 'Available for Work' : 'Hidden'}</strong>
                    </li>
                    <li>
                      <span>Missing Live Demo URLs</span>
                      <strong>{missingLiveLinks.length}</strong>
                    </li>
                  </ul>
                </section>
              </div>
            </>
          )}

          {activeTab === 'projects' && (
            <div className="admin-projects-layout">
              <section className="admin-card">
                <div className="admin-card-header">
                  <h3>All Projects ({filteredProjects.length})</h3>
                </div>

                <div className="admin-toolbar">
                  <div className="admin-filter-row">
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

                  <div className="admin-field">
                    <label htmlFor="admin-project-search">Search Projects</label>
                    <input
                      id="admin-project-search"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                {filteredProjects.length === 0 ? (
                  <p className="admin-empty-text">
                    No projects match your current filter.
                  </p>
                ) : (
                  <div className="admin-project-list">
                    {filteredProjects.map((item) => {
                      const isDefaultItem = String(item.id).startsWith('default-')
                      const sectionItems = item.section === 'selected' ? selectedProjects : featuredProjects
                      const indexInSection = sectionItems.findIndex((p) => p.id === item.id)
                      const canMoveUp = !isDefaultItem && !searchQuery.trim() && indexInSection > 0
                      const canMoveDown =
                        !isDefaultItem &&
                        !searchQuery.trim() &&
                        indexInSection >= 0 &&
                        indexInSection < sectionItems.length - 1

                      return (
                        <article
                          key={item.id}
                          className={`admin-project-item ${editingId === item.id ? 'editing' : ''}`}
                        >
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

                          <div className="admin-item-actions">
                            {isDefaultItem ? (
                              <button
                                type="button"
                                className="admin-mini-btn"
                                onClick={() => handleDuplicateClick(item)}
                              >
                                Duplicate as New
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="admin-mini-btn"
                                  disabled={!canMoveUp || reorderingId === item.id}
                                  onClick={() => handleMoveOrder(item, 'up')}
                                  title="Move up"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  className="admin-mini-btn"
                                  disabled={!canMoveDown || reorderingId === item.id}
                                  onClick={() => handleMoveOrder(item, 'down')}
                                  title="Move down"
                                >
                                  ↓
                                </button>
                                <button
                                  type="button"
                                  className="admin-mini-btn"
                                  onClick={() => handleEditClick(item)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="admin-mini-btn"
                                  onClick={() => handleDuplicateClick(item)}
                                >
                                  Duplicate
                                </button>
                                {confirmDeleteId === item.id ? (
                                  <>
                                    <button
                                      type="button"
                                      className="admin-mini-btn danger"
                                      disabled={deletingId === item.id}
                                      onClick={() => handleDeleteProject(item)}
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

              <section className="admin-card">
                <div className="admin-card-header">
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

                <form onSubmit={handleSubmitProject}>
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
                        max="1000"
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

                <div className="admin-preview-box">
                  <span className="admin-preview-label">
                    Live Card Preview ({form.section === 'featured' ? 'Featured' : 'Selected Work'} · Next Order #{previewSectionList.length + 1})
                  </span>
                  <div className="admin-preview-card">
                    <div className={`admin-preview-banner ${form.theme}`}>
                      <span>
                        {form.section === 'selected'
                          ? (form.mockTag || 'PROJECT').toUpperCase()
                          : (form.visualTag || 'FEATURED / PROJECT').toUpperCase()}
                      </span>
                      <strong>
                        {form.section === 'selected'
                          ? form.mockHeadline || form.title || 'Project Headline'
                          : form.visualTitle || form.title || 'Project Title'}
                      </strong>
                    </div>
                    <div className="admin-preview-body">
                      <h4>{form.title || 'Untitled Project'}</h4>
                      {form.section === 'featured' && form.description && (
                        <p>{form.description}</p>
                      )}
                      <div className="admin-preview-tech">
                        {form.tech || 'Tech stack will appear here'}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'content' && (
            <SiteContentEditor
              key={isUsingDefaultContent ? 'default-content' : 'cloud-content'}
              initialContent={siteContent}
              isUsingDefaultContent={isUsingDefaultContent}
              onSave={handleSaveSiteContent}
              onReset={handleResetSiteContent}
            />
          )}

          {activeTab === 'settings' && (
            <div className="admin-settings-grid">
              <section className="admin-card">
                <div className="admin-card-header">
                  <h3>Environment & Auth</h3>
                </div>
                <ul className="admin-info-list">
                  <li>
                    <span>Firebase Project ID</span>
                    <strong>arpit-portfolio-52</strong>
                  </li>
                  <li>
                    <span>Signed-In Admin</span>
                    <strong>{user.email}</strong>
                  </li>
                  <li>
                    <span>Projects Source</span>
                    <strong>{isUsingDefaults ? 'Default Fallback' : 'Firestore Live Sync'}</strong>
                  </li>
                  <li>
                    <span>Site Content Source</span>
                    <strong>{isUsingDefaultContent ? 'Default Copy' : 'Firestore Custom Copy'}</strong>
                  </li>
                </ul>
              </section>

              <section className="admin-card">
                <div className="admin-card-header">
                  <h3>Data Sync & Backups</h3>
                </div>
                <p className="admin-empty-text">
                  Export a JSON snapshot of your portfolio projects and site content before making large edits.
                </p>
                <div className="admin-form-actions">
                  {isUsingDefaults && (
                    <button
                      type="button"
                      className="admin-primary-btn"
                      onClick={handleSyncDefaults}
                      disabled={syncingDefaults}
                    >
                      {syncingDefaults ? 'Syncing...' : 'Sync Existing 6 Projects'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="admin-secondary-btn"
                    onClick={handleExportJsonBackup}
                  >
                    Download JSON Backup
                  </button>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default AdminDashboard
