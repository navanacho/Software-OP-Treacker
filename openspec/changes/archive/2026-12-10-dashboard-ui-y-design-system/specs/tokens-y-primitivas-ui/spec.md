## ADDED Requirements

### Requirement: Tokens de color y tipografía en `:root`

El sistema DEBE (SHALL) declarar en `:root` de `frontend/src/global.css` los tokens de color, tipografía y espaciado de `Docs/design_system_velco.md` §2–§4: al menos `--bg`, `--surface`, `--head`, `--ink`, `--mute`, `--line`, `--track`, `--yel`, `--accent`, `--ok`, `--warn`, `--bad` y `--done`, además de las familias tipográficas y la franja de precaución. Los valores hexadecimales DEBEN (SHALL) vivir únicamente en este archivo y las pantallas DEBEN (SHALL) consumirlos con `var(--token)`.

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

### Requirement: Primitivas compartidas con `clsx`

El sistema DEBE (SHALL) proveer primitivas reutilizables en `frontend/src/shared/ui/` (como tarjeta KPI, badge de estado, badge de plano, tabla de datos, botón y estado vacío/error), exportadas en PascalCase y tipadas estrictamente. Las variantes de estado DEBEN (SHALL) componerse con `clsx`; los componentes NO DEBEN (SHALL NOT) contener valores hexadecimales ni lógica de negocio.

#### Scenario: Variante de estado compuesta con `clsx`

- **WHEN** se renderiza una primitiva en su variante `ok`, `warn`, `bad` o `done`
- **THEN** la clase resultante incluye el modificador correspondiente componiéndolo con `clsx` sobre su `*.module.css`

#### Scenario: Componentes sin hexadecimales

- **WHEN** se inspeccionan los archivos `*.tsx` de `frontend/src/shared/ui/`
- **THEN** no contienen literales de color hexadecimales ni estilos inline con colores, y usan clases de módulo basadas en `var(--token)`

### Requirement: Clases del prototipo migradas a CSS Modules

Las clases del prototipo `.wrap`, `.card`, `.kpis` y `.st` NO DEBEN (SHALL NOT) existir como clases globales reutilizables en `global.css` ni como utilidades sueltas. Cada componente DEBE (SHALL) declarar sus propias clases en su `*.module.css` con alcance local.

#### Scenario: Sin clases globales del prototipo

- **WHEN** se inspecciona `global.css`
- **THEN** no define `.wrap`, `.card`, `.kpis` ni `.st` como clases globales y las vistas usan clases con hash de su propio `*.module.css`
