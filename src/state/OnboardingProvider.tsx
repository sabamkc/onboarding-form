import { useCallback, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { DEFAULT_DRAFT, type OnboardingDraft } from '../domain/draft'
import { clearDraft, getSessionStorage, loadDraft, saveDraft } from '../storage/draftStorage'
import { OnboardingContext, type OnboardingContextValue } from './onboardingContext'

export interface OnboardingProviderProps {
  children: ReactNode
  /** Where the draft is kept. Omit it for session storage. Pass null to keep the draft in memory only. */
  storage?: Storage | null
}

interface State {
  draft: OnboardingDraft
  idDocument: File | null
  /** True after a user update, so the draft is saved. False after a load or a reset. */
  persist: boolean
}

type Action =
  | { type: 'update'; patch: Partial<OnboardingDraft> }
  | { type: 'setIdDocument'; file: File | null }
  | { type: 'reset' }

/**
 * Merges a patch into the draft. A field that is undefined in the patch keeps its value.
 * Otherwise an undefined field would make the saved draft fail the shape check on reload.
 */
function mergeDraft(draft: OnboardingDraft, patch: Partial<OnboardingDraft>): OnboardingDraft {
  return {
    fullName: patch.fullName ?? draft.fullName,
    email: patch.email ?? draft.email,
    phone: patch.phone ?? draft.phone,
    dateOfBirth: patch.dateOfBirth ?? draft.dateOfBirth,
    contactMethod: patch.contactMethod ?? draft.contactMethod,
    interests: patch.interests ?? draft.interests,
    tools: patch.tools ?? draft.tools,
    language: patch.language ?? draft.language,
    budget: patch.budget ?? draft.budget,
    notifications: patch.notifications ?? draft.notifications,
    termsAccepted: patch.termsAccepted ?? draft.termsAccepted,
  }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'update':
      return { ...state, draft: mergeDraft(state.draft, action.patch), persist: true }
    case 'setIdDocument':
      return { ...state, idDocument: action.file }
    case 'reset':
      return { draft: structuredClone(DEFAULT_DRAFT), idDocument: null, persist: false }
  }
}

function initialState(storage: Storage | null): State {
  return { draft: loadDraft(storage), idDocument: null, persist: false }
}

/**
 * Holds the draft and the ID file for the whole form. The draft is saved after each user
 * update. The ID file is never saved.
 */
export function OnboardingProvider({ children, storage: storageProp }: OnboardingProviderProps) {
  // Resolved once, so the same storage is used for the life of the provider.
  const [storage] = useState<Storage | null>(() =>
    storageProp === undefined ? getSessionStorage() : storageProp,
  )
  const [state, dispatch] = useReducer(reducer, storage, initialState)

  // Saving happens here, not in the reducer, because reducers must stay pure.
  useEffect(() => {
    if (state.persist) saveDraft(storage, state.draft)
  }, [state.persist, state.draft, storage])

  const update = useCallback((patch: Partial<OnboardingDraft>) => {
    dispatch({ type: 'update', patch })
  }, [])

  const setIdDocument = useCallback((file: File | null) => {
    dispatch({ type: 'setIdDocument', file })
  }, [])

  const reset = useCallback(() => {
    clearDraft(storage)
    dispatch({ type: 'reset' })
  }, [storage])

  const value = useMemo<OnboardingContextValue>(
    () => ({
      draft: state.draft,
      idDocument: state.idDocument,
      update,
      setIdDocument,
      reset,
    }),
    [state.draft, state.idDocument, update, setIdDocument, reset],
  )

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>
}
