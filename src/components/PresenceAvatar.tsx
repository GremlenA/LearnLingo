import type { ReactNode } from 'react';
import { useOnline } from '../firebase/presence';

interface Props {
  uid?: string;
  className?: string;
  children: ReactNode;
}

export function PresenceAvatar({ uid, className = '', children }: Props) {
  const online = useOnline(uid);
  const label = online ? 'Online' : 'Offline';
  return (
    <div className={`presence-avatar ${className}`}>
      {children}
      <span className="presence-dot" data-online={online} role="img" aria-label={label} title={label} />
    </div>
  );
}
