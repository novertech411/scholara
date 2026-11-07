import { BookOpen, FileBarChart, LayoutDashboard, Settings, Users, UsersRound, WalletCards, type LucideIcon } from 'lucide-react'

export type NavItem = { label: string; href: string; icon: LucideIcon }

export const dashboardNav: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Students', href: '/dashboard/students', icon: Users },
  { label: 'Payments', href: '/dashboard/payments', icon: WalletCards },
  { label: 'Groups', href: '/dashboard/groups', icon: UsersRound },
  { label: 'Fee Structure', href: '/dashboard/fee-structure', icon: BookOpen },
  { label: 'Reports', href: '/dashboard/reports', icon: FileBarChart },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
]

export const isNavActive = (pathname: string, href: string) =>
  href === '/dashboard' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)

export const getNavItem = (pathname: string) =>
  dashboardNav.find(item => isNavActive(pathname, item.href)) ?? dashboardNav[0]
