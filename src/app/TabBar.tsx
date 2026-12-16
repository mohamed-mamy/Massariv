import { NavLink } from "react-router";
import { tabs } from "./routes";

export function TabBar() {
  return (
    <nav className="surface line border-t pb-[env(safe-area-inset-bottom)]">
      <ul className="flex">
        {tabs.map((tab) => (
          <li key={tab.path} className="flex-1">
            <NavLink
              to={tab.path}
              end={tab.end}
              className={({ isActive }) =>
                [
                  "flex min-h-11 w-full items-center justify-center border-t-2 text-base",
                  isActive ? "border-current font-semibold" : "line border-transparent muted",
                ].join(" ")
              }
            >
              {tab.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
