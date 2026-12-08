import React from 'react';

export interface NavigationTabItem {
  key: string;
  titleKey: string;
  icon: (props: { color: string; size: number }) => React.ReactNode;
  badge?: string | number;
}

export type NavRole = 'guest' | 'trainee' | 'coach' | 'admin';

export interface BottomNavigationBarProps {
  tabs: NavigationTabItem[];
  activeTab: string;
  onSelectTab: (key: string) => void;
}
