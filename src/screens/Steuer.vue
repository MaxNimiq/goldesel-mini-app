<script setup lang="ts">
import { onMounted } from 'vue'
import Rahmen from '../components/Rahmen.vue'
import burg from '../assets/burg.jpg'
import iconEsel from '../assets/icon-esel.png'
import { deckung, offen, offenEur, ruecklage, s, steuerErwartet } from '../store'
import { datum, eur, eurGanz, prozent, usdc } from '../format'
import { gehe, ui } from '../ui'
const nimGenau = (n: number) => `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 }).format(n)} NIM`
onMounted(() => { ui.zurueck = 'steuer' })
</script>

<template>
  <Rahmen>
    <template #szene><img class="bild" :src="burg" alt="Burg, in der die Steuerrücklage liegt"><span v-if="!s.live" class="deckung">{{ prozent(Math.floor(deckung * 100) / 100) }} zurückgelegt</span></template>
    <template #knoepfe>
      <button class="rund links" aria-label="Zurück zum Esel" @click="gehe('start')"><img :src="iconEsel" alt=""></button>
      <button v-if="!s.live" class="rund rechts" aria-label="Bericht exportieren" @click="gehe('export')" />
    </template>
    <template v-if="s.live">
      <p class="ueber">Steuerrücklage</p>
      <h1 class="summe">0<sup>€</sup></h1>
      <p class="hinweis rand">Die Rücklage in USDC kommt mit dem nächsten Schritt. Bis dahin siehst du hier deine Rewards.</p>
      <h2 class="listentitel">Deine Rewards</h2>
      <p v-if="!s.rewards.length" class="leer">{{ s.ketteOk === null ? 'Wird geladen …' : 'Noch keine Rewards. Der erste kommt nach dem Staken.' }}</p>
      <ul class="liste">
        <li v-for="r in s.rewards.slice(0, 30)" :key="r.id"><i class="nim" aria-hidden="true" /><span>Staking-Reward<small>{{ datum(r.datum) }}</small></span><span class="rechts">+{{ nimGenau(r.nim) }}</span></li>
      </ul>
    </template>
    <template v-else>
    <p class="ueber">Steuerrücklage</p>
    <h1 class="summe">{{ eurGanz(ruecklage) }}<sup>€</sup></h1>
    <p class="unter">{{ usdc(s.usdc) }}</p>
    <p class="erwartet">Voraussichtliche Steuer: <b>{{ eur(steuerErwartet) }}</b></p>
    <button v-if="offen.length" class="faellig" @click="gehe('zuruecklegen')">
      <span><b>{{ eur(offenEur) }} fehlen noch</b>Jetzt in USDC tauschen</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </button>
    <h2 class="listentitel">Steuer je Reward</h2>
    <ul class="liste">
      <li v-for="r in s.rewards.slice(0, 12)" :key="r.id">
        <i class="nim" aria-hidden="true" />
        <span>Reward {{ eur(r.eur) }}<small>{{ datum(r.datum) }}</small></span>
        <span class="rechts">{{ eur(r.steuer) }}<small>{{ r.zurueckgelegt ? 'Zurückgelegt' : 'Offen' }}</small></span>
      </li>
    </ul>
    <button class="leise" @click="gehe('export')">Bericht für die Steuererklärung</button>
    <p class="klein">Schätzung mit deinem Satz von {{ prozent(s.satz) }}. Keine Steuerberatung.</p>
    <div class="fuss"><button class="siegel" @click="gehe('auszahlen')">Steuern auszahlen</button></div>
    </template>
  </Rahmen>
</template>
