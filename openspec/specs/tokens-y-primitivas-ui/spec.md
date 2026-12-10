# tokens-y-primitivas-ui Specification

## Purpose
Define los tokens de color/tipografía de `Docs/design_system_velco.md` y las primitivas UI reutilizables (Button/Card/StatusBadge) consumidas por el frontend de Velco, con variantes clara/oscura y sin hexadecimales hardcodeados en componentes.

## Requirements

### Requirement: Tokens de color y tipografía en `:root`

El sistema DEBE (SHALL) declarar en `:root` de `frontend/src/global.css` los tokens de color, tipografía y espaciado de `Docs/design_system_velco.md` §§2–§4: al menos `--bg`, `--surface`, `--head`, `--ink`, `--mute`, `--line`, `--track`, `--yel`, `--accent`, `--ok`, `--warn`, `--bad` y `--done`, además de las familias tipográficas y la franja de precaución. Los valores hexadecimales DEBEN (SHALL) vivir únicamente en este archivo y las pantallas DEBEN (SHALL) consumirlos con `var(--token)`.

#### Scenario: Tokens claros declarados

- **WHEN** se inspecciona el bloque `:root` de `global.css`
- **THEN** existen las variables `--bg`, `--surface`, `--head`, `--ink`, `--mute`, `--line`, `--track`, `--yel`, `--accent`, `--ok`, `--warn`, `--bad` y `--done` con los valores del design system

#### Scenario: Franja industrial disponible como token o clase de layout

- **WHEN** una vista necesita la franja amarilla/negra de precaución
- **THEN** puede usar el gradiente repetido definido en el design system sin volver a escribir los hexadecimales en el componente

### Requirement: Variante oscura de tokens

El sistema DEBE (SHALL) declarar la variante oscura de los tokens bajo `[data-theme="dark"]` y `@media (prefers-color-scheme: dark)`, redefiniendo como mínimo `--bg`, `--surface`, `--head`, `--ink`, `--mute`, `--line`, `--track`, `--accent` y los colores semánticos `--ok`, `--warn`, `--bad`, `--done` con los valores de `Docs/design_system_velco.md` §2.

#### Scenario: Tokens oscuros por atributo

- **WHEN** el documento declara `[data-theme="dark"]`
- **THEN** los tokens de fondo, superficie, texto y semáforos adoptan los valores oscuros del design system

#### Scenario: Tokens oscuros por preferencia del sistema

- **WHEN** el sistema operativo informa `prefers-color-scheme: dark`
- **THEN** los tokens oscuros se aplican sin que la vista defina colores propios

### Requirement: Primitivas UI reutilizables

El sistema DEBE (SHALL) proveer las primitivas `Button`, `Card` y `StatusBadge` en `frontend/src/shared/ui/`, estiladas con CSS Modules y los tokens de `global.css`. `StatusBadge` DEBE (SHALL) aceptar los estados del semáforo Velco (`Atrasado`, `En riesgo`, `Al dia`, `Finalizada` y fallback neutro) y mapearlos a `--bad`, `--warn`, `--ok`, `--done`/neutro; NO DEBE (SHALL NOT) depender de la paleta Tailwind por defecto.

#### Scenario: StatusBadge mapea los cuatro estados

- **WHEN** se renderiza un `StatusBadge` para cada estado `Atrasado`, `En riesgo`, `Al dia` y `Finalizada`
- **THEN** cada uno usa la clase/estilo asociado a su token semántico y muestra una etiqueta legible

#### Scenario: Primitivas sin hexadecimales hardcodeados

- **WHEN** se inspeccionan los `.module.css` de `Button`, `Card` y `StatusBadge`
- **THEN** no contienen literales hexadecimales; referencian variables `var(--...)`
