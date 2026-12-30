export type Charge = number

declare module 'claude-code' {
  interface PluginState {
    poraque: { charge: Charge; isHidden: boolean; tick: number }
  }
}
