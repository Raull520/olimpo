<script setup lang="ts">
import { ref } from 'vue'
import { supabase } from '../lib/supabase'
import { useRouter } from 'vue-router' // Importado

const props = defineProps<{ session: any }>()
const router = useRouter() // Instanciado

const currentDate = new Date()
const monthName = currentDate.toLocaleString('es-ES', { month: 'long' })
const year = currentDate.getFullYear()
const daysInMonth = new Date(year, currentDate.getMonth() + 1, 0).getDate()

const reportedDays = ref([]) 

const handleLogout = async () => {
  await supabase.auth.signOut()
}

// Funciones de navegación
const irAMusculos = () => {
  router.push('/muscles')
}

const irAFeats = () => {
  router.push('/feats')
}

const irAPerfil = () => {
  router.push('/profile')
}

const irAPanteon = () => {
  router.push('/pantheon')
}

const irAAlmacen = () => {
  router.push('/store')
}
</script>

<template>
  <div class="min-h-screen w-full bg-[#F2F2EB] text-olimpo-blue m-0 p-4 md:p-8 selection:bg-olimpo-gold selection:text-white overflow-x-hidden">
    
    <div class="fixed inset-0 opacity-10 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/marble-reservoir.png')] z-0"></div>

    <nav class="relative z-10 w-full flex justify-between items-center mb-12 border-b-2 border-olimpo-gold/20 pb-8">
      <div class="flex items-center space-x-4">
        <div class="h-12 w-1.5 bg-olimpo-gold shadow-[0_0_15px_rgba(212,175,55,0.4)]"></div>
        <div>
          <h2 class="text-3xl md:text-4xl font-display text-olimpo-blue tracking-[0.15em] uppercase font-black">Olimpo</h2>
          <p class="text-[11px] text-olimpo-gold font-black uppercase tracking-[0.3em] mt-1">Nexo Central</p>
        </div>
      </div>
      
      <button @click="handleLogout" 
        class="px-6 py-2.5 bg-olimpo-gold text-white text-[11px] font-black uppercase tracking-widest shadow-md transition-all duration-300 hover:bg-olimpo-gold-hover">
        Cerrar Sesión
      </button>
    </nav>

    <main class="relative z-10 w-full max-w-7xl mx-auto">
      
      <div class="flex justify-end mb-12">
        <div class="w-full max-w-[280px] bg-white border border-olimpo-gold/10 shadow-xl p-4">
          <div class="flex justify-between items-center mb-4 border-b border-olimpo-gold/10 pb-2">
            <span class="text-[10px] font-black uppercase tracking-widest text-olimpo-gold">{{ monthName }}</span>
            <span class="text-[10px] font-black text-olimpo-blue/40">{{ year }}</span>
          </div>
          
          <div class="grid grid-cols-7 gap-px bg-olimpo-gold/10 border border-olimpo-gold/10">
            <div v-for="day in daysInMonth" :key="day" 
              class="aspect-square bg-white flex items-center justify-center text-[9px] font-bold text-olimpo-blue/40 hover:text-olimpo-gold transition-colors">
              {{ day }}
            </div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-10">
        
        <div @click="irAMusculos" 
          class="group relative p-8 bg-white border-l-8 border-olimpo-gold shadow-xl transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 cursor-pointer overflow-hidden">
          <div class="absolute right-4 top-2 text-olimpo-gold/10 transition-colors group-hover:text-olimpo-gold/20">
            <span class="text-6xl font-display font-bold">I</span>
          </div>
          <div class="relative z-10">
            <span class="text-[10px] text-olimpo-gold font-black uppercase tracking-widest block mb-3">Anatomía</span>
            <h4 class="text-2xl font-display font-bold text-olimpo-blue mb-8 leading-tight">Grupos<br/>Musculares</h4>
            <button class="w-full py-3 bg-olimpo-gold text-white text-[10px] font-black uppercase tracking-widest shadow-md transition-all hover:bg-olimpo-gold-hover">
              Explorar Templos
            </button>
          </div>
        </div>

        <div @click="irAFeats" 
          class="group relative p-8 bg-white border-l-8 border-olimpo-gold shadow-xl transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 cursor-pointer overflow-hidden">
          <div class="absolute right-4 top-2 text-olimpo-gold/10 transition-colors group-hover:text-olimpo-gold/20">
            <span class="text-6xl font-display font-bold">II</span>
          </div>
          <div class="relative z-10">
            <span class="text-[10px] text-olimpo-gold font-black uppercase tracking-widest block mb-3">Crónicas</span>
            <h4 class="text-2xl font-display font-bold text-olimpo-blue mb-8 leading-tight">Hazañas<br/>Diarias</h4>
            <button class="w-full py-3 bg-olimpo-gold text-white text-[10px] font-black uppercase tracking-widest shadow-md transition-all hover:bg-olimpo-gold-hover">
              Registrar Batalla
            </button>
          </div>
        </div>

        <div @click="irAPerfil" 
          class="group relative p-8 bg-white border-l-8 border-olimpo-gold shadow-xl transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 cursor-pointer overflow-hidden">
          <div class="absolute right-4 top-2 text-olimpo-gold/10 transition-colors group-hover:text-olimpo-gold/20">
            <span class="text-6xl font-display font-bold">III</span>
          </div>
          <div class="relative z-10">
            <span class="text-[10px] text-olimpo-gold font-black uppercase tracking-widest block mb-3">Estado</span>
            <h4 class="text-2xl font-display font-bold text-olimpo-blue mb-8 leading-tight">Mi<br/>Perfil</h4>
            <button class="w-full py-3 bg-olimpo-gold text-white text-[10px] font-black uppercase tracking-widest shadow-md transition-all hover:bg-olimpo-gold-hover">
              Ver Atributos
            </button>
          </div>
        </div>

        <div @click="irAPanteon" 
          class="group relative p-8 bg-white border-l-8 border-olimpo-gold shadow-xl transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 cursor-pointer overflow-hidden">
          <div class="absolute right-4 top-2 text-olimpo-gold/10 transition-colors group-hover:text-olimpo-gold/20">
            <span class="text-6xl font-display font-bold">IV</span>
          </div>
          <div class="relative z-10">
            <span class="text-[10px] text-olimpo-gold font-black uppercase tracking-widest block mb-3">Ranking</span>
            <h4 class="text-2xl font-display font-bold text-olimpo-blue mb-8 leading-tight">Panteón De<br/>Dioses</h4>
            <button class="w-full py-3 bg-olimpo-gold text-white text-[10px] font-black uppercase tracking-widest shadow-md transition-all hover:bg-olimpo-gold-hover">
              Consultar Ranking
            </button>
          </div>
        </div>

        <div @click="irAAlmacen" 
          class="group relative p-8 bg-white border-l-8 border-olimpo-gold shadow-xl transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 cursor-pointer overflow-hidden">
          <div class="absolute right-4 top-2 text-olimpo-gold/10 transition-colors group-hover:text-olimpo-gold/20">
            <span class="text-6xl font-display font-bold">IV</span>
          </div>
          <div class="relative z-10">
            <span class="text-[10px] text-olimpo-gold font-black uppercase tracking-widest block mb-3">Recursos</span>
            <h4 class="text-2xl font-display font-bold text-olimpo-blue mb-8 leading-tight">Almacén<br/>Olimpico</h4>
            <button class="w-full py-3 bg-olimpo-gold text-white text-[10px] font-black uppercase tracking-widest shadow-md transition-all hover:bg-olimpo-gold-hover">
              Revisar el Almacén
            </button>
          </div>
        </div>

      </div>
    </main>

    <footer class="relative z-10 w-full mt-24 pt-10 border-t-2 border-olimpo-gold/20 text-center pb-12">
      <div class="flex justify-center space-x-6 mb-4">
        <span class="h-2 w-2 bg-olimpo-gold rotate-45 shadow-[0_0_5px_rgba(212,175,55,0.5)]"></span>
        <span class="h-2 w-2 bg-olimpo-gold rotate-45 shadow-[0_0_5px_rgba(212,175,55,0.5)]"></span>
        <span class="h-2 w-2 bg-olimpo-gold rotate-45 shadow-[0_0_5px_rgba(212,175,55,0.5)]"></span>
      </div>
      <p class="text-[11px] text-olimpo-blue/40 uppercase tracking-[1em] font-black">Monte Olimpo</p>
    </footer>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&display=swap');
.font-display { font-family: 'Cinzel', serif; }

.grid-cols-7 {
  display: grid !important;
  grid-template-columns: repeat(7, 1fr) !important;
}
</style>