import type { TeamLocation } from "@/api/ypt/model"

export function TeamLocations({ locations }: { locations: TeamLocation[] }) {
  if (!locations.length) return null
  return (
    <ul className="flex flex-wrap justify-center gap-3 pb-5">
      {locations.map(({ country, city, educationalInstitution }, index) => (
        <li
          key={index}
          className="bg-hover text-text-main w-full rounded-xl px-4 py-3 text-left text-sm leading-6 wrap-anywhere sm:max-w-sm"
        >
          <div>
            <span className="text-text-alt">Страна:</span> {country}
          </div>
          <div>
            <span className="text-text-alt">Город:</span> {city}
          </div>
          {educationalInstitution && (
            <div>
              <span className="text-text-alt">Учебное заведение:</span> {educationalInstitution}
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
