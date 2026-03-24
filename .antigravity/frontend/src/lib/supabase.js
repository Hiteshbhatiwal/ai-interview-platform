import { createClient } from '@supabase/supabase-js'

const IS_LOCAL = import.meta.env.VITE_MODE === 'local'

// ── Mock client for local / offline mode ──────────────────────────────────────
function createLocalClient() {
  let _authListener = null
  const mockUser = { id: 'local-user-001', email: 'demo@local.dev' }
  const mockSession = { user: mockUser, access_token: 'local-token' }

  return {
    auth: {
      getSession: async () => ({ data: { session: mockSession }, error: null }),

      onAuthStateChange: (cb) => {
        _authListener = cb
        // Immediately fire SIGNED_IN so the app navigates to dashboard
        setTimeout(() => cb('SIGNED_IN', mockSession), 0)
        return { data: { subscription: { unsubscribe: () => {} } } }
      },

      signUp: async ({ email }) => {
        const session = { user: { ...mockUser, email }, access_token: 'local-token' }
        if (_authListener) _authListener('SIGNED_IN', session)
        return { data: { user: session.user, session }, error: null }
      },

      signInWithPassword: async ({ email }) => {
        const session = { user: { ...mockUser, email }, access_token: 'local-token' }
        if (_authListener) _authListener('SIGNED_IN', session)
        return { data: { user: session.user, session }, error: null }
      },

      signOut: async () => {
        if (_authListener) _authListener('SIGNED_OUT', null)
        return { error: null }
      },
    },
  }
}

// ── Real Supabase client for production mode ──────────────────────────────────
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const supabase = IS_LOCAL
  ? createLocalClient()
  : createClient(supabaseUrl, supabaseAnonKey)
