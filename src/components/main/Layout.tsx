"use client"
import { TournamentTypeDialog } from "@/components/Redux/TournamentTypeSelector"
import { useEffect, useRef, useTransition } from "react"
import { setIsPending } from "@/redux_stores/Global/SystemSlice"
import { ReactNode } from "react"
import { useAppDispatch, useAppSelector } from "@/redux_stores/Global/tournamentTypeRedixStore"

export default function LayoutComponent({ children }: { children: ReactNode }) {
  const theme = useAppSelector((state) => state.system.theme)
  return (
    <>
      <body className="h-screen" data-theme={theme}>
        {/*<Snowfall*/}
        {/*  // Changes the snowflake color*/}
        {/*  color="#fffafa"*/}
        {/*  // Applied to the canvas element*/}
        {/*  style={{ position: "fixed", zIndex: 10 }}*/}
        {/*  // Controls the number of snowflakes that are created (default 150)*/}
        {/*  snowflakeCount={100}*/}
        {/*  speed={[0.5, 1]}*/}
        {/*  wind={[0.5, 5]}*/}
        {/*/>*/}

        <InitRedux />
        <TournamentTypeDialog />

        {children}
      </body>
    </>
  )
}

function InitRedux() {
  const dispatch = useAppDispatch()
  const [isPending, startTransition] = useTransition()
  const mounted = useRef(false)
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    dispatch(setIsPending(isPending))
  }, [isPending, dispatch])

  useEffect(() => {
    dispatch(setIsPending(false))
  }, [])

  return null
}
