'use client'

import { useState } from 'react'
import {
  Bell,
  Bot,
  ChartNoAxesCombined,
  ChevronRight,
  CircleHelp,
  FileBarChart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  MoreHorizontal,
  PanelLeft,
  Plus,
  Settings,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
const chartData = [
  { day: 'Sun', sales: 32000, orders: 27000 },
  { day: 'Mon', sales: 37000, orders: 31000 },
  { day: 'Tue', sales: 48000, orders: 35000 },
  { day: 'Wed', sales: 30000, orders: 26000 },
  { day: 'Thu', sales: 35000, orders: 22000 },
  { day: 'Fri', sales: 27000, orders: 19000 },
  { day: 'Sat', sales: 42000, orders: 35000 },
]

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Statistics', icon: ChartNoAxesCombined },
  { label: 'Transaction', icon: ShoppingBag },
  { label: 'My Team', icon: Users },
  { label: 'Sell Reports', icon: FileBarChart },
  { label: 'Settings', icon: Settings },
]

const team = [
  ['Mahdi Ahmed', 'Project Manager', 'MA'],
  ['Daniel Karl', 'HR Head', 'DK'],
  ['Elena Michel', 'Co-ordinator', 'EM'],
  ['Salina Mitso', 'Co-ordinator', 'SM'],
]

export default function Page() {
  const [active, setActive] = useState('Dashboard')
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <main className="dashboard-shell">
      <button className="mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}>
        <Menu />
      </button>
      {menuOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}

      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand"><span className="brand-mark">//</span> Niond</div>
        <button className="mobile-close" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X /></button>
        <nav className="nav-list" aria-label="Main navigation">
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${active === label ? 'active' : ''}`} onClick={() => { setActive(label); setMenuOpen(false) }}>
              <Icon /> <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-profile">
          <div className="avatar avatar-large">NW</div>
          <strong>Nora Watson</strong>
          <span>Sales Manager</span>
          <button className="logout"><LogOut /> Log Out</button>
        </div>
      </aside>

      <section className="content-area">
        <header className="topbar">
          <div><h1>{active}</h1><p>14th Aug 2023</p></div>
          <div className="top-actions">
            <button className="icon-button" aria-label="Messages"><MessageSquare /></button>
            <button className="icon-button" aria-label="Notifications"><Bell /></button>
            <div className="user-chip"><div className="avatar">NW</div><div><strong>Nora Watson</strong><span>Sales Manager</span></div></div>
          </div>
        </header>

        <div className="dashboard-grid">
          <section className="main-column">
            <div className="stat-grid">
              <StatCard title="Total Earning" value="242.65K" note="From the running month" tone="purple" icon={<Bot />} />
              <StatCard title="Average Earning" value="17.347K" note="Daily Earning of this month" tone="blue" icon={<ChartNoAxesCombined />} />
              <StatCard title="Conversation Rate" value="74.86%" note="+6.04% greater that last month" tone="mint" icon={<MessageSquare />} />
            </div>

            <div className="analysis-row">
              <section className="card sales-card">
                <div className="card-heading"><div><h2>Regular Sell</h2><p>Weekly overview</p></div><button className="lime-button">Export</button></div>
                <div className="chart-wrap"><div className="chart-grid"><span>50k</span><span>40k</span><span>30k</span><span>20k</span></div><div className="bars">{chartData.map((item) => <div className="bar-group" key={item.day}><div className="bar-pair"><i style={{ height: `${(item.sales / 50000) * 100}%` }} /><i className="bar-green" style={{ height: `${(item.orders / 50000) * 100}%` }} /></div><span>{item.day}</span></div>)}</div></div>
              </section>
              <section className="analysis-panel"><h2>More Analysis</h2><p>There are more to view</p><AnalysisLink icon={<ChartNoAxesCombined />} label="Store Sell Ratio" /><AnalysisLink icon={<ShoppingBag />} label="Top item sold" /><div className="powered">Analysis created by <span><Sparkles /></span></div></section>
            </div>

            <section className="card table-card"><div className="card-heading"><div><h2>Top Store</h2><p>Best performing stores this month</p></div><button className="lime-button">Share</button></div><div className="store-table"><div className="table-row table-head"><span>Store Name</span><span>Location</span><span>Sell</span><span>Amount</span></div>{[['Solaris Sparkle','Miami, Florida','102 Quantity','12.50K'],['Crimson Dusk','Denver, Colorado','214 Quantity','07.85K'],['Indigo Zephyr','Orlando, Florida','143 Quantity','16.40K'],['Roseate Crest','Las Vegas, Nevada','185 Quantity','23.64K']].map((row) => <div className="table-row" key={row[0]}>{row.map((cell, i) => <span className={i === 0 ? 'store-name' : ''} key={cell}>{cell}</span>)}</div>)}</div></section>
          </section>

          <aside className="right-column"><section className="upgrade-card"><div><span className="eyebrow">Premium workspace</span><h2>Upgrade to Pro</h2><strong>$4.20 <small>/ Month</small></strong><p>$50 Billed Annually</p><button className="lime-button">Upgrade Now</button></div><PanelLeft /></section><section className="card meeting-card"><div className="card-heading"><div><h2>Daily Meeting</h2><p>Today &nbsp; 8:30 PM</p></div><MoreHorizontal /></div><div className="meeting-people"><div className="mini-avatars"><span>MA</span><span>DK</span><span>EM</span></div><p>They will conduct<br />the meeting</p></div><button className="dark-button">Click for meeting link</button></section><section className="card team-card"><div className="card-heading"><h2>Team Member</h2><MoreHorizontal /></div>{team.map(([name, role, initials]) => <div className="team-row" key={name}><div className="avatar avatar-small">{initials}</div><div><strong>{name}</strong><span>{role}</span></div><ChevronRight /></div>)}<button className="add-member"><Plus /> Add more member</button></section></aside>
        </div>
      </section>
    </main>
  )
}

function StatCard({ title, value, note, tone, icon }: { title: string; value: string; note: string; tone: string; icon: React.ReactNode }) {
  return <article className={`stat-card ${tone}`}><div className="stat-title"><span>{icon}</span>{title}</div><strong>{value}</strong><p>{note}</p></article>
}
function AnalysisLink({ icon, label }: { icon: React.ReactNode; label: string }) {
  return <button className="analysis-link"><span>{icon}</span>{label}<ChevronRight /></button>
}
