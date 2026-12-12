import type { CameraRecord } from '@dar/domain'
export const sceneAPI: {
  png?: () => Promise<Blob>
  capture?: (name: string) => CameraRecord
  export?: () => Promise<Blob>
} = {}
