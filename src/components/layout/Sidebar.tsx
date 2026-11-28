import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronRight, Warehouse } from 'lucide-react';

interface MenuChild {
  title: string;
  path: string;
  visible?: boolean;
  icon?: any;
  children?: MenuChild[];
}

interface MenuItem {
  title: string;
  icon: any;
  children?: MenuChild[];
  path?: string;
}

const menuItems: MenuItem[] = [
  {
    title: '仓库管理',
    icon: Warehouse,
    children: [
      { title: '库存查询', path: '/stock/query' },
      { title: '盘点管理', path: '/stock/check' },
      { title: '库存流水记录', path: '/stock/transaction' },
      { title: '入库管理', path: '/inbound/production' },
      { title: '出库管理', path: '/inbound/return-stock' },
      { title: '仓库管理', path: '/basic/warehouse' },
      { title: '物资分类', path: '/basic/category' },
      { title: '物资档案', path: '/basic/product' },
    ],
  },
];

export default function Sidebar() {
  const [expandedMenus, setExpandedMenus] = useState<string[]>(['仓库管理']);

  const toggleMenu = (title: string) => {
    setExpandedMenus((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    );
  };

  const renderSubMenu = (child: MenuChild, depth: number = 2) => {
    const hasChildren = child.children && child.children.length > 0;
    const paddingMap: Record<number, string> = {
      2: 'pl-12',
      3: 'pl-16',
      4: 'pl-20',
    };
    const paddingLeft = paddingMap[depth] || 'pl-20';

    if (hasChildren) {
      const Icon = child.icon;
      return (
        <div key={child.path}>
          <button
            onClick={() => toggleMenu(child.title)}
            className={`w-full flex items-center gap-3 ${paddingLeft} pr-4 py-2.5 text-sm text-slate-300 hover:text-white hover:bg-white/5 transition-all duration-200`}
          >
            {Icon ? <Icon size={16} className="text-indigo-300" /> : <span className="w-1.5 h-1.5 rounded-full bg-indigo-400/60"></span>}
            <span className="flex-1 text-left">{child.title}</span>
            <ChevronRight
              size={14}
              className={`transition-transform duration-300 text-slate-400 group-hover:text-white ${
                expandedMenus.includes(child.title) ? 'rotate-90' : ''
              }`}
            />
          </button>
          {expandedMenus.includes(child.title) && (
            <div className="bg-black/20">
              {child.children!.filter(c => c.visible !== false).map((c) => renderSubMenu(c, depth + 1))}
            </div>
          )}
        </div>
      );
    }

    const childPaddingMap: Record<number, string> = {
      2: 'pl-16',
      3: 'pl-20',
      4: 'pl-24',
    };
    const childPaddingLeft = childPaddingMap[depth] || 'pl-24';

    return (
      <NavLink
        key={child.path}
        to={child.path}
        className={({ isActive }) =>
          `flex items-center gap-3 ${childPaddingLeft} pr-4 py-2.5 text-sm transition-all duration-200 ${
            isActive
              ? 'bg-gradient-to-r from-indigo-500/90 to-purple-600/90 text-white shadow-lg shadow-indigo-900/30'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <span className={`w-1.5 h-1.5 rounded-full transition-colors duration-200 ${
              isActive ? 'bg-white' : 'bg-slate-500'
            }`}></span>
            <span>{child.title}</span>
          </>
        )}
      </NavLink>
    );
  };

  return (
    <aside className="fixed top-[56px] left-0 bottom-0 w-[208px] bg-gradient-to-b from-slate-800 to-slate-900 text-slate-300 overflow-y-auto z-40 shadow-xl shadow-slate-900/20">
      <nav className="py-3">
        {menuItems.map((item) => (
          <div key={item.title} className="mb-0.5">
            {item.children ? (
              <>
                <button
                  onClick={() => toggleMenu(item.title)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-all duration-200 group"
                >
                  <item.icon size={18} className="text-indigo-400 group-hover:text-indigo-300 transition-colors duration-200" />
                  <span className="flex-1 text-left">{item.title}</span>
                  <ChevronRight
                    size={14}
                    className={`transition-transform duration-300 text-slate-500 group-hover:text-slate-300 ${
                      expandedMenus.includes(item.title) ? 'rotate-90' : ''
                    }`}
                  />
                </button>
                {expandedMenus.includes(item.title) && (
                  <div className="bg-black/15 py-1">
                    {item.children
                      .filter(child => child.visible !== false)
                      .map((child) => renderSubMenu(child))
                    }
                  </div>
                )}
              </>
            ) : (
              <NavLink
                to={item.path || ''}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-500/90 to-purple-600/90 text-white shadow-lg shadow-indigo-900/30'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon size={18} className={isActive ? 'text-white' : 'text-indigo-400'} />
                    <span>{item.title}</span>
                  </>
                )}
              </NavLink>
            )}
          </div>
        ))}
      </nav>
    </aside>
  );
}
