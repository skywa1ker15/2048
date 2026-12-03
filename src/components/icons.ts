import {
  Sparkles, Square, Box, Gem, Crown, Rocket, Flame, Zap, CalendarCheck, Timer, ShieldCheck, Trophy, Gamepad2,
  Infinity as InfinityIcon, Layers, Layers3, CalendarHeart, Footprints, Star, Medal, Palette, Target, ArrowUpCircle, Coins, Gift, type LucideIcon
} from 'lucide-react';

export const ICONS: Record<string, LucideIcon> = {
  Sparkles, Square, Box, Gem, Crown, Rocket, Flame, Zap, CalendarCheck, Timer, ShieldCheck, Trophy, Gamepad2,
  Infinity: InfinityIcon, Layers, Layers3, CalendarHeart, Footprints, Star, Medal, Palette, Target, ArrowUpCircle, Coins, Gift
};
export const iconFor = (name?: string): LucideIcon => (name && ICONS[name]) || Trophy;
