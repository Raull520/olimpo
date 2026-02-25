<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'

const route = useRoute()
const router = useRouter()
const date = route.params.date as string

const props = defineProps<{ session: any }>()

// ESTADOS
const muscles = ref<any[]>([])
const allExercises = ref<any[]>([])

const searchMuscle = ref('')
const selectedMuscleIds = ref<number[]>([])
const selectedExerciseIds = ref<number[]>([])

const loading = ref(true)
const saving = ref(false)

// Lista de ejercicios a registrar (formularios activos)
const workoutLogs = ref<any[]>([])

// Mapa de IDs de registros existentes: exercise_id -> id de la fila en BD
const existingLogIds = ref<Record<number, number>>({})

// Modal de sin cambios
const showNoChangesModal = ref(false)

// CARGA INICIAL
onMounted(async () => {
  loading.value = true
  try {
    const { data: mData } = await supabase.from('muscles').select('*').order('nombre')
    muscles.value = mData || []

    const { data: eData } = await supabase.from('exercises').select('*')
    allExercises.value = eData || []

    // Si venimos en modo edición, cargar los datos existentes del día
    if (date) {
      const { data: existingLogs, error } = await supabase
        .from('workout_logs')
        .select('*')
        .eq('user_id', props.session.user.id)
        .eq('fecha', date)

      if (!error && existingLogs && existingLogs.length > 0) {
        // Preseleccionar músculos y ejercicios
        const muscleIds = new Set<number>()
        const exerciseIds: number[] = []
        const idMap: Record<number, number> = {}

        existingLogs.forEach(log => {
          const ex = (eData || []).find(e => e.id === log.exercise_id)
          if (ex) {
            muscleIds.add(ex.muscle_id)
            exerciseIds.push(log.exercise_id)
            idMap[log.exercise_id] = log.id
          }
        })

        existingLogIds.value = idMap
        selectedMuscleIds.value = Array.from(muscleIds)

        // Poblar workoutLogs con los datos existentes
        // Usamos nextTick lógico: seteamos selectedExerciseIds luego para que el watcher no pise
        // Por eso construimos workoutLogs manualmente aquí
        const logsPreloaded = existingLogs.map(log => {
          const ex = (eData || []).find(e => e.id === log.exercise_id)
          return {
            exercise_id: log.exercise_id,
            nombre: ex?.nombre,
            image_data: ex?.image_data,
            formato: ex?.formato || 'A',
            series: log.series,
            repeticiones: log.repeticiones,
            peso: log.peso,
            distancia: log.distancia,
            tiempo: log.tiempo,
            ritmo: log.ritmo,
            agregoPeso: !!log.peso
          }
        })
        workoutLogs.value = logsPreloaded
        // Seteamos selectedExerciseIds sin disparar el watcher que limpia los datos
        // Lo hacemos después de setear workoutLogs
        selectedExerciseIds.value = exerciseIds
      }
    }
  } finally {
    loading.value = false
  }
})

// 1. FILTRADO DE MÚSCULOS
const filteredMuscles = computed(() => {
  if (!searchMuscle.value) return muscles.value
  return muscles.value.filter(m => 
    m.nombre.toLowerCase().includes(searchMuscle.value.toLowerCase())
  )
})

// 2. EJERCICIOS DISPONIBLES (Basado en músculos seleccionados)
const availableExercises = computed(() => {
  return allExercises.value.filter(ex => selectedMuscleIds.value.includes(ex.muscle_id))
})

// MANEJO DE SELECCIÓN DE MÚSCULOS
const toggleMuscle = (id: number) => {
  const index = selectedMuscleIds.value.indexOf(id)
  if (index > -1) {
    selectedMuscleIds.value.splice(index, 1)
    // Deseleccionar automáticamente los ejercicios que pertenecían a este músculo
    const exercisesToRemove = allExercises.value.filter(e => e.muscle_id === id).map(e => e.id)
    selectedExerciseIds.value = selectedExerciseIds.value.filter(exId => !exercisesToRemove.includes(exId))
  } else {
    selectedMuscleIds.value.push(id)
  }
}

// MANEJO DE SELECCIÓN DE EJERCICIOS
const toggleExercise = (ex: any) => {
  const index = selectedExerciseIds.value.indexOf(ex.id)
  if (index > -1) {
    selectedExerciseIds.value.splice(index, 1)
  } else {
    selectedExerciseIds.value.push(ex.id)
  }
}

// SINCRONIZAR LOGS CON EJERCICIOS SELECCIONADOS
watch(selectedExerciseIds, (newIds) => {
  const currentLogs = [...workoutLogs.value]
  
  workoutLogs.value = newIds.map(id => {
    const existing = currentLogs.find(log => log.exercise_id === id)
    if (existing) return existing
    
    const ex = allExercises.value.find(e => e.id === id)
    return {
      exercise_id: ex.id,
      nombre: ex.nombre,
      image_data: ex.image_data,
      formato: ex.formato || 'A',
      series: null,
      repeticiones: null,
      peso: null,
      distancia: null,
      tiempo: null,
      ritmo: null,
      agregoPeso: false
    }
  })
}, { deep: true })

// LÓGICA DE CÁLCULO DE RITMO (FORMATO B)
const calculateRitmo = (log: any) => {
  if (log.formato === 'B' && log.distancia > 0 && Number(log.tiempo) > 0) {
    const ritmoMinKm = Number(log.tiempo) / log.distancia
    log.ritmo = ritmoMinKm.toFixed(2)
  } else {
    log.ritmo = null
  }
}

// Detecta si estamos en modo edición
const isEditMode = computed(() => Object.keys(existingLogIds.value).length > 0)

// GUARDADO Y LIMPIEZA DE DATOS
const saveWorkout = async () => {
  if (workoutLogs.value.length === 0) return
  
  // VALIDACIONES
  for (const log of workoutLogs.value) {
    if (log.formato === 'A' && !log.series && !log.repeticiones && !log.peso) {
      alert(`En ${log.nombre} debe llenar al menos un campo.`)
      return
    }
    if (log.formato === 'B' && !log.distancia && !log.tiempo) {
      alert(`En ${log.nombre} debe llenar Distancia o Tiempo.`)
      return
    }
    if (log.formato === 'C' && !log.series) {
      alert(`En ${log.nombre} el número de series es obligatorio.`)
      return
    }
    if (log.formato === 'D' && !log.series && !log.repeticiones) {
      alert(`En ${log.nombre} llene Series o Repeticiones.`)
      return
    }
    if ((log.formato === 'D' || log.formato === 'E') && log.agregoPeso && !log.peso) {
      alert(`En ${log.nombre} el peso es obligatorio si marcó "Sí".`)
      return
    }
    if (log.formato === 'E' && !log.series && !log.tiempo) {
      alert(`En ${log.nombre} llene Series o Tiempo.`)
      return
    }
  }

  saving.value = true
  try {
    if (isEditMode.value) {
      // MODO EDICIÓN: UPDATE de registros existentes y manejo de nuevos/eliminados

      // Ejercicios que ya existían => UPDATE
      const logsToUpdate = workoutLogs.value.filter(log => existingLogIds.value[log.exercise_id])
      // Ejercicios nuevos que se agregaron => INSERT
      const logsToInsert = workoutLogs.value.filter(log => !existingLogIds.value[log.exercise_id])
      // Ejercicios que se eliminaron => DELETE
      const currentExerciseIds = workoutLogs.value.map(l => l.exercise_id)
      const idsToDelete = Object.keys(existingLogIds.value)
        .map(Number)
        .filter(exId => !currentExerciseIds.includes(exId))

      // Ejecutar UPDATEs
      for (const log of logsToUpdate) {
        const rowId = existingLogIds.value[log.exercise_id]
        const musculo_id = allExercises.value.find(e => e.id === log.exercise_id)?.muscle_id
        const musculo_nombre = muscles.value.find(m => m.id === musculo_id)?.nombre

        const { error } = await supabase
          .from('workout_logs')
          .update({
            musculo_nombre: musculo_nombre,
            series: log.series ? Number(log.series) : null,
            repeticiones: log.repeticiones ? Number(log.repeticiones) : null,
            peso: log.peso ? Number(log.peso) : null,
            distancia: log.distancia ? Number(log.distancia) : null,
            tiempo: log.tiempo ? String(log.tiempo) : null,
            ritmo: log.ritmo ? String(log.ritmo) : null
          })
          .eq('id', rowId)
          .eq('user_id', props.session.user.id)

        if (error) throw error
      }

      // Ejecutar INSERTs de nuevos ejercicios
      if (logsToInsert.length > 0) {
        const newRows = logsToInsert.map(log => {
          const musculo_id = allExercises.value.find(e => e.id === log.exercise_id)?.muscle_id
          const musculo_nombre = muscles.value.find(m => m.id === musculo_id)?.nombre
          return {
            user_id: props.session.user.id,
            fecha: date,
            exercise_id: log.exercise_id,
            musculo_nombre,
            series: log.series ? Number(log.series) : null,
            repeticiones: log.repeticiones ? Number(log.repeticiones) : null,
            peso: log.peso ? Number(log.peso) : null,
            distancia: log.distancia ? Number(log.distancia) : null,
            tiempo: log.tiempo ? String(log.tiempo) : null,
            ritmo: log.ritmo ? String(log.ritmo) : null
          }
        })
        const { error } = await supabase.from('workout_logs').insert(newRows)
        if (error) throw error
      }

      // Ejecutar DELETEs de ejercicios quitados
      if (idsToDelete.length > 0) {
        const rowIdsToDelete = idsToDelete.map(exId => existingLogIds.value[exId])
        const { error } = await supabase
          .from('workout_logs')
          .delete()
          .in('id', rowIdsToDelete)
          .eq('user_id', props.session.user.id)
        if (error) throw error
      }

      router.push('/feats')

    } else {
      // MODO NUEVO: INSERT
      const logsToInsert = workoutLogs.value.map(log => {
        const musculo_id = allExercises.value.find(e => e.id === log.exercise_id)?.muscle_id
        const musculo_nombre = muscles.value.find(m => m.id === musculo_id)?.nombre

        return {
          user_id: props.session.user.id,
          fecha: date,
          exercise_id: log.exercise_id,
          musculo_nombre: musculo_nombre,
          series: log.series ? Number(log.series) : null,
          repeticiones: log.repeticiones ? Number(log.repeticiones) : null,
          peso: log.peso ? Number(log.peso) : null,
          distancia: log.distancia ? Number(log.distancia) : null,
          tiempo: log.tiempo ? String(log.tiempo) : null,
          ritmo: log.ritmo ? String(log.ritmo) : null
        }
      })

      const { error } = await supabase.from('workout_logs').insert(logsToInsert)
      if (error) throw error
      
      router.push('/feats')
    }
  } catch (err: any) {
    alert("Error al guardar: " + err.message)
    console.error(err)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#F2F2EB] p-4 md:p-8 pb-32">
    
    <header class="flex justify-between items-center mb-10 border-b-2 border-olimpo-gold/20 pb-6">
      <div class="flex items-center space-x-4">
        <button @click="router.push('/feats')" class="text-olimpo-gold hover:scale-110 transition-transform">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 border-2 border-olimpo-gold rounded-full p-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h2 class="text-3xl font-display font-black text-olimpo-blue uppercase tracking-tighter">
            {{ isEditMode ? 'Editar' : 'Registrar' }}
          </h2>
          <div class="h-1 w-20 bg-olimpo-gold shadow-[0_0_10px_rgba(212,175,55,0.5)] mb-1"></div>
          <p class="text-[10px] font-black text-olimpo-gold uppercase tracking-widest">{{ date }}</p>
        </div>
      </div>
    </header>

    <div v-if="loading" class="flex justify-center py-20">
      <div class="animate-spin h-10 w-10 border-4 border-olimpo-gold border-t-transparent rounded-full"></div>
    </div>

    <template v-else>

      <section class="mb-8">
        <h3 class="text-xs font-black text-olimpo-blue uppercase mb-4 tracking-widest border-l-4 border-olimpo-gold pl-3">1. Grupos Musculares</h3>
        <input v-model="searchMuscle" type="text" placeholder="BUSCAR MÚSCULO..." class="w-full mb-4 p-3 bg-white border border-olimpo-gold/20 text-[10px] font-black outline-none focus:border-olimpo-gold shadow-sm" />
        
        <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
          <button 
            v-for="m in filteredMuscles" 
            :key="m.id"
            @click="toggleMuscle(m.id)"
            :class="selectedMuscleIds.includes(m.id) ? 'bg-olimpo-blue text-white border-olimpo-blue' : 'bg-white text-olimpo-blue border-olimpo-gold/20 hover:border-olimpo-gold'"
            class="p-3 border text-[10px] font-black uppercase transition-all text-left shadow-sm flex justify-between items-center"
          >
            <span>{{ m.nombre }}</span>
            <svg v-if="selectedMuscleIds.includes(m.id)" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-olimpo-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" /></svg>
          </button>
        </div>
      </section>

      <section v-if="selectedMuscleIds.length > 0" class="mb-12">
        <h3 class="text-xs font-black text-olimpo-blue uppercase mb-4 tracking-widest border-l-4 border-olimpo-gold pl-3">2. Selecciona los Ejercicios</h3>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div 
            v-for="ex in availableExercises" 
            :key="ex.id"
            @click="toggleExercise(ex)"
            :class="selectedExerciseIds.includes(ex.id) ? 'border-olimpo-gold ring-1 ring-olimpo-gold bg-olimpo-gold/5' : 'border-olimpo-gold/20 bg-white'"
            class="flex items-center p-2 border cursor-pointer transition-all hover:shadow-md"
          >
            <div class="h-12 w-12 bg-[#F2F2EB] border border-olimpo-gold/20 flex-shrink-0 flex items-center justify-center overflow-hidden">
              <img v-if="ex.image_data" :src="ex.image_data" class="h-full w-full object-cover" alt="img" />
              <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-olimpo-blue/20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
            <div class="ml-3 flex-1 flex justify-between items-center">
              <span class="text-[10px] font-black text-olimpo-blue uppercase leading-tight pr-2">{{ ex.nombre }}</span>
              <div :class="selectedExerciseIds.includes(ex.id) ? 'bg-olimpo-gold border-olimpo-gold' : 'border-olimpo-blue/20'" class="h-4 w-4 border flex items-center justify-center">
                <svg v-if="selectedExerciseIds.includes(ex.id)" xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" /></svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section v-if="workoutLogs.length > 0" class="space-y-6">
        <h3 class="text-xs font-black text-olimpo-blue uppercase mb-4 tracking-widest border-l-4 border-olimpo-gold pl-3">3. Detalles del Esfuerzo</h3>
        
        <div v-for="log in workoutLogs" :key="log.exercise_id" class="bg-white border-l-8 border-olimpo-blue p-4 shadow-xl flex flex-col md:flex-row gap-4">
          
          <div class="flex items-center md:flex-col md:w-32 md:border-r border-olimpo-gold/10 md:pr-4">
            <div class="h-16 w-16 bg-[#F2F2EB] border border-olimpo-gold/20 flex-shrink-0 flex items-center justify-center overflow-hidden mb-0 md:mb-2 mr-3 md:mr-0">
              <img v-if="log.image_data" :src="log.image_data" class="h-full w-full object-cover" />
              <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-olimpo-blue/20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
            <h4 class="text-[10px] md:text-xs font-black text-olimpo-blue uppercase leading-tight md:text-center">{{ log.nombre }}</h4>
          </div>
          
          <div class="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
            
            <template v-if="log.formato === 'A'">
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Series</label>
                <input v-model="log.series" type="number" onkeypress="return event.charCode >= 48 && event.charCode <= 57" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent hide-arrows" />
              </div>
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Repeticiones</label>
                <input v-model="log.repeticiones" type="number" onkeypress="return event.charCode >= 48 && event.charCode <= 57" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent hide-arrows" />
              </div>
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Peso (kg)</label>
                <input v-model="log.peso" type="number" step="0.1" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent hide-arrows" />
              </div>
            </template>

            <template v-if="log.formato === 'B'">
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Distancia (km)</label>
                <input v-model="log.distancia" @input="calculateRitmo(log)" type="number" step="0.1" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent hide-arrows" />
              </div>
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Tiempo (min)</label>
                <input v-model="log.tiempo" @input="calculateRitmo(log)" type="number" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent hide-arrows" />
              </div>
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Ritmo (min/km)</label>
                <div class="w-full border-b border-olimpo-blue/10 p-1 text-sm font-bold text-olimpo-blue/40">{{ log.ritmo || '--' }}</div>
              </div>
            </template>

            <template v-if="log.formato === 'C'">
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Series</label>
                <input v-model="log.series" type="number" onkeypress="return event.charCode >= 48 && event.charCode <= 57" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent hide-arrows" />
              </div>
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Tiempo</label>
                <input v-model="log.tiempo" type="text" placeholder="min/seg" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent" />
              </div>
            </template>

            <template v-if="log.formato === 'D'">
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Series</label>
                <input v-model="log.series" type="number" onkeypress="return event.charCode >= 48 && event.charCode <= 57" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent hide-arrows" />
              </div>
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Repeticiones</label>
                <input v-model="log.repeticiones" type="number" onkeypress="return event.charCode >= 48 && event.charCode <= 57" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent hide-arrows" />
              </div>
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">¿Agregó peso?</label>
                <select v-model="log.agregoPeso" class="w-full border-b border-olimpo-blue/20 p-1 text-xs font-bold text-olimpo-blue outline-none appearance-none bg-transparent">
                  <option :value="false">No</option>
                  <option :value="true">Sí</option>
                </select>
              </div>
              <div v-if="log.agregoPeso">
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Peso (kg)</label>
                <input v-model="log.peso" type="number" step="0.1" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent hide-arrows" />
              </div>
            </template>

            <template v-if="log.formato === 'E'">
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Series</label>
                <input v-model="log.series" type="number" onkeypress="return event.charCode >= 48 && event.charCode <= 57" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent hide-arrows" />
              </div>
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Tiempo</label>
                <input v-model="log.tiempo" type="text" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent" />
              </div>
              <div>
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">¿Agregó peso?</label>
                <select v-model="log.agregoPeso" class="w-full border-b border-olimpo-blue/20 p-1 text-xs font-bold text-olimpo-blue outline-none appearance-none bg-transparent">
                  <option :value="false">No</option>
                  <option :value="true">Sí</option>
                </select>
              </div>
              <div v-if="log.agregoPeso">
                <label class="block text-[8px] font-black text-olimpo-gold uppercase">Peso (kg)</label>
                <input v-model="log.peso" type="number" step="0.1" class="w-full border-b border-olimpo-blue/20 p-1 text-sm font-bold text-olimpo-blue outline-none focus:border-olimpo-gold bg-transparent hide-arrows" />
              </div>
            </template>

          </div>
        </div>
      </section>

    </template>

    <button 
      v-if="workoutLogs.length > 0"
      @click="saveWorkout"
      :disabled="saving"
      class="fixed bottom-8 left-1/2 -translate-x-1/2 bg-olimpo-blue text-white px-12 py-4 font-black uppercase text-xs tracking-[0.2em] shadow-2xl transition-all active:scale-95 disabled:opacity-30 border-b-4 border-olimpo-gold z-50"
    >
      {{ saving ? 'Grabando...' : (isEditMode ? 'Actualizar Sesión' : 'Grabar Sesión') }}
    </button>

    <!-- Modal: Sin cambios detectados -->
    <div v-if="showNoChangesModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-olimpo-blue/90 backdrop-blur-md">
      <div class="bg-white w-full max-w-sm border-t-8 border-olimpo-gold shadow-2xl p-8 text-center">
        <p class="text-olimpo-blue font-black uppercase text-sm tracking-widest mb-6">No se detectaron cambios</p>
        <button @click="showNoChangesModal = false" class="bg-olimpo-gold text-white px-8 py-3 font-black uppercase text-xs tracking-widest">
          Entendido
        </button>
      </div>
    </div>

  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&display=swap');

.font-display { font-family: 'Cinzel', serif; }

/* REGLA PARA ELIMINAR LAS FLECHITAS (SPINNERS) DE LOS INPUTS NUMBER */
.hide-arrows::-webkit-outer-spin-button,
.hide-arrows::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.hide-arrows {
  -moz-appearance: textfield;
}
</style>