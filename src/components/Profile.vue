<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'

const router = useRouter()
const props = defineProps<{ session: any }>()

// DEFINIMOS UNA INTERFAZ PARA EL PERFIL
interface UserProfile {
  username: string;
  email: string;
  peso: number | null;
  altura: number | null;
}

const profile = ref<UserProfile>({
  username: '',
  email: '',
  peso: null,
  altura: null
})

const loadingProfile = ref(true)
const savingField = ref<string | null>(null)
const editStates = ref<Record<string, boolean>>({
  username: false,
  email: false,
  peso: false,
  altura: false
})

// --- LÓGICA DE FORMATO PARA MOSTRAR ---
// En tu <script setup>
const formattedEmail = computed(() => {
  return profile.value.email ? profile.value.email.toLowerCase().trim() : '--'
})

const formattedUsername = computed(() => {
  const name = profile.value.username
  if (!name) return '--'
  // .toUpperCase() a la primera y .toLowerCase() al resto
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase()
})

const formattedPeso = computed(() => {
  if (!profile.value.peso) return '--'
  return `${Number(profile.value.peso).toFixed(2)} KG`
})

const formattedAltura = computed(() => {
  if (!profile.value.altura) return '--'
  return `${Number(profile.value.altura).toFixed(2)} M`
})

// RE-AUTENTICACIÓN
const showAuthModal = ref(false)
const confirmPassword = ref('')
const pendingAction = ref<(() => Promise<void>) | null>(null)
const authError = ref('')
const reAuthenticating = ref(false)

// CALENDARIO
const currentDate = new Date()
const viewMonth = ref(currentDate.getMonth())
const viewYear = ref(currentDate.getFullYear())
const loadingCalendar = ref(false)
const workedDays = ref<Set<string>>(new Set())
const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

// PASSWORD UPDATE
const showPasswordModal = ref(false)
const oldPassword = ref('')
const newPassword = ref('')
const repeatNewPassword = ref('')
const passwordError = ref('')
const changingPassword = ref(false)

const loadProfile = async () => {
  if (!props.session?.user?.id) return;
  loadingProfile.value = true;
  
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*') // Traemos todo para asegurar
      .eq('id', props.session.user.id)
      .single();

    if (error) throw error;
    
    if (data) {
      // Forzamos la reactividad asignando propiedad por propiedad
      profile.value = {
        username: data.username,
        email: data.email,
        peso: data.peso,
        altura: data.altura
      };
    }
  } catch (err: any) {
    console.error('Error cargando perfil:', err.message);
  } finally {
    loadingProfile.value = false;
  }
};

const loadCalendarData = async () => {
  if (!props.session?.user?.id) return
  loadingCalendar.value = true
  workedDays.value.clear()
  try {
    const firstDay = `${viewYear.value}-${(viewMonth.value + 1).toString().padStart(2, '0')}-01`
    const lastDayOfMonth = new Date(viewYear.value, viewMonth.value + 1, 0).getDate()
    const lastDay = `${viewYear.value}-${(viewMonth.value + 1).toString().padStart(2, '0')}-${lastDayOfMonth.toString().padStart(2, '0')}`

    const { data } = await supabase
      .from('workout_logs')
      .select('fecha')
      .eq('user_id', props.session.user.id)
      .gte('fecha', firstDay)
      .lte('fecha', lastDay)

    data?.forEach(log => workedDays.value.add(log.fecha))
  } catch (err) {
    console.error('Error calendario:', err)
  } finally {
    loadingCalendar.value = false
  }
}

onMounted(() => {
  loadProfile()
  loadCalendarData()
})

watch([viewMonth, viewYear], loadCalendarData)

const handleReAuth = async () => {
  reAuthenticating.value = true
  authError.value = ''
  const { error } = await supabase.auth.signInWithPassword({
    email: props.session.user.email,
    password: confirmPassword.value
  })

  if (error) {
    authError.value = "Contraseña incorrecta."
    reAuthenticating.value = false
    return
  }

  if (pendingAction.value) {
    await pendingAction.value()
  }
  showAuthModal.value = false
  reAuthenticating.value = false
  confirmPassword.value = ''
}

const triggerSave = (field: string) => {
  const validField = field as keyof UserProfile;
  if (validField === 'username' || validField === 'email') {
    pendingAction.value = () => saveField(validField)
    showAuthModal.value = true
  } else {
    saveField(validField)
  }
}

const saveField = async (field: keyof UserProfile) => {
  savingField.value = field
  
  // Obtenemos el valor actual del input
  let valueToSave: any = profile.value[field];

  // 1. VALIDACIONES SEGÚN EL CAMPO
  if (typeof valueToSave === 'string') {
    valueToSave = valueToSave.trim();
  }

  // Lógica para PESO (30 - 300 kg, máx 2 decimales)
  if (field === 'peso') {
    const p = parseFloat(valueToSave);
    if (isNaN(p) || p < 30 || p > 300) {
      alert("El peso debe estar entre 30 y 300 kg");
      savingField.value = null;
      return;
    }
    valueToSave = parseFloat(p.toFixed(2));
  }

  // Lógica para ALTURA (1.20 - 2.50 m, máx 2 decimales)
  else if (field === 'altura') {
    const a = parseFloat(valueToSave);
    if (isNaN(a) || a < 1.20 || a > 2.50) {
      alert("La altura debe estar entre 1.20 y 2.50 m");
      savingField.value = null;
      return;
    }
    valueToSave = parseFloat(a.toFixed(2));
  }

  // Lógica para TEXTO (Username y Email siempre a minúsculas para la DB)
  else if (typeof valueToSave === 'string') {
    valueToSave = valueToSave.toLowerCase();
  }

  // 2. ENVÍO A LA BASE DE DATOS
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ [field]: valueToSave })
      .eq('id', props.session.user.id)

    if (error) {
      if (error.code === '23505') throw new Error("Este Nombre de Héroe ya existe.");
      throw error
    }

    // Si cambió el email, actualizamos también en Auth
    if (field === 'email') {
      await supabase.auth.updateUser({ email: valueToSave as string })
      alert("Se ha enviado un correo de confirmación a tu nueva dirección.");
    }
    
    // Cerramos el modo edición y recargamos
    editStates.value[field] = false
    await loadProfile() 
  } catch (err: any) {
    alert(err.message)
    await loadProfile() // Revertimos cambios visuales si falló
  } finally {
    savingField.value = null
  }
}

const handlePasswordUpdate = async () => {
  passwordError.value = ''
  if (newPassword.value !== repeatNewPassword.value) {
    passwordError.value = "Las contraseñas no coinciden."
    return
  }
  
  changingPassword.value = true
  const { error: authErr } = await supabase.auth.signInWithPassword({
    email: props.session.user.email,
    password: oldPassword.value
  })

  if (authErr) {
    passwordError.value = "Contraseña actual incorrecta."
    changingPassword.value = false
    return
  }

  const { error: updateErr } = await supabase.auth.updateUser({ password: newPassword.value })
  if (updateErr) {
    passwordError.value = updateErr.message
  } else {
    alert("¡Contraseña actualizada con éxito!");
    showPasswordModal.value = false
    oldPassword.value = ''
    newPassword.value = ''
    repeatNewPassword.value = ''
  }
  changingPassword.value = false
}

// Calendar helpers
const daysInMonth = computed(() => new Date(viewYear.value, viewMonth.value + 1, 0).getDate())
const firstDayOffset = computed(() => {
  let day = new Date(viewYear.value, viewMonth.value, 1).getDay()
  return day === 0 ? 6 : day - 1
})
const formatDateKey = (day: number) => `${viewYear.value}-${(viewMonth.value + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
const prevMonth = () => { if (viewMonth.value === 0) { viewMonth.value = 11; viewYear.value--; } else viewMonth.value--; }
const nextMonth = () => { if (viewMonth.value === 11) { viewMonth.value = 0; viewYear.value++; } else viewMonth.value++; }

const toggleEdit = (field: string) => {
  editStates.value[field] = !editStates.value[field]
  if (!editStates.value[field]) loadProfile()
}
</script>

<template>
  <div class="min-h-screen bg-[#F2F2EB] p-4 md:p-8 pb-24">
    <header class="flex justify-between items-center mb-10 border-b-2 border-olimpo-gold/20 pb-6">
      <div class="flex items-center space-x-4">
        <button @click="router.push('/')" class="text-olimpo-gold hover:scale-110 transition-transform focus:outline-none">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 border-2 border-olimpo-gold rounded-full p-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h2 class="text-3xl font-display font-black text-olimpo-blue uppercase tracking-tighter">Atributos</h2>
          <div class="h-1 w-20 bg-olimpo-gold shadow-[0_0_10px_rgba(212,175,55,0.5)] mb-1"></div>
          <p class="text-[10px] font-black text-olimpo-gold uppercase tracking-widest">Estado del Héroe</p>
        </div>
      </div>
    </header>

    <div v-if="loadingProfile" class="flex justify-center py-20">
      <div class="animate-spin h-10 w-10 border-4 border-olimpo-gold border-t-transparent rounded-full"></div>
    </div>

    <div v-else-if="profile" class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <section class="lg:col-span-1 bg-white p-8 border-l-8 border-olimpo-blue shadow-xl space-y-8">
        <div class="flex justify-center">
          <div class="h-32 w-32 rounded-full border-4 border-olimpo-gold shadow-2xl bg-olimpo-blue flex items-center justify-center overflow-hidden">
            <span class="text-olimpo-gold font-display text-7xl font-black opacity-20">Ω</span>
          </div>
        </div>

        <div class="space-y-5">
          <div v-for="field in (['username', 'email', 'peso', 'altura'] as const)" :key="field" class="border-b border-olimpo-blue/10 pb-2">
            <label class="block text-[9px] font-black text-olimpo-gold uppercase tracking-wider">
              {{ field === 'username' ? 'Héroe' : field === 'email' ? 'Email' : field === 'peso' ? 'Peso' : 'Altura' }}
            </label>
            
            <div class="flex justify-between items-center mt-1">
              <span v-if="!editStates[field]" class="font-black text-olimpo-blue text-sm uppercase">
                <template v-if="field === 'username'">{{ formattedUsername }}</template>
                <template v-else-if="field === 'email'">{{ formattedEmail }}</template>
                <template v-else-if="field === 'peso'">{{ formattedPeso }}</template>
                <template v-else-if="field === 'altura'">{{ formattedAltura }}</template>
              </span>

              <input v-else v-model="profile[field]" 
                class="flex-1 mr-4 border-b border-olimpo-gold/30 bg-[#F2F2EB] p-1 text-sm font-black text-olimpo-blue outline-none" 
                :type="field === 'peso' || field === 'altura' ? 'number' : 'text'"
                step="0.01"
                :placeholder="field === 'peso' ? 'En kilos' : field === 'altura' ? 'En metros' : ''" />
              
              <div class="flex gap-2">
                <button v-if="!editStates[field]" @click="toggleEdit(field)" class="text-olimpo-blue/30 hover:text-olimpo-gold transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>

                <template v-else>
                  <button @click="toggleEdit(field)" class="text-red-400 text-[9px] font-black uppercase hover:text-red-600">X</button>
                  <button @click="triggerSave(field)" class="text-green-500 text-[9px] font-black uppercase hover:text-green-700">Ok</button>
                </template>
              </div>
            </div>
          </div>
        </div>
        <button @click="showPasswordModal = true" class="w-full py-3 bg-[#F2F2EB] border border-olimpo-gold/20 text-olimpo-gold text-[10px] font-black uppercase tracking-widest hover:bg-olimpo-gold/10 transition-colors">Seguridad</button>
      </section>

      <section class="lg:col-span-2 bg-white p-8 border border-olimpo-gold/10 shadow-xl">
        <div class="flex justify-between items-center mb-6">
          <h3 class="text-xs font-black text-olimpo-blue uppercase tracking-widest border-l-4 border-olimpo-gold pl-3">Crónicas de Entrenamiento</h3>
          <div class="flex items-center space-x-3 bg-[#F2F2EB] border border-olimpo-gold/10 px-3 py-1.5 rounded">
            <button @click="prevMonth" class="text-olimpo-gold hover:scale-110 transition-transform">◄</button>
            <span class="text-xs font-black text-olimpo-blue uppercase w-20 text-center">{{ months[viewMonth] }} {{ viewYear }}</span>
            <button @click="nextMonth" class="text-olimpo-gold hover:scale-110 transition-transform">►</button>
          </div>
        </div>

        <div class="grid grid-cols-7 gap-1 md:gap-1.5 justify-items-center bg-[#F2F2EB] p-4 rounded shadow-inner">
          <div v-for="d in ['L','M','X','J','V','S','D']" :key="d" class="text-[9px] font-black text-olimpo-gold opacity-50">{{ d }}</div>
          <div v-for="n in firstDayOffset" :key="'e-'+n" class="aspect-square w-full max-w-7 opacity-10"></div>
          <div v-for="day in daysInMonth" :key="day" 
            class="aspect-square w-full max-w-7 border border-olimpo-gold/10 rounded-sm transition-all"
            :class="[workedDays.has(formatDateKey(day)) ? 'bg-olimpo-gold shadow-md scale-105' : 'bg-white']">
          </div>
        </div>
      </section>
    </div>

    <div v-if="showAuthModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-olimpo-blue/95 backdrop-blur-md">
       <div class="bg-white p-8 border-t-8 border-olimpo-gold w-full max-w-sm shadow-2xl rounded-b-xl">
          <h3 class="font-display font-black text-olimpo-blue mb-4 uppercase tracking-tighter">Autorizar Cambio</h3>
          <p class="text-[9px] font-bold text-olimpo-blue/60 uppercase mb-4">Introduce tu contraseña para confirmar</p>
          <input v-model="confirmPassword" type="password" placeholder="Contraseña actual" 
            class="w-full p-3 bg-[#F2F2EB] border border-olimpo-gold/20 mb-4 outline-none focus:border-olimpo-gold text-olimpo-blue font-bold" 
            @keyup.enter="handleReAuth" />
          <div class="flex gap-4">
            <button @click="showAuthModal = false" class="flex-1 text-[10px] font-black text-olimpo-blue/50 uppercase hover:text-olimpo-blue transition-colors">Cancelar</button>
            <button @click="handleReAuth" :disabled="reAuthenticating"
              class="flex-1 py-3 bg-olimpo-gold text-white text-[10px] font-black uppercase shadow-lg hover:scale-105 transition-transform disabled:opacity-50">
              {{ reAuthenticating ? 'Validando...' : 'Confirmar' }}
            </button>
          </div>
          <p v-if="authError" class="text-red-500 text-[10px] font-bold mt-4 text-center uppercase border border-red-100 p-2 bg-red-50">{{ authError }}</p>
       </div>
    </div>

    <div v-if="showPasswordModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-olimpo-blue/95 backdrop-blur-md">
       <div class="bg-white p-8 border-t-8 border-olimpo-gold w-full max-w-sm shadow-2xl rounded-b-xl text-center">
          <h3 class="font-display font-black text-olimpo-blue mb-6 uppercase tracking-tighter text-xl">Nueva Contraseña</h3>
          <div class="space-y-3">
            <input v-model="oldPassword" type="password" placeholder="Contraseña Actual" class="w-full p-3 bg-[#F2F2EB] border border-olimpo-gold/20 outline-none focus:border-olimpo-gold text-olimpo-blue font-bold" />
            <input v-model="newPassword" type="password" placeholder="Nueva Contraseña" class="w-full p-3 bg-[#F2F2EB] border border-olimpo-gold/20 outline-none focus:border-olimpo-gold text-olimpo-blue font-bold" />
            <input v-model="repeatNewPassword" type="password" placeholder="Repetir Nueva Contraseña" class="w-full p-3 bg-[#F2F2EB] border border-olimpo-gold/20 outline-none focus:border-olimpo-gold text-olimpo-blue font-bold" />
          </div>
          <div class="flex gap-4 mt-8">
            <button @click="showPasswordModal = false" class="flex-1 text-[10px] font-black text-olimpo-blue/50 uppercase">Cerrar</button>
            <button @click="handlePasswordUpdate" :disabled="changingPassword"
              class="flex-1 py-3 bg-olimpo-gold text-white text-[10px] font-black uppercase shadow-lg hover:scale-105 transition-transform">
              {{ changingPassword ? 'Grabando...' : 'Grabar' }}
            </button>
          </div>
          <p v-if="passwordError" class="text-red-500 text-[10px] font-bold mt-4 uppercase border border-red-100 p-2 bg-red-50">{{ passwordError }}</p>
       </div>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&display=swap');
.font-display { font-family: 'Cinzel', serif; }
</style>