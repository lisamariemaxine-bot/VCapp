import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';

import { isProfileAvatar, type ProfileAvatar } from '@/utils/profile-avatar';

export async function prepareProfilePhoto(asset: ImagePickerAsset): Promise<ProfileAvatar> {
  if (!asset.width || !asset.height || asset.type === 'video') throw new Error('Invalid image');
  const side = Math.min(asset.width, asset.height);
  const context = ImageManipulator.manipulate(asset.uri);
  try {
    context.crop({ originX: Math.floor((asset.width - side) / 2), originY: Math.floor((asset.height - side) / 2), width: side, height: side });
    context.resize({ width: 384, height: 384 });
    const image = await context.renderAsync();
    try {
      const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
      const photo: ProfileAvatar = { mode: 'photo', uri: `data:image/jpeg;base64,${result.base64 ?? ''}` };
      if (!isProfileAvatar(photo)) throw new Error('Photo could not be prepared');
      return photo;
    } finally { image.release(); }
  } finally { context.release(); }
}
