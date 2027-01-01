"use client"
import { useAppDispatch, useAppSelector } from "@/redux_stores/Global/tournamentTypeRedixStore"
import { useEffect, useState } from "react"
import headerStyle from "@/styles/components/sections/app/header.module.css"
import cookies from "js-cookie"
import { usePathname } from "next/navigation"
import { Dropdown, DropdownElement, DropdownTrigger } from "../ui/Dropdown"
import ColoredTType from "../ui/ColoredTType"
import { setTT } from "@/redux_stores/Global/SearchParamsSlice"
import { TOURNAMENT_TYPE_KEY_NAME } from "@/constants/CookieKeys"
import { Dialog } from "@base-ui-components/react/dialog"
import { LuChevronRight } from "react-icons/lu"
import { Tooltip } from "@base-ui-components/react"
import { setYear } from "@/redux_stores/Problems/ProblemsFiltersSlice"
import { TournamentTypeIntarface } from "@/types/TournamentTypeIntarface"

function useSelectTournamentType() {
  const dispatch = useAppDispatch()
  return (id: number) => {
    cookies.set(TOURNAMENT_TYPE_KEY_NAME, String(id))
    dispatch(setYear(null))
    dispatch(setTT(id))
  }
}

export function TournamentTypeDialog() {
  const pathname = usePathname()
  const excluded = /^\/(tournaments|problems)(\/|$)/.test(pathname)
  const types = useAppSelector((state) => state.searchParams.availableTournamentTypes)
  const selectType = useSelectTournamentType()
  // Wait for the first eligible page. Dismissing the dialog leaves the preference unset.
  const [open, setOpen] = useState<boolean>()
  useEffect(() => {
    if (!excluded && open === undefined) setOpen(!cookies.get(TOURNAMENT_TYPE_KEY_NAME))
  }, [excluded, open])

  if (excluded || !types?.length) return null
  return (
    <Dialog.Root open={!!open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs" />
        <Dialog.Popup className="bg-bg-alt text-text-main border-border fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-3xl border p-5 shadow-xl outline-none sm:p-8">
          <Dialog.Title className="text-xl font-bold sm:text-2xl">Выберите тип турнира</Dialog.Title>
          <Dialog.Description className="text-text-main/70 mt-2 text-sm leading-relaxed">
            Позже выбор можно изменить в меню под логотипом МТИ.
          </Dialog.Description>
          <div className="mt-6 grid gap-3">
            {types.map((type) => (
              <button
                type="button"
                key={type.id}
                className="border-border hover:bg-hover focus-visible:outline-accent-primary flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-4 text-left transition-colors focus-visible:outline-2 sm:gap-5"
                onClick={() => {
                  selectType(type.id)
                  setOpen(false)
                }}
              >
                <ColoredTType ttName={type.name} ttColor={type.color} className="text-2xl font-bold" />
                <span className="flex-1 text-sm sm:text-base">{type.longName}</span>
                <LuChevronRight className="text-text-alt size-5 shrink-0" aria-hidden />
              </button>
            ))}
          </div>
          <Dialog.Close className="hover:bg-hover focus-visible:outline-accent-primary mx-auto mt-4 block cursor-pointer rounded-xl px-4 py-2 text-sm focus-visible:outline-2">
            Выбрать позже
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default function TournamentTypeSelector({
  initTournamentType,
  availableTournamentTypes,
}: {
  initTournamentType: number
  availableTournamentTypes: TournamentTypeIntarface[]
}) {
  const tt = useAppSelector((state) => state.searchParams.tt)
  const isPending = useAppSelector((state) => state.system.isPending)
  const isTTLocked = usePathname().startsWith("/problems/")
  const selectType = useSelectTournamentType()
  const current = availableTournamentTypes.find((type) => type.id === (tt ?? initTournamentType))
  const label = (type: TournamentTypeIntarface) => (
    <ColoredTType ttColor={type.color} ttName={type.name} className="text-text-main text-[1.8rem] font-bold" />
  )

  return (
    <div className={headerStyle.hoverTextContainer}>
      <Dropdown<number>
        trigger={
          <Tooltip.Provider>
            <Tooltip.Root disabled={!isTTLocked}>
              <Tooltip.Trigger render={<div></div>}>
                <DropdownTrigger dontDisplaySelection className="border-none" disabled={isPending || isTTLocked}>
                  {current && label(current)}
                </DropdownTrigger>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Positioner side="right">
                  <Tooltip.Popup className="border-border bg-bg-alt flex origin-(--transform-origin) flex-col rounded-md border-2 px-2 py-1 text-sm shadow-[0_0_0.5rem_0.2rem_rgba(0,0,0,0.25)] transition-[transform,scale,opacity] data-ending-style:scale-90 data-ending-style:opacity-0 data-instant:duration-0 data-starting-style:scale-90 data-starting-style:opacity-0 dark:shadow-[0_0_0.5rem_0.2rem_rgba(255,255,255,0.25)]">
                    <p className="text-text-main">На этой странице нельзя изменить тип турнира</p>
                  </Tooltip.Popup>
                </Tooltip.Positioner>
              </Tooltip.Portal>
            </Tooltip.Root>
          </Tooltip.Provider>
        }
        onOptionSelect={(option) => {
          if (option) selectType(option.value)
        }}
      >
        {availableTournamentTypes.map((type) => (
          <DropdownElement value={type.id} key={type.id}>
            {label(type)}
          </DropdownElement>
        ))}
      </Dropdown>
    </div>
  )
}
