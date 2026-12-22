import { tournamentsApiServer } from "@/api/tournaments/serverApiInterface"
import { makeTournamentsStoreServer } from "@/api/tournaments/serverStore"
import FinalTable from "@/components/tournamentPage/FinalTable"
import ResultsTable from "@/components/tournamentPage/ResutsTable"
import { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id: tournamentId } = await params
  const store = makeTournamentsStoreServer()
  const { data, error } = await store.dispatch(
    tournamentsApiServer.endpoints.getTournamentCard.initiate({ id: Number(tournamentId) }),
  )
  if (error)
    return {
      title: "Ошибка загрузки турнира – МТИ",
      description: "Не удалось загрузить запрошенный турнир.",
    }
  if (!data)
    return {
      title: "Турнир не найден – МТИ",
      description: "Запрошенный турнир не найден в системе МТИ.",
    }
  return {
    title: `Результаты | ${data.title} – МТИ`,
    description: `Таблица с результатами командного зачёта участников турнира '${data.title}'`,
  }
}

export default async function TournamentResultPage({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id
  const store = makeTournamentsStoreServer()
  const { data, error } = await store.dispatch(
    tournamentsApiServer.endpoints.getTournamentCard.initiate({ id: Number(id) }),
  )
  if (error) return <p>error</p>
  if (!data) return <p>error</p>
  const finalFight = data.fight_containers_cards.find((f) => f.title.toLowerCase().includes("финал"))
  return (
    <>
      <Suspense fallback={<h1>Loading...</h1>}>
        {finalFight && <FinalTable fightId={finalFight.id} tournamentId={Number(id)} />}
        <ResultsTable tournamentId={Number(id)} />
      </Suspense>

      <Link href={"/scoring-rules/"} className="inline-block">
        <div className="text-text-main hover:text-text-hover flex cursor-pointer items-center gap-2 px-5 py-4 font-bold transition-colors">
          <p className="">Прочитать про корректность подсчета результатов</p>
          <svg
            stroke="currentColor"
            fill="currentColor"
            strokeWidth="0"
            viewBox="0 0 630 512"
            className="text-main size-7 sm:size-4"
            height="1em"
            width="1em"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M432,320H400a16,16,0,0,0-16,16V448H64V128H208a16,
                    16,0,0,0,16-16V80a16,16,0,0,0-16-16H48A48,48,0,0,0,0,
                    112V464a48,48,0,0,0,48,48H400a48,48,0,0,0,48-48V336A16,16,0,0,0,432,
                    320ZM488,0h-128c-21.37,0-32.05,25.91-17,41l35.73,35.73L135,320.37a24,24
                    ,0,0,0,0,34L157.67,377a24,24,0,0,0,34,0L435.28,133.32,471,169c15,15,41,
                    4.5,41-17V24A24,24,0,0,0,488,0Z"
            />
          </svg>
        </div>
      </Link>
    </>
  )
}
