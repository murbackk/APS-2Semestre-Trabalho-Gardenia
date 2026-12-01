
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState
} from 'react'

import { supabase } from '../lib/supabase'

import {
  submitScore,
  updateRankingProfile
} from '../services/rankingService'

import {
  transferGuestGameProgress,
  clearGuestGameProgress
} from '../services/gameProgressService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [pendingScore, setPendingScore] = useState(null)
  const [scoreError, setScoreError] = useState('')

  const sendingScore = useRef(false)

  const user = session?.user ?? null

  useEffect(() => {
    let mounted = true

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession()

      if (error) {
        console.error(error)
      }

      if (mounted) {
        setSession(data?.session ?? null)
        setLoading(false)
      }
    }

    loadSession()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession)
        setLoading(false)
      }
    )

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Finaliza a transferência do visitante para a conta.
  async function finishGuestTransfer(userId) {
    if (sendingScore.current) {
      throw new Error(
        'Aguarde a sincronização da sua pontuação.'
      )
    }

    sendingScore.current = true
    setScoreError('')

    try {
      const result = await transferGuestGameProgress(userId)

      const highestScore = Math.max(
        Number(result.hearts) || 0,
        Number(pendingScore) || 0
      )

      if (highestScore > 0) {
        await submitScore(highestScore)
      }

      // Só remove os dados locais depois de salvar tudo.
      clearGuestGameProgress()
      setPendingScore(null)

      return result
    } catch (error) {
      console.error('Erro na transferência:', error)

      setScoreError(
        'Não foi possível sincronizar seu progresso. Seus dados de visitante continuam salvos neste navegador. Tente entrar novamente.'
      )

      throw new Error(
        'Não foi possível transferir seu progresso. Seus dados continuam guardados. Tente novamente.'
      )
    } finally {
      sendingScore.current = false
    }
  }

  async function login(email, password) {
    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password
      })

    if (error) throw error

    await finishGuestTransfer(data.user.id)

    return data
  }

  async function register(email, password, displayName) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName
        }
      }
    })

    if (error) throw error

    // Se o Supabase já fornecer uma sessão,
    // a transferência acontece imediatamente.
    if (data.session && data.user) {
      await finishGuestTransfer(data.user.id)
    }

    // Se exigir confirmação de e-mail,
    // o progresso permanece salvo no navegador.
    return data
  }

  async function updateProfile(displayName) {
    if (!user) {
      throw new Error('Usuário não autenticado.')
    }

    const name = displayName.trim()

    if (!name) {
      throw new Error('O nome não pode ficar vazio.')
    }

    await updateRankingProfile(user.id, name)

    const { data, error } = await supabase.auth.updateUser({
      data: {
        display_name: name
      }
    })

    if (error) throw error

    if (data.user) {
      setSession(current =>
        current
          ? { ...current, user: data.user }
          : current
      )
    }

    return data
  }

  async function logout() {
    const { error } = await supabase.auth.signOut()

    if (error) throw error
  }

  function savePendingScore(score) {
    setPendingScore(score)
  }

  const value = {
    session,
    user,
    loading,
    pendingScore,
    scoreError,
    login,
    register,
    updateProfile,
    logout,
    savePendingScore
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth precisa estar dentro de AuthProvider'
    )
  }

  return context
}
