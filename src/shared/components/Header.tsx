import { Bell } from "../../features/workspace/Account";
import { useContext } from "react";
import { AuthContext, clearSession } from "../../features/auth/session";
import API from "../../services/http";
import { Link, useNavigate } from "react-router-dom";
import { roleTitles } from "../layout/roleMenus";
import type { Role } from "../layout/roleMenus";

export default function Header({
  role,
  menuOpen,
  toggleMenu,
}: {
  role: Role;
  menuOpen: boolean;
  toggleMenu: () => void;
}) {
  const user = useContext(AuthContext);
  const navigate = useNavigate();
  return (
    <header className="header">
      <div className="md-actions">
        <button
          className="md-secondary md-menu-button"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="role-sidebar"
          onClick={toggleMenu}
        >
          Menu
        </button>
        <div>
          <h3>MDMS</h3>
          <p>Meter Data Management System</p>
        </div>
      </div>
      <Bell />
      <Link to={"/" + role + "/profile"}>
        {user?.name} · {roleTitles[role]}
      </Link>
      <button
        onClick={async () => {
          try {
            await API.post("/auth/logout");
          } finally {
            clearSession();
            navigate("/login", { replace: true });
          }
        }}
      >
        Sign out
      </button>
    </header>
  );
}
