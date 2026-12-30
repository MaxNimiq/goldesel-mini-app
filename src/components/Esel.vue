<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { stufe, stufen } from '../store'
import { ui } from '../ui'
import jung from '../assets/esel-jung.jpg'
import gross from '../assets/esel-gross.jpg'
import satteltaschen from '../assets/esel-satteltaschen.jpg'
import koerbe from '../assets/esel-koerbe.jpg'

// Bild je Stufe, dazu wo die Münzen starten und landen (Prozent der Szene).
const bilder = [
  { src: jung, x: 62, y: 58, boden: 80 },
  { src: gross, x: 66, y: 52, boden: 82 },
  { src: satteltaschen, x: 80, y: 62, boden: 91 },
  { src: koerbe, x: 77, y: 62, boden: 91 },
]
const bild = computed(() => bilder[stufe.value])
interface Muenze { id: number, dx: number, dy: number, warte: number }
const muenzen = ref<Muenze[]>([])
let id = 0
watch(() => ui.goldregen, (n) => {
  if (!n) return
  const neu = Array.from({ length: 26 }, (_, i) => ({ id: ++id, dx: (Math.random() - 0.25) * 16, dy: Math.random() * 6 - 3, warte: i * 70 }))
  muenzen.value = neu
  window.setTimeout(() => { if (muenzen.value === neu || muenzen.value[0]?.id === neu[0].id) muenzen.value = [] }, 6500)
}, { immediate: true })
</script>

<template>
  <Transition name="stufe"><img :key="stufe" class="bild" :src="bild.src" :alt="`${stufen[stufe].name} auf der Wiese`"></Transition>
  <i v-for="m in muenzen" :key="m.id" class="muenze" aria-hidden="true" :style="{ left: `${bild.x}%`, top: `${bild.y}%`, '--dx': `${m.dx}cqw`, '--dy': `${(bild.boden - bild.y) * 0.65 + m.dy}cqw`, animationDelay: `${m.warte}ms` }" />
</template>
