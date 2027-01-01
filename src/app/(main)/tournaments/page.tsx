import { summaries } from "@/api/ypt/server"
import { card, mergeCards } from "@/api/ypt/adapters"
import { canCreate, kindsForType, names, stf } from "@/api/ypt/model"
import { session } from "@/api/oidc/server"
import Link from "next/link"
import type { Metadata } from "next"
import { TOURNAMENT_TYPE_SEARCH_PARAM_NAME } from "@/constants/CookieKeys"
import { tournamentsApiServer } from "@/api/tournaments/serverApiInterface"
import { makeTournamentsStoreServer } from "@/api/tournaments/serverStore"
import { TournamentStateFlagsInterface } from "@/types/TournamentStateType"
import { cookies } from "next/headers"
import TournamentListPage from "@/components/tournaments/TournamentListPage"

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ year: string; tt: string; page: string; state: TournamentStateFlagsInterface }>
}): Promise<Metadata> {
  const searchP = await searchParams
  const tt = Array.isArray(searchP[TOURNAMENT_TYPE_SEARCH_PARAM_NAME])
    ? searchP[TOURNAMENT_TYPE_SEARCH_PARAM_NAME][0]
    : searchP[TOURNAMENT_TYPE_SEARCH_PARAM_NAME]

  const store = makeTournamentsStoreServer()
  const promise = store.dispatch(tournamentsApiServer.endpoints.getAvailableTournamentTypes.initiate({}))
  const { data: tournamentTypes } = await promise
  const ttype = tournamentTypes?.find((t) => t.id === Number(tt))
  const titleText = ttype ? `Турниры · ${ttype.longName} · ${searchP.year} год – МТИ` : "Турниры – МТИ"

  const descriptionText = ttype
    ? `Турниры ${ttype.longName} ${searchP.year} года: регистрируйся на научные турниры!.`
    : "Список научных турниров в системе МТИ."

  return {
    title: titleText,
    description: descriptionText,
    verification: { yandex: "aa838087dd1ef992" },
  }
}

export default async function TournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ year: string; tt: string; page: string; state: TournamentStateFlagsInterface }>
}) {
  const sp = await searchParams
  let isNoRefresh = false
  if (!sp.page) {
    isNoRefresh = true
    sp.page = "1"
  }
  if (!sp.state) {
    isNoRefresh = true
    sp.state = "all"
  }
  if (!sp.year) {
    isNoRefresh = true
    sp.year = String(Math.max(2027, new Date().getFullYear()))
  }
  if (!sp.tt) {
    isNoRefresh = true
    sp.tt = (await cookies()).get("mtiyt_tournamentType")?.value ?? "1"
  }
  const store = makeTournamentsStoreServer()
  const isStf = Number(sp.tt) === stf.id
  const promise = isStf
    ? { data: [] }
    : store.dispatch(
        tournamentsApiServer.endpoints.getTournamentCards.initiate({ tt: Number(sp.tt), year: Number(sp.year) }),
      )
  const [{ data: legacy }, user, lists] = await Promise.all([
    promise,
    session(),
    Promise.all(
      kindsForType(Number(sp.tt)).map(async (kind) => {
        try {
          return { cards: (await summaries(kind)).map((t) => card(kind, t)) }
        } catch {
          return { cards: [], error: names[kind] }
        }
      }),
    ),
  ])
  const incoming = lists.flatMap((l) => l.cards)
  const tournamentsCards = mergeCards(legacy ?? [], incoming, Number(sp.year))
  return (
    <>
      {canCreate(user?.profile) && (
        <div className="flex justify-end pt-4">
          <Link
            className="bg-accent-primary rounded-xl px-5 py-3 font-medium text-white"
            href={isStf ? `/tournaments/create?tt=${stf.id}` : "/tournaments/create"}
          >
            Создать турнир
          </Link>
        </div>
      )}
      {lists.map(
        (l) =>
          l.error && (
            <p key={l.error} role="alert" className="text-accent-warning text-center">
              Не удалось загрузить турниры «{l.error}»
            </p>
          ),
      )}
      <TournamentListPage
        additionalYears={incoming.map((c) => c.year)}
        isOrganizator={false}
        tournamentsCards={tournamentsCards}
        sp={sp}
        isNoRefresh={isNoRefresh}
      />
    </>
  )
}
