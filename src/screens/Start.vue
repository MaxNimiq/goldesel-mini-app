<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Rahmen from '../components/Rahmen.vue'
import Esel from '../components/Esel.vue'
import { guthaben, kursgewinn, nimGesamt, offen, offenEur, rewardsBehalten, s, stufe, stufen } from '../store'
import { datum, eur, eurGanz, nim } from '../format'
import { gehe, ui } from '../ui'

const alle = ref(false)
const liste = computed(() => alle.value ? s.vorgaenge : s.vorgaenge.slice(0, 5))
const naechste = computed(() => stufen[stufe.value + 1])
const rewardsNim = computed(() => s.rewards.reduce((x, r) => x + r.nim, 0))
const ganz = (n: number) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(Math.floor(n))
/** In Nimiq Pay stehen NIM statt Euro, bis echte Kurse angebunden sind (Schritt 3). */
const wert = (v: { nim?: number, eur: number }) => s.live ? (v.nim ? `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 }).format(v.nim)} NIM` : '') : eur(v.eur)
onMounted(() => { ui.zurueck = 'start' })
</script>

<template>
  <Rahmen>
    <template #szene><Esel /></template>
    <template #knoepfe>
      <button class="rund links" aria-label="Einstellungen" @click="gehe('einstellungen')" />
      <button class="rund rechts" aria-label="Zur Steuerrücklage" @click="gehe('steuer')" />
    </template>
    <p class="ueber">Guthaben</p>
    <template v-if="s.live">
      <h1 class="summe" :class="{ lang: nimGesamt >= 1e6 }">{{ ganz(nimGesamt) }}<sup class="einheit">NIM</sup></h1>
      <p class="unter">{{ s.unterwegs ? `davon ${nim(s.unterwegs)} unterwegs zu dir` : (s.netz === 'testnet' ? 'Testnet-NIM, ohne Geldwert' : 'Eurowerte folgen im nächsten Schritt') }}</p>
      <dl class="werte">
        <div><dt>Gestakt</dt><dd>{{ s.ketteOk || s.gestakt ? ganz(s.gestakt) : '…' }}</dd></div>
        <div><dt>In der Wallet</dt><dd>{{ ganz(s.frei) }}</dd></div>
        <div><dt>Rewards</dt><dd>{{ s.ketteOk ? ganz(rewardsNim) : '…' }}</dd></div>
      </dl>
    </template>
    <template v-else>
      <h1 class="summe">{{ eurGanz(guthaben) }}<sup>€</sup></h1>
      <p class="unter">{{ nim(nimGesamt) }}</p>
      <dl class="werte">
        <div><dt>Investiert</dt><dd>{{ eurGanz(s.investiert) }} €</dd></div>
        <div><dt>Kursgewinn</dt><dd>{{ eurGanz(kursgewinn) }} €</dd></div>
        <div><dt>Rewards</dt><dd>{{ eurGanz(rewardsBehalten) }} €</dd></div>
      </dl>
    </template>
    <nav class="aktionen" aria-label="Wallet">
      <button @click="gehe('senden')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>Senden</button>
      <button @click="gehe('empfangen')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>Empfangen</button>
      <button @click="gehe('tauschen')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4L4 8l3 4M4 8h15M17 12l3 4-3 4M20 16H5" /></svg>Tauschen</button>
    </nav>
    <button v-if="!s.live && offen.length" class="faellig" @click="gehe('zuruecklegen')">
      <span><b>{{ eur(offenEur) }} für die Steuer zurücklegen</b>aus {{ offen.length }} {{ offen.length === 1 ? 'Reward' : 'Rewards' }}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </button>
    <button v-if="s.live && (s.freigegeben || s.vorgemerkt)" class="faellig" @click="gehe('staken')">
      <span><b>{{ nim(s.freigegeben + s.vorgemerkt) }} sind frei</b>Jetzt in die Wallet holen</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </button>
    <p v-if="s.live && s.ketteOk === false" class="wachstum" role="alert">Dein Stake konnte nicht aus der Blockchain gelesen werden. Guthaben, Senden und Empfangen gehen trotzdem.</p>
    <p v-else class="wachstum"><b>{{ stufen[stufe].name }}</b> mit {{ nim(s.gestakt) }} Stake.<template v-if="naechste"> Nächste Stufe ab {{ nim(naechste.ab) }}.</template></p>
    <h2 class="listentitel">Aktivitäten</h2>
    <p v-if="!s.vorgaenge.length" class="leer">{{ s.live && s.ketteOk === null ? 'Wird geladen …' : 'Noch keine Aktivitäten.' }}</p>
    <ul class="liste">
      <li v-for="v in liste" :key="v.id">
        <i :class="v.nim === undefined || v.art === 'getauscht' ? 'usdc' : 'nim'" aria-hidden="true" />
        <span>{{ v.titel }}<small>{{ datum(v.datum) }}</small></span>
        <span class="rechts">{{ v.art === 'reward' ? '+' : '' }}{{ wert(v) }}<small v-if="v.steuer">Steuer ca. {{ eur(v.steuer) }}</small></span>
      </li>
    </ul>
    <button v-if="s.vorgaenge.length > 5" class="leise" @click="alle = !alle">{{ alle ? 'Weniger zeigen' : 'Alle zeigen' }}</button>
    <div class="fuss"><button class="siegel" @click="gehe('staken')">Staken</button></div>
  </Rahmen>
</template>
