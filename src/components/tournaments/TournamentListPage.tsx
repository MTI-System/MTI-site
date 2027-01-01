import { stf } from "@/api/ypt/model"
import { tournamentsApiServer } from "@/api/tournaments/serverApiInterface"
import { makeTournamentsStoreServer } from "@/api/tournaments/serverStore"
import { TournamentStateFlagsInterface } from "@/types/TournamentStateType"
import TournamentsStoreProvider from "@/components/Redux/TournamentsReduxProvider"
import TournamentsSearchParams from "./TournamentsSearchParams"
import { Suspense } from "react"
import TournamentCardsSpinner from "./TournamentCardsSpinner"
import TournamentsFilters from "./TournamentsFilters"
import Loading from "@/app/loading"
import { TournamentCardInterface } from "@/types/TournamentsAPI"
import { Right } from "@/types/authApi"

export default async function TournamentListPage({
  additionalYears = [],
  sp,
  tournamentsCards,
  isOrganizator,
  rights,
  isNoRefresh,
}: {
  additionalYears?: number[]
  sp: { year: string; tt: string; page: string; state: TournamentStateFlagsInterface }
  tournamentsCards: TournamentCardInterface[] | null | undefined
  isOrganizator: boolean
  rights?: Right[] | undefined
  isNoRefresh: boolean
}) {
  let tt = sp.tt ?? undefined
  let year = sp.year
  let page = sp.page
  let state = sp.state

  const store = makeTournamentsStoreServer()

  const isStf = Number(tt) === stf.id
  const { data: possibleYears } = isStf
    ? { data: [] }
    : await store.dispatch(tournamentsApiServer.endpoints.getAvailableYears.initiate({ tt: Number(tt) }))
  const { data: possibleStates } = isStf
    ? { data: [] }
    : await store.dispatch(
        tournamentsApiServer.endpoints.getAvailableStates.initiate({ tt: Number(tt), year: Number(year) }),
      )

  const filteredTournaments =
    state === "all" ? tournamentsCards : tournamentsCards?.filter((t) => t.badge.badge_flag === state)
  const years = additionalYears.length
    ? Array.from(new Set([...(possibleYears ?? []), ...additionalYears])).sort((a, b) => a - b)
    : (possibleYears ?? [])
  const states = [...(possibleStates ?? [])]
  for (const t of tournamentsCards ?? []) {
    const flag = t.badge.badge_flag
    if (
      t.path &&
      (flag === "FUTURED" || flag === "PROCESSING" || flag === "ENDED" || flag === "REGISTRATION") &&
      !states.some((s) => s.status_flag === flag)
    ) {
      states.push({ id: t.id, status_title: t.badge.badge_title, status_color: "#3849FF", status_flag: flag })
    }
  }
  return (
    <TournamentsStoreProvider>
      <TournamentsSearchParams searchParams={sp} isNoRefresh={isNoRefresh} />
      <div className="min-h-[70vh] shrink-0">
        <TournamentsFilters availableStates={states} availableYears={years}>
          <Suspense fallback={<Loading />}>
            <TournamentCardsSpinner
              tournamentsCards={filteredTournaments ?? []}
              isModerating={isOrganizator}
              currentPage={Number(page)}
              rights={rights}
            />
          </Suspense>
        </TournamentsFilters>
      </div>
    </TournamentsStoreProvider>
  )
}
