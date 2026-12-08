import React from 'react';
import {
  Home,
  Compass,
  Calendar,
  Settings,
  Dumbbell,
  Users,
  ShieldCheck,
  UserCheck,
  TrendingUp,
  Utensils,
  User,
} from 'lucide-react-native';
import { NavigationTabItem, NavRole } from './types';

export const foundationPreviewTabs: NavigationTabItem[] = [
  {
    key: 'home',
    titleKey: 'navigation.home',
    icon: ({ color, size }) => <Home color={color} size={size} />,
  },
  {
    key: 'explore',
    titleKey: 'navigation.explore',
    icon: ({ color, size }) => <Compass color={color} size={size} />,
  },
  {
    key: 'schedule',
    titleKey: 'navigation.schedule',
    icon: ({ color, size }) => <Calendar color={color} size={size} />,
  },
  {
    key: 'settings',
    titleKey: 'navigation.settings',
    icon: ({ color, size }) => <Settings color={color} size={size} />,
  },
];

export const traineeTabs: NavigationTabItem[] = [
  {
    key: 'trainee_home',
    titleKey: 'navigation.home',
    icon: ({ color, size }) => <Home color={color} size={size} />,
  },
  {
    key: 'trainee_workouts',
    titleKey: 'navigation.workouts',
    icon: ({ color, size }) => <Dumbbell color={color} size={size} />,
  },
  {
    key: 'trainee_nutrition',
    titleKey: 'navigation.nutrition',
    icon: ({ color, size }) => <Utensils color={color} size={size} />,
  },
  {
    key: 'trainee_progress',
    titleKey: 'navigation.progress',
    icon: ({ color, size }) => <TrendingUp color={color} size={size} />,
  },
  {
    key: 'trainee_profile',
    titleKey: 'navigation.profile',
    icon: ({ color, size }) => <User color={color} size={size} />,
  },
];

export const coachTabs: NavigationTabItem[] = [
  {
    key: 'coach_home',
    titleKey: 'navigation.home',
    icon: ({ color, size }) => <Home color={color} size={size} />,
  },
  {
    key: 'coach_trainees',
    titleKey: 'navigation.trainees',
    icon: ({ color, size }) => <Users color={color} size={size} />,
  },
  {
    key: 'coach_plans',
    titleKey: 'navigation.plans',
    icon: ({ color, size }) => <Dumbbell color={color} size={size} />,
  },
  {
    key: 'coach_requests',
    titleKey: 'navigation.requests',
    icon: ({ color, size }) => <UserCheck color={color} size={size} />,
  },
  {
    key: 'coach_profile',
    titleKey: 'navigation.profile',
    icon: ({ color, size }) => <User color={color} size={size} />,
  },
];

export const adminTabs: NavigationTabItem[] = [
  {
    key: 'admin_home',
    titleKey: 'navigation.dashboard',
    icon: ({ color, size }) => <ShieldCheck color={color} size={size} />,
  },
  {
    key: 'admin_users',
    titleKey: 'navigation.users',
    icon: ({ color, size }) => <Users color={color} size={size} />,
  },
  {
    key: 'admin_complaints',
    titleKey: 'navigation.complaints',
    icon: ({ color, size }) => <ShieldCheck color={color} size={size} />,
  },
  {
    key: 'admin_relationships',
    titleKey: 'navigation.relationships',
    icon: ({ color, size }) => <UserCheck color={color} size={size} />,
  },
  {
    key: 'admin_settings',
    titleKey: 'navigation.settings',
    icon: ({ color, size }) => <Settings color={color} size={size} />,
  },
];


export const getTabsForRole = (role: NavRole): NavigationTabItem[] => {
  switch (role) {
    case 'trainee':
      return traineeTabs;
    case 'coach':
      return coachTabs;
    case 'admin':
      return adminTabs;
    default:
      return foundationPreviewTabs;
  }
};
