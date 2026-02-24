<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'

const route = useRoute()
const router = useRouter()
const muscleId = route.params.id 

interface Exercise {
  id: number
  nombre: string
  muscle_id: number
  tipo: string 
  image_data?: string
  formato: string
}

const props = defineProps<{ session: any }>()
const exercises = ref<Exercise[]>([])
const muscleName = ref('Cargando...')
const loading = ref(true)

// MODALES Y ESTADOS
const showAddModal = ref(false)
const showDeleteModal = ref(false)
const isEditing = ref(false)
const editingId = ref<number | null>(null)

const nuevoNombre = ref('')
const nuevaImagenBase64 = ref('') 
const nuevoTipo = ref('push')
const nuevoFormato = ref('A') // <--- Añadir esta línea debajo de nuevoTipo 
const exerciseToDelete = ref<Exercise | null>(null)

// TRADUCCIONES EXACTAS
const traduccionTipo: Record<string, string> = {
  'pull': 'Jalón',
  'push': 'Empuje',
  'load': 'Carga',
  'power': 'Fuerza',
  'cardio': 'Cardio'
}

const isPrivileged = computed(() => {
  const metadata = props.session?.user?.user_metadata
  return metadata?.rango === 'zeus' || metadata?.rango === 'deidad'
})

const handleFileUpload = (event: any) => {
  const file = event.target.files[0]
  if (file) {
    const reader = new FileReader()
    reader.onload = (e: any) => {
      nuevaImagenBase64.value = e.target.result 
    }
    reader.readAsDataURL(file)
  }
}

// LÓGICA RECURSIVA PARA TRAER HIJOS (Glúteos en Piernas, etc.)
const getData = async () => {
  loading.value = true
  try {
    // 1. Obtener nombre del músculo actual
    const { data: mData } = await supabase.from('muscles').select('nombre').eq('id', muscleId).single()
    if (mData) muscleName.value = mData.nombre

    // 2. Buscar si este músculo tiene "hijos" (sub-músculos)
    const { data: children } = await supabase
      .from('muscles')
      .select('id')
      .eq('parent_id', muscleId)
    
    // 3. Crear lista de IDs (El padre + todos los hijos encontrados)
    const idsToFetch = [Number(muscleId), ...(children?.map(c => c.id) || [])]

    // 4. Traer ejercicios de todos esos IDs usando .in()
    const { data, error } = await supabase
      .from('exercises')
      .select('*')
      .in('muscle_id', idsToFetch)
      .order('nombre', { ascending: true })

    if (error) throw error
    exercises.value = data || []
  } catch (err: any) {
    console.error('Error:', err.message)
  } finally {
    loading.value = false
  }
}

const openEditModal = (ex: Exercise) => {
  isEditing.value = true
  editingId.value = ex.id
  nuevoNombre.value = ex.nombre
  nuevoTipo.value = ex.tipo
  nuevaImagenBase64.value = ex.image_data || '' 
  showAddModal.value = true
}

const saveExercise = async () => {
  if (!nuevoNombre.value) return
  
  const payload = { 
    nombre: nuevoNombre.value, 
    muscle_id: parseInt(muscleId as string),
    tipo: nuevoTipo.value,
    formato: nuevoFormato.value,
    image_data: nuevaImagenBase64.value 
  }

  try {
    if (isEditing.value && editingId.value) {
      const { error } = await supabase
        .from('exercises')
        .update(payload)
        .eq('id', editingId.value)
      if (error) throw error
    } else {
      const { error } = await supabase
        .from('exercises')
        .insert([payload])
      if (error) throw error
    }
    
    await closeModal() 
    await getData()    
  } catch (err: any) {
    console.error("Error al guardar:", err)
    alert('Error: ' + err.message)
  }
}

const closeModal = () => {
  showAddModal.value = false
  isEditing.value = false
  editingId.value = null
  nuevoNombre.value = ''
  nuevaImagenBase64.value = ''
}

const confirmDelete = (ex: Exercise) => {
  exerciseToDelete.value = ex
  showDeleteModal.value = true
}

const deleteExercise = async () => {
  if (!exerciseToDelete.value) return
  try {
    const { error } = await supabase.from('exercises').delete().eq('id', exerciseToDelete.value.id)
    if (error) throw error
    showDeleteModal.value = false
    await getData()
  } catch (err: any) {
    alert('Error al eliminar: ' + err.message)
  }
}

onMounted(getData)
</script>

<template>
  <div class="min-h-screen w-full bg-[#F2F2EB] p-4 md:p-8 relative">
    <div class="fixed inset-0 opacity-5 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/marble-reservoir.png')] z-0"></div>

    <nav class="relative z-10 flex justify-between items-center mb-12 border-b-2 border-olimpo-gold/20 pb-8">
      <div class="flex items-center space-x-4 cursor-pointer" @click="router.push('/muscles')">
        <div class="h-12 w-1.5 bg-olimpo-gold shadow-[0_0_15px_rgba(212,175,55,0.4)]"></div>
        <div>
          <h2 class="text-3xl font-display text-olimpo-blue uppercase font-black tracking-widest">{{ muscleName }}</h2>
          <p class="text-[11px] text-olimpo-gold font-black uppercase tracking-[0.3em]">Técnicas de Combate</p>
        </div>
      </div>
      
      <button v-if="isPrivileged" @click="showAddModal = true"
        class="px-6 py-2.5 bg-white border-2 border-olimpo-gold text-olimpo-gold text-[11px] font-black uppercase tracking-widest hover:bg-olimpo-gold hover:text-white transition-all shadow-md">
        + Añadir Ejercicio
      </button>
    </nav>

    <main class="relative z-10 max-w-7xl mx-auto">
      <div v-if="loading" class="flex justify-center py-20">
        <div class="animate-spin h-10 w-10 border-4 border-olimpo-gold border-t-transparent rounded-full"></div>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <div v-for="ex in exercises" :key="ex.id" 
          class="bg-white border-l-8 border-olimpo-gold shadow-xl hover:shadow-2xl transition-all group relative overflow-hidden flex flex-col">
          
          <div v-if="ex.image_data" class="w-full h-56 overflow-hidden bg-gray-100 border-b border-olimpo-gold/10">
            <img :src="ex.image_data" :alt="ex.nombre" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
          </div>

          <div class="p-8 flex-1 flex flex-col justify-center relative">
            <div v-if="isPrivileged" class="absolute top-4 right-4 flex space-x-3 z-20">
              <button @click="openEditModal(ex)" class="text-olimpo-blue/20 hover:text-olimpo-gold transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </button>
              <button @click="confirmDelete(ex)" class="text-olimpo-blue/20 hover:text-red-600 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>

            <div>
              <span class="text-[10px] text-olimpo-gold font-black uppercase tracking-widest block mb-2">
                {{ traduccionTipo[ex.tipo] || ex.tipo }}
              </span>
              <h4 class="text-2xl font-display font-bold text-olimpo-blue uppercase tracking-tight">{{ ex.nombre }}</h4>
            </div>
          </div>
        </div>
      </div>
    </main>

    <div v-if="showAddModal" class="fixed inset-0 z-50 flex items-center justify-center bg-olimpo-blue/80 backdrop-blur-sm p-4">
      <div class="bg-white p-8 border-l-[12px] border-olimpo-gold max-w-md w-full shadow-2xl overflow-y-auto max-h-[90vh]">
        <h3 class="text-2xl font-display font-bold text-olimpo-blue mb-6 uppercase tracking-widest">
          {{ isEditing ? 'Modificar Poder' : 'Nuevo Poder' }}
        </h3>
        
        <div class="space-y-4">
          <div>
            <label class="text-[10px] text-olimpo-gold font-black uppercase tracking-widest block mb-1">Nombre</label>
            <input v-model="nuevoNombre" placeholder="Ej: Press de Banca" 
              class="w-full p-4 border border-olimpo-gold/20 bg-[#F2F2EB] text-olimpo-blue font-bold outline-none" />
          </div>
          
          <div>
            <label class="text-[10px] text-olimpo-gold font-black uppercase tracking-widest block mb-1">Categoría</label>
            <select v-model="nuevoTipo" class="w-full p-4 border border-olimpo-gold/20 bg-[#F2F2EB] text-olimpo-blue font-bold outline-none uppercase text-xs">
              <option value="pull">Jalón</option>
              <option value="push">Empuje</option>
              <option value="load">Carga</option>
              <option value="power">Fuerza</option>
              <option value="cardio">Cardio</option>
            </select>
          </div>

          <div>
            <label class="text-[10px] text-olimpo-gold font-black uppercase tracking-widest block mb-1">Formato</label>
            <select v-model="nuevoFormato" class="w-full p-3 border border-olimpo-gold/20 bg-[#F2F2EB] text-olimpo-blue font-bold outline-none focus:border-olimpo-gold appearance-none uppercase text-[10px]">
              <option value="A">Formato A</option>
              <option value="B">Formato B</option>
              <option value="C">Formato C</option>
              <option value="D">Formato D</option>
              <option value="E">Formato E</option>
            </select>
          </div>

          <div>
            <label class="text-[10px] text-olimpo-gold font-black uppercase tracking-widest block mb-1">Imagen del Poder</label>
            
            <div v-if="nuevaImagenBase64" class="mb-3 relative group border-2 border-olimpo-gold/20 p-1">
              <img :src="nuevaImagenBase64" class="w-full h-40 object-cover rounded shadow-inner" />
              <button @click="nuevaImagenBase64 = ''" class="absolute top-2 right-2 bg-red-600 text-white px-2 py-1 text-[9px] font-black uppercase shadow-lg">Quitar</button>
            </div>

            <input type="file" @change="handleFileUpload" accept="image/*"
              class="w-full p-3 border border-olimpo-gold/20 bg-[#F2F2EB] text-olimpo-blue text-xs font-bold outline-none file:mr-4 file:py-2 file:px-4 file:border-0 file:text-[10px] file:font-black file:uppercase file:bg-olimpo-gold file:text-white" />
          </div>

          <div class="flex space-x-4 pt-4">
            <button @click="closeModal" class="flex-1 py-3 text-[10px] font-black uppercase text-olimpo-blue/50">Cancelar</button>
            <button @click="saveExercise" class="flex-1 py-3 bg-olimpo-gold text-white text-[10px] font-black uppercase shadow-lg transition-transform active:scale-95">
              {{ isEditing ? 'Actualizar' : 'Grabar en Piedra' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showDeleteModal" class="fixed inset-0 z-50 flex items-center justify-center bg-olimpo-blue/90 backdrop-blur-md p-4">
      <div class="bg-white p-8 border-t-8 border-red-600 max-w-sm w-full text-center shadow-2xl">
        <h3 class="text-xl font-display font-bold text-olimpo-blue mb-4">¿Borrar {{ exerciseToDelete?.nombre }}?</h3>
        <p class="text-xs text-olimpo-blue/60 uppercase font-bold mb-6">Esta acción será irreversible en el registro del Olimpo.</p>
        <div class="flex space-x-4">
          <button @click="showDeleteModal = false" class="flex-1 py-3 text-[10px] font-black uppercase text-olimpo-blue/40 font-bold">Mantener</button>
          <button @click="deleteExercise" class="flex-1 py-3 bg-red-600 text-white text-[10px] font-black uppercase shadow-lg">Eliminar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&display=swap');
.font-display { font-family: 'Cinzel', serif; }
</style>