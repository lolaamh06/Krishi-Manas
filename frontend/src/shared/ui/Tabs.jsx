import * as RadixTabs from '@radix-ui/react-tabs';

/** `items` is [{ value, label, content }]. */
export function Tabs({ items, defaultValue, label }) {
  return (
    <RadixTabs.Root defaultValue={defaultValue ?? items[0]?.value}>
      <RadixTabs.List aria-label={label} className="flex gap-1 border-b border-line">
        {items.map((item) => (
          <RadixTabs.Trigger
            key={item.value}
            value={item.value}
            className="-mb-px min-h-touch border-b-2 border-transparent px-4 text-body font-medium text-muted transition duration-fast data-[state=active]:border-accent data-[state=active]:text-accent-text"
          >
            {item.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {items.map((item) => (
        <RadixTabs.Content key={item.value} value={item.value} className="pt-4">
          {item.content}
        </RadixTabs.Content>
      ))}
    </RadixTabs.Root>
  );
}
