<script setup>
import { onMounted, ref } from 'vue'
import { supabase } from './lib/supabase' // Importamos la conexión a la DB
import Auth from './components/Auth.vue' // El componente de Login que creamos
import MuscleList from './components/MuscleList.vue' // Tu lista actual

const session = ref(null)

onMounted(() => {
  // 1. Al cargar, preguntamos a Supabase: "¿Hay alguien logueado?"
  supabase.auth.getSession().then(({ data }) => {
    session.value = data.session
  })

  // 2. Nos quedamos escuchando por si alguien entra o sale
  supabase.auth.onAuthStateChange((_event, _session) => {
    session.value = _session
  })
})
</script>

<template>
  <div class="container">
    <Auth v-if="!session" />

    <MuscleList v-else :session="session" />
  </div>
</template>