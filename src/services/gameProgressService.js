
import { supabase } from '../lib/supabase'

const GUEST_PROGRESS_KEY = 'gardenia-guest-progress'

// Carrega o progresso salvo no navegador do visitante.
export function loadGuestGameProgress() {
  try {
    const saved = localStorage.getItem(GUEST_PROGRESS_KEY)
    return saved ? JSON.parse(saved) : null
  } catch (error) {
    console.error('Erro ao carregar progresso visitante:', error)
    return null
  }
}

// Salva o progresso do visitante no navegador.
export function saveGuestGameProgress(progress) {
  try {
    localStorage.setItem(
      GUEST_PROGRESS_KEY,
      JSON.stringify(progress)
    )
  } catch (error) {
    console.error('Erro ao salvar progresso visitante:', error)
  }
}

// Remove o progresso visitante somente depois da transferência.
export function clearGuestGameProgress() {
  localStorage.removeItem(GUEST_PROGRESS_KEY)
}

export async function loadGameProgress(userId) {
  const { data, error } = await supabase
    .from('game_progress')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error

  return data
}

export async function saveGameProgress(userId, progress) {
  const { error } = await supabase
    .from('game_progress')
    .upsert(
      {
        user_id: userId,
        hearts: progress.hearts,
        coins: progress.coins,
        dead_plants: progress.deadPlants ?? 0,
        inventory: progress.inventory,
        plots: progress.plots,
        dream_plots: progress.dreamPlots,
        dream_garden_unlocked:
          progress.dreamGardenUnlocked ?? false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )

  if (error) throw error
}

// Transfere o progresso mais vantajoso para a conta.
export async function transferGuestGameProgress(userId) {
  const guestProgress = loadGuestGameProgress()

  if (!guestProgress) {
    const accountProgress = await loadGameProgress(userId)

    return {
      progress: accountProgress,
      hearts: Number(accountProgress?.hearts) || 0,
      transferred: false,
    }
  }

  const accountProgress = await loadGameProgress(userId)

  const guestHearts = Number(guestProgress.hearts) || 0
  const accountHearts = Number(accountProgress?.hearts) || 0

  // Se o visitante tiver mais corações, seu progresso prevalece.
  // Em caso de empate, preservamos o progresso da conta.
  const useGuestProgress =
    !accountProgress || guestHearts > accountHearts

  if (useGuestProgress) {
    await saveGameProgress(userId, guestProgress)

    return {
      progress: guestProgress,
      hearts: guestHearts,
      transferred: true,
    }
  }

  return {
    progress: accountProgress,
    hearts: accountHearts,
    transferred: false,
  }
}
