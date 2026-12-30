<script setup lang="ts">
import { computed } from 'vue'
import esel from '../assets/esel-jung.jpg'
import { ERLAUBTE_NETZE } from '../config'
import { s } from '../store'
import { fuehreAus, ui } from '../ui'
import { verbinde, zuBeispieldaten } from '../wallet'

defineProps<{ startfehler?: string }>()
const falschesNetz = computed(() => !ERLAUBTE_NETZE.includes(s.netz as never))
</script>

<template>
  <div class="verbinden">
    <img :src="esel" alt="Junger Esel auf der Wiese">
    <h1>Goldesel</h1>
    <template v-if="falschesNetz">
      <p role="alert"><b>Dieses Netzwerk unterstützt Goldesel nicht.</b></p>
    </template>
    <template v-else-if="startfehler">
      <p role="alert"><b>Nimiq Pay antwortet nicht.</b> Schließe Goldesel und öffne es noch einmal.</p>
      <p class="klein">{{ startfehler }}</p>
    </template>
    <template v-else>
      <p>Staken, senden und empfangen mit deiner Wallet aus Nimiq Pay. Goldesel sieht deine Adressen und dein Guthaben. Jede Zahlung bestätigst du selbst in Nimiq Pay.</p>
      <p v-if="s.netz === 'mainnet'" class="hinweis"><b>Vorabversion mit echtem Guthaben.</b> Probiere neue Funktionen zuerst mit kleinen Beträgen aus.</p>
      <button class="siegel" :disabled="ui.beschaeftigt" @click="fuehreAus(verbinde)">{{ ui.beschaeftigt ? 'Verbinde …' : 'Mit Nimiq Pay verbinden' }}</button>
    </template>
    <button class="leise" @click="zuBeispieldaten">Erst mit Beispieldaten ansehen</button>
  </div>
</template>
