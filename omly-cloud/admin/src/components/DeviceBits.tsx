/* Shared device presentation: platform chip used in Devices & Blocked. */
import type { Device, DevicePlatform } from '@/api/types';
import { Icon, type IconName } from './Icon';
import { platformLabel } from '@/lib/format';

const platformIcon: Record<DevicePlatform, IconName> = {
  windows: 'windows', macos: 'macos', linux: 'linux', android: 'android', ios: 'ios',
};

export function PlatformCell({ device }: { device: Device }) {
  return (
    <div className="plat">
      <span className="plat-ic"><Icon name={platformIcon[device.platform]} size={15} /></span>
      <div>
        <div className="user-name">{device.alias}</div>
        <div className="muted" style={{ fontSize: 'var(--fs-xs)' }}>{platformLabel[device.platform]} · {device.version}</div>
      </div>
    </div>
  );
}
