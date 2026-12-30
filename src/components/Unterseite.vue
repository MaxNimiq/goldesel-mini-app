<script setup lang="ts">
import { gehe, ui } from '../ui'
defineProps<{ titel: string }>()
</script>

<template>
  <div class="unterseite">
    <header><button class="zurueck" aria-label="Zurück" @click="gehe(ui.zurueck)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button><h1>{{ titel }}</h1></header>
    <div class="inhalt"><slot /></div>
  </div>
</template>
