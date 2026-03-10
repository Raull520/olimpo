<script setup>
import { ref } from 'vue'
import { supabase } from '../lib/supabase'

const mode = ref('login') 
const loading = ref(false)
const errorMessage = ref('')

const email = ref('')
const password = ref('')
const username = ref('')

const handleSubmit = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    if (mode.value === 'login') {
      const { error } = await supabase.auth.signInWithPassword({
        // Forzamos minúsculas para que coincida siempre
        email: email.value.toLowerCase().trim(),
        password: password.value,
      })
      if (error) throw error
    } 
    
    else if (mode.value === 'register') {
      // VALIDACIÓN: Username obligatorio
      if (!username.value) throw new Error("Debes elegir un Nombre de Héroe.")
      
      const emailLower = email.value.toLowerCase().trim()
      const userLower = username.value.toLowerCase().trim()

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: emailLower,
        password: password.value,
        options: { data: { rango: 'heroe' } }
      })
      
      if (signUpError) throw signUpError

      if (data.user) {
        const { error: profileError } = await supabase.from('profiles').insert([
          { 
            id: data.user.id, 
            rol: 'heroe',
            username: username.value.toLowerCase().trim(), 
            email: email.value.toLowerCase().trim()
          }
        ])
        
        if (profileError) {
          if (profileError.code === '23505') throw new Error("Ese Nombre de Héroe ya existe.")
          throw profileError
        }
        
        alert('¡Registro exitoso! Ya puedes entrar.')
        mode.value = 'login'
      }
    }
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="fixed inset-0 h-full w-full bg-cover bg-center bg-no-repeat flex justify-center items-center z-0"
    style="background-image: url('/background-olimpo.png');">
    
    <div class="absolute inset-0 bg-black/40"></div>

    <div class="relative z-10 w-full max-w-md p-8 mx-4 rounded-2xl border border-olimpo-gold/30 bg-olimpo-marble/10 backdrop-blur-md shadow-2xl">
      
      <div class="text-center mb-8">
        <h1 class="text-5xl font-bold text-olimpo-gold font-display tracking-widest uppercase">
          {{ mode === 'login' ? 'Olimpo' : mode === 'register' ? 'Unirse' : 'Recuperar' }}
        </h1>
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <input v-if="mode === 'register'" type="text" placeholder="Nombre de Héroe" v-model="username" required
          class="w-full px-4 py-3 rounded-lg bg-olimpo-marble/20 border border-olimpo-gold/30 text-olimpo-blue placeholder-olimpo-blue/50 focus:outline-none focus:border-olimpo-gold transition-all text-base font-medium" 
/>
        <input type="email" placeholder="Email" v-model="email" required
          class="w-full px-4 py-3 rounded-lg bg-olimpo-marble/20 border border-olimpo-gold/30 text-olimpo-blue placeholder-olimpo-blue/50 focus:outline-none focus:border-olimpo-gold transition-all text-base font-medium" />

        <input v-if="mode !== 'recover'" type="password" placeholder="Contraseña" v-model="password" required
          class="w-full px-4 py-3 rounded-lg bg-olimpo-marble/20 border border-olimpo-gold/30 text-olimpo-blue placeholder-olimpo-blue/50 focus:outline-none focus:border-olimpo-gold transition-all text-base font-medium" />

        <button type="submit" :disabled="loading"
          class="w-full py-3 bg-gradient-to-r from-olimpo-gold to-yellow-600 text-olimpo-blue font-bold rounded-lg shadow-lg hover:scale-[1.02] transition-transform uppercase text-sm tracking-widest">
          {{ loading ? 'Procesando...' : mode === 'login' ? 'Entrar' : mode === 'register' ? 'Registrar' : 'Enviar Enlace' }}
        </button>

        <div class="flex flex-col space-y-2 text-center text-xs text-olimpo-gold font-bold uppercase tracking-wider pt-2">
          <button v-if="mode === 'login'" @click="mode = 'register'" type="button" class="hover:underline">¿No tienes cuenta? Regístrate</button>
          <button v-if="mode === 'login'" @click="mode = 'recover'" type="button" class="hover:underline">Olvidé mi contraseña</button>
          <button v-if="mode !== 'login'" @click="mode = 'login'" type="button" class="hover:underline">Volver al inicio</button>
        </div>
      </form>

      <p v-if="errorMessage" class="mt-4 text-red-600 bg-white/80 p-2 rounded text-center text-xs font-bold uppercase">
        {{ errorMessage }}
      </p>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&display=swap');
.font-display { font-family: 'Cinzel', serif; }
</style>