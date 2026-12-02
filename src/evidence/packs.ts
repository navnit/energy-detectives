import type { ReactNode } from 'react'
import { KITCHEN_COPY, PLAYGROUND_COPY } from './copy'
import type { SettingCopy } from './copy'
import { KITCHEN_OBJECT_ACROSS, KITCHEN_OBJECT_BOX, KITCHEN_SPOT_ACROSS, KITCHEN_SPOT_BOX, KitchenFindScene, KitchenTryScene } from './KitchenScenes'
import { KITCHEN, PLAYGROUND } from './model'
import type { Setting, SettingKey } from './model'
import { FindScene, OBJECT_ACROSS, OBJECT_BOX, SPOT_ACROSS, SPOT_BOX, TryScene } from './Scenes'
import type { Box, FindSceneProps, TrySceneProps } from './Scenes'
import { makeEvidenceReducer } from './state'

/** Everything one hunt needs: its things, wording, rules and pictures. Both hunts run on the same screen. */
export interface HuntPack {
  /** Where its progress is saved. */
  key: SettingKey
  setting: Setting
  copy: SettingCopy
  reducer: ReturnType<typeof makeEvidenceReducer>
  /** The things left to right, as they stand in each picture: the order the keyboard visits them. */
  objectAcross: readonly string[]
  objectBox: Record<string, Box>
  spotAcross: readonly string[]
  spotBox: Record<string, Box>
  TryScene: (props: TrySceneProps) => ReactNode
  FindScene: (props: FindSceneProps) => ReactNode
}

export const PLAYGROUND_PACK: HuntPack = {
  key: 'evidence',
  setting: PLAYGROUND,
  copy: PLAYGROUND_COPY,
  reducer: makeEvidenceReducer(PLAYGROUND, PLAYGROUND_COPY),
  objectAcross: OBJECT_ACROSS,
  objectBox: OBJECT_BOX,
  spotAcross: SPOT_ACROSS,
  spotBox: SPOT_BOX,
  TryScene,
  FindScene,
}

export const KITCHEN_PACK: HuntPack = {
  key: 'kitchen',
  setting: KITCHEN,
  copy: KITCHEN_COPY,
  reducer: makeEvidenceReducer(KITCHEN, KITCHEN_COPY),
  objectAcross: KITCHEN_OBJECT_ACROSS,
  objectBox: KITCHEN_OBJECT_BOX,
  spotAcross: KITCHEN_SPOT_ACROSS,
  spotBox: KITCHEN_SPOT_BOX,
  TryScene: KitchenTryScene,
  FindScene: KitchenFindScene,
}
