<script setup lang="ts">
import { computed, ref } from 'vue'
import Unterseite from '../components/Unterseite.vue'
import Betrag from '../components/Betrag.vue'
import { MINDEST_STAKE } from '../config'
import { KURS_NIM, rewardNachGebuehr, s, validator } from '../store'
import { eur, nim, prozent, zahl } from '../format'
import { bestaetigen, erfolg, fuehreAus, gehe, melde, ui } from '../ui'
import { abholen, freigeben, neuLaden, staken, validatorWechseln, wiederStaken } from '../wallet'

const modus = ref<'staken' | 'freigeben'>('staken')
const eingabe = ref('')
const wahl = ref(s.wechselZiel || s.validator || s.validatoren[0]?.id || '')
const n = computed(() => zahl(eingabe.value))
const max = computed(() => modus.value === 'staken' ? s.frei : s.gestakt)
/** In Nimiq Pay braucht jede Aktion den Stand aus der Blockchain. */
const gesperrt = computed(() => ui.beschaeftigt || (s.live && s.ketteOk !== true))
/** Stake nicht lesbar: Staken geht nur, wenn der Nutzer sagt, dass er hier noch keinen Stake hat, oder ihn hier selbst angelegt hat. */
const erstes = ref(false)
const blind = computed(() => s.live && s.ketteOk === false)
const stakenGesperrt = computed(() => ui.beschaeftigt || (s.live && s.ketteOk === null) || (blind.value && !s.hatStaker && !erstes.value))
const gewaehlt = computed(() => s.validatoren.find(v => v.id === wahl.value) ?? validator.value)
const wechsel = computed(() => !!wahl.value && wahl.value !== s.validator && (s.hatStaker || !s.live) && s.gestakt + s.inFreigabe + s.freigegeben > 0)
const wartend = computed(() => s.inFreigabe + s.freigegeben)
const fehler = computed(() => {
  if (!n.value) return ''
  if (n.value > max.value) return `Du hast nur ${nim(max.value)}.`
  if (!s.live) return ''
  if (modus.value === 'staken' && !s.hatStaker && n.value < MINDEST_STAKE) return `Der erste Stake muss mindestens ${nim(MINDEST_STAKE)} betragen.`
  const rest = s.gestakt - n.value
  if (modus.value === 'freigeben' && rest >= 1 && rest < MINDEST_STAKE) return `Es müssen ${nim(MINDEST_STAKE)} gestakt bleiben. Oder du gibst alles frei.`
  return ''
})
const prognose = computed(() => (s.gestakt + (fehler.value || modus.value !== 'staken' ? 0 : n.value)) * rewardNachGebuehr(gewaehlt.value))
const freiAb = computed(() => s.freiAb?.toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))
function setze(m: 'staken' | 'freigeben') { modus.value = m; eingabe.value = '' }

function los() {
  const menge = n.value, v = gewaehlt.value
  if (modus.value === 'staken') {
    bestaetigen({ titel: 'NIM staken', knopf: 'Staken', zeilen: [['Menge', nim(menge)], ['Wert', eur(menge * KURS_NIM)], ['Validator', v.name], ['Gebühr des Validators', v.gebuehr === null ? 'unbekannt' : prozent(v.gebuehr)]], hinweis: 'Rewards sind nicht garantiert.', dann: async () => { await staken(menge, v.id); gehe('start'); melde(erfolg(`${nim(menge)} gestakt. Der Esel hat gefressen.`)) } })
  }
  else {
    bestaetigen({ titel: 'Stake freigeben', knopf: 'Freigeben', zeilen: [['Menge', nim(menge)], ['Verfügbar', 'nach der Wartezeit']], hinweis: 'Für diese NIM gibt es ab jetzt keine Rewards mehr.', dann: async () => { await freigeben(menge); eingabe.value = ''; melde(erfolg('Freigabe gestartet.')) } })
  }
}
function wechseln() {
  const v = gewaehlt.value
  bestaetigen({ titel: 'Validator wechseln', knopf: 'Wechseln', zeilen: [['Bisher', validator.value.name], ['Neu', v.name], ['Stake', nim(s.gestakt)]], dann: async () => {
    const ergebnis = await validatorWechseln(v.id)
    melde(ergebnis === 'vorbereitet' ? `Dein Stake wird freigegeben. Danach kannst du zu ${v.name} wechseln.` : erfolg(`Dein Stake liegt jetzt bei ${v.name}.`))
  } })
}
function auszahlen() {
  const menge = s.vorgemerkt || s.freigegeben
  bestaetigen({ titel: 'Freigegebene NIM abholen', knopf: 'Abholen', zeilen: [['Menge', nim(menge)]], dann: async () => { await abholen(); melde(erfolg('Die NIM sind wieder in deiner Wallet.')) } })
}
</script>

<template>
  <Unterseite titel="Staken">
    <p v-if="s.live && s.ketteOk === null" class="hinweis" role="status">Dein Stake wird aus der Blockchain geladen. Das kann beim ersten Mal eine Minute dauern.</p>
    <div v-else-if="s.live && s.ketteOk === false" class="hinweis" role="alert">Dein Stake konnte nicht gelesen werden. <button class="leise" @click="neuLaden">Noch einmal versuchen</button>
      <label v-if="!s.hatStaker" class="haken"><input v-model="erstes" type="checkbox"> <span>Ich habe mit dieser Wallet noch nie gestakt und möchte jetzt zum ersten Mal staken.</span></label>
      <span v-else>Angezeigt wird, was du hier gestakt hast. Freigeben geht erst, wenn der Stake wieder lesbar ist.</span>
      <small v-if="s.ketteFehler" class="grund">Grund: {{ s.ketteFehler }}</small>
    </div>
    <dl class="bestand">
      <div><dt>Gestakt</dt><dd>{{ nim(s.gestakt) }}</dd></div>
      <div v-if="s.gestakt || s.hatStaker"><dt>Validator</dt><dd>{{ validator.name }}</dd></div>
      <div><dt>In der Wallet</dt><dd>{{ nim(s.frei) }}</dd></div>
      <div v-if="s.inFreigabe"><dt>Wartet auf Freigabe</dt><dd>{{ nim(s.inFreigabe) }}<small v-if="freiAb">frei ab ca. {{ freiAb }}</small></dd></div>
      <div v-if="s.live && s.vorgemerkt"><dt>Zur Auszahlung vorgemerkt</dt><dd>{{ nim(s.vorgemerkt) }}</dd></div>
    </dl>

    <template v-if="s.live">
      <button v-if="s.vorgemerkt" class="faellig" :disabled="gesperrt" @click="auszahlen"><span><b>{{ nim(s.vorgemerkt) }} in die Wallet holen</b>Schritt 2 von 2</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
      <button v-else-if="s.freigegeben" class="faellig" :disabled="gesperrt" @click="auszahlen"><span><b>{{ nim(s.freigegeben) }} zur Auszahlung vormerken</b>Schritt 1 von 2, die Wartezeit ist vorbei</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
      <button v-if="wartend" class="leise" :disabled="gesperrt" @click="fuehreAus(async () => { await wiederStaken(); melde(erfolg('')) })">Doch wieder staken</button>
    </template>
    <button v-else-if="s.freigegeben" class="faellig" @click="auszahlen"><span><b>{{ nim(s.freigegeben) }} abholen</b>Die Freigabe ist abgeschlossen</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>

    <div class="umschalter" role="group" aria-label="Aktion">
      <button :aria-pressed="modus === 'staken'" @click="setze('staken')">Staken</button>
      <button :aria-pressed="modus === 'freigeben'" @click="setze('freigeben')">Freigeben</button>
    </div>
    <Betrag id="stake" v-model="eingabe" :titel="modus === 'staken' ? 'Wie viel NIM staken?' : 'Wie viel NIM freigeben?'" einheit="NIM" :max="max" :fehler="fehler" />
    <template v-if="modus === 'staken'">
      <fieldset class="validatoren">
        <legend>Validator</legend>
        <p v-if="s.validatorenFehler" class="hinweis" role="alert">Die Liste der Validatoren konnte nicht geladen werden.</p>
        <p v-else-if="!s.validatoren.length" class="klein">Validatoren werden geladen …</p>
        <label v-for="v in s.validatoren" :key="v.id">
          <input v-model="wahl" type="radio" name="validator" :value="v.id">
          <span><b>{{ v.name }}</b><small>{{ v.auszahlung === 'direkt' ? 'Rewards kommen in die Wallet' : 'Rewards erhöhen den Stake' }}{{ v.takt ? `, ${v.takt}` : '' }}</small><small>Gebühr {{ v.gebuehr === null ? 'unbekannt' : prozent(v.gebuehr) }}{{ v.vertrauen === null ? '' : `, Vertrauenswert ${prozent(v.vertrauen)}` }}</small></span>
          <span class="rechts"><b>ca. {{ prozent(rewardNachGebuehr(v)) }}</b><small>Reward im Jahr</small></span>
        </label>
      </fieldset>
      <p v-if="gewaehlt.auszahlung === 'stake'" class="hinweis">Bei {{ gewaehlt.name }} landen Rewards im Stake. Für die Steuerrücklage nutzt du dann NIM aus der Wallet.</p>
      <p v-if="s.live && wechsel && s.gestakt" class="hinweis">Für einen Wechsel zu {{ gewaehlt.name }} wird erst dein ganzer Stake freigegeben. Während der Wartezeit gibt es keine Rewards. Danach bestätigst du hier den Wechsel.</p>
      <p v-else-if="s.live && wechsel && s.inFreigabe" class="hinweis">Der Wechsel zu {{ gewaehlt.name }} geht, sobald die Wartezeit vorbei ist{{ freiAb ? `, ca. ${freiAb}` : '' }}.</p>
      <p class="klein">Mit deinem Stake wären das ca. {{ nim(prognose) }}{{ s.live ? '' : ` (${eur(prognose * KURS_NIM)})` }} im Jahr. Nicht garantiert.</p>
    </template>
    <template v-else>
      <p class="hinweis">Freigegebene NIM sind erst nach einer Wartezeit verfügbar. {{ s.live ? 'Sie endet eine Epoche nach dem nächsten Wahlblock. Den genauen Zeitpunkt siehst du danach hier.' : 'Im Prototyp dauert sie bis zum nächsten Vorspulen.' }}</p>
      <p v-if="s.live && wartend" class="hinweis">Für die {{ nim(wartend) }}, die schon freigegeben sind, beginnt die Wartezeit dabei neu.</p>
    </template>
    <button v-if="modus === 'staken' && !n && wechsel" class="siegel" :disabled="gesperrt || (s.live && !s.gestakt && !!s.inFreigabe)" @click="wechseln">{{ s.live && s.gestakt ? 'Wechsel vorbereiten' : 'Validator wechseln' }}</button>
    <button v-else class="siegel" :disabled="!n || !!fehler || (modus === 'staken' ? stakenGesperrt : gesperrt) || (modus === 'staken' && !wahl) || (modus === 'staken' && s.live && wechsel)" @click="los">{{ modus === 'staken' ? 'Staken' : 'Freigeben' }}</button>
    <p v-if="modus === 'staken' && s.live && wechsel && n" class="klein">Neuer Stake geht zu deinem jetzigen Validator {{ validator.name }}. Wähle ihn aus oder wechsle zuerst.</p>
  </Unterseite>
</template>
