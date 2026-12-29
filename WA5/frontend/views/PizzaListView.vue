<script setup>
import OrderFooter from '@/components/OrderFooter.vue'
import { ikoneSastojaka } from '../data/sastojci.js'
import { ref, reactive, onMounted } from 'vue'
import axios from 'axios'
import { addIcons } from 'oh-vue-icons'
import { HiEye } from 'oh-vue-icons/icons'

addIcons(HiEye)

const pizze = ref([])
const svePizze = ref([]) // treba zbog prosljeđivanja u footer za izračun cijena u košarici
const filteri = reactive({ naziv: '', cijena_min: '', cijena_max: '', sort: '' })
const odabrana_pizza = ref(null)

function odaberiPizzu(pizza) {
  odabrana_pizza.value = pizza
  console.log('Odabrana pizza:', pizza)
}

async function fetchPizze() {
  try {
    const response = await axios.get('http://localhost:3000/pizze', { params: filteri })
    pizze.value = response.data
    if (!svePizze.value.length) svePizze.value = response.data // samo prvo dohvaćanje
  } catch (error) {
    console.error('Greška pri dohvaćanju podataka o pizzama:', error)
  }
}

onMounted(() => {
  fetchPizze()
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      odabrana_pizza.value = null // poništavamo odabir pizze
    }
  })
})
</script>

<template>
  <div
    class="mx-auto bg-linear-to-br min-h-screen p-8 bg-[url('/background.png')] bg-cover bg-center bg-no-repeat"
  >
    <form
      @submit.prevent="fetchPizze"
      class="flex justify-center gap-2 mb-8 p-3 rounded-xl bg-slate-700 text-white w-fit mx-auto"
    >
      <input
        v-model="filteri.naziv"
        type="text"
        placeholder="Naziv pizze"
        class="px-3 py-1 rounded-lg bg-slate-600 border border-slate-500"
      />
      <input
        v-model="filteri.cijena_min"
        type="number"
        min="0"
        step="any"
        placeholder="Od €"
        class="w-24 px-3 py-1 rounded-lg bg-slate-600 border border-slate-500"
      />
      <input
        v-model="filteri.cijena_max"
        type="number"
        min="0"
        step="any"
        placeholder="Do €"
        class="w-24 px-3 py-1 rounded-lg bg-slate-600 border border-slate-500"
      />
      <select
        v-model="filteri.sort"
        class="px-3 py-1 rounded-lg bg-slate-600 border border-slate-500"
      >
        <option value="">Bez sortiranja</option>
        <option value="asc">Najjeftinije prvo</option>
        <option value="desc">Najskuplje prvo</option>
      </select>
      <button
        type="submit"
        class="bg-orange-500 font-semibold px-4 py-1 rounded-lg hover:bg-orange-600 transition-all cursor-pointer"
      >
        Traži
      </button>
    </form>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
      <div
        v-for="pizza in pizze"
        :key="pizza._id"
        @click="odaberiPizzu(pizza)"
        :class="[
          'bg-inherit rounded-xl overflow-hidden cursor-pointer transition-all duration-300',
          odabrana_pizza?.naziv === pizza.naziv
            ? 'ring-4 ring-orange-300 shadow-lg shadow-orange-300/50 scale-[1.02]'
            : 'hover:scale-[1.01]',
        ]"
      >
        <div
          class="relative w-full h-48 flex items-center justify-center bg-inherit overflow-hidden rounded-xl"
        >
          <img :src="pizza.slika_url" :alt="pizza.naziv" class="w-full h-full object-cover" />

          <RouterLink
            :to="`/pizze/${pizza.naziv}`"
            @click.stop
            title="Detalji"
            class="absolute top-3 right-3 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-slate-700/80 text-white hover:bg-orange-500 transition-all"
          >
            <v-icon name="hi-eye" scale="1.2" />
          </RouterLink>
        </div>

        <div class="p-6">
          <div class="flex items-center space-x-3 mb-4">
            <h2 class="text-lg font-bold text-orange-500 tracking-wide">{{ pizza.naziv }}</h2>

            <div class="flex space-x-2">
              <div
                v-for="sastojak in pizza.sastojci"
                :key="sastojak"
                class="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-slate-50 font-semibold text-xs"
              >
                <v-icon :name="ikoneSastojaka[sastojak]" />
              </div>
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex justify-between text-gray-700">
              <span class="font-medium">Mala</span>
              <span>€{{ pizza.cijene.mala }}</span>
            </div>

            <div class="flex justify-between text-gray-700">
              <span class="font-medium">Srednja</span>
              <span>€{{ pizza.cijene.srednja }}</span>
            </div>

            <div class="flex justify-between text-gray-700">
              <span class="font-medium">Jumbo</span>
              <span>€{{ pizza.cijene.jumbo }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <OrderFooter
    v-if="odabrana_pizza"
    :odabrana-pizza="odabrana_pizza"
    :sve-pizze="svePizze"
    @close="odabrana_pizza = null"
  />
</template>
