import React from 'react';
import { BlockCategory } from '../types';
import { Brain, Coffee, Utensils, Activity, User, Moon } from 'lucide-react';

interface Props {
  category: BlockCategory;
  className?: string;
  showIcon?: boolean;
}

export const CATEGORY_CONFIG: Record<BlockCategory, {
  label: string;
  bg: string;
  text: string;
  border: string;
  dot: string;
  icon: React.ComponentType<{ className?: string }>;
}> = {
  deep_work: {
    label: 'Deep Work',
    bg: 'bg-[#4F8CFF]/10 dark:bg-[#4F8CFF]/15',
    text: 'text-[#4F8CFF]',
    border: 'border-[#4F8CFF]/25',
    dot: 'bg-[#4F8CFF]',
    icon: Brain
  },
  break: {
    label: 'Break',
    bg: 'bg-[#38BDF8]/10 dark:bg-[#38BDF8]/15',
    text: 'text-[#38BDF8]',
    border: 'border-[#38BDF8]/25',
    dot: 'bg-[#38BDF8]',
    icon: Coffee
  },
  meal: {
    label: 'Meal',
    bg: 'bg-[#F59E0B]/10 dark:bg-[#F59E0B]/15',
    text: 'text-[#F59E0B]',
    border: 'border-[#F59E0B]/25',
    dot: 'bg-[#F59E0B]',
    icon: Utensils
  },
  exercise: {
    label: 'Exercise',
    bg: 'bg-[#22E3A5]/10 dark:bg-[#22E3A5]/15',
    text: 'text-[#22E3A5]',
    border: 'border-[#22E3A5]/25',
    dot: 'bg-[#22E3A5]',
    icon: Activity
  },
  personal: {
    label: 'Personal',
    bg: 'bg-[#A78BFA]/10 dark:bg-[#A78BFA]/15',
    text: 'text-[#A78BFA]',
    border: 'border-[#A78BFA]/25',
    dot: 'bg-[#A78BFA]',
    icon: User
  },
  sleep: {
    label: 'Sleep',
    bg: 'bg-[#64748B]/15 dark:bg-[#64748B]/20',
    text: 'text-[#94A3B8]',
    border: 'border-[#64748B]/30',
    dot: 'bg-[#94A3B8]',
    icon: Moon
  }
};

export const CategoryBadge: React.FC<Props> = ({ category, className = '', showIcon = true }) => {
  const config = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.deep_work;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border backdrop-blur-md shadow-sm ${config.bg} ${config.text} ${config.border} ${className}`}
    >
      {/* Glowing Micro-Indicator Dot */}
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot} shadow-[0_0_6px_currentColor]`} />
      {showIcon && <Icon className="w-3 h-3 stroke-[2]" />}
      <span>{config.label}</span>
    </span>
  );
};
