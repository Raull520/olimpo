<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { supabase } from './lib/supabase'
import Auth from './components/Auth.vue'

const session = ref<any>(null)
const loading = ref(true) // Estado para esperar a Supabase

onMounted(() => {
  // 1. Obtener sesión inicial
  supabase.auth.getSession().then(({ data }) => {
    session.value = data.session
    loading.value = false
  })

  // 2. Escuchar cambios
  supabase.auth.onAuthStateChange((_event, _session) => {
    session.value = _session
    loading.value = false
  })
})
</script>

<template>
  <div class="min-h-screen bg-[#F2F2EB]">
    <div v-if="loading" class="flex items-center justify-center h-screen">
      <div class="animate-spin h-10 w-10 border-4 border-olimpo-gold border-t-transparent rounded-full"></div>
    </div>

    <template v-else>
      <router-view v-if="session" :session="session" />
      <Auth v-else />
    </template>
  </div>
</template>