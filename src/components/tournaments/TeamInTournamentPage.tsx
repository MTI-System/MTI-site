"use client"
import UsersProviderWrapper from "@/api/users/ClientWrapper"
import { TeamInTournamentInterface } from "@/types/TournamentsAPI"
import { TeamLocations } from "@/components/ypt/TeamLocations"
import { fullName, memberRoles, type Team } from "@/api/ypt/model"
import { UserAvatarWithTitleByID } from "@/components/ui/Avatars"

export default function TeamInTournamentPage({
  mainData,
  members,
  locations,
}: {
  mainData: TeamInTournamentInterface
  members?: Team["members"]
  locations?: Team["locations"]
}) {
  return (
    <div>
      <h1 className="text-text-main py-6 text-center text-4xl font-bold wrap-anywhere">{mainData.name}</h1>
      {locations && <TeamLocations locations={locations} />}

      <hr className="border-border w-full border-t" />

      <UsersProviderWrapper>
        <div className="flex flex-wrap items-center justify-center gap-4 p-6">
          {members ? (
            members.map(({ user: p, role }) => (
              <div
                key={p.id}
                className="text-text-main flex flex-col items-center gap-5 p-4 text-center text-xl wrap-anywhere"
              >
                <span className="bg-hover flex size-28 items-center justify-center rounded-full">
                  {p.secondName[0]}
                  {p.firstName[0]}
                </span>
                <div>
                  {fullName(p)}
                  <span className="bg-accent-primary-alt text-accent-primary mx-auto mt-2 block w-fit rounded-full px-3 py-1 text-sm font-medium dark:text-indigo-200">
                    {memberRoles[role]}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <UserAvatarWithTitleByID
              PeoplesIDs={mainData.players?.map((it) => {
                if (typeof it === "number") {
                  return it
                } else {
                  return it.id
                }
              })}
              changeclassNameAvatar="inline-flex items-center  justify-center overflow-hidden rounded-full size-28 sm:size-28 text-xl"
              changeclassNameTextUnderAvatar="text-xl p-7 "
            />
          )}
        </div>
      </UsersProviderWrapper>
    </div>
  )
}
