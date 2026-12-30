<script setup lang="ts">
const wert = defineModel<string>({ required: true })
const p = defineProps<{ id: string, titel: string, einheit: string, max: number, fehler?: string, neben?: string }>()
const f = new Intl.NumberFormat('de-DE', { maximumFractionDigits: p.einheit === 'NIM' ? 0 : 2 })
const setze = (anteil: number) => { const k = p.einheit === 'NIM' ? 1 : 100; wert.value = f.format(Math.floor(p.max * anteil * k) / k) }
</script>

<template>
  <div class="feld">
    <label :for="id">{{ titel }}</label>
    <div class="eingabe"><input :id="id" v-model="wert" inputmode="decimal" autocomplete="off" placeholder="0" :aria-invalid="!!fehler" :aria-describedby="`${id}-info`"><span>{{ einheit }}</span></div>
    <p :id="`${id}-info`" :class="{ fehler }" :role="fehler ? 'alert' : undefined">{{ fehler || neben || `Verfügbar: ${f.format(Math.floor(max * 100) / 100)} ${einheit}` }}</p>
    <div class="anteile"><button v-for="a in [0.25, 0.5, 1]" :key="a" type="button" @click="setze(a)">{{ a === 1 ? 'Alles' : `${a * 100} %` }}</button></div>
  </div>
</template>
