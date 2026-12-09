import clsx from 'clsx';
import { NavLink } from 'react-router-dom';
import estilos from './NavegacionPrincipal.module.css';

function claseTab(isActive: boolean): string {
  return clsx(estilos.tab, isActive && estilos.activa);
}

export function NavegacionPrincipal() {
  return (
    <nav aria-label="Navegación principal" className={estilos.nav}>
      <ul className={estilos.lista}>
        <li>
          <NavLink to="/" end className={({ isActive }) => claseTab(isActive)}>
            Tablero
          </NavLink>
        </li>
        <li>
          <NavLink to="/dashboard" end className={({ isActive }) => claseTab(isActive)}>
            Dashboard
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}
