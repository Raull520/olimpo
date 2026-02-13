<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { supabase } from '../lib/supabase'

// Definimos la forma de nuestro músculo
interface Muscle {
  id: number
  nombre: string
  parent_id: number
}

const muscles = ref<Muscle[]>([])
const loading = ref(true)

const getMuscles = async () => {
  try {
    const { data, error } = await supabase
      .from('muscles') // Nombre exacto de tu tabla en Supabase
      .select('*')
    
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
  <div>
    <h2>Prueba</h2>
    <p v-if="loading">Cargando...</p>
    <ul v-else>
      <li v-for="muscle in muscles" :key="muscle.id">
        <strong>{{ muscle.nombre}}</strong>
      </li>
    </ul>
  </div>
</template>