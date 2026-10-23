'use client'

import { Tabs as BaseTabs } from '@base-ui/react/tabs'

export type TabItem = { value: string; label: React.ReactNode; content: React.ReactNode }

/** Accessible tab set (arrow-key navigation, ARIA roles) styled with the app's tab classes. */
export function Tabs({ items, defaultValue = items[0]?.value, label }: { items: TabItem[]; defaultValue?: string; label: string }) {
  return (
    <BaseTabs.Root defaultValue={defaultValue}>
      <BaseTabs.List className="tabs-list" aria-label={label}>
        {items.map(item => (
          <BaseTabs.Tab key={item.value} value={item.value} className="tabs-tab">
            {item.label}
          </BaseTabs.Tab>
        ))}
      </BaseTabs.List>
      {items.map(item => (
        <BaseTabs.Panel key={item.value} value={item.value} className="tabs-panel">
          {item.content}
        </BaseTabs.Panel>
      ))}
    </BaseTabs.Root>
  )
}
