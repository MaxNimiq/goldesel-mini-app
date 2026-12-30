<script setup lang="ts">
import { computed, ref } from 'vue'
import Unterseite from '../components/Unterseite.vue'
import { csv, s } from '../store'
import { eur } from '../format'
import { melde } from '../ui'

const jahre = [...new Set(s.vorgaenge.map(v => v.datum.getFullYear()))]
const jahr = ref(jahre[0])
const text = computed(() => csv(jahr.value))
const imJahr = computed(() => s.rewards.filter(r => r.datum.getFullYear() === jahr.value))
async function kopieren() {
  try { await navigator.clipboard.writeText(text.value); melde('Bericht kopiert. Füge ihn in eine Tabelle ein.') }
  catch { melde('Kopieren ging nicht. Markiere den Text und kopiere ihn von Hand.') }
}
</script>

<template>
  <Unterseite titel="Bericht">
    <div class="umschalter" role="group" aria-label="Jahr"><button v-for="j in jahre" :key="j" :aria-pressed="j === jahr" @click="jahr = j">{{ j }}</button></div>
    <dl class="bestand"><div><dt>Rewards</dt><dd>{{ imJahr.length }}</dd></div><div><dt>Wert beim Erhalt</dt><dd>{{ eur(imJahr.reduce((x, r) => x + r.eur, 0)) }}</dd></div><div><dt>Davon zurückgelegt</dt><dd>{{ eur(imJahr.filter(r => r.zurueckgelegt).reduce((x, r) => x + r.steuer, 0)) }}</dd></div></dl>
    <pre tabindex="0" aria-label="Bericht als CSV">{{ text }}</pre>
    <button class="siegel" @click="kopieren">Bericht kopieren</button>
    <p class="klein">Der Bericht hilft bei der Steuererklärung und ersetzt keine Steuerberatung.</p>
  </Unterseite>
</template>
