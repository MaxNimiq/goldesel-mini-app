<script setup lang="ts">
import { computed } from 'vue'
import Unterseite from '../components/Unterseite.vue'
import { s, validator, zuruecksetzen } from '../store'
import { gehe, melde } from '../ui'

const satz = computed({ get: () => Math.round(s.satz * 100), set: (n: number) => { s.satz = n / 100; s.rewards.forEach((r) => { if (!r.zurueckgelegt) r.steuer = r.eur * s.satz }) } })
function neu() { zuruecksetzen(); gehe('start'); melde('Beispieldaten zurückgesetzt.') }
</script>

<template>
  <Unterseite titel="Einstellungen">
    <div class="feld">
      <label for="satz">Anteil für die Steuer</label>
      <p class="gross">{{ satz }} %</p>
      <input id="satz" v-model.number="satz" type="range" min="0" max="50" aria-describedby="satz-info">
      <p id="satz-info">Diesen Teil jedes Rewards legst du zurück. Der passende Satz hängt von deinem Einkommen ab. Bereits zurückgelegte Rewards ändern sich nicht.</p>
    </div>
    <dl class="bestand">
      <div><dt>Validator</dt><dd>{{ validator.name }}</dd></div>
      <div><dt>Netzwerk</dt><dd>{{ s.live ? (s.netz === 'testnet' ? 'Nimiq Testnet' : 'Nimiq Mainnet') : 'keines, Beispieldaten' }}</dd></div>
      <div><dt>Wallet</dt><dd>{{ s.live ? 'Nimiq Pay' : 'später Nimiq Pay' }}</dd></div>
      <div v-if="s.live"><dt>Adresse</dt><dd class="eng">{{ s.adresse }}</dd></div>
    </dl>
    <button class="siegel" @click="gehe('start')">Fertig</button>
    <button v-if="!s.live" class="leise" @click="neu">Beispieldaten zurücksetzen</button>
  </Unterseite>
</template>
