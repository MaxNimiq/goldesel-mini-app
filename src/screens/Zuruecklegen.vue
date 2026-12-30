<script setup lang="ts">
import { computed } from 'vue'
import Unterseite from '../components/Unterseite.vue'
import { KURS_USDC, offen, offenEur, ruecklageNim, s, zuruecklegen } from '../store'
import { datum, eur, nim, usdc } from '../format'
import { bestaetigen, gehe, melde } from '../ui'

const reicht = computed(() => ruecklageNim.value <= s.frei)
function los() {
  const betrag = eur(offenEur.value)
  bestaetigen({ titel: 'Steuer zurücklegen', knopf: 'Tauschen und zurücklegen', zeilen: [['Du gibst', nim(ruecklageNim.value)], ['In die Rücklage', usdc(offenEur.value / KURS_USDC)], ['Wert', betrag]], dann: () => { zuruecklegen(); gehe('steuer'); melde(`${betrag} liegen jetzt in der Burg.`) } })
}
</script>

<template>
  <Unterseite titel="Steuer zurücklegen">
    <template v-if="offen.length">
      <p class="gross">{{ eur(offenEur) }}</p>
      <p class="klein">Dafür tauschst du {{ nim(ruecklageNim) }} in {{ usdc(offenEur / KURS_USDC) }}, inklusive Gebühr.</p>
      <ul class="liste"><li v-for="r in offen" :key="r.id"><i class="nim" aria-hidden="true" /><span>Reward {{ eur(r.eur) }}<small>{{ datum(r.datum) }}</small></span><span class="rechts">{{ eur(r.steuer) }}</span></li></ul>
      <p v-if="!reicht" class="hinweis">In deiner Wallet liegen nur {{ nim(s.frei) }}. Gib zuerst Stake frei oder empfange NIM.</p>
      <button class="siegel" :disabled="!reicht" @click="los">Zurücklegen</button>
      <button class="leise" @click="gehe('start')">Später</button>
    </template>
    <template v-else><p>Alles zurückgelegt. Beim nächsten Reward erinnert dich Goldesel wieder.</p><button class="siegel" @click="gehe('steuer')">Zur Steuerrücklage</button></template>
  </Unterseite>
</template>
