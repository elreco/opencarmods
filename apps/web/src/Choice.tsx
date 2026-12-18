import { Children, isValidElement, type ReactNode, type ComponentProps } from 'react'
import * as Select from '@radix-ui/react-select'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'

type Props = Pick<
  ComponentProps<'button'>,
  'id' | 'aria-label' | 'aria-describedby' | 'disabled' | 'children'
> & {
  format?: (key: string, label: string) => ReactNode
  value: string | number
  onValueChange: (value: string) => void
}

export function Choice({ children, value, onValueChange, disabled, format, ...props }: Props) {
  // Prefix every value so an explicit "all" option can use the empty string.
  return (
    <Select.Root
      value={'v' + value}
      onValueChange={(v) => onValueChange(v.slice(1))}
      disabled={disabled}
    >
      <Select.Trigger className="choice" {...props} data-value={value}>
        <Select.Value />
        <Select.Icon asChild>
          <ChevronDown />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content className="choices" position="popper" sideOffset={5} collisionPadding={10}>
          <Select.ScrollUpButton>
            <ChevronUp />
          </Select.ScrollUpButton>
          <Select.Viewport>
            {Children.map(children, (child) => {
              if (!isValidElement<ComponentProps<'option'>>(child)) return null
              const label = Children.toArray(child.props.children).join('')
              const key = String(child.props.value ?? label)
              return (
                <Select.Item
                  className="choiceItem"
                  key={key}
                  value={'v' + key}
                  data-value={key}
                  disabled={child.props.disabled}
                  textValue={label}
                >
                  <Select.ItemText>{format ? format(key, label) : label}</Select.ItemText>
                  <Select.ItemIndicator>
                    <Check />
                  </Select.ItemIndicator>
                </Select.Item>
              )
            })}
          </Select.Viewport>
          <Select.ScrollDownButton>
            <ChevronDown />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}
