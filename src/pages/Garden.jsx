import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  loadGameProgress,
  saveGameProgress,
  loadGuestGameProgress,
  saveGuestGameProgress,
} from '../services/gameProgressService'
import { submitScore } from '../services/rankingService'

import iconInicialImg from '../assets/icon-inicial.png'
import iconDreamGardenImg from '../assets/icon-dream-garden.png'
import plantarImg from '../assets/plantar.png'
import regarImg from '../assets/regar.png'
import removerImg from '../assets/remover.png'
import colherImg from '../assets/colher.png'
import seedsImg from '../assets/seeds.png'
import astromeliaImg from '../assets/alstromelia.png'
import gerberaImg from '../assets/gerbera.png'
import girassolImg from '../assets/girassol.png'
import lirioImg from '../assets/lirio.png'
import margaridaImg from '../assets/margarida.png'
import orquideaImg from '../assets/orquidea.png'
import rosaImg from '../assets/rosa.png'
import hortensiaImg from '../assets/hortensia.png'
import lavandaImg from '../assets/lavanda.png'
import musicaAmbiente from '../assets/musica.mp3'

import canteiroVazioImg from '../assets/canteiro/vazio.png'
import canteiroSementeImg from '../assets/canteiro/semente.png'
import canteiroCrescendoImg from '../assets/canteiro/crescendo.png'
import canteiroRegadoImg from '../assets/canteiro/regado.png'

// Canteiros (vasos) exclusivos do Dream Garden
import dreamVazioImg from '../assets/dream-garden/vazio.png'
import dreamSementeImg from '../assets/dream-garden/semente.png'
import dreamCrescendoImg from '../assets/dream-garden/crescendo.png'
import dreamRegadoImg from '../assets/dream-garden/regado.png'

// Os sprites finais das flores são detectados automaticamente quando
// os respectivos PNGs forem adicionados às pastas assets/canteiro
// (jardim inicial) e assets/dream-garden (Dream Garden).
function mapSpritesByName(assets) {
  return Object.fromEntries(
    Object.entries(assets).map(([filePath, imageUrl]) => [
      filePath.split('/').pop().replace(/\.png$/i, '').toLowerCase(),
      imageUrl,
    ])
  )
}

const canteiroFlowerByName = mapSpritesByName(
  import.meta.glob('../assets/canteiro/*.png', {
    eager: true,
    query: '?url',
    import: 'default',
  })
)

const dreamFlowerByName = mapSpritesByName(
  import.meta.glob('../assets/dream-garden/*.png', {
    eager: true,
    query: '?url',
    import: 'default',
  })
)

const CANTEIRO_FLOWERS = {
  girassol: 'canteirogirassol',
  gerbera: 'canteirogerbera',
  lirio: 'canteirolirio',
  margarida: 'canteiromargarida',
  orquidea: 'canteiroorquidea',
  rosa: 'canteirorosa',
  alstromelia: 'canteiroalstro',
  hortensia: 'canteirohortensia',
  lavanda: 'canteirolavanda',
}

// Conjuntos de sprites de cada jardim
const GARDEN_SPRITES = {
  empty: canteiroVazioImg,
  seed: canteiroSementeImg,
  sprout: canteiroCrescendoImg,
  watered: canteiroRegadoImg,
  flowers: canteiroFlowerByName,
}

const DREAM_SPRITES = {
  empty: dreamVazioImg,
  seed: dreamSementeImg,
  sprout: dreamCrescendoImg,
  watered: dreamRegadoImg,
  flowers: dreamFlowerByName,
}

// Flores que soltam perfume (brilho suave) quando florescem no Dream Garden
const FLOWER_AURAS = ['hortensia', 'lavanda']

// Pequenas partículas que sobem pelo ar ao redor da flor
const AURA_SPARKLES = [
  { x: 30, delay: 0, dur: 3.8, size: 7 },
  { x: 46, delay: 1.1, dur: 4.4, size: 5 },
  { x: 62, delay: 0.5, dur: 3.6, size: 8 },
  { x: 72, delay: 2.2, dur: 4.8, size: 5 },
  { x: 38, delay: 2.9, dur: 4.1, size: 6 },
  { x: 54, delay: 1.8, dur: 5.0, size: 4 },
  { x: 24, delay: 3.4, dur: 4.6, size: 5 },
  { x: 68, delay: 0.9, dur: 4.2, size: 6 },
]

// Fios de perfume que sobem e ondulam suavemente
const AURA_WISPS = [
  { x: 36, delay: 0, dur: 6.5 },
  { x: 56, delay: 2.2, dur: 7.2 },
  { x: 46, delay: 4.3, dur: 6.8 },
]

function FlowerAura({ type }) {
  return (
    <span
      className={`flower-aura flower-aura--${type}`}
      aria-hidden="true"
    >
      <span className="aura-glow" />

      {AURA_WISPS.map((wisp, index) => (
        <span
          className="aura-wisp"
          key={`wisp-${index}`}
          style={{
            '--x': `${wisp.x}%`,
            '--delay': `${wisp.delay}s`,
            '--dur': `${wisp.dur}s`,
          }}
        />
      ))}

      {AURA_SPARKLES.map((sparkle, index) => (
        <span
          className="aura-sparkle"
          key={`sparkle-${index}`}
          style={{
            '--x': `${sparkle.x}%`,
            '--delay': `${sparkle.delay}s`,
            '--dur': `${sparkle.dur}s`,
            '--size': `${sparkle.size}px`,
          }}
        />
      ))}
    </span>
  )
}

const INITIAL_HEARTS = 300
const INITIAL_COINS = 500
const ACTION_TIME = 60 * 1000
const GROWTH_STAGE_TIME = 30 * 1000
const WATER_TO_FLOWER_TIME = 30 * 1000

const INITIAL_INVENTORY = {
  girassol: 2,
  rosa: 0,
  margarida: 0,
  orquidea: 0,
  lirio: 0,
  gerbera: 0,
  alstromelia: 0,
  hortensia: 0,
  lavanda: 0,
}

const SEEDS = {
  girassol: {
    name: 'Girassol',
    image: girassolImg,
    price: 100,
    hearts: 20,
    coins: 100,
  },

  margarida: {
    name: 'Margarida',
    image: margaridaImg,
    price: 120,
    hearts: 25,
    coins: 130,
  },

  rosa: {
    name: 'Rosa',
    image: rosaImg,
    price: 150,
    hearts: 30,
    coins: 160,
  },

  lirio: {
    name: 'Lírio',
    image: lirioImg,
    price: 180,
    hearts: 35,
    coins: 190,
  },

  gerbera: {
    name: 'Gérbera',
    image: gerberaImg,
    price: 200,
    hearts: 40,
    coins: 220,
  },

  alstromelia: {
    name: 'Astromélia',
    image: astromeliaImg,
    price: 230,
    hearts: 45,
    coins: 250,
  },

  orquidea: {
    name: 'Orquídea',
    image: orquideaImg,
    price: 300,
    hearts: 100,
    coins: 400,
  },

  // Novidades exclusivas do Dream Garden
  hortensia: {
    name: 'Hortênsia azul',
    image: hortensiaImg,
    price: 250,
    hearts: 50,
    coins: 280,
    dreamOnly: true,
  },

  lavanda: {
    name: 'Lavanda',
    image: lavandaImg,
    price: 270,
    hearts: 60,
    coins: 300,
    dreamOnly: true,
  },
}

const INITIAL_PLOTS = Array.from({ length: 5 }, (_, index) => ({
  id: index + 1,
  plant: null,
}))

// Dream Garden: 4 canteiros, 2 de cada lado da fonte.
// (Para mudar a quantidade, altere este número.)
const DREAM_PLOT_COUNT = 4

const INITIAL_DREAM_PLOTS = Array.from(
  { length: DREAM_PLOT_COUNT },
  (_, index) => ({
    id: index + 1,
    plant: null,
  })
)

function prepareDreamPlots(savedPlots) {
  return preparePlots(savedPlots || INITIAL_DREAM_PLOTS).slice(
    0,
    DREAM_PLOT_COUNT
  )
}

function preparePlots(savedPlots) {
  return (savedPlots || INITIAL_PLOTS).map((plot) => {
    if (!plot.plant) return { ...plot, plant: null }

    const legacyStartedAt = plot.plant.actionStartedAt || Date.now()

    return {
      ...plot,
      plant: {
        ...plot.plant,
        actionStartedAt: legacyStartedAt,
        plantedAt: plot.plant.plantedAt || legacyStartedAt,
        wateredAt:
          plot.plant.wateredAt ??
          (plot.plant.stage === 'watered' ? legacyStartedAt : null),
      },
    }
  })
}

export default function Garden() {
  const { user, loading: authLoading, savePendingScore } = useAuth()
  const navigate = useNavigate()

  const [hearts, setHearts] = useState(INITIAL_HEARTS)
  const [coins, setCoins] = useState(INITIAL_COINS)
  const [deadPlants, setDeadPlants] = useState(0)
  const [inventory, setInventory] = useState(INITIAL_INVENTORY)

  const [plots, setPlots] = useState(INITIAL_PLOTS)
  const [dreamPlots, setDreamPlots] = useState(INITIAL_DREAM_PLOTS)

  const [dreamGardenUnlocked, setDreamGardenUnlocked] =
    useState(false)

  const [currentGarden, setCurrentGarden] = useState('garden')

  const activePlots =
    currentGarden === 'dream' ? dreamPlots : plots

  const activeLimit = dreamGardenUnlocked ? 2500 : 1000

  const [selectedSeed, setSelectedSeed] = useState('girassol')
  const [selectedTool, setSelectedTool] = useState('plant')

  const [shopOpen, setShopOpen] = useState(false)
  const [gardenOpen, setGardenOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [nightMode, setNightMode] = useState(() => localStorage.getItem('gardenia-night-mode') === 'true')
  const [guestHarvestPromptShown, setGuestHarvestPromptShown] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [instructionsOpen, setInstructionsOpen] = useState(false)
  const [pauseStartedAt, setPauseStartedAt] = useState(null)

  const [selectedPlot, setSelectedPlot] = useState(null)
  const [message, setMessage] = useState('Escolha uma semente e plante!')
  const [modal, setModal] = useState(null)

  const [progressLoading, setProgressLoading] = useState(true)
  const [loadedUserId, setLoadedUserId] = useState(null)
  const [resetting, setResetting] = useState(false)

  // Atualização visual independente para as barras de tempo
  const [timerNow, setTimerNow] = useState(Date.now())

  // Música ambiente
  const musicRef = useRef(null)
  const [musicOn, setMusicOn] = useState(
    () => localStorage.getItem('gardenia-music') !== 'false'
  )
  const [musicVolume, setMusicVolume] = useState(() => {
    const saved = parseFloat(localStorage.getItem('gardenia-music-volume'))
    return Number.isFinite(saved) ? Math.min(1, Math.max(0, saved)) : 0.3
  })

  // Cria o áudio uma única vez e para ao sair do jardim
  useEffect(() => {
    const audio = new Audio(musicaAmbiente)
    audio.loop = true
    musicRef.current = audio

    return () => {
      audio.pause()
      musicRef.current = null
    }
  }, [])

  // Aplica o volume escolhido
  useEffect(() => {
    if (musicRef.current) musicRef.current.volume = musicVolume
    localStorage.setItem('gardenia-music-volume', String(musicVolume))
  }, [musicVolume])

  // Liga ou desliga a música (o navegador só libera o som após um clique)
  useEffect(() => {
    const audio = musicRef.current
    if (!audio) return

    if (!musicOn) {
      audio.pause()
      return
    }

    const start = () => audio.play().catch(() => {})

    start()
    window.addEventListener('pointerdown', start, { once: true })

    return () => window.removeEventListener('pointerdown', start)
  }, [musicOn])

  useEffect(() => {
    if (isPaused) return

    const interval = setInterval(() => {
      setTimerNow(Date.now())
    }, 250)

    return () => clearInterval(interval)
  }, [isPaused])

  // Evolução automática dos sprites: semente -> crescendo após 30s;
  // regado -> flor após mais 30s. Os tempos param quando o jogo é pausado.
  useEffect(() => {
    if (isPaused) return

    const advanceGrowth = (previous) => {
      let changed = false

      const next = previous.map((plot) => {
        const plant = plot.plant
        if (!plant) return plot

        if (
          plant.wateredAt &&
          plant.stage !== 'grown' &&
          timerNow - plant.wateredAt >= WATER_TO_FLOWER_TIME
        ) {
          changed = true
          return { ...plot, plant: { ...plant, stage: 'grown' } }
        }

        if (
          !plant.wateredAt &&
          plant.stage === 'seed' &&
          timerNow - (plant.plantedAt || plant.actionStartedAt) >= GROWTH_STAGE_TIME
        ) {
          changed = true
          return { ...plot, plant: { ...plant, stage: 'sprout' } }
        }

        return plot
      })

      return changed ? next : previous
    }

    setPlots(advanceGrowth)
    setDreamPlots(advanceGrowth)
  }, [timerNow, isPaused])

  // Atualizar os canteiros do jardim que está aberto
  function updateActivePlots(updater) {
    if (currentGarden === 'dream') {
      setDreamPlots(updater)
    } else {
      setPlots(updater)
    }
  }

  // Carregar o progresso do jogador
  useEffect(() => {
    let cancelled = false

    async function loadProgress() {
      if (!user?.id) {
        setLoadedUserId(null)

        // Recupera o progresso do visitante.
        const guestData = loadGuestGameProgress()

        if (guestData) {
          setHearts(guestData.hearts ?? INITIAL_HEARTS)
          setCoins(guestData.coins ?? INITIAL_COINS)
          setDeadPlants(guestData.deadPlants ?? 0)

          setInventory({
            ...INITIAL_INVENTORY,
            ...(guestData.inventory || {}),
          })

          setPlots(preparePlots(guestData.plots))
          setDreamPlots(
            prepareDreamPlots(guestData.dreamPlots)
          )

          setDreamGardenUnlocked(
            guestData.dreamGardenUnlocked ?? false
          )
        } else {
          // Visitante sem progresso salvo: começa do início.
          setHearts(INITIAL_HEARTS)
          setCoins(INITIAL_COINS)
          setDeadPlants(0)
          setInventory(INITIAL_INVENTORY)
          setPlots(INITIAL_PLOTS)
          setDreamPlots(INITIAL_DREAM_PLOTS)
          setDreamGardenUnlocked(false)
        }

        setCurrentGarden('garden')
        setProgressLoading(false)
        return
      }

      setProgressLoading(true)
      setLoadedUserId(null)

      try {
        const data = await loadGameProgress(user.id)

        if (cancelled) return

        if (data) {
          setHearts(data.hearts)
          setCoins(data.coins)
          setDeadPlants(data.dead_plants ?? 0)
          setInventory({
            ...INITIAL_INVENTORY,
            ...(data.inventory || {}),
          })
          setPlots(preparePlots(data.plots))
          setDreamPlots(prepareDreamPlots(data.dream_plots))

          setDreamGardenUnlocked(
            data.dream_garden_unlocked ?? false
          )
        } else {
          const initialProgress = {
            hearts: INITIAL_HEARTS,
            coins: INITIAL_COINS,
            deadPlants: 0,
            inventory: INITIAL_INVENTORY,
            plots: INITIAL_PLOTS,
            dreamPlots: INITIAL_DREAM_PLOTS,
            dreamGardenUnlocked: false,
          }

          await saveGameProgress(user.id, initialProgress)

          if (cancelled) return

          setHearts(INITIAL_HEARTS)
          setCoins(INITIAL_COINS)
          setDeadPlants(0)
          setInventory(INITIAL_INVENTORY)
          setPlots(INITIAL_PLOTS)
          setDreamPlots(INITIAL_DREAM_PLOTS)
          setDreamGardenUnlocked(false)
        }

        setCurrentGarden('garden')
        setLoadedUserId(user.id)
      } catch (error) {
        console.error('Erro ao carregar progresso:', error)

        if (!cancelled) {
          setMessage('Não foi possível carregar seu progresso.')
        }
      } finally {
        if (!cancelled) {
          setProgressLoading(false)
        }
      }
    }

    if (!authLoading) {
      loadProgress()
    }

    return () => {
      cancelled = true
    }
  }, [user?.id, authLoading])

  // Salvar automaticamente no Supabase
  useEffect(() => {
    if (!user?.id || loadedUserId !== user.id) return

    async function saveProgress() {
      try {
        await saveGameProgress(user.id, {
          hearts,
          coins,
          deadPlants,
          inventory,
          plots,
          dreamPlots,
          dreamGardenUnlocked,
        })
      } catch (error) {
        console.error('Erro ao salvar progresso:', error)
      }
    }

    saveProgress()
  }, [
    hearts,
    coins,
    deadPlants,
    inventory,
    plots,
    dreamPlots,
    dreamGardenUnlocked,
    user?.id,
    loadedUserId,
  ])

  // Salvar automaticamente o progresso do visitante.
  useEffect(() => {
    if (authLoading || user?.id || progressLoading) return

    saveGuestGameProgress({
      hearts,
      coins,
      deadPlants,
      inventory,
      plots,
      dreamPlots,
      dreamGardenUnlocked,
    })
  }, [
    hearts,
    coins,
    deadPlants,
    inventory,
    plots,
    dreamPlots,
    dreamGardenUnlocked,
    authLoading,
    user?.id,
    progressLoading,
  ])

  // Verificar se alguma planta ultrapassou os 60 segundos
  useEffect(() => {
    if (isPaused) return

    const now = timerNow

    const expiredPlots = plots.filter(
      (plot) =>
        plot.plant &&
        now - (plot.plant.actionStartedAt || now) >= ACTION_TIME
    )

    const expiredDreamPlots = dreamPlots.filter(
      (plot) =>
        plot.plant &&
        now - (plot.plant.actionStartedAt || now) >= ACTION_TIME
    )

    const totalDeaths =
      expiredPlots.length + expiredDreamPlots.length

    if (totalDeaths === 0) return

    const expiredIds = new Set(
      expiredPlots.map((plot) => plot.id)
    )

    const expiredDreamIds = new Set(
      expiredDreamPlots.map((plot) => plot.id)
    )

    setPlots((previous) =>
      previous.map((plot) =>
        expiredIds.has(plot.id) &&
          plot.plant &&
          now - (plot.plant.actionStartedAt || now) >= ACTION_TIME
          ? { ...plot, plant: null }
          : plot
      )
    )

    setDreamPlots((previous) =>
      previous.map((plot) =>
        expiredDreamIds.has(plot.id) &&
          plot.plant &&
          now - (plot.plant.actionStartedAt || now) >= ACTION_TIME
          ? { ...plot, plant: null }
          : plot
      )
    )

    setHearts((previous) =>
      Math.max(0, previous - totalDeaths * 10)
    )

    setCoins((previous) =>
      Math.max(0, previous - totalDeaths * 20)
    )

    setDeadPlants((previous) => previous + totalDeaths)

    setMessage(
      totalDeaths === 1
        ? 'Uma planta morreu por falta de cuidados! -10 ❤️ e -20 moedas.'
        : `${totalDeaths} plantas morreram por falta de cuidados! -${totalDeaths * 10} ❤️ e -${totalDeaths * 20} moedas.`
    )
  }, [timerNow, plots, dreamPlots, isPaused])

  // Desbloquear o Dream Garden ao atingir 1000 corações
  useEffect(() => {
    if (
      (user?.id && loadedUserId !== user.id) ||
      hearts < 1000 ||
      dreamGardenUnlocked
    ) {
      return
    }

    setDreamGardenUnlocked(true)
    setHearts(0)

    setModal({
      type: 'success',
      title: 'Dream Garden desbloqueado!',
      message:
        'Parabéns! Você alcançou 1.000 corações! O Dream Garden foi desbloqueado. Seus corações foram zerados e agora você pode conquistar até 2.500! 🌸',
    })
  }, [
    hearts,
    dreamGardenUnlocked,
    user?.id,
    loadedUserId,
  ])

  function pauseGame() {
    setInstructionsOpen(false)
    setPauseStartedAt(Date.now())
    setIsPaused(true)
  }

  function openInstructions() {
    setPauseStartedAt(Date.now())
    setIsPaused(true)
    setInstructionsOpen(true)
  }

  function resumeGame() {
    if (pauseStartedAt) {
      const pausedDuration = Date.now() - pauseStartedAt

      const shiftPlantTimers = (previous) =>
        previous.map((plot) => ({
          ...plot,
          plant: plot.plant
            ? {
              ...plot.plant,
              actionStartedAt: (plot.plant.actionStartedAt || pauseStartedAt) + pausedDuration,
              plantedAt: (plot.plant.plantedAt || plot.plant.actionStartedAt || pauseStartedAt) + pausedDuration,
              wateredAt: plot.plant.wateredAt
                ? plot.plant.wateredAt + pausedDuration
                : null,
            }
            : null,
        }))

      setPlots(shiftPlantTimers)
      setDreamPlots(shiftPlantTimers)
    }

    setTimerNow(Date.now())
    setPauseStartedAt(null)
    setIsPaused(false)
  }

  function openSettingsFromPause() {
    resumeGame()
    setSettingsOpen(true)
    setGardenOpen(false)
  }


  async function addHearts(points) {
    const nextScore = Math.min(activeLimit, hearts + points)

    setHearts(nextScore)

    try {
      if (user?.id) {
        // Jogador autenticado: envia diretamente ao Supabase.
        await submitScore(nextScore)
      } else {
        // Visitante: mantém a pontuação pendente.
        savePendingScore(nextScore)
      }
    } catch (error) {
      console.error('Erro ao enviar pontuação ao ranking:', error)
      setMessage('Pontuação salva no jardim, mas houve um erro ao atualizar o ranking.')
    }
  }


  // Alternar entre os jardins
  function selectGarden(garden) {
    if (garden === 'dream' && !dreamGardenUnlocked) {
      setMessage('O Dream Garden ainda está bloqueado! 🔒')
      return
    }

    setCurrentGarden(garden)
    setSelectedPlot(null)
    setGardenOpen(false)
    setShopOpen(false)
    setSelectedTool('plant')

    // Sementes do Dream Garden não podem ser usadas no jardim inicial
    if (garden !== 'dream' && SEEDS[selectedSeed]?.dreamOnly) {
      setSelectedSeed('girassol')
    }

    setMessage(
      garden === 'dream'
        ? 'Bem-vindo ao Dream Garden! 🌸'
        : 'Bem-vindo de volta ao Jardim inicial! 🌻'
    )
  }

  // Comprar sementes
  function buySeed(type) {
    const seed = SEEDS[type]

    if (seed.dreamOnly && currentGarden !== 'dream') {
      setMessage(`${seed.name} só existe no Dream Garden! 🌸`)
      return
    }

    if (coins < seed.price) {
      setMessage('Você não tem moedas suficientes! 💰')
      return
    }

    setCoins(previous => previous - seed.price)

    setInventory(previous => ({
      ...previous,
      [type]: (previous[type] || 0) + 1,
    }))

    setSelectedSeed(type)
    setSelectedTool('plant')

    setMessage(`${seed.name} comprada com sucesso! 🌱`)
  }

  // Plantar, regar, colher ou remover
  function handlePlotClick(plotId) {
    const plot = activePlots.find((item) => item.id === plotId)

    if (!plot) return

    // PLANTAR
    if (selectedTool === 'plant') {
      if (plot.plant) {
        setMessage('Este canteiro já possui uma planta!')
        return
      }

      if (SEEDS[selectedSeed]?.dreamOnly && currentGarden !== 'dream') {
        setMessage(`${SEEDS[selectedSeed].name} só pode ser plantada no Dream Garden! 🌸`)
        return
      }

      if (inventory[selectedSeed] <= 0) {
        setMessage('Você não possui essa semente!')
        return
      }

      updateActivePlots((previous) =>
        previous.map((item) =>
          item.id === plotId
            ? {
              ...item,
              plant: {
                type: selectedSeed,
                stage: 'seed',
                watered: false,
                plantedAt: Date.now(),
                wateredAt: null,
                actionStartedAt: Date.now(),
              },
            }
            : item
        )
      )

      setInventory((previous) => ({
        ...previous,
        [selectedSeed]: previous[selectedSeed] - 1,
      }))

      addHearts(10)
      setMessage('Semente plantada! +10 ❤️')
      return
    }

    // REGAR
    if (selectedTool === 'water') {
      if (!plot.plant) {
        setMessage('Plante uma semente antes de regar!')
        return
      }

      if (plot.plant.stage === 'grown') {
        setMessage('Sua flor já está pronta para colher! 🌸')
        return
      }

      if (plot.plant.wateredAt) {
        setMessage('Esta planta já foi regada. Aguarde 30 segundos para florescer!')
        return
      }

      const plantedAt =
        plot.plant.plantedAt || plot.plant.actionStartedAt || Date.now()
      const elapsedSincePlanting = Date.now() - plantedAt

      if (elapsedSincePlanting < GROWTH_STAGE_TIME) {
        const secondsLeft = Math.ceil(
          (GROWTH_STAGE_TIME - elapsedSincePlanting) / 1000
        )
        setMessage(`A muda ainda está crescendo! Aguarde ${secondsLeft}s para regar.`)
        return
      }

      updateActivePlots((previous) =>
        previous.map((item) =>
          item.id === plotId
            ? {
              ...item,
              plant: {
                ...item.plant,
                stage: 'watered',
                watered: true,
                wateredAt: Date.now(),
                actionStartedAt: Date.now(),
              },
            }
            : item
        )
      )

      addHearts(5)
      setCoins((previous) => previous + 25)
      setMessage('Planta regada! Aguarde 30 segundos para florescer. +5 ❤️ e +25 moedas 💰')
      return
    }

    // COLHER
    if (selectedTool === 'harvest') {
      if (!plot.plant) {
        setMessage('Não há planta para colher!')
        return
      }

      if (plot.plant.stage !== 'grown') {
        setMessage('Espere a planta crescer para colher!')
        return
      }

      const flower = SEEDS[plot.plant.type] || SEEDS.girassol

      updateActivePlots(previous =>
        previous.map(item =>
          item.id === plotId
            ? { ...item, plant: null }
            : item
        )
      )

      addHearts(flower.hearts)

      setCoins(previous => previous + flower.coins)

      setMessage(
        `${flower.name} colhida! +${flower.hearts} ❤️ e +${flower.coins} moedas 💰`
      )

      if (!user?.id && !guestHarvestPromptShown) {
        setGuestHarvestPromptShown(true)

        setModal({
          type: 'guest-auth',
          title: 'Sua primeira colheita! 🌸',
          message: 'Entre ou crie uma conta para registrar sua pontuação no ranking compartilhado. Seu resultado ficará guardado enquanto você faz isso. Você também pode continuar jogando como visitante.',
        })
      }

      return
    }

    // REMOVER
    if (selectedTool === 'remove') {
      if (!plot.plant) {
        setMessage('Este canteiro já está vazio!')
        return
      }

      updateActivePlots((previous) =>
        previous.map((item) =>
          item.id === plotId
            ? { ...item, plant: null }
            : item
        )
      )

      setMessage('Planta removida.')
    }
  }

  // Retorna o sprite PNG da fase atual do canteiro.
  function getPlotSprite(plant) {
    // O Dream Garden usa seus próprios canteiros (assets/dream-garden)
    const sprites = currentGarden === 'dream' ? DREAM_SPRITES : GARDEN_SPRITES

    if (!plant) return sprites.empty

    // Quando a flor crescer, mostra o canteiro correspondente
    if (plant.stage === 'grown') {
      const canteiroName = CANTEIRO_FLOWERS[plant.type]

      return sprites.flowers[canteiroName] || sprites.watered
    }

    // Planta regada
    if (plant.wateredAt || plant.stage === 'watered') {
      return sprites.watered
    }

    // Planta crescendo
    const plantedAt = plant.plantedAt || plant.actionStartedAt || timerNow

    if (
      plant.stage === 'sprout' ||
      timerNow - plantedAt >= GROWTH_STAGE_TIME
    ) {
      return sprites.sprout
    }

    // Semente plantada
    return sprites.seed
  }

  // Flores novidade do Dream Garden soltam perfume quando florescem
  function hasFlowerAura(plant) {
    return (
      currentGarden === 'dream' &&
      plant?.stage === 'grown' &&
      FLOWER_AURAS.includes(plant.type)
    )
  }

  function getPlotSpriteAlt(plant) {
    if (!plant) return 'Canteiro vazio'
    if (plant.stage === 'grown') return `Canteiro com ${plant.type} pronta`
    if (plant.wateredAt || plant.stage === 'watered') return 'Canteiro regado'

    const plantedAt = plant.plantedAt || plant.actionStartedAt || timerNow
    if (plant.stage === 'sprout' || timerNow - plantedAt >= GROWTH_STAGE_TIME) {
      return 'Canteiro com muda crescendo'
    }

    return 'Canteiro com semente plantada'
  }

  // Abrir a confirmação de reinício
  function handleResetProgress() {
    setModal({
      type: 'confirm',
      title: 'Recomeçar seu jardim?',
      message:
        'Todo o progresso atual será reiniciado. Seu perfil e sua pontuação no ranking serão preservados.',
    })
  }

  // Confirmar reinício
  async function confirmResetProgress() {
    if (!user?.id) return

    setResetting(true)

    const initialProgress = {
      hearts: INITIAL_HEARTS,
      coins: INITIAL_COINS,
      deadPlants: 0,
      inventory: INITIAL_INVENTORY,
      plots: INITIAL_PLOTS,
      dreamPlots: INITIAL_DREAM_PLOTS,
      dreamGardenUnlocked: false,
    }

    try {
      await saveGameProgress(user.id, initialProgress)

      setHearts(INITIAL_HEARTS)
      setCoins(INITIAL_COINS)
      setDeadPlants(0)
      setInventory(INITIAL_INVENTORY)
      setPlots(INITIAL_PLOTS)
      setDreamPlots(INITIAL_DREAM_PLOTS)
      setDreamGardenUnlocked(false)

      setCurrentGarden('garden')
      setSelectedSeed('girassol')
      setSelectedTool('plant')
      setSelectedPlot(null)

      setShopOpen(false)
      setGardenOpen(false)

      setMessage('Seu jardim está pronto para recomeçar!')

      setModal({
        type: 'success',
        title: 'Jardim reiniciado!',
        message:
          'Seu progresso foi reiniciado com sucesso. Seu perfil e ranking continuam salvos! 🌱',
      })
    } catch (error) {
      console.error('Erro ao reiniciar progresso:', error)

      setModal({
        type: 'error',
        title: 'Não foi possível reiniciar',
        message:
          'Ocorreu um erro ao salvar seu novo progresso. Tente novamente.',
      })
    } finally {
      setResetting(false)
    }
  }

  // Calcular o tempo restante de cada planta
  function getTimerInfo(plant) {
    if (!plant) return null

    const startedAt = plant.actionStartedAt || timerNow

    const remaining = Math.max(
      0,
      ACTION_TIME - (timerNow - startedAt)
    )

    const percentage = (remaining / ACTION_TIME) * 100

    let color = '#55a85b'

    if (percentage <= 25) {
      color = '#d94c43'
    } else if (percentage <= 50) {
      color = '#e4b942'
    }

    return {
      percentage,
      color,
    }
  }

  if (authLoading || progressLoading) {
    return (
      <main className="garden-loading">
        <h2>Preparando seu jardim... 🌱</h2>
      </main>
    )
  }

  return (
    <main
      className={`garden-screen ${currentGarden === 'dream' ? 'dream-garden-screen' : ''
        } ${nightMode ? 'night-mode' : ''} ${isPaused ? 'is-paused' : ''}`}
    >
      <header className="garden-header">
        <div className="top-hud-bar">

          {/* Contadores: os ícones são desenhados pelo CSS (.hud-icon) */}
          <div className="resources">
            <span className="resource-pill" title="Corações">
              <i className="hud-icon hud-icon--heart" aria-hidden="true" />
              {hearts}/{activeLimit}
            </span>

            <span className="resource-pill" title="Moedas">
              <i className="hud-icon hud-icon--coin" aria-hidden="true" />
              {coins}
            </span>

            <span className="resource-pill dead-plants-counter" title="Plantas mortas">
              <i className="hud-icon hud-icon--leaf" aria-hidden="true" />
              {deadPlants}
            </span>
          </div>

          <button
            className="pause-button"
            onClick={pauseGame}
            disabled={resetting || isPaused}
            aria-label="Pausar jogo"
            title="Pausar"
          >
            <span className="pause-icon" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="help-button"
            onClick={openInstructions}
            disabled={resetting || isPaused}
            aria-label="Como jogar"
            title="Como jogar?"
          >
            Como jogar?
          </button>

          <button
            type="button"
            className={`day-night-toggle ${nightMode ? 'is-night' : ''}`}
            onClick={() => setNightMode((current) => {
              const nextMode = !current
              localStorage.setItem('gardenia-night-mode', String(nextMode))
              return nextMode
            })}
            aria-label={nightMode ? 'Ativar modo diurno' : 'Ativar modo noturno'}
            aria-pressed={nightMode}
            title={nightMode ? 'Modo noturno' : 'Modo diurno'}
          >
            <span className="toggle-sun" aria-hidden="true" />
            <span className="toggle-track"><span className="toggle-thumb" /></span>
            <span className="toggle-moon" aria-hidden="true" />
          </button>

          <div className="settings-wrapper">
            <button
              className={`settings-button ${settingsOpen ? 'active' : ''}`}
              onClick={() => {
                setSettingsOpen(open => !open)
                setGardenOpen(false)
              }}
              aria-label="Configurações"
              title="Configurações"
            />

            {settingsOpen && (
              <div className="settings-menu">
                <button
                  type="button"
                  onClick={() => {
                    const next = !musicOn
                    localStorage.setItem('gardenia-music', String(next))
                    setMusicOn(next)
                  }}
                >
                  <span aria-hidden="true">{musicOn ? '🔊' : '🔇'}</span>
                  {musicOn ? 'Desativar música' : 'Ativar música'}
                </button>

                <label className={`music-volume ${musicOn ? '' : 'disabled'}`}>
                  <span>Volume</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={Math.round(musicVolume * 100)}
                    onChange={(event) =>
                      setMusicVolume(Number(event.target.value) / 100)
                    }
                    disabled={!musicOn}
                    aria-label="Volume da música"
                  />
                  <span className="music-volume-value">
                    {Math.round(musicVolume * 100)}%
                  </span>
                </label>

                {user?.id && (
                  <Link to="/perfil" onClick={() => setSettingsOpen(false)}>
                    <i className="hud-icon hud-icon--user" aria-hidden="true" />
                    Meu perfil
                  </Link>
                )}

                <Link to="/ranking" onClick={() => setSettingsOpen(false)}>
                  <i className="hud-icon hud-icon--trophy" aria-hidden="true" />
                  Ranking
                </Link>

                {user?.id ? (
                  <>
                    <button
                      onClick={() => {
                        setSettingsOpen(false)
                        handleResetProgress()
                      }}
                      disabled={resetting}
                    >
                      <i className="hud-icon hud-icon--restart" aria-hidden="true" />
                      Reiniciar progresso
                    </button>
                    <Link to="/" onClick={() => setSettingsOpen(false)}>
                      <i className="hud-icon hud-icon--logout" aria-hidden="true" />
                      Sair do jogo
                    </Link>
                  </>
                ) : (
                    <>
                      <Link to="/login" onClick={() => setSettingsOpen(false)}>
                        <i className="hud-icon hud-icon--login" aria-hidden="true" />
                        Entrar / criar conta
                      </Link>

                      <Link to="/" onClick={() => setSettingsOpen(false)}>
                        <i className="hud-icon hud-icon--logout" aria-hidden="true" />
                        Sair do jogo
                      </Link>
                    </>

                )}
              </div>
            )}
          </div>

          <div className="garden-dropdown-wrapper">
            <button
              className="garden-menu-button"
              onClick={() => {
                setGardenOpen(open => !open)
                setSettingsOpen(false)
              }}
              aria-expanded={gardenOpen}
            >
              <i className="hud-icon hud-icon--sprout" aria-hidden="true" />
              Meus jardins
            </button>

            {gardenOpen && (
              <div className="garden-menu">
                <div
                  className={`garden-option ${currentGarden === 'garden' ? 'active' : ''
                    }`}
                  role="button"
                  tabIndex={0}
                  onClick={() => selectGarden('garden')}
                  onKeyDown={event => {
                    if (event.key === 'Enter') selectGarden('garden')
                  }}
                >
                  <img
                    src={iconInicialImg}
                    alt="Ícone do Jardim inicial"
                  />
                  <strong>Jardim inicial</strong>
                  <small>Desbloqueado</small>
                </div>

                <div
                  className={`garden-option ${currentGarden === 'dream' ? 'active' : ''
                    } ${!dreamGardenUnlocked ? 'locked' : ''}`}
                  role="button"
                  tabIndex={dreamGardenUnlocked ? 0 : -1}
                  onClick={() => selectGarden('dream')}
                  onKeyDown={event => {
                    if (event.key === 'Enter') selectGarden('dream')
                  }}
                  style={{
                    cursor: dreamGardenUnlocked ? 'pointer' : 'not-allowed'
                  }}
                >
                  <img
                    src={iconDreamGardenImg}
                    alt="Ícone do Dream Garden"
                  />
                  <strong>Dream Garden</strong>
                  <small>
                    {dreamGardenUnlocked ? 'Desbloqueado' : '🔒 1000 ❤️'}
                  </small>
                </div>
              </div>
            )}
          </div>

        </div>
      </header>
      <section className="garden-content">
        <div className="garden-message">
          {message}
        </div>

        <section className="plots-container">
          {activePlots.map((plot) => {
            const timer = getTimerInfo(plot.plant)

            return (
              <div className="plot-wrapper" key={plot.id}>
                <button
                  className={`plot ${selectedPlot === plot.id ? 'selected' : ''
                    }`}
                  onClick={() => {
                    setSelectedPlot(plot.id)
                    handlePlotClick(plot.id)
                  }}
                >
                  <img
                    className="plot-sprite"
                    src={getPlotSprite(plot.plant)}
                    alt={getPlotSpriteAlt(plot.plant)}
                    draggable="false"
                  />

                  {hasFlowerAura(plot.plant) && (
                    <FlowerAura type={plot.plant.type} />
                  )}
                </button>

                {timer && (
                  <div className="plant-timer">
                    <div className="plant-timer-track">
                      <div
                        className="plant-timer-fill"
                        style={{
                          width: `${timer.percentage}%`,
                          backgroundColor: timer.color,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </section>

        <section className="game-panel">
          <div className="tools-toolbar">
            <button
              type="button"
              className={`tool-image-button ${selectedTool === 'water' ? 'selected' : ''}`}
              onClick={() => setSelectedTool('water')}
              aria-label="Selecionar ferramenta regar"
            >
              <img src={regarImg} alt="" />
              <span>Regar</span>
            </button>

            <button
              type="button"
              className={`tool-image-button ${selectedTool === 'plant' ? 'selected' : ''}`}
              onClick={() => setSelectedTool('plant')}
              aria-label="Selecionar ferramenta plantar"
            >
              <img src={plantarImg} alt="" />
              <span>Plantar</span>
            </button>

            <button
              type="button"
              className={`tool-image-button ${selectedTool === 'remove' ? 'selected' : ''}`}
              onClick={() => setSelectedTool('remove')}
              aria-label="Selecionar ferramenta remover"
            >
              <img src={removerImg} alt="" />
              <span>Remover</span>
            </button>

            <button
              type="button"
              className={`tool-image-button ${selectedTool === 'harvest' ? 'selected' : ''}`}
              onClick={() => setSelectedTool('harvest')}
              aria-label="Selecionar ferramenta colher"
            >
              <img src={colherImg} alt="" />
              <span>Colher</span>
            </button>

            <button
              type="button"
              className={`tool-image-button seeds-button ${shopOpen ? 'selected' : ''}`}
              onClick={() => setShopOpen((open) => !open)}
              aria-label="Abrir loja de sementes"
            >
              <img src={seedsImg} alt="" />
              <span>Sementes</span>
            </button>
          </div>

          {shopOpen && (
            <div className="shop-content">
              <button
                type="button"
                className="shop-close"
                onClick={() => setShopOpen(false)}
                aria-label="Fechar loja"
                title="Fechar loja"
              >
                ×
              </button>
              <h2 className="shop-title">
              <img src={iconInicialImg} alt="" />
              Loja de flores
              </h2>

              <p className="shop-balance">
              <i className="hud-icon hud-icon--coin" aria-hidden="true" />
              Suas moedas: {coins}
              </p>
 
              <div className="flower-shop-grid">
                {Object.entries(SEEDS)
                  .filter(
                    ([, flower]) =>
                      !flower.dreamOnly || currentGarden === 'dream'
                  )
                  .map(([type, flower]) => (
                  <div
                    className={`flower-shop-item ${selectedSeed === type ? 'selected' : ''
                      }`}
                    key={type}
                  >
                    {flower.dreamOnly && (
                      <span className="flower-badge">✨ Dream Garden</span>
                    )}

                    <img src={flower.image} alt={flower.name} />

                    <strong>{flower.name}</strong>

                    <small>
                      Disponíveis: {inventory[type] || 0}
                    </small>

                    <div className="flower-rewards">
                    <span>
                     <i className="hud-icon hud-icon--heart" aria-hidden="true" />
                     +{flower.hearts}
                    </span>

                    <span>
                     <i className="hud-icon hud-icon--coin" aria-hidden="true" />
                     +{flower.coins}
                    </span>
                    </div>

                    <span className="flower-price">
                      <i className="hud-icon hud-icon--sprout" aria-hidden="true" />
                       {flower.price} moedas
                    </span>

                    <button
                      onClick={() => buySeed(type)}
                      disabled={coins < flower.price}
                    >
                      Comprar
                    </button>

                    <button
                      className="select-flower-button"
                      onClick={() => {
                        setSelectedSeed(type)
                        setSelectedTool('plant')
                        setShopOpen(false)
                        setMessage(`${flower.name} selecionada para plantar!`)
                      }}
                      disabled={(inventory[type] || 0) <= 0}
                    >
                      Selecionar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </section>

      {isPaused && (
        <div className="pause-overlay">
          {instructionsOpen ? (
            <div className="pause-content instructions-content" role="dialog" aria-modal="true" aria-labelledby="instructions-title">
              <button className="pause-close" onClick={resumeGame} aria-label="Fechar instruções">×</button>
              <h1 id="instructions-title">COMO JOGAR</h1>
              <p className="instructions-intro">Cuide das suas plantas, colha flores e conquiste corações para evoluir seu jardim!</p>

              <div className="instructions-list">
                <article className="instruction-item">
                  <span className="instruction-icon">
                    <img src={plantarImg} alt="Plantar" />
                  </span>
                  <div>
                    <h2>1. Plante suas sementes</h2>
                    <p>Escolha <strong>Plantar</strong>, selecione uma semente na loja e clique em um canteiro vazio. Cada plantio rende <strong>+10 corações</strong>.</p>
                  </div>
                </article>

                <article className="instruction-item">
                  <span className="instruction-icon"><img src={canteiroCrescendoImg} alt="Cresendo" /></span>
                  <div>
                    <h2>2. Aguarde a muda crescer</h2>
                    <p>Depois de plantar, espere <strong>30 segundos</strong> para a muda ficar pronta para ser regada.</p>
                  </div>
                </article>

                <article className="instruction-item">
                  <span className="instruction-icon">
                    <img src={regarImg} alt="Regador" />
                  </span>
                  <div>
                    <h2>3. Regue suas plantas</h2>
                    <p>Selecione <strong>Regar</strong> e clique na muda. Você ganha <strong>+5 corações e +25 moedas</strong>. Aguarde mais 30 segundos para a flor crescer.</p>
                  </div>
                </article>

                <article className="instruction-item">
                  <span className="instruction-icon">
                    <img src={colherImg} alt="Colher" />
                  </span>
                  <div>
                    <h2>4. Colha suas flores</h2>
                    <p>Quando a flor estiver pronta, selecione <strong>Colher</strong> e clique nela. Cada espécie oferece uma quantidade própria de corações e moedas.</p>
                  </div>
                </article>

                <article className="instruction-item">
                  <span className="instruction-icon">
                    <img src={seedsImg} alt="Sementes" />
                  </span>
                  <div>
                    <h2>5. Compre novas sementes</h2>
                    <p>Abra a loja <strong>Sementes</strong> para conferir os preços e as recompensas. Use suas moedas para comprar sementes.</p>
                  </div>
                </article>

                <article className="instruction-item">
                  <span className="instruction-icon">
                    <img src={removerImg} alt="Remover" />
                  </span>
                  <div>
                    <h2>6. Organize seus canteiros</h2>
                    <p>Use a ferramenta <strong>Remover</strong> para retirar uma planta de um canteiro e liberar espaço.</p>
                  </div>
                </article>

                <article className="instruction-item">
                  <span className="instruction-icon"> <img src={iconDreamGardenImg} alt="Dream Garden" /></span>
                  <div>
                    <h2>7. Desbloqueie o Dream Garden</h2>
                    <p>Acumule <strong>1.000 corações</strong> para desbloquear o Dream Garden e continuar sua jornada em um novo jardim.</p>
                  </div>
                </article>

                <article className="instruction-item">
                  <span className="instruction-icon"> <img src={iconInicialImg} alt="Jardim inicial" /></span>
                  <div>
                    <h2>8. Acesse Meus jardins</h2>
                    <p>Abra <strong>Meus jardins</strong> para alternar entre o Jardim inicial e o Dream Garden, quando ele estiver desbloqueado.</p>
                  </div>
                </article>

                <article className="instruction-item">
                  <span className="instruction-icon"> <i className="hud-icon hud-icon--user" /></span>
                  <div>
                    <h2>9. Acesse seu perfil</h2>
                    <p>Abra as configurações e selecione <strong>Meu perfil</strong> para visualizar suas informações.</p>
                  </div>
                </article>

                <article className="instruction-item">
                  <span className="instruction-icon"><i className="hud-icon hud-icon--trophy" /></span>
                  <div>
                    <h2>10. Consulte o ranking</h2>
                    <p>Nas configurações, selecione <strong>Ranking</strong> para conferir sua posição.</p>
                  </div>
                </article>

                <article className="instruction-item">
                  <span className="instruction-icon"><i className="hud-icon hud-icon--restart" /></span>
                  <div>
                    <h2>11. Reinicie seu jogo</h2>
                    <p>Nas configurações ou no menu de pausa, escolha <strong>Reiniciar progresso</strong>. Seu jardim voltará ao início, mas seu perfil e sua pontuação no ranking serão preservados. Essa opção está disponível para jogadores com conta.</p>
                  </div>
                </article>

                <article className="instruction-item">
                  <span className="instruction-icon"><i className="hud-icon hud-icon--logout" /></span>
                  <div>
                    <h2>12. Sair do jogo</h2>
                    <p>Para sair do jogo, abra as configurações e selecione <strong>Sair do jogo</strong>.</p>
                  </div>
                </article>
              </div>

              <p className="instructions-tip">Dica: use a pausa sempre que precisar de um intervalo. O tempo de crescimento das plantas também fica pausado.</p>
              <button className="pause-action pause-resume" onClick={resumeGame}><span>▶</span> VOLTAR AO JOGO</button>
            </div>
          ) : (
            <div className="pause-content">
              <button className="pause-close" onClick={resumeGame} aria-label="Fechar pausa">×</button>
              <h1>PAUSADO</h1>
              <button className="pause-action pause-resume" onClick={resumeGame}><span>▶</span> CONTINUAR</button>
              {user?.id && <button className="pause-action pause-restart" onClick={() => { resumeGame(); handleResetProgress() }} disabled={resetting}><span>↻</span> REINICIAR</button>}
              <button className="pause-action pause-settings" onClick={openSettingsFromPause}><span>⚙</span> CONFIGURAÇÕES</button>
              {!user?.id && <Link to="/login" className="pause-action pause-login" onClick={resumeGame}><span>🔑</span> ENTRAR OU CRIAR CONTA</Link>}
            </div>
          )}
        </div>
      )}

      {/* AVISOS E CONFIRMAÇÕES CENTRALIZADOS */}
      {modal && (
        <div className="modal-overlay">
          <div
            className="game-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="game-modal-title"
          >
            <div className="modal-icon">
              {modal.type === 'confirm' && '🌱'}
              {modal.type === 'success' && '🌸'}
              {modal.type === 'error' && '🌷'}
              {modal.type === 'guest-auth' && '🌼'}
            </div>

            <h2 id="game-modal-title">{modal.title}</h2>

            <p>{modal.message}</p>

            {modal.type === 'guest-auth' ? (
              <div className="modal-buttons guest-auth-buttons">
                <button
                  className="modal-cancel"
                  onClick={() => setModal(null)}
                >
                  Continuar jogando
                </button>
                <button
                  className="modal-confirm"
                  onClick={() => navigate('/login')}
                >
                  Fazer login
                </button>
                <button
                  className="modal-confirm"
                  onClick={() => navigate('/cadastro')}
                >
                  Criar conta
                </button>
              </div>
            ) : modal.type === 'confirm' ? (
              <div className="modal-buttons">
                <button
                  className="modal-cancel"
                  onClick={() => setModal(null)}
                  disabled={resetting}
                >
                  Cancelar
                </button>

                <button
                  className="modal-confirm"
                  onClick={() => {
                    setModal(null)
                    confirmResetProgress()
                  }}
                  disabled={resetting}
                >
                  {resetting ? 'Reiniciando...' : 'Sim, reiniciar'}
                </button>
              </div>
            ) : (
              <button
                className="modal-confirm"
                onClick={() => setModal(null)}
              >
                Continuar
              </button>
            )}
          </div>
        </div>
      )}

      <footer className="garden-footer">
        <Link to="/">Sair do jardim</Link>
      </footer>
    </main>
  )
}