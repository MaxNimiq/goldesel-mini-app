<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { fuehreAus, melde, ui } from '../ui'

const dialog = ref<HTMLDialogElement>()
watch(() => ui.bestaetigung, async (b) => { await nextTick(); if (b && !dialog.value?.open) dialog.value?.showModal() })
function ja() { const b = ui.bestaetigung; dialog.value?.close(); if (b) void fuehreAus(b.dann) }
function nein() { dialog.value?.close(); melde('Abgebrochen. Es wurde nichts gesendet.') }
</script>

<template>
  <dialog ref="dialog" aria-labelledby="b-titel" @close="ui.bestaetigung = null" @cancel.prevent="nein">
    <template v-if="ui.bestaetigung">
      <small>Hier fragt später Nimiq Pay nach</small>
      <h2 id="b-titel">{{ ui.bestaetigung.titel }}</h2>
      <dl><div v-for="[k, v] in ui.bestaetigung.zeilen" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></div></dl>
      <p v-if="ui.bestaetigung.hinweis" class="hinweis">{{ ui.bestaetigung.hinweis }}</p>
      <button class="siegel" @click="ja">{{ ui.bestaetigung.knopf }}</button>
      <button class="leise" @click="nein">Abbrechen</button>
    </template>
  </dialog>
</template>
