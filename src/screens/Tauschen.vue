<script setup lang="ts">
import { computed, ref } from 'vue'
import Unterseite from '../components/Unterseite.vue'
import Betrag from '../components/Betrag.vue'
import { KURS_NIM, KURS_USDC, TAUSCHGEBUEHR, angebot, s, tauschen } from '../store'
import { eur, nim, prozent, usdc, zahl } from '../format'
import { bestaetigen, gehe, melde, ui } from '../ui'

const nachUsdc = ref(true), eingabe = ref('')
const n = computed(() => zahl(eingabe.value))
const max = computed(() => nachUsdc.value ? s.frei : s.usdc)
const von = (x: number) => nachUsdc.value ? nim(x) : usdc(x)
const nach = (x: number) => nachUsdc.value ? usdc(x) : nim(x)
const fehler = computed(() => n.value > max.value ? `Du hast nur ${von(max.value)}.` : '')
const erhalten = computed(() => angebot(n.value, nachUsdc.value))
const kurs = Math.round(KURS_USDC / KURS_NIM)
function drehen() { nachUsdc.value = !nachUsdc.value; eingabe.value = '' }
function los() {
  const menge = n.value, bekommt = nach(erhalten.value), richtung = nachUsdc.value
  bestaetigen({ titel: 'Tausch bestätigen', knopf: 'Tauschen', zeilen: [['Du gibst', von(menge)], ['Du bekommst', bekommt], ['Gebühr', prozent(TAUSCHGEBUEHR)]], hinweis: richtung ? 'Der Tausch zählt steuerlich als Verkauf und wird für deinen Bericht festgehalten.' : 'Du nutzt dafür Geld aus deiner Steuerrücklage.', dann: () => { tauschen(menge, richtung); gehe(ui.zurueck); melde(`${bekommt} erhalten.`) } })
}
</script>

<template>
  <Unterseite titel="Tauschen">
    <p v-if="s.live" class="hinweis">Der Tausch in USDC kommt mit dem nächsten Schritt.</p>
    <template v-else>
    <Betrag id="tausch" :key="String(nachUsdc)" v-model="eingabe" titel="Du gibst" :einheit="nachUsdc ? 'NIM' : 'USDC'" :max="max" :fehler="fehler" />
    <button class="drehen" aria-label="Richtung wechseln" @click="drehen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4v15M4 15l4 4 4-4M16 20V5M12 9l4-4 4 4" /></svg></button>
    <div class="ergebnis"><span>Du bekommst</span><output for="tausch">{{ nach(fehler ? 0 : erhalten) }}</output><small v-if="n && !fehler">{{ eur(erhalten * (nachUsdc ? KURS_USDC : KURS_NIM)) }}</small></div>
    <dl class="bestand"><div><dt>Beispielkurs</dt><dd>1 USDC = {{ nim(kurs) }}</dd></div><div><dt>Gebühr</dt><dd>{{ prozent(TAUSCHGEBUEHR) }}</dd></div><div><dt>Anbieter</dt><dd>Fastspot</dd></div></dl>
    <p v-if="!nachUsdc" class="hinweis">Deine USDC sind die Steuerrücklage. Tauschst du sie zurück, fehlen sie für die Steuer.</p>
    <button class="siegel" :disabled="!n || !!fehler" @click="los">Tauschen</button>
    </template>
  </Unterseite>
</template>
