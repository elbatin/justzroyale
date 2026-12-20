/**
 * Yeni arayüzün rota ağacı.
 * Eski App.tsx akışına dokunmadan ayrı bir "/new" dalı kurar.
 */

import { Route, Routes } from 'react-router-dom'
import '../../ui/theme.css'
import { UiProvider } from '../../ui/context'
import { Layout } from '../../ui/Layout'
import { LobbyPage } from './LobbyPage'
import { BlackjackPage } from './BlackjackPage'
import { PlinkoPage } from './PlinkoPage'
import { RoulettePage } from './RoulettePage'
import { FairnessPage } from './FairnessPage'

export function NewApp() {
  return (
    <UiProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<LobbyPage />} />
          <Route path="blackjack" element={<BlackjackPage />} />
          <Route path="plinko" element={<PlinkoPage />} />
          <Route path="roulette" element={<RoulettePage />} />
          <Route path="fairness" element={<FairnessPage />} />
        </Route>
      </Routes>
    </UiProvider>
  )
}
