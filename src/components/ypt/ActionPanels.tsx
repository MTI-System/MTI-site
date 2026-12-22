"use client"
import { Tabs } from "@base-ui-components/react"
import type { ReactNode } from "react"
export function ActionPanels({ children }: { children: ReactNode[] }) {
  return (
    <Tabs.Root defaultValue={0}>
      <Tabs.List className="relative z-0 mt-10 flex justify-center gap-1 px-1">
        {children.map((_, i) => (
          <Tabs.Tab
            key={i}
            value={i}
            className="text-text-alt hover:text-text-main data-active:text-text-main data-active:bg-bg-main h-8 cursor-pointer rounded-lg px-2 text-sm font-medium"
          >
            Действие {i + 1}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {children.map((panel, i) => (
        <Tabs.Panel value={i} key={i}>
          {panel}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  )
}
