import {
  Clock,
  Flame,
  Flower2,
  Heart,
  Mic2,
  Moon,
  Music2,
  Sparkles,
} from 'lucide-react';
import type { PlaylistIconName } from '../../types/songbook';

interface PlaylistIconProps {
  name: PlaylistIconName;
  className?: string;
}

export function PlaylistIcon({ name, className = 'w-4 h-4' }: PlaylistIconProps) {
  switch (name) {
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'cherry':
      return <Flower2 className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'moon':
      return <Moon className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'mic':
      return <Mic2 className={className} />;
    case 'music':
    default:
      return <Music2 className={className} />;
  }
}
