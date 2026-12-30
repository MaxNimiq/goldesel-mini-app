<script setup lang="ts">
import { computed, ref } from 'vue'
import Unterseite from '../components/Unterseite.vue'
import Betrag from '../components/Betrag.vue'
import { KURS_NIM, KURS_USDC, s, steuerAuszahlen } from '../store'
import { senden } from '../wallet'
import { eur, istNimiqAdresse, istPolygonAdresse, nim, usdc, zahl } from '../format'
import { bestaetigen, erfolg, gehe, melde, ui } from '../ui'

// Dieselbe Maske sendet NIM und zahlt die USDC-Rücklage aus.
const steuer = ui.seite === 'auszahlen'
const adresse = ref(''), eingabe = ref('')
const n = computed(() => zahl(eingabe.value))
const max = computed(() => steuer ? s.usdc : s.frei)
const text = (x: number) => steuer ? usdc(x) : nim(x)
const wert = computed(() => n.value * (steuer ? KURS_USDC : KURS_NIM))
const fehler = computed(() => n.value > max.value ? `Du hast nur ${text(max.value)}.` : '')
const adresseOk = computed(() => steuer ? istPolygonAdresse(adresse.value) : istNimiqAdresse(adresse.value))
const beispiel = steuer ? `0x${'ab12'.repeat(10)}` : 'NQ07 0000 0000 0000 0000 0000 0000 0000 0000'
function los() {
  const menge = n.value
  bestaetigen({ titel: steuer ? 'Rücklage auszahlen' : 'NIM senden', knopf: 'Senden', zeilen: [['Menge', text(menge)], ['Wert', eur(wert.value)], ['An', adresse.value.trim()]], hinweis: steuer ? 'Dieses Geld ist für deine Steuer gedacht.' : 'Eine Zahlung lässt sich nicht zurückholen.', dann: async () => { const an = adresse.value; steuer ? steuerAuszahlen(menge) : await senden(menge, an); gehe(ui.zurueck); melde(erfolg(`${text(menge)} gesendet.`)) } })
}
</script>

<template>
  <Unterseite :titel="steuer ? 'Steuern auszahlen' : 'Senden'">
    <template v-if="steuer && s.live"><p class="hinweis">Die Steuerrücklage in USDC kommt mit dem nächsten Schritt. Bis dahin gibt es nichts auszuzahlen.</p></template>
    <template v-else>
    <p v-if="steuer" class="hinweis">Schicke die Rücklage an eine Börse, die USDC in Euro auszahlt. Von dort überweist du ans Finanzamt.</p>
    <div class="feld">
      <label for="adresse">{{ steuer ? 'USDC-Adresse auf Polygon' : 'Nimiq-Adresse' }}</label>
      <textarea id="adresse" v-model="adresse" rows="2" autocomplete="off" spellcheck="false" :placeholder="steuer ? '0x…' : 'NQ…'" aria-describedby="adresse-info" />
      <p id="adresse-info" :class="{ fehler: adresse && !adresseOk }">{{ adresse && !adresseOk ? 'Diese Adresse ist nicht gültig. Prüfe sie auf Tippfehler.' : adresseOk ? 'Adresse geprüft' : ' ' }}</p>
      <div v-if="!adresse && !s.live" class="anteile"><button type="button" @click="adresse = beispiel">Beispieladresse einsetzen</button></div>
    </div>
    <Betrag id="menge" v-model="eingabe" titel="Menge" :einheit="steuer ? 'USDC' : 'NIM'" :max="max" :fehler="fehler" />
    <p v-if="n && !fehler && !s.live" class="klein">Das sind {{ eur(wert) }}.</p>
    <p v-if="s.live && s.unterwegs" class="klein">{{ nim(s.unterwegs) }} sind noch unterwegs zu dir und gleich nutzbar.</p>
    <button class="siegel" :disabled="!n || !!fehler || !adresseOk || ui.beschaeftigt" @click="los">Senden</button>
    </template>
  </Unterseite>
</template>
