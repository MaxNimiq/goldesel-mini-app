<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { fuehreAus, gehe, melde, ui } from './ui'
import { s, wocheWeiter } from './store'
import { starte } from './wallet'
import { eur } from './format'
import Start from './screens/Start.vue'
import Steuer from './screens/Steuer.vue'
import Staken from './screens/Staken.vue'
import Senden from './screens/Senden.vue'
import Empfangen from './screens/Empfangen.vue'
import Tauschen from './screens/Tauschen.vue'
import Zuruecklegen from './screens/Zuruecklegen.vue'
import Einstellungen from './screens/Einstellungen.vue'
import Export from './screens/Export.vue'
import Verbinden from './screens/Verbinden.vue'
import Bestaetigung from './components/Bestaetigung.vue'

const seiten: Record<string, any> = { start: Start, steuer: Steuer, staken: Staken, senden: Senden, auszahlen: Senden, empfangen: Empfangen, tauschen: Tauschen, zuruecklegen: Zuruecklegen, einstellungen: Einstellungen, export: Export }
const bereit = ref(false)
const startfehler = ref('')
// In Nimiq Pay kommt zuerst die Seite zum Verbinden. Erst ein Tipp dort öffnet den Dialog der Wallet.
const seite = computed(() => s.live && !s.verbunden ? Verbinden : seiten[ui.seite])
const istPrototyp = !__LIVE__

onMounted(async () => {
  try { await starte() }
  catch (e) { startfehler.value = e instanceof Error ? e.message : String(e) }
  bereit.value = true
})

function weiter() {
  const r = wocheWeiter()
  if (ui.seite !== 'start') gehe('start')
  if (r) { ui.goldregen++; melde(`Eine Woche später: Reward über ${eur(r.eur)}`) }
  else melde('Eine Woche später: Ohne Stake gibt es keinen Reward.')
}
</script>

<template>
  <div class="app" :aria-busy="ui.beschaeftigt">
    <div v-if="s.live" class="demo"><span>{{ s.netz === 'testnet' ? 'Testnet · NIM ohne Geldwert' : 'Vorabversion · echtes Guthaben' }}</span><span v-if="s.verbunden" class="status">{{ s.ketteOk === null ? 'Lädt …' : s.ketteOk ? 'Verbunden' : 'Stake nicht lesbar' }}</span></div>
    <div v-else class="demo"><span>{{ istPrototyp ? 'Prototyp mit Beispieldaten' : 'Beispieldaten · nicht in Nimiq Pay' }}</span><button @click="weiter">Woche vorspulen</button></div>
    <main v-if="bereit"><component :is="seite" :key="s.live && !s.verbunden ? 'verbinden' : ui.seite" v-bind="s.live && !s.verbunden ? { startfehler } : {}" /></main>
    <main v-else class="laedt" role="status">Goldesel startet …</main>
    <Transition name="auf"><div v-if="ui.meldung" class="meldung" role="status">{{ ui.meldung }}</div></Transition>
    <Bestaetigung />
  </div>
</template>
