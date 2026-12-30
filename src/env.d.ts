declare module '*.vue' { import type { DefineComponent } from 'vue'; const c: DefineComponent<{}, {}, any>; export default c }
/** false im Modus "prototyp": dann gibt es nur Beispieldaten und der Code für Nimiq Pay fällt aus dem Build. */
declare const __LIVE__: boolean
