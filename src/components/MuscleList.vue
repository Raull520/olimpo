<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { supabase } from '../lib/supabase'

interface Muscle {
  id: number
  nombre: string
  parent_id: number
}

const muscles = ref<Muscle[]>([])
const loading = ref(true)

const handleLogout = async () => {
  await supabase.auth.signOut()
}

const getMuscles = async () => {
  try {
    const { data, error } = await supabase.from('muscles').select('*')
    if (error) throw error
    if (data) muscles.value = data
  } catch (err) {
    console.error('Error cargando el Olimpo:', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  getMuscles()
})
</script>

<template>
  <div class="min-h-screen w-full bg-[#F2F2EB] text-olimpo-blue m-0 p-4 md:p-8 selection:bg-olimpo-gold selection:text-white overflow-x-hidden">
    
    <div class="fixed inset-0 opacity-10 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/marble-reservoir.png')] z-0"></div>

    <nav class="relative z-10 w-full flex justify-between items-center mb-12 border-b-2 border-olimpo-gold/30 pb-6">
      <div class="flex items-center space-x-4">
        <div class="h-12 w-1.5 bg-olimpo-gold shadow-[0_0_15px_rgba(212,175,55,0.4)]"></div>
        <div>
          <h2 class="text-3xl md:text-4xl font-display text-olimpo-blue tracking-[0.15em] uppercase font-black">
            Olimpo
          </h2>
          <p class="text-[11px] text-olimpo-gold font-black uppercase tracking-[0.3em] mt-1">Gestión de Fuerza</p>
        </div>
      </div>
      
      <button @click="handleLogout" 
        class="px-6 py-2.5 bg-olimpo-gold text-white text-[11px] font-black uppercase tracking-widest shadow-md transition-all duration-300 hover:bg-olimpo-gold-hover hover:shadow-lg active:scale-95">
        Cerrar Sesión
      </button>
    </nav>

    <main class="relative z-10 w-full">
      
      <div v-if="loading" class="flex flex-col justify-center items-center h-96 space-y-6">
        <div class="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-olimpo-gold"></div>
        <p class="text-olimpo-gold text-sm font-black uppercase tracking-[0.5em]">Consultando a las Musas...</p>
      </div>

      <div v-else>
        <div class="flex items-center mb-12 space-x-6">
          <h3 class="text-base font-black uppercase tracking-[0.5em] text-olimpo-blue/80">Grupos Musculares</h3>
          <div class="h-[2px] flex-grow bg-gradient-to-r from-olimpo-gold via-olimpo-gold/20 to-transparent"></div>
        </div>
        
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
          <div v-for="muscle in muscles" :key="muscle.id" 
            class="group relative p-8 bg-white border-l-8 border-olimpo-gold shadow-xl transition-all duration-300 hover:shadow-2xl hover:-translate-y-2">
            
            <div class="absolute right-4 top-2 text-olimpo-gold/20 transition-all">
              <span class="text-5xl font-display font-bold">{{ muscle.id }}</span>
            </div>

            <div class="relative z-10">
              <span class="text-[10px] text-olimpo-gold font-black uppercase tracking-widest block mb-3">Anatomía</span>
              <h4 class="text-2xl font-display font-bold text-olimpo-blue mb-6">
                {{ muscle.nombre }}
              </h4>
              
              <button class="w-full py-2 bg-olimpo-gold text-white text-[10px] font-black uppercase tracking-widest shadow-md transition-all hover:bg-olimpo-gold-hover">
                Explorar Ejercicios
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>

    <footer class="relative z-10 w-full mt-32 pt-10 border-t-2 border-olimpo-gold/20 text-center pb-10">
      <div class="flex justify-center space-x-6 mb-4">
        <span class="h-2 w-2 bg-olimpo-gold rotate-45 shadow-[0_0_5px_rgba(212,175,55,0.5)]"></span>
        <span class="h-2 w-2 bg-olimpo-gold rotate-45 shadow-[0_0_5px_rgba(212,175,55,0.5)]"></span>
        <span class="h-2 w-2 bg-olimpo-gold rotate-45 shadow-[0_0_5px_rgba(212,175,55,0.5)]"></span>
      </div>
      <p class="text-[11px] text-olimpo-blue/40 uppercase tracking-[1em] font-black italic">Zeus Authority • 2024</p>
    </footer>

  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&display=swap');

.font-display {
  font-family: 'Cinzel', serif;
}

/* Forzamos el reset para evitar que estilos globales centren la vista */
:deep(body) {
  margin: 0 !important;
  display: block !important;
  width: 100% !important;
}
</style>