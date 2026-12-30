// Stellen, die sich je Netzwerk unterscheiden. Die Validator-Liste kommt von Nimiqs Validators-API
// (github.com/nimiq/validators-api). Eine eigene API lässt sich hier eintragen.
export type Netz = 'mainnet' | 'testnet'

export const VALIDATOREN_API: Record<Netz, string> = {
  testnet: 'https://validators-api-test.je-cf9.workers.dev/api/v1/validators',
  mainnet: 'https://validators-api-main.je-cf9.workers.dev/api/v1/validators',
}
/** Seed-Knoten fürs Testnet, wie im README von @nimiq/core. Mainnet nutzt die eingebaute Liste. */
export const TESTNET_SEEDS = ['/dns4/seed1.pos.nimiq-testnet.com/tcp/8443/wss']

/** Netze, mit denen sich Goldesel verbindet. Im Mainnet bewegt jede bestätigte Transaktion echtes Guthaben. */
export const ERLAUBTE_NETZE: Netz[] = ['mainnet', 'testnet']

export const LUNA = 100_000
/** Kleinster Stake laut Nimiq-Protokoll. */
export const MINDEST_STAKE = 100
