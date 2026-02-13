<script setup lang="ts">
import { ref } from 'vue'
import { supabase } from '../lib/supabase'

const loading = ref(false)
const email = ref('')
const password = ref('') // Supabase manejará esto de forma segura

const handleLogin = async () => {
  try {
    loading.value = true
    const { error } = await supabase.auth.signInWithPassword({
      email: email.value,
      password: password.value,
    })
    if (error) throw error
    alert('¡Bienvenido!')
  } catch (error: any) {
    alert(error.error_description || error.message)
  } finally {
    loading.value = false
  }
}

const handleSignUp = async () => {
  try {
    loading.value = true
    const { error } = await supabase.auth.signUp({
      email: email.value,
      password: password.value,
    })
    if (error) throw error
    alert('Revisa tu correo para confirmar tu entrada')
  } catch (error: any) {
    alert(error.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-container">
    <h1>Acceso al Olimpo</h1>
    <input type="email" placeholder="Tu email" v-model="email" />
    <input type="password" placeholder="Tu contraseña" v-model="password" />
    
    <button @click="handleLogin" :disabled="loading">Entrar</button>
    <button @click="handleSignUp" :disabled="loading">Registrar</button>
  </div>
</template>