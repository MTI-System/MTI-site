import ProblemsProviderWrapper from "@/api/problems/ClientWrapper";
import TournamentsProviderWrapper from "@/api/tournaments/ClientWrapper";
import { tournamentsApiServer } from "@/api/tournaments/serverApiInterface";
import { getFightTeams, makeTournamentsStoreServer } from "@/api/tournaments/serverStore";
import { Fight4Table } from "@/components/tournaments/Fight4Table";

export default async function SelectedTasksPage({ params }: { params: Promise<{ fightId: string; id: string }> }){
    const {id: tournamentId } = await params
    const store = makeTournamentsStoreServer()
    const {data, error} = await store.dispatch(tournamentsApiServer.endpoints.getFightInfoByTournament.initiate({tournamentId: Number(tournamentId)}))
    if (!data)
        return <p className="text-accent-warning">Произошла ошибка</p>
    const fourthRound = Object.values(data).flat().filter(fight =>
        [35, 36, 37, 38, 39, 40, 101, 102, 103, 104].includes(fight.id)
    )
    const rooms = await Promise.all(fourthRound.map(fight => getFightTeams(fight, store)))
    const seen = new Set<number>()
    const selectedTasksData = rooms.flat().flatMap(team => {
        if (seen.has(team.id)) return []
        seen.add(team.id)
        return [{team_id: team.id, team_name: team.name, problem_id: team.reported_problem}]
    })
    return (
        <div className="flex flex-col gap-5">
        {(tournamentId === '10' || tournamentId === '8') && selectedTasksData.map((team, index) => (
  
          <ProblemsProviderWrapper>
            <TournamentsProviderWrapper key={index}>
              <Fight4Table team={team} tournamentId={Number(tournamentId)}/>
            </TournamentsProviderWrapper>
          </ProblemsProviderWrapper>
        ))}
      </div>
    )
}