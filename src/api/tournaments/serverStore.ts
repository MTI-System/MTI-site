import type { FightInformationInterface } from "@/types/TournamentsAPI"
import { orderedTeams, startingActionId } from "./fightOrder"
import { configureStore } from "@reduxjs/toolkit"
import { tournamentsApiServer } from "@/api/tournaments/serverApiInterface"

export function makeTournamentsStoreServer() {
  return configureStore({
    reducer: {
      [tournamentsApiServer.reducerPath]: tournamentsApiServer.reducer,
    },
    middleware: (gDM) => gDM().concat(tournamentsApiServer.middleware),
  })
}
export type TournamentsApiStoreServer = ReturnType<typeof makeTournamentsStoreServer>

export async function getFightTeams(fight: FightInformationInterface, store: TournamentsApiStoreServer) {
  const actionId = startingActionId(fight)
  if (actionId === undefined) return fight.teams ?? []
  const { data } = await store.dispatch(tournamentsApiServer.endpoints.getActionInformation.initiate({ actionId }))
  return orderedTeams(fight, data)
}
