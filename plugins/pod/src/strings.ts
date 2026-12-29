const en = {
  attention: 'Needs attention',
  working: 'Working',
  done: 'Completed',
  waiting: 'Waiting',
  blocked: 'Blocked',
  failed: 'Failed',
  pause: 'Pause animation',
  play: 'Play animation',
  refresh: 'Refresh',
  logbook: 'Logbook',
  close: 'Close',
  unmet: 'Not met yet',
  Common: 'Common',
  Uncommon: 'Uncommon',
  Rare: 'Rare',
  Epic: 'Epic',
  Legendary: 'Legendary',
  loading: 'Looking for the pod…',
  empty: 'Start an agent, and its orca swims in.',
  closed: 'Open a workspace to see its agents.',
  error: "Couldn't load agents. Press Refresh to try again."
}
const languages: Record<string, typeof en> = {
  en,
  ko: {
    attention: '확인 필요',
    working: '작업 중',
    done: '완료',
    waiting: '응답 대기',
    blocked: '확인 대기',
    failed: '실패',
    pause: '애니메이션 일시정지',
    play: '애니메이션 재생',
    refresh: '새로고침',
    logbook: '도감',
    close: '닫기',
    unmet: '아직 못 만남',
    Common: '일반',
    Uncommon: '고급',
    Rare: '희귀',
    Epic: '영웅',
    Legendary: '전설',
    loading: '범고래 무리를 찾는 중…',
    empty: '에이전트를 시작하면 범고래가 헤엄쳐 옵니다.',
    closed: '워크스페이스를 열면 에이전트가 표시됩니다.',
    error: '에이전트를 불러오지 못했습니다. 새로고침하여 다시 시도하세요.'
  },
  ja: {
    attention: '要対応',
    working: '作業中',
    done: '完了',
    waiting: '返答待ち',
    blocked: '確認待ち',
    failed: '失敗',
    pause: 'アニメーションを一時停止',
    play: 'アニメーションを再生',
    refresh: '更新',
    logbook: '図鑑',
    close: '閉じる',
    unmet: 'まだ出会っていません',
    Common: 'コモン',
    Uncommon: 'アンコモン',
    Rare: 'レア',
    Epic: 'エピック',
    Legendary: 'レジェンド',
    loading: 'シャチの群れを探しています…',
    empty: 'エージェントを起動すると、シャチが泳いできます。',
    closed: 'ワークスペースを開くとエージェントが表示されます。',
    error: 'エージェントを読み込めませんでした。更新して再試行してください。'
  },
  zh: {
    attention: '需要处理',
    working: '进行中',
    done: '已完成',
    waiting: '等待回复',
    blocked: '等待确认',
    failed: '失败',
    pause: '暂停动画',
    play: '播放动画',
    refresh: '刷新',
    logbook: '图鉴',
    close: '关闭',
    unmet: '尚未遇见',
    Common: '普通',
    Uncommon: '优秀',
    Rare: '稀有',
    Epic: '史诗',
    Legendary: '传说',
    loading: '正在寻找鲸群…',
    empty: '启动一个智能体，它的虎鲸就会游进来。',
    closed: '打开工作区即可查看其中的智能体。',
    error: '无法加载智能体。请刷新后重试。'
  },
  es: {
    attention: 'Requiere atención',
    working: 'En curso',
    done: 'Terminadas',
    waiting: 'Esperando respuesta',
    blocked: 'Esperando confirmación',
    failed: 'Error',
    pause: 'Pausar animación',
    play: 'Reproducir animación',
    refresh: 'Actualizar',
    logbook: 'Bitácora',
    close: 'Cerrar',
    unmet: 'Aún no la has visto',
    Common: 'Común',
    Uncommon: 'Poco común',
    Rare: 'Rara',
    Epic: 'Épica',
    Legendary: 'Legendaria',
    loading: 'Buscando al grupo de orcas…',
    empty: 'Inicia un agente y su orca llegará nadando.',
    closed: 'Abre un espacio de trabajo para ver sus agentes.',
    error: 'No se pudieron cargar los agentes. Usa Actualizar para reintentarlo.'
  },
  pt: {
    attention: 'Requer atenção',
    working: 'Em andamento',
    done: 'Concluídas',
    waiting: 'Aguardando resposta',
    blocked: 'Aguardando confirmação',
    failed: 'Falha',
    pause: 'Pausar animação',
    play: 'Reproduzir animação',
    refresh: 'Atualizar',
    logbook: 'Diário de bordo',
    close: 'Fechar',
    unmet: 'Ainda não vista',
    Common: 'Comum',
    Uncommon: 'Incomum',
    Rare: 'Rara',
    Epic: 'Épica',
    Legendary: 'Lendária',
    loading: 'Procurando o grupo de orcas…',
    empty: 'Inicie um agente e a orca dele chega nadando.',
    closed: 'Abra um espaço de trabalho para ver os agentes.',
    error: 'Não foi possível carregar os agentes. Use Atualizar para tentar novamente.'
  }
}

// 40s, 12m, 2h 5m, 3d 4h. Seconds stop after a minute, so a long list does not flicker.
function clock(ms: number): [number, 'day' | 'hour' | 'minute' | 'second'][] {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  if (days) return [[days, 'day'], [hours % 24, 'hour']]
  if (hours) return [[hours, 'hour'], [minutes % 60, 'minute']]
  return [minutes ? [minutes, 'minute'] : [seconds, 'second']]
}

// Orca reports a tag such as "ko" or "pt-BR". Names, coats, accessories and moods stay English in every language.
export function strings(locale: string) {
  const primary = locale.toLowerCase().split('-')[0]
  // The Chinese table is Simplified, so Traditional readers get English instead.
  const lang = languages[primary] && !/^zh-(hant|tw|hk|mo)/i.test(locale) ? primary : 'en'
  // Narrow units are Latin letters in Japanese and lose their space in Spanish, unlike ago().
  const unitDisplay = lang === 'ja' || lang === 'es' ? 'short' : 'narrow'
  const space = lang === 'ja' || lang === 'zh' ? '' : ' '
  const relative = new Intl.RelativeTimeFormat(lang, { style: 'narrow' })
  return {
    ...languages[lang],
    lang,
    elapsed: (ms: number) =>
      clock(ms)
        .filter(([n], i) => n || !i)
        .map(([n, unit]) =>
          new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay }).format(n).replace(/\s/, space)
        )
        .join(space),
    ago(ms: number) {
      const [[n, unit]] = clock(ms)
      return relative.format(-n, unit)
    }
  }
}
