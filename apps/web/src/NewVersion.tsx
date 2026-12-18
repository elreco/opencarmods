import * as Menu from '@radix-ui/react-dropdown-menu'
import { Plus, Image as Frame, Copy, RotateCcw } from 'lucide-react'
import type { Translate } from './options'
export function NewVersion({
  t,
  locked,
  original,
  start,
  rebuild,
}: {
  t: Translate
  locked: boolean
  original: boolean
  start: (base: boolean) => void
  rebuild?: () => void
}) {
  const title = t('New version', 'Nouvelle version')
  return (
    <Menu.Root>
      <Menu.Trigger disabled={locked} className="add" data-tip={title} aria-label={title}>
        <Plus />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="versionMenu newVersion" side="top" sideOffset={8} collisionPadding={10}>
          <Menu.Label>{t('Start a new version', 'Créer une version')}</Menu.Label>
          {!original && (
            <Menu.Item onSelect={() => start(false)}>
              <Copy />
              {t('From this version', 'Depuis cette version')}
            </Menu.Item>
          )}
          <Menu.Item onSelect={() => start(true)}>
            <Frame />
            {t('From the original photo', 'Depuis la photo originale')}
          </Menu.Item>
          {rebuild && (
            <Menu.Item onSelect={rebuild}>
              <RotateCcw />
              {t('Apply settings to original', 'Reprendre les réglages sur l’original')}
            </Menu.Item>
          )}
          <small>
            {t(
              'A version is added when you save a render.',
              'La version sera ajoutée à l’enregistrement du rendu.',
            )}
          </small>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
