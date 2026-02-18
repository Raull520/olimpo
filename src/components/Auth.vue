<script setup>
import { ref } from 'vue'
import { supabase } from '../lib/supabase'

// ESTADOS DEL COMPONENTE: 'login', 'register', 'recover'
const mode = ref('login') 
const loading = ref(false)
const errorMessage = ref('')

// CAMPOS DEL FORMULARIO
const email = ref('')
const password = ref('')
const peso = ref('')
const altura = ref('')

// FUNCIÓN PRINCIPAL
const handleSubmit = async () => {
  loading.value = true
  errorMessage.value = ''

  try {
    if (mode.value === 'login') {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.value,
        password: password.value,
      })
      if (error) {
        // Validaciones específicas que pediste
        if (error.message.includes("Invalid login credentials")) {
          // Supabase por seguridad no dice si es el correo o la clave, 
          // pero podemos intentar un truco o dar un mensaje claro:
          errorMessage.value = "El correo no está registrado o la contraseña es incorrecta."
        } else {
          errorMessage.value = error.message
        }
      }
    } 
    
    else if (mode.value === 'register') {
      // 1. Registro en Auth
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.value,
        password: password.value,
      })
      if (signUpError) throw signUpError

      // 2. Insertar en nuestra tabla 'profiles' (Peso y Altura)
      if (data.user) {
        const { error: profileError } = await supabase.from('profiles').insert([
          { 
            id: data.user.id, 
            peso: parseFloat(peso.value), 
            altura: parseFloat(altura.value),
            rol: 'heroe' // Rol por defecto
          }
        ])
        if (profileError) throw profileError
        alert('¡Héroe registrado! Ya puedes entrar.')
        mode.value = 'login'
      }
    }

    else if (mode.value === 'recover') {
      const { error } = await supabase.auth.resetPasswordForEmail(email.value)
      if (error) throw error
      alert('Se ha enviado un enlace de recuperación a tu correo.')
      mode.value = 'login'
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
        <h1 class="text-5xl font-bold text-olimpo-gold drop-shadow-sm font-display tracking-widest uppercase">
          {{ mode === 'login' ? 'Olimpo' : mode === 'register' ? 'Unirse' : 'Recuperar' }}
        </h1>
        <p class="text-olimpo-marble/80 text-xs mt-2 uppercase tracking-widest font-semibold">
          {{ mode === 'login' ? 'Entrar al templo' : mode === 'register' ? 'Crea tu leyenda' : 'Recupera tu poder' }}
        </p>
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        
        <input type="email" placeholder="Email" v-model="email" required
          class="w-full px-4 py-3 rounded-lg bg-olimpo-marble/20 border border-olimpo-gold/30 text-olimpo-blue placeholder-olimpo-blue/50 focus:outline-none focus:border-olimpo-gold transition-all" />

        <input v-if="mode !== 'recover'" type="password" placeholder="Contraseña" v-model="password" required
          class="w-full px-4 py-3 rounded-lg bg-olimpo-marble/20 border border-olimpo-gold/30 text-olimpo-blue placeholder-olimpo-blue/50 focus:outline-none focus:border-olimpo-gold transition-all" />

        <div v-if="mode === 'register'" class="grid grid-cols-2 gap-4">
          <input type="number" placeholder="Peso (kg)" v-model="peso" required
            class="w-full px-4 py-3 rounded-lg bg-olimpo-marble/20 border border-olimpo-gold/30 text-olimpo-blue placeholder-olimpo-blue/50 focus:outline-none focus:border-olimpo-gold transition-all" />
          <input type="number" placeholder="Altura (cm)" v-model="altura" required
            class="w-full px-4 py-3 rounded-lg bg-olimpo-marble/20 border border-olimpo-gold/30 text-olimpo-blue placeholder-olimpo-blue/50 focus:outline-none focus:border-olimpo-gold transition-all" />
        </div>

        <button type="submit" :disabled="loading"
          class="w-full py-3 bg-gradient-to-r from-olimpo-gold to-yellow-600 text-olimpo-blue font-bold rounded-lg shadow-lg hover:scale-[1.02] transition-transform uppercase">
          {{ loading ? 'Procesando...' : mode === 'login' ? 'Entrar' : mode === 'register' ? 'Registrar' : 'Enviar Código' }}
        </button>

        <div class="flex flex-col space-y-2 text-center text-xs text-olimpo-gold font-bold uppercase tracking-wider pt-2">
          <button v-if="mode === 'login'" @click="mode = 'register'" type="button" class="hover:underline">¿No tienes cuenta? Regístrate</button>
          <button v-if="mode === 'login'" @click="mode = 'recover'" type="button" class="hover:underline">Olvidé mi contraseña</button>
          <button v-if="mode !== 'login'" @click="mode = 'login'" type="button" class="hover:underline">Volver al Login</button>
        </div>
      </form>

      <p v-if="errorMessage" class="mt-4 text-red-600 bg-white/80 p-2 rounded text-center text-sm font-bold">
        {{ errorMessage }}
      </p>
    </div>
  </div>
</template>