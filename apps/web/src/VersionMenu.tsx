import * as Menu from '@radix-ui/react-dropdown-menu'
import * as Context from '@radix-ui/react-context-menu'
import { Ellipsis, Download, Trash2, Wallpaper, SquareMousePointer } from 'lucide-react'
import type { ReactElement } from 'react'
import type { Translate } from './options'

export function VersionMenu({
  children,
  t,
  id,
  choose,
  scene,
  download,
  rebuild,
  sheet,
  remove,
  locked,
}: {
  children?: ReactElement
  t: Translate
  id: number
  choose: () => void
  scene: () => void
  download: () => void
  rebuild?: () => void
  sheet: () => void
  remove: () => void
  locked: boolean
}) {
  const { Root, Content, Portal, Item } = children ? Context : Menu
  const label = t('Version actions', 'Actions de la version')
  return (
    <Root>
      {children ? (
        <Context.Trigger asChild>{children}</Context.Trigger>
      ) : (
        <Menu.Trigger className="plain moreVersion" title={label} aria-label={label}>
          <Ellipsis />
        </Menu.Trigger>
      )}
      <Portal>
        <Content className="versionMenu" collisionPadding={8}>
          {children && (
            <Item onSelect={choose}>
              <SquareMousePointer />
              {t('Select version', 'Sélectionner la version')}
            </Item>
          )}
          <Item onSelect={scene} disabled={locked}>
            <Wallpaper />
            {t('Change background', 'Changer le décor')}
          </Item>
          {rebuild && (
            <Item disabled={locked} onSelect={rebuild}>
              <SquareMousePointer />
              {t('Rebuild from original', 'Repartir de l’original')}
            </Item>
          )}
          <Item onSelect={sheet} disabled={locked}>
            <Download />
            {t('Build sheet', 'Fiche de préparation')}
          </Item>
          <Item onSelect={download}>
            <Download />
            {t('Download PNG', 'Télécharger le PNG')}
          </Item>
          <Item className="removeVersion" disabled={!id || locked} onSelect={remove}>
            <Trash2 />
            {id
              ? t('Delete version', 'Supprimer la version')
              : t('Original protected', 'Original protégé')}
          </Item>
        </Content>
      </Portal>
    </Root>
  )
}
