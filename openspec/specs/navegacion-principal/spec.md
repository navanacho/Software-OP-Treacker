# navegacion-principal Specification

## Purpose
Define la navegación principal de Velco para la navegación lateral del MVP: pestañas Tablero (`/`) y Dashboard (`/dashboard`) con estado activo accesible, sin incluir selector de tema ni pestaña de configuración.

## Requirements

### Requirement: Pestañas principales `/` y `/dashboard`

La aplicación DEBE (SHALL) mostrar una navegación principal con dos pestañas: **Tablero** apuntando a `/` y **Dashboard** apuntando a `/dashboard`, integrada con React Router. Las pestañas DEBEN (SHALL) ser enlaces navegables accesibles por teclado.

#### Scenario: Ambas pestañas visibles y navegables

- **WHEN** se renderiza la aplicación
- **THEN** existen dos enlaces con destino `/` y `/dashboard`, respectivamente, y activar cada uno monta la vista correspondiente

### Requirement: Estado activo de la pestaña actual

La navegación DEBE (SHALL) marcar la pestaña de la ruta actual con `aria-current="page"` y una clase de estado activo compuesta con `clsx`, sin marcar la otra pestaña.

#### Scenario: Tablero activo en `/`

- **WHEN** la ruta actual es `/`
- **THEN** la pestaña Tablero expone `aria-current="page"` y la pestaña Dashboard no

#### Scenario: Dashboard activo en `/dashboard`

- **WHEN** la ruta actual es `/dashboard`
- **THEN** la pestaña Dashboard expone `aria-current="page"` y la pestaña Tablero no

### Requirement: Alcance acotado de la navegación principal

La navegación principal NO DEBE (SHALL NOT) incluir el selector de tema (HU-08) ni una pestaña de `/configuracion` (C-10); esos elementos quedan fuera del alcance de este change.

#### Scenario: Sin selector de tema ni pestaña de configuración

- **WHEN** se renderiza la navegación principal
- **THEN** no existe un control de cambio de tema ni un enlace a `/configuracion`
