<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'

const router = useRouter()
const props = defineProps<{ session: any }>()

// ESTADO: Por defecto el mes y año ACTUAL
const currentDate = new Date()
const viewMonth = ref(currentDate.getMonth())
const viewYear = ref(currentDate.getFullYear())
const loading = ref(false)

const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

// LOGS
const featsData = ref<Record<string, any>>({})

// OBTENER DATOS
const getFeats = async () => {
  if (!props.session?.user?.id) return
  
  loading.value = true
  try {
    const firstDay = `${viewYear.value}-${(viewMonth.value + 1).toString().padStart(2, '0')}-01`
    const lastDay = `${viewYear.value}-${(viewMonth.value + 1).toString().padStart(2, '0')}-31`

    const { data, error } = await supabase
      .from('workout_logs')
      .select('fecha, musculo_nombre')
      .eq('user_id', props.session.user.id)
      .gte('fecha', firstDay)
      .lte('fecha', lastDay)

    if (error) throw error

    const grouped: Record<string, { muscles: Set<string> }> = {}
    data?.forEach(log => {
      if (!grouped[log.fecha]) grouped[log.fecha] = { muscles: new Set() }
      if (log.musculo_nombre) grouped[log.fecha].muscles.add(log.musculo_nombre)
    })

    const finalData: Record<string, any> = {}
    Object.keys(grouped).forEach(k => {
      finalData[k] = { muscles: Array.from(grouped[k].muscles) }
    })
    
    featsData.value = finalData
  } catch (error: any) {
    console.error("Error al obtener rutinas:", error.message)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  getFeats()
})

watch([viewMonth, viewYear], () => {
  getFeats()
})

// LÓGICA CALENDARIO
const daysInMonth = computed(() => new Date(viewYear.value, viewMonth.value + 1, 0).getDate())
const firstDayOffset = computed(() => {
  let day = new Date(viewYear.value, viewMonth.value, 1).getDay()
  return day === 0 ? 6 : day - 1
})

const formatDate = (day: number) => {
  return `${viewYear.value}-${(viewMonth.value + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
}

// LÍMITES DE NAVEGACIÓN
const prevMonth = () => {
  if (viewYear.value === 2026 && viewMonth.value === 0) return // Límite inferior: Ene 2026
  if (viewMonth.value === 0) {
    viewMonth.value = 11
    viewYear.value--
  } else {
    viewMonth.value--
  }
}

const nextMonth = () => {
  if (viewMonth.value === 11) {
    viewMonth.value = 0
    viewYear.value++
  } else {
    viewMonth.value++
  }
}

const deleteWorkoutDay = async (date: string) => {
  if (!confirm(`¿Destruir el registro del ${date}?`)) return
  try {
    const { error } = await supabase.from('workout_logs').delete().eq('fecha', date).eq('user_id', props.session.user.id)
    if (error) throw error
    await getFeats()
  } catch (err: any) {
    alert(err.message)
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#F2F2EB] p-4 md:p-8">
    
    <header class="flex justify-between items-center mb-10 border-b-2 border-olimpo-gold/20 pb-6">
      <div class="flex items-center space-x-4">
        <button @click="router.push('/')" class="text-olimpo-gold hover:scale-110 transition-transform">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 border-2 border-olimpo-gold rounded-full p-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h2 class="text-3xl font-display font-black text-olimpo-blue uppercase tracking-tighter">Proezas</h2>
          <div class="h-1 w-20 bg-olimpo-gold shadow-[0_0_10px_rgba(212,175,55,0.5)]"></div>
        </div>
      </div>
    </header>

    <div class="flex justify-between items-center mb-8 bg-white border border-olimpo-gold/20 p-4 shadow-md">
      <button 
        @click="prevMonth" 
        :disabled="viewYear === 2026 && viewMonth === 0"
        class="text-olimpo-blue hover:text-olimpo-gold transition-colors disabled:opacity-20"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      
      <div class="text-center">
        <h3 class="text-xl font-display font-black text-olimpo-blue uppercase tracking-widest">{{ months[viewMonth] }}</h3>
        <p class="text-[10px] font-black text-olimpo-gold">{{ viewYear }}</p>
      </div>

      <button @click="nextMonth" class="text-olimpo-blue hover:text-olimpo-gold transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>

    <div v-if="loading" class="text-center py-20">
      <div class="inline-block animate-spin h-8 w-8 border-4 border-olimpo-gold border-t-transparent rounded-full"></div>
    </div>

    <div v-else class="grid grid-cols-7 gap-1 md:gap-2">
      <div v-for="day in ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']" :key="day" class="text-center text-[10px] md:text-xs font-black text-olimpo-gold uppercase tracking-widest pb-2">
        {{ day }}
      </div>

      <div v-for="empty in firstDayOffset" :key="`empty-${empty}`" class="bg-white/40 border border-olimpo-gold/5 min-h-[90px] md:min-h-[120px]"></div>

      <div 
        v-for="day in daysInMonth" 
        :key="day" 
        class="relative bg-white border border-olimpo-gold/20 min-h-[90px] md:min-h-[120px] flex flex-col overflow-hidden group hover:shadow-xl transition-all"
      >
        <span class="text-[10px] md:text-xs font-black text-olimpo-blue/40 absolute top-1 left-1 bg-[#F2F2EB] px-1.5 rounded-br-md">
          {{ day }}
        </span>

        <button 
          v-if="featsData[formatDate(day)]" 
          @click="deleteWorkoutDay(formatDate(day))"
          class="absolute top-1 right-1 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity z-10"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 md:h-4 md:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>

        <div class="flex-1 mt-5 mb-1 px-1 overflow-hidden flex flex-col justify-center items-center w-full">
          
          <template v-if="featsData[formatDate(day)]">
            <div class="flex flex-wrap justify-center gap-1 w-full overflow-hidden">
              <span 
                v-for="muscle in featsData[formatDate(day)].muscles" 
                :key="muscle"
                class="bg-olimpo-blue text-white text-[7px] md:text-[9px] font-black uppercase px-1 py-0.5 w-full text-center truncate shadow-sm border-l-2 border-olimpo-gold"
                :title="muscle"
              >
                {{ muscle }}
              </span>
            </div>
          </template>

          <template v-else>
            <button 
              @click="router.push({ name: 'LogWorkout', params: { date: formatDate(day) } })"
              class="w-full h-full flex flex-col items-center justify-center text-olimpo-gold/30 hover:text-olimpo-gold transition-colors focus:outline-none"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 md:h-6 md:w-6 mb-1 transition-transform group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
              </svg>
              <span class="text-[5px] md:text-[7px] font-black uppercase tracking-widest leading-tight text-center opacity-0 group-hover:opacity-100 transition-opacity">
                Añadir<br>Rutina
              </span>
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
</style>