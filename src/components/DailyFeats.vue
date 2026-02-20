<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'

const router = useRouter()
const props = defineProps<{ session: any }>() // Recibimos la sesión para el user_id

const viewMonth = ref(0)
const viewYear = ref(2026)
const loading = ref(false)

const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const years = Array.from({ length: 10 }, (_, i) => 2026 + i)

// Aquí guardaremos los logs: { "2026-02-20": { muscles: ["Espalda"] } }
const featsData = ref<Record<string, any>>({})

// FUNCIÓN PARA TRAER DATOS DE SUPABASE
const getFeats = async () => {
  if (!props.session?.user?.id) return
  
  loading.value = true
  try {
    // Calculamos el rango del mes para no traer toda la base de datos
    const firstDay = `${viewYear.value}-${(viewMonth.value + 1).toString().padStart(2, '0')}-01`
    const lastDay = `${viewYear.value}-${(viewMonth.value + 1).toString().padStart(2, '0')}-31`

    const { data, error } = await supabase
      .from('daily_logs') // Asegúrate de que este sea el nombre de tu tabla
      .select('fecha, muscles') // 'muscles' sería un array de nombres o IDs
      .eq('user_id', props.session.user.id) // FILTRO POR USUARIO
      .gte('fecha', firstDay)
      .lte('fecha', lastDay)

    if (error) throw error

    // Transformamos el array de Supabase en un objeto de acceso rápido por fecha
    const formatted: Record<string, any> = {}
    data?.forEach(log => {
      formatted[log.fecha] = { muscles: log.muscles }
    })
    
    featsData.value = formatted
  } catch (err: any) {
    console.error("Error cargando hazañas:", err.message)
  } finally {
    loading.value = false
  }
}

// Recargar datos cuando cambie el mes o el año
watch([viewMonth, viewYear], getFeats)

onMounted(getFeats)

// --- Lógica de días (sin cambios) ---
const daysInMonth = computed(() => new Date(viewYear.value, viewMonth.value + 1, 0).getDate())
const firstDayOfMonth = computed(() => new Date(viewYear.value, viewMonth.value, 1).getDay())

const formatDate = (day: number) => {
  const m = (viewMonth.value + 1).toString().padStart(2, '0')
  const d = day.toString().padStart(2, '0')
  return `${viewYear.value}-${m}-${d}`
}

const prevMonth = () => {
  if (viewMonth.value === 0) { if (viewYear.value > 2026) { viewYear.value--; viewMonth.value = 11; } }
  else { viewMonth.value--; }
}

const nextMonth = () => {
  if (viewMonth.value === 11) { viewYear.value++; viewMonth.value = 0; }
  else { viewMonth.value++; }
}
</script>

<template>
  <div class="min-h-screen bg-[#F2F2EB] p-4 md:p-8 relative selection:bg-olimpo-gold selection:text-white">
    
    <header class="max-w-7xl mx-auto flex justify-between items-center mb-10 border-b-2 border-olimpo-gold/20 pb-8">
      
      <div class="flex items-center space-x-4 cursor-pointer" @click="router.push('/')">
        <div class="h-12 w-1.5 bg-olimpo-gold shadow-[0_0_15px_rgba(212,175,55,0.4)]"></div>
        <div class="text-left">
          <h2 class="text-3xl font-display font-black text-olimpo-blue uppercase tracking-widest leading-none">Hazañas Diarias</h2>
          <p class="text-[10px] text-olimpo-gold font-black uppercase tracking-[0.3em] mt-2">Crónicas del Olimpo</p>
        </div>
      </div>

      <div class="flex items-center space-x-2">
        <button @click="prevMonth" class="text-olimpo-gold p-2 hover:scale-110 transition-transform">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M15 19l-7-7 7-7" /></svg>
        </button>
        
        <div class="flex space-x-2">
          <select v-model="viewMonth" class="custom-select w-32 bg-white border-2 border-olimpo-gold/30 text-olimpo-blue font-black uppercase text-[11px] p-2 outline-none focus:border-olimpo-gold transition-all cursor-pointer">
            <option v-for="(m, i) in months" :key="m" :value="i">{{ m }}</option>
          </select>
          
          <select v-model="viewYear" class="custom-select w-32 bg-white border-2 border-olimpo-gold/30 text-olimpo-blue font-black uppercase text-[11px] p-2 outline-none focus:border-olimpo-gold transition-all cursor-pointer">
            <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
          </select>
        </div>

        <button @click="nextMonth" class="text-olimpo-gold p-2 hover:scale-110 transition-transform">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
    </header>

    <div class="max-w-7xl mx-auto grid grid-cols-7 gap-px bg-olimpo-gold/20 border-2 border-olimpo-gold/30 shadow-2xl rounded-sm overflow-hidden">
      
      <div v-for="d in ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb']" :key="d" 
        class="bg-white border-b border-olimpo-gold/20 text-olimpo-blue text-[11px] font-black uppercase py-4 text-center tracking-[0.2em]">
        {{ d }}
      </div>

      <div v-for="e in firstDayOfMonth" :key="'e'+e" class="bg-[#EBEBE4]/30 h-36"></div>

      <div v-for="day in daysInMonth" :key="day" 
        :class="[
          'h-36 p-3 flex flex-col transition-all duration-300 relative group border border-olimpo-gold/5',
          featsData[formatDate(day)] ? 'bg-olimpo-gold/10' : 'bg-white hover:bg-[#FDFDFB]'
        ]">
        
        <span :class="['font-black text-lg leading-none', featsData[formatDate(day)] ? 'text-olimpo-gold' : 'text-olimpo-blue/20']">
          {{ day }}
        </span>

        <div class="flex-1 flex flex-col items-center justify-center text-center">
          <template v-if="featsData[formatDate(day)]">
            <div class="flex flex-wrap justify-center gap-1">
              <span v-for="m in featsData[formatDate(day)].muscles" :key="m" 
                class="text-[9px] font-black uppercase bg-olimpo-blue text-white px-2 py-0.5">
                {{ m }}
              </span>
            </div>
          </template>
          <template v-else>
            <span class="text-[9px] font-bold text-olimpo-blue/30 uppercase tracking-tighter leading-tight">Agregar rutina<br>de este día</span>
          </template>
        </div>

        <div class="flex justify-center space-x-2 mt-auto pt-2 border-t border-olimpo-gold/10 opacity-0 group-hover:opacity-100 transition-opacity">
          <template v-if="featsData[formatDate(day)]">
            <button class="p-1.5 text-olimpo-blue hover:text-olimpo-gold transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
            </button>
            <button class="p-1.5 text-olimpo-blue hover:text-olimpo-gold transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
            </button>
            <button class="p-1.5 text-olimpo-blue hover:text-red-600 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </button>
          </template>
          <template v-else>
            <button class="p-1.5 text-olimpo-gold hover:scale-125 transition-transform">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M12 4v16m8-8H4" /></svg>
            </button>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&display=swap');
.font-display { font-family: 'Cinzel', serif; }

.custom-select {
  appearance: none;
  background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23D4AF37' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3e%3cpath d='M6 9l6 6 6-6'%3e%3c/path%3e%3c/svg%3e");
  background-repeat: no-repeat;
  background-position: right 0.7rem center;
  background-size: 0.9em;
}
</style>