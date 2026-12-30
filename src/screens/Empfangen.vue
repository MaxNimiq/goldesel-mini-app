<script setup lang="ts">
import qrcode from 'qrcode-generator'
import Unterseite from '../components/Unterseite.vue'
import { DEMO_ADRESSE, empfangen, s } from '../store'
import { nim } from '../format'
import { gehe, melde } from '../ui'

const adresse = s.live ? s.adresse : DEMO_ADRESSE
const qr = qrcode(0, 'M'); qr.addData(adresse); qr.make()
const svg = qr.createSvgTag({ cellSize: 6, margin: 0, scalable: true })
async function kopieren() {
  try { await navigator.clipboard.writeText(adresse); melde('Adresse kopiert.') }
  catch { melde('Kopieren ging nicht. Halte die Adresse gedrückt und kopiere sie von Hand.') }
}
function simulieren() { empfangen(500_000); gehe('start'); melde(`${nim(500_000)} empfangen.`) }
</script>

<template>
  <Unterseite titel="Empfangen">
    <div class="qr" role="img" :aria-label="s.live ? 'QR-Code deiner Adresse' : 'QR-Code der Beispieladresse'" v-html="svg" />
    <p class="adresse">{{ adresse }}</p>
    <p v-if="s.live" class="hinweis">{{ s.netz === 'testnet' ? 'Das ist deine Adresse im Testnet. Schicke nur Testnet-NIM hierher. ' : '' }}Neue NIM sind kurz „unterwegs“, bis Nimiq Pay sie nutzbar macht.</p>
    <p v-else class="hinweis">Das ist eine ungültige Beispieladresse. Bitte schicke nichts dorthin.</p>
    <button class="siegel" @click="kopieren">Adresse kopieren</button>
    <button v-if="!s.live" class="leise" @click="simulieren">Zahlung über 500.000 NIM simulieren</button>
  </Unterseite>
</template>
