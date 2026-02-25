<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'

const router = useRouter()
const props = defineProps<{ session: any }>()

// ESTADO DEL CALENDARIO
const currentDate = new Date()
const viewMonth = ref(currentDate.getMonth())
const viewYear = ref(currentDate.getFullYear())
const loading = ref(false)

const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const years = Array.from({ length: 10 }, (_, i) => 2026 + i)

// DATOS DEL MES (Para pintar el calendario rápido)
const featsData = ref<Record<string, any>>({})

// ESTADO DEL MODAL DE DETALLES
const showModal = ref(false)
const selectedDate = ref('')
const dayDetails = ref<any[]>([])
const loadingDay = ref(false)

// OBTENER DATOS DEL MES
const getFeats = async () => {
  if (!props.session?.user?.id) return

  loading.value = true
  try {
    const firstDay = `${viewYear.value}-${(viewMonth.value + 1).toString().padStart(2, '0')}-01`
    const lastDayOfMonth = new Date(viewYear.value, viewMonth.value + 1, 0).getDate()
    const lastDay = `${viewYear.value}-${(viewMonth.value + 1).toString().padStart(2, '0')}-${lastDayOfMonth.toString().padStart(2, '0')}`

    const { data, error } = await supabase
      .from('workout_logs')
      .select('fecha, musculo_nombre')
      .eq('user_id', props.session.user.id)
      .gte('fecha', firstDay)
      .lte('fecha', lastDay)

    if (error) throw error

    const grouped: Record<string, { muscles: Set<string> }> = {}
    
    if (data) {
      data.forEach(log => {
        if (!grouped[log.fecha]) {
          grouped[log.fecha] = { muscles: new Set() }
        }
        if (log.musculo_nombre) {
          grouped[log.fecha].muscles.add(log.musculo_nombre)
        }
      })
    }

    const finalData: Record<string, any> = {}
    for (const date in grouped) {
      finalData[date] = {
        muscles: Array.from(grouped[date].muscles)
      }
    }

    featsData.value = finalData

  } catch (error) {
    console.error('Error fetching feats:', error)
  } finally {
    loading.value = false
  }
}

// ABRIR MODAL Y BUSCAR DETALLES DEL DÍA
const openDayModal = async (date: string) => {
  selectedDate.value = date
  showModal.value = true
  loadingDay.value = true
  dayDetails.value = []

  try {
    // 1. Buscamos todos los logs de ese día
    const { data: logs, error: logsError } = await supabase
      .from('workout_logs')
      .select('*')
      .eq('user_id', props.session.user.id)
      .eq('fecha', date)

    if (logsError) throw logsError

    // 2. Buscamos los nombres de los ejercicios para mostrarlos
    const { data: exercises } = await supabase.from('exercises').select('id, nombre')

    // 3. Unimos la info
    if (logs && exercises) {
      dayDetails.value = logs.map(log => {
        const ex = exercises.find(e => e.id === log.exercise_id)
        return {
          ...log,
          exercise_nombre: ex ? ex.nombre : 'Ejercicio Desconocido'
        }
      })
    }
  } catch (error) {
    console.error('Error al cargar detalles del día:', error)
  } finally {
    loadingDay.value = false
  }
}

// AGRUPAR LOS DETALLES POR MÚSCULO PARA MOSTRAR EN EL MODAL
const groupedDayDetails = computed(() => {
  const groups: Record<string, any[]> = {}
  dayDetails.value.forEach(log => {
    const m = log.musculo_nombre || 'Otros'
    if (!groups[m]) groups[m] = []
    groups[m].push(log)
  })
  return groups
})

// ELIMINAR REGISTRO DEL DÍA (Ahora sí, eliminando de verdad)
const deleteDay = async () => {
  if (!confirm('¿Estás seguro de eliminar TODOS los registros de este día? Esta acción es irreversible.')) return
  
  try {
    const { error } = await supabase
      .from('workout_logs')
      .delete() // <-- Borrado real
      .eq('fecha', selectedDate.value)
      .eq('user_id', props.session.user.id)
      
    if (error) throw error
    
    // Limpiamos la vista instantáneamente
    delete featsData.value[selectedDate.value]
    showModal.value = false // Cerramos el modal
    
  } catch (error) {
    console.error('Error al eliminar:', error)
    alert('Hubo un error al intentar eliminar.')
  }
}

// IR A EDITAR EL DÍA
const editDay = () => {
  router.push({ name: 'LogWorkout', params: { date: selectedDate.value } })
}

onMounted(() => {
  getFeats()
})

watch([viewMonth, viewYear], () => {
  getFeats()
})

// UTILIDADES CALENDARIO
const daysInMonth = computed(() => {
  return new Date(viewYear.value, viewMonth.value + 1, 0).getDate()
})

const firstDayOfWeek = computed(() => {
  let day = new Date(viewYear.value, viewMonth.value, 1).getDay()
  return day === 0 ? 6 : day - 1 // Lunes = 0
})

const formatDate = (day: number) => {
  return `${viewYear.value}-${(viewMonth.value + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
}

const isToday = (day: number) => {
  const d = new Date()
  return d.getDate() === day && d.getMonth() === viewMonth.value && d.getFullYear() === viewYear.value
}
</script>

<template>
  <div class="min-h-screen bg-[#F2F2EB] p-4 md:p-8 pb-32">
    <header class="flex justify-between items-center mb-10 border-b-2 border-olimpo-gold/20 pb-6">
      <div class="flex items-center space-x-4">
        <button @click="router.push('/')" class="text-olimpo-gold hover:scale-110 transition-transform">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 border-2 border-olimpo-gold rounded-full p-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h2 class="text-3xl font-display font-black text-olimpo-blue uppercase tracking-tighter">Hazañas</h2>
          <div class="h-1 w-20 bg-olimpo-gold shadow-[0_0_10px_rgba(212,175,55,0.5)] mb-1"></div>
          <p class="text-[10px] font-black text-olimpo-gold uppercase tracking-widest">Tu Historia</p>
        </div>
      </div>
    </header>

    <div class="flex justify-between items-center bg-white p-4 shadow-md border-t-4 border-olimpo-blue mb-6">
      <button @click="viewMonth === 0 ? (viewMonth = 11, viewYear--) : viewMonth--" class="text-olimpo-gold hover:scale-110">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" /></svg>
      </button>
      
      <div class="flex space-x-2">
        <select v-model="viewMonth" class="bg-transparent text-olimpo-blue font-black uppercase text-sm md:text-base outline-none cursor-pointer text-center appearance-none">
          <option v-for="(m, i) in months" :key="m" :value="i">{{ m }}</option>
        </select>
        <select v-model="viewYear" class="bg-transparent text-olimpo-gold font-black text-sm md:text-base outline-none cursor-pointer text-center appearance-none">
          <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
        </select>
      </div>

      <button @click="viewMonth === 11 ? (viewMonth = 0, viewYear++) : viewMonth++" class="text-olimpo-gold hover:scale-110">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>

    <div v-if="loading" class="flex justify-center py-12">
      <div class="animate-spin h-10 w-10 border-4 border-olimpo-gold border-t-transparent rounded-full"></div>
    </div>

    <div v-else class="bg-white p-2 md:p-4 shadow-xl border-2 border-olimpo-gold/20">
      
      <div class="grid grid-cols-7 gap-1 mb-2 text-center">
        <div v-for="d in ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']" :key="d" class="text-[10px] md:text-xs font-black text-olimpo-gold uppercase tracking-widest">
          {{ d }}
        </div>
      </div>

      <div class="grid grid-cols-7 gap-1 md:gap-2">
        <div v-for="n in firstDayOfWeek" :key="'empty-'+n" class="aspect-square bg-[#F2F2EB]/50"></div>
        
        <div 
          v-for="day in daysInMonth" 
          :key="day" 
          class="aspect-square bg-white border border-olimpo-gold/10 p-1 md:p-2 relative group transition-colors flex flex-col"
          :class="{'ring-2 ring-olimpo-gold shadow-lg': isToday(day)}"
        >
          <span class="absolute top-1 left-1.5 text-[10px] md:text-xs font-black text-olimpo-blue opacity-50">{{ day }}</span>

          <template v-if="featsData[formatDate(day)]">
            <div class="flex flex-col h-full w-full pt-4">
              
              <div class="flex flex-wrap justify-center gap-1 content-start flex-1 overflow-y-auto no-scrollbar pb-6">
                <span 
                  v-for="muscle in featsData[formatDate(day)].muscles" 
                  :key="muscle"
                  class="bg-olimpo-blue text-white text-[6px] md:text-[8px] font-bold uppercase px-2 py-0.5 rounded-full inline-block truncate max-w-[95%] shadow-sm"
                  :title="muscle"
                >
                  {{ muscle }}
                </span>
              </div>

              <button 
                @click.stop="openDayModal(formatDate(day))"
                class="absolute bottom-1 left-0 right-0 text-center text-[8px] md:text-[10px] font-black uppercase text-olimpo-gold hover:text-olimpo-blue transition-colors bg-white/90 backdrop-blur pt-1"
              >
                Ver Rutina
              </button>

            </div>
          </template>

          <template v-else>
            <button 
              @click="router.push({ name: 'LogWorkout', params: { date: formatDate(day) } })"
              class="w-full h-full flex flex-col items-center justify-center text-olimpo-gold/30 hover:text-olimpo-gold transition-colors focus:outline-none pt-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 md:h-6 md:w-6 transition-transform group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </template>

        </div>
      </div>
    </div>

    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-olimpo-blue/90 backdrop-blur-md">
      <div class="bg-white w-full max-w-lg border-t-8 border-olimpo-gold shadow-2xl flex flex-col max-h-[90vh]">
        
        <div class="flex justify-between items-center p-6 border-b border-olimpo-blue/10">
          <h3 class="text-2xl font-display font-black text-olimpo-blue uppercase">Día: {{ selectedDate }}</h3>
          <button @click="showModal = false" class="text-olimpo-blue/50 hover:text-olimpo-blue transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div class="p-6 overflow-y-auto flex-1">
          <div v-if="loadingDay" class="flex justify-center py-8">
            <div class="animate-spin h-8 w-8 border-4 border-olimpo-gold border-t-transparent rounded-full"></div>
          </div>

          <div v-else-if="dayDetails.length === 0" class="text-center text-olimpo-blue/60 font-bold py-8 uppercase text-sm">
            No se encontraron registros detallados para este día.
          </div>

          <div v-else class="space-y-6">
            <div v-for="(logs, muscle) in groupedDayDetails" :key="muscle">
              <h4 class="text-sm font-black text-olimpo-gold uppercase tracking-widest border-b-2 border-olimpo-gold/20 mb-3 pb-1">
                {{ muscle }}
              </h4>
              <ul class="space-y-2">
                <li v-for="log in logs" :key="log.id" class="bg-[#F2F2EB] p-3 rounded flex justify-between items-center border border-olimpo-blue/5">
                  <span class="font-bold text-olimpo-blue text-sm uppercase">{{ log.exercise_nombre }}</span>
                  <div class="text-xs font-black text-olimpo-blue/70 text-right">
                    <span v-if="log.series && log.repeticiones">{{ log.series }} <span class="text-[10px]">x</span> {{ log.repeticiones }}</span>
                    <span v-if="log.peso" class="text-olimpo-gold ml-2">{{ log.peso }}kg</span>
                    <span v-if="log.tiempo || log.distancia" class="ml-2">
                      {{ log.tiempo ? log.tiempo : '' }} 
                      {{ log.distancia ? log.distancia + 'km' : '' }}
                    </span>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div class="p-6 border-t border-olimpo-blue/10 flex flex-col sm:flex-row gap-4 bg-[#F2F2EB]/50">
          <button 
            @click="deleteDay" 
            class="flex-1 py-4 bg-red-600 text-white text-xs font-black uppercase tracking-widest shadow-md hover:bg-red-700 transition-colors flex justify-center items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            Eliminar Día
          </button>
          
          <button 
            @click="editDay" 
            class="flex-1 py-4 bg-olimpo-gold text-white text-xs font-black uppercase tracking-widest shadow-md hover:scale-[1.02] transition-transform flex justify-center items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
            Editar Rutina
          </button>
        </div>

      </div>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&display=swap');

.font-display { font-family: 'Cinzel', serif; }

/* Ocultar barra de scroll en contenedores pequeños */
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>