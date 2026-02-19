<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { supabase } from '../lib/supabase'
import { useRouter } from 'vue-router'

interface Muscle {
  id: number
  nombre: string
  parent_id: number | null
}

const props = defineProps<{ session: any }>()
const router = useRouter()

const muscles = ref<Muscle[]>([])
const loading = ref(true)

// --- LÓGICA PARA NUEVO MÚSCULO ---
const showModal = ref(false)
const nuevoNombre = ref('')
const parentSelected = ref('')

// --- LÓGICA PARA ELIMINAR ---
const showDeleteModal = ref(false)
const muscleToDelete = ref<Muscle | null>(null)

const parentOptions = [
  { id: 1, nombre: 'Pierna' },
  { id: 2, nombre: 'Brazo' },
  { id: 3, nombre: 'Pecho' },
  { id: 4, nombre: 'Espalda' },
  { id: 5, nombre: 'Hombro' },
  { id: 6, nombre: 'Torso' }
]

// VERIFICACIÓN DE RANGO
const isPrivileged = computed(() => {
  const metadata = props.session?.user?.user_metadata
  const rangoActual = metadata?.rango
  return rangoActual === 'zeus' || rangoActual === 'deidad'
})

const volverAlNexo = () => {
  router.push('/')
}

const handleLogout = async () => {
  await supabase.auth.signOut()
}

const getMuscles = async () => {
  loading.value = true
  try {
    const { data, error } = await supabase.from('muscles').select('*').order('id', { ascending: true })
    if (error) throw error
    if (data) muscles.value = data
  } catch (err) {
    console.error('Error cargando el Olimpo:', err)
  } finally {
    loading.value = false
  }
}

const addMuscle = async () => {
  if (!nuevoNombre.value || !parentSelected.value) return
  try {
    const { error } = await supabase.from('muscles').insert([
      { nombre: nuevoNombre.value, parent_id: parseInt(parentSelected.value) }
    ])
    
    if (error) {
      // Esto te dirá el error real en un alert (como el 23505)
      alert(`Error del Olimpo: ${error.message}`); 
      return;
    }

    showModal.value = false
    nuevoNombre.value = ''
    parentSelected.value = ''
    await getMuscles()
  } catch (err) {
    console.error(err)
  }
}

const confirmDelete = (muscle: Muscle) => {
  muscleToDelete.value = muscle
  showDeleteModal.value = true
}

const deleteMuscle = async () => {
  if (!muscleToDelete.value) return
  try {
    const { error } = await supabase
      .from('muscles')
      .delete()
      .eq('id', muscleToDelete.value.id)

    if (error) {
      // Si sale error 42501 aquí, es que falta la política RLS de arriba
      alert(`Error al eliminar: ${error.message}`)
      return
    }
    
    showDeleteModal.value = false
    muscleToDelete.value = null
    // Refrescamos la lista para ver el cambio instantáneo
    await getMuscles() 
  } catch (err) {
    alert('Error crítico de conexión.')
  }
}

onMounted(() => {
  getMuscles()
})
</script>

<template>
  <div class="min-h-screen w-full bg-[#F2F2EB] text-olimpo-blue m-0 p-4 md:p-8 selection:bg-olimpo-gold selection:text-white overflow-x-hidden">
    
    <div class="fixed inset-0 opacity-10 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/marble-reservoir.png')] z-0"></div>

    <nav class="relative z-10 w-full flex justify-between items-center mb-12 border-b-2 border-olimpo-gold/20 pb-8">
      <div class="flex items-center space-x-4 cursor-pointer" @click="volverAlNexo">
        <div class="h-12 w-1.5 bg-olimpo-gold shadow-[0_0_15px_rgba(212,175,55,0.4)]"></div>
        <div>
          <h2 class="text-3xl md:text-4xl font-display text-olimpo-blue tracking-[0.15em] uppercase font-black">Olimpo</h2>
          <p class="text-[11px] text-olimpo-gold font-black uppercase tracking-[0.3em] mt-1">Biblioteca de Poder</p>
        </div>
      </div>
      
      <div class="flex space-x-4">
        <button v-if="isPrivileged" @click="showModal = true"
          class="px-4 md:px-6 py-2.5 bg-white border-2 border-olimpo-gold text-olimpo-gold text-[10px] md:text-[11px] font-black uppercase tracking-widest shadow-md transition-all hover:bg-olimpo-gold hover:text-white">
          + Añadir Músculo
        </button>

        <button @click="handleLogout" 
          class="px-4 md:px-6 py-2.5 bg-olimpo-gold text-white text-[10px] md:text-[11px] font-black uppercase tracking-widest shadow-md transition-all duration-300 hover:bg-olimpo-gold-hover">
          Cerrar Sesión
        </button>
      </div>
    </nav>

    <main class="relative z-10 w-full max-w-7xl mx-auto">
      <div v-if="loading" class="flex justify-center items-center h-64">
        <div class="animate-spin h-8 w-8 border-4 border-olimpo-gold border-t-transparent rounded-full"></div>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        <div v-for="muscle in muscles" :key="muscle.id" 
          class="group relative p-8 bg-white border-l-8 border-olimpo-gold shadow-xl transition-all duration-300 hover:shadow-2xl overflow-hidden">
          
          <button v-if="isPrivileged" @click.stop="confirmDelete(muscle)"
            class="absolute top-4 right-4 z-20 p-2 text-olimpo-blue/20 hover:text-red-600 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>

          <div class="absolute right-4 top-2 text-olimpo-gold/10 pointer-events-none">
            <span class="text-6xl font-display font-bold">{{ muscle.id }}</span>
          </div>
          
          <div class="relative z-10">
            <span class="text-[10px] text-olimpo-gold font-black uppercase tracking-widest block mb-3">Anatomía</span>
            <h4 class="text-2xl font-display font-bold text-olimpo-blue mb-6 tracking-tight">{{ muscle.nombre }}</h4>
            <button @click="router.push(`/ejercicios/${muscle.id}`)" 
              class="w-full py-2 bg-olimpo-gold text-white text-[10px] font-black uppercase tracking-widest shadow-md hover:bg-yellow-600 transition-colors">
              Explorar Ejercicios
            </button>
          </div>
        </div>
      </div>
    </main>

    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-olimpo-blue/80 backdrop-blur-sm">
      <div class="bg-white w-full max-w-md p-8 border-l-[12px] border-olimpo-gold shadow-2xl">
        <h3 class="text-2xl font-display font-bold text-olimpo-blue mb-6 uppercase tracking-widest">Nuevo Músculo</h3>
        <div class="space-y-6">
          <input v-model="nuevoNombre" type="text" placeholder="Nombre" class="w-full p-3 border border-olimpo-gold/20 bg-[#F2F2EB] text-olimpo-blue font-bold outline-none" />
          <select v-model="parentSelected" class="w-full p-3 border border-olimpo-gold/20 bg-[#F2F2EB] text-olimpo-blue font-bold outline-none">
            <option value="" disabled selected>Categoría</option>
            <option v-for="opt in parentOptions" :key="opt.id" :value="opt.id">{{ opt.nombre }}</option>
          </select>
          <div class="flex space-x-4 pt-4">
            <button @click="showModal = false" class="flex-1 py-3 text-[10px] font-black uppercase text-olimpo-blue/50">Cancelar</button>
            <button @click="addMuscle" class="flex-1 py-3 bg-olimpo-gold text-white text-[10px] font-black uppercase shadow-md">Guardar</button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showDeleteModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-olimpo-blue/90 backdrop-blur-md">
      <div class="bg-white w-full max-w-sm p-8 border-t-8 border-red-600 shadow-2xl text-center">
        <h3 class="text-xl font-display font-bold text-olimpo-blue mb-2">¿Eliminar {{ muscleToDelete?.nombre }}?</h3>
        <div class="flex space-x-4 mt-6">
          <button @click="showDeleteModal = false" class="flex-1 py-3 text-[10px] font-black uppercase text-olimpo-blue/40">Desistir</button>
          <button @click="deleteMuscle" class="flex-1 py-3 bg-red-600 text-white text-[10px] font-black uppercase shadow-md">Eliminar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&display=swap');
.font-display { font-family: 'Cinzel', serif; }
</style>