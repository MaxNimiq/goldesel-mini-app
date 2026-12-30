<script setup lang="ts">
import rahmen from '../assets/rahmen.png'
import ecke from '../assets/ecke.png'
import lotus from '../assets/lotus.png'
</script>

<template>
  <div class="buehne">
    <div class="szene"><slot name="szene" /></div>
    <img class="rahmen" :src="rahmen" alt="">
    <slot name="knoepfe" />
  </div>
  <section class="tafel">
    <img class="ecke" :src="ecke" alt=""><img class="ecke rechts" :src="ecke" alt=""><img class="lotus" :src="lotus" alt="">
    <slot />
  </section>
</template>
