export const TABS = ["Notifications", "Results / Documents"] as const;
export type Tab = typeof TABS[number];

interface TabBarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

export function TabBar({ activeTab, onTabChange }: TabBarProps) {
  return (
    <div className="flex border-b border-gray-200 mb-6">
      {TABS.map((t) => (
        <button
          key={t}
          onClick={() => onTabChange(t)}
          className={`px-5 py-3 text-sm font-semibold transition-colors border-b-2 -mb-px ${
            activeTab === t
              ? "text-[#1A3A8F] border-[#1A3A8F]"
              : "text-gray-500 border-transparent hover:text-gray-700"
          }`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
