import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../firebase'
import {
  DEFAULT_FEATURED_PROJECTS,
  DEFAULT_SELECTED_PROJECTS,
} from '../data/defaultProjects'
import { DEFAULT_SITE_CONTENT } from '../data/defaultSiteContent'

const PROJECTS_COLLECTION = 'projects'
const META_COLLECTION = 'portfolioMeta'
const META_CONFIG_DOC = 'config'
const META_SITE_CONTENT_DOC = 'siteContent'

function sortProjects(items) {
  return [...items].sort((a, b) => {
    const orderDiff = (Number(a.order) || 999) - (Number(b.order) || 999)
    if (orderDiff !== 0) return orderDiff
    const timeA = a.createdAt?.seconds || 0
    const timeB = b.createdAt?.seconds || 0
    return timeA - timeB
  })
}

function cleanUrl(value) {
  const trimmed = (value || '').trim()
  return trimmed.length > 0 ? trimmed.slice(0, 500) : null
}

function sanitizeProjectPayload(data) {
  const section = data.section === 'selected' ? 'selected' : 'featured'

  if (section === 'selected') {
    return {
      section: 'selected',
      order: Math.min(1000, Math.max(1, Number(data.order) || 1)),
      title: (data.title || '').trim().slice(0, 150),
      tech: (data.tech || '').trim().slice(0, 250),
      mockTag: (data.mockTag || '').trim().toUpperCase().slice(0, 60),
      mockHeadline: (data.mockHeadline || '').trim().slice(0, 120),
      theme: data.theme || 'p-one',
      liveUrl: cleanUrl(data.liveUrl),
      codeUrl: cleanUrl(data.codeUrl),
    }
  }

  const featuresList = Array.isArray(data.features)
    ? data.features.map((f) => String(f).trim()).filter(Boolean)
    : String(data.features || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)

  const chipsList = Array.isArray(data.visualChips)
    ? data.visualChips.map((c) => String(c).trim()).filter(Boolean)
    : String(data.visualChips || '')
        .split(',')
        .map((chip) => chip.trim())
        .filter(Boolean)

  return {
    section: 'featured',
    order: Math.min(1000, Math.max(1, Number(data.order) || 1)),
    number: String(data.number || '01').trim().padStart(2, '0').slice(0, 10),
    title: (data.title || '').trim().slice(0, 150),
    badge: (data.badge || '').trim().slice(0, 80),
    description: (data.description || '').trim().slice(0, 1200),
    features: featuresList.slice(0, 15),
    tech: (data.tech || '').trim().slice(0, 250),
    type: data.type || 'custom',
    theme: data.theme || 'theme-ocean',
    visualTag: (data.visualTag || '').trim().toUpperCase().slice(0, 60),
    visualTitle: (data.visualTitle || '').trim().slice(0, 150),
    visualSubtitle: (data.visualSubtitle || '').trim().slice(0, 200),
    visualChips: chipsList.slice(0, 6),
    liveUrl: cleanUrl(data.liveUrl),
    codeUrl: cleanUrl(data.codeUrl),
  }
}

function sanitizeSiteContentPayload(data) {
  const skillsSource = Array.isArray(data.skills) ? data.skills : DEFAULT_SITE_CONTENT.skills
  const servicesSource = Array.isArray(data.services) ? data.services : DEFAULT_SITE_CONTENT.services

  return {
    heroEyebrow: (data.heroEyebrow || DEFAULT_SITE_CONTENT.heroEyebrow).trim().slice(0, 80),
    heroName: (data.heroName || DEFAULT_SITE_CONTENT.heroName).trim().slice(0, 80),
    heroLead: (data.heroLead || DEFAULT_SITE_CONTENT.heroLead).trim().slice(0, 500),
    availabilityTop: (data.availabilityTop ?? DEFAULT_SITE_CONTENT.availabilityTop).trim().slice(0, 60),
    availabilityBottom: (data.availabilityBottom ?? DEFAULT_SITE_CONTENT.availabilityBottom).trim().slice(0, 60),
    availableForWork: Boolean(data.availableForWork),
    aboutHeadingLine1: (data.aboutHeadingLine1 || DEFAULT_SITE_CONTENT.aboutHeadingLine1).trim().slice(0, 100),
    aboutHeadingHighlight: (data.aboutHeadingHighlight || DEFAULT_SITE_CONTENT.aboutHeadingHighlight).trim().slice(0, 100),
    aboutBio: (data.aboutBio || DEFAULT_SITE_CONTENT.aboutBio).trim().slice(0, 1000),
    skills: skillsSource
      .map((item) => ({
        icon: String(item.icon || '✦').trim().slice(0, 10),
        title: String(item.title || '').trim().slice(0, 60),
        description: String(item.description || '').trim().slice(0, 250),
      }))
      .filter((item) => item.title && item.description)
      .slice(0, 8),
    services: servicesSource
      .map((item, idx) => ({
        number: String(item.number || String(idx + 1).padStart(2, '0')).trim().slice(0, 10),
        title: String(item.title || '').trim().slice(0, 80),
        description: String(item.description || '').trim().slice(0, 300),
      }))
      .filter((item) => item.title && item.description)
      .slice(0, 8),
    contactEmail: (data.contactEmail || DEFAULT_SITE_CONTENT.contactEmail).trim().slice(0, 150),
    contactPhone: (data.contactPhone ?? DEFAULT_SITE_CONTENT.contactPhone).trim().slice(0, 40),
    githubUrl: cleanUrl(data.githubUrl),
    linkedinUrl: cleanUrl(data.linkedinUrl),
    footerLocation: (data.footerLocation || DEFAULT_SITE_CONTENT.footerLocation).trim().slice(0, 100),
  }
}

export function subscribeToPortfolioProjects(onUpdate, onError) {
  if (!isFirebaseConfigured || !db) {
    onUpdate({
      selected: DEFAULT_SELECTED_PROJECTS,
      featured: DEFAULT_FEATURED_PROJECTS,
      isUsingDefaults: true,
      firestoreCount: 0,
    })
    return () => {}
  }

  const projectsRef = collection(db, PROJECTS_COLLECTION)
  const metaRef = doc(db, META_COLLECTION, META_CONFIG_DOC)

  return onSnapshot(
    projectsRef,
    async (snapshot) => {
      try {
        if (snapshot.empty) {
          let initialized = false
          try {
            const metaSnap = await getDoc(metaRef)
            initialized = Boolean(metaSnap.exists() && metaSnap.data()?.initialized)
          } catch {
            initialized = false
          }

          if (!initialized) {
            onUpdate({
              selected: DEFAULT_SELECTED_PROJECTS,
              featured: DEFAULT_FEATURED_PROJECTS,
              isUsingDefaults: true,
              firestoreCount: 0,
            })
            return
          }
        }

        const allDocs = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }))

        const selected = sortProjects(allDocs.filter((item) => item.section === 'selected'))
        const featured = sortProjects(allDocs.filter((item) => item.section === 'featured'))

        onUpdate({
          selected,
          featured,
          isUsingDefaults: false,
          firestoreCount: allDocs.length,
        })
      } catch (err) {
        onError?.(err)
      }
    },
    (error) => {
      onUpdate({
        selected: DEFAULT_SELECTED_PROJECTS,
        featured: DEFAULT_FEATURED_PROJECTS,
        isUsingDefaults: true,
        firestoreCount: 0,
      })
      onError?.(error)
    },
  )
}

export function subscribeToSiteContent(onUpdate, onError) {
  if (!isFirebaseConfigured || !db) {
    onUpdate({
      content: DEFAULT_SITE_CONTENT,
      isUsingDefaultContent: true,
    })
    return () => {}
  }

  const siteContentRef = doc(db, META_COLLECTION, META_SITE_CONTENT_DOC)

  return onSnapshot(
    siteContentRef,
    (docSnap) => {
      if (!docSnap.exists()) {
        onUpdate({
          content: DEFAULT_SITE_CONTENT,
          isUsingDefaultContent: true,
        })
        return
      }

      const raw = docSnap.data()
      onUpdate({
        content: {
          ...DEFAULT_SITE_CONTENT,
          ...raw,
          skills: Array.isArray(raw.skills) && raw.skills.length > 0 ? raw.skills : DEFAULT_SITE_CONTENT.skills,
          services: Array.isArray(raw.services) && raw.services.length > 0 ? raw.services : DEFAULT_SITE_CONTENT.services,
        },
        isUsingDefaultContent: false,
      })
    },
    (error) => {
      onUpdate({
        content: DEFAULT_SITE_CONTENT,
        isUsingDefaultContent: true,
      })
      onError?.(error)
    },
  )
}

export async function seedDefaultProjects({ extraProject = null } = {}) {
  if (!db) throw new Error('Firebase is not configured.')

  const batch = writeBatch(db)
  const projectsRef = collection(db, PROJECTS_COLLECTION)

  for (const item of [...DEFAULT_SELECTED_PROJECTS, ...DEFAULT_FEATURED_PROJECTS]) {
    const newDocRef = doc(projectsRef)
    batch.set(newDocRef, {
      ...sanitizeProjectPayload(item),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }

  if (extraProject) {
    const extraRef = doc(projectsRef)
    batch.set(extraRef, {
      ...sanitizeProjectPayload(extraProject),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }

  const metaRef = doc(db, META_COLLECTION, META_CONFIG_DOC)
  batch.set(metaRef, {
    initialized: true,
    updatedAt: serverTimestamp(),
  })

  await batch.commit()
}

export async function createProject(
  projectData,
  { includeDefaultsIfEmpty = true, currentlyUsingDefaults = false } = {},
) {
  if (!db) throw new Error('Firebase is not configured.')

  if (currentlyUsingDefaults && includeDefaultsIfEmpty) {
    await seedDefaultProjects({ extraProject: projectData })
    return
  }

  const payload = sanitizeProjectPayload(projectData)
  await addDoc(collection(db, PROJECTS_COLLECTION), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  await setDoc(
    doc(db, META_COLLECTION, META_CONFIG_DOC),
    { initialized: true, updatedAt: serverTimestamp() },
    { merge: true },
  )
}

export async function updateProject(id, projectData) {
  if (!db) throw new Error('Firebase is not configured.')
  const payload = sanitizeProjectPayload(projectData)
  await updateDoc(doc(db, PROJECTS_COLLECTION, id), {
    ...payload,
    updatedAt: serverTimestamp(),
  })
}

export async function reorderProjects(firstProject, secondProject) {
  if (!db) throw new Error('Firebase is not configured.')
  const firstOrder = Number(firstProject.order) || 1
  const secondOrder = Number(secondProject.order) || 1
  const nextFirstOrder = firstOrder === secondOrder ? secondOrder + 1 : secondOrder
  const nextSecondOrder = firstOrder === secondOrder ? firstOrder : firstOrder

  const batch = writeBatch(db)
  batch.update(doc(db, PROJECTS_COLLECTION, firstProject.id), {
    order: Math.min(1000, Math.max(1, nextFirstOrder)),
    updatedAt: serverTimestamp(),
  })
  batch.update(doc(db, PROJECTS_COLLECTION, secondProject.id), {
    order: Math.min(1000, Math.max(1, nextSecondOrder)),
    updatedAt: serverTimestamp(),
  })
  await batch.commit()
}

export async function deleteProject(id) {
  if (!db) throw new Error('Firebase is not configured.')
  await deleteDoc(doc(db, PROJECTS_COLLECTION, id))
}

export async function saveSiteContent(contentData) {
  if (!db) throw new Error('Firebase is not configured.')
  const payload = sanitizeSiteContentPayload(contentData)
  await setDoc(doc(db, META_COLLECTION, META_SITE_CONTENT_DOC), {
    ...payload,
    updatedAt: serverTimestamp(),
  })
}

export async function resetSiteContent() {
  if (!db) throw new Error('Firebase is not configured.')
  await deleteDoc(doc(db, META_COLLECTION, META_SITE_CONTENT_DOC))
}
