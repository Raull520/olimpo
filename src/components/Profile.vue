<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'

const router = useRouter()
const props = defineProps<{ session: any }>()

interface UserProfile {
  username: string;
  email: string;
  peso: number | null;
  altura: number | null;
  avatar_url: string | null;
  custom_avatar_path: string | null;
}

const profile = ref<UserProfile>({
  username: '',
  email: '',
  peso: null,
  altura: null,
  avatar_url: null,
  custom_avatar_path: null
})

const loadingProfile = ref(true)
const savingField = ref<string | null>(null)
const editStates = ref<Record<string, boolean>>({
  username: false,
  email: false,
  peso: false,
  altura: false
})

// --- AVATAR MODAL ---
const showAvatarModal = ref(false)
const predefinedAvatars = ref<{ id: number; image_url: string }[]>([])
const loadingAvatars = ref(false)
const uploadingCustom = ref(false)
const customFileToUpload = ref<File | null>(null)
const avatarError = ref('')
const savingAvatar = ref(false)

const openAvatarModal = async () => {
  showAvatarModal.value = true
  avatarError.value = ''
  loadingAvatars.value = true
  try {
    const { data, error } = await supabase
      .from('predefined_avatars')
      .select('id, image_url')
      .eq('category', 'Heroes')
      .order('created_at', { ascending: false })
    if (error) throw error
    predefinedAvatars.value = data || []
  } catch (err: any) {
    avatarError.value = `Error cargando imágenes: ${err.message}`
  } finally {
    loadingAvatars.value = false
  }
}

const onCustomFileSelected = (event: any) => {
  if (event.target.files && event.target.files[0]) {
    customFileToUpload.value = event.target.files[0]
  }
}

// Borra la imagen personalizada previa del usuario si existe
const deletePreviousCustomAvatar = async () => {
  if (!profile.value.custom_avatar_path) return
  await supabase.storage
    .from('user-avatars')
    .remove([profile.value.custom_avatar_path])
}

const selectPredefinedAvatar = async (imageUrl: string) => {
  if (!props.session?.user?.id) return
  savingAvatar.value = true
  avatarError.value = ''
  try {
    // Borra imagen personalizada previa si había una
    await deletePreviousCustomAvatar()

    const { error } = await supabase
      .from('profiles')
      .update({ avatar_url: imageUrl, custom_avatar_path: null })
      .eq('id', props.session.user.id)
    if (error) throw error

    profile.value.avatar_url = imageUrl
    profile.value.custom_avatar_path = null
    showAvatarModal.value = false
  } catch (err: any) {
    avatarError.value = `Error: ${err.message}`
  } finally {
    savingAvatar.value = false
  }
}

const uploadCustomAvatar = async () => {
  if (!props.session?.user?.id || !customFileToUpload.value) {
    avatarError.value = 'Selecciona una imagen primero.'
    return
  }
  uploadingCustom.value = true
  avatarError.value = ''
  try {
    // 1. Borra la imagen personalizada previa si existe
    await deletePreviousCustomAvatar()

    // 2. Sube la nueva imagen al bucket user-avatars con path único por usuario
    const fileExt = customFileToUpload.value.name.split('.').pop()
    const filePath = `${props.session.user.id}/avatar.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('user-avatars')
      .upload(filePath, customFileToUpload.value, { upsert: true })
    if (uploadError) throw uploadError

    // 3. Obtiene URL pública
    const { data: publicUrlData } = supabase.storage
      .from('user-avatars')
      .getPublicUrl(filePath)
    if (!publicUrlData?.publicUrl) throw new Error('No se pudo generar la URL pública')

    // 4. Guarda en profiles
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: publicUrlData.publicUrl, custom_avatar_path: filePath })
      .eq('id', props.session.user.id)
    if (updateError) throw updateError

    profile.value.avatar_url = publicUrlData.publicUrl
    profile.value.custom_avatar_path = filePath
    customFileToUpload.value = null
    showAvatarModal.value = false
  } catch (err: any) {
    avatarError.value = `Error: ${err.message}`
  } finally {
    uploadingCustom.value = false
  }
}

// --- FORMATO ---
const formattedEmail = computed(() => {
  return profile.value.email ? profile.value.email.toLowerCase().trim() : '--'
})

const formattedUsername = computed(() => {
  const name = profile.value.username
  if (!name) return '--'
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
      .select('*')
      .eq('id', props.session.user.id)
      .single();
    if (error) throw error;
    if (data) {
      profile.value = {
        username: data.username,
        email: data.email,
        peso: data.peso,
        altura: data.altura,
        avatar_url: data.avatar_url || null,
        custom_avatar_path: data.custom_avatar_path || null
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
  let valueToSave: any = profile.value[field];
  if (typeof valueToSave === 'string') valueToSave = valueToSave.trim();

  if (field === 'peso') {
    const p = parseFloat(valueToSave);
    if (isNaN(p) || p < 30 || p > 300) { alert("El peso debe estar entre 30 y 300 kg"); savingField.value = null; return; }
    valueToSave = parseFloat(p.toFixed(2));
  } else if (field === 'altura') {
    const a = parseFloat(valueToSave);
    if (isNaN(a) || a < 1.20 || a > 2.50) { alert("La altura debe estar entre 1.20 y 2.50 m"); savingField.value = null; return; }
    valueToSave = parseFloat(a.toFixed(2));
  } else if (typeof valueToSave === 'string') {
    valueToSave = valueToSave.toLowerCase();
  }

  try {
    const { error } = await supabase
      .from('profiles')
      .update({ [field]: valueToSave })
      .eq('id', props.session.user.id)
    if (error) {
      if (error.code === '23505') throw new Error("Este Nombre de Héroe ya existe.");
      throw error
    }
    if (field === 'email') {
      await supabase.auth.updateUser({ email: valueToSave as string })
      alert("Se ha enviado un correo de confirmación a tu nueva dirección.");
    }
    editStates.value[field] = false
    await loadProfile()
  } catch (err: any) {
    alert(err.message)
    await loadProfile()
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

        <!-- AVATAR CON BOTÓN EDITAR -->
        <div class="flex flex-col items-center gap-2">
          <div class="h-32 w-32 rounded-full border-4 border-olimpo-gold shadow-2xl bg-olimpo-blue flex items-center justify-center overflow-hidden">
            <img v-if="profile.avatar_url" :src="profile.avatar_url" alt="Avatar" class="object-cover h-full w-full" />
            <span v-else class="text-olimpo-gold font-display text-7xl font-black opacity-20">Ω</span>
          </div>
          <button @click="openAvatarModal"
            class="flex items-center gap-1.5 text-olimpo-blue/40 hover:text-olimpo-gold transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
            <span class="text-[8px] font-black uppercase tracking-widest">Editar imagen</span>
          </button>
        </div>

        <div class="space-y-5">
          <div v-for="field in (['username', 'email', 'peso', 'altura'] as const)" :key="field" class="border-b border-olimpo-blue/10 pb-2">
            <label class="block text-[9px] font-black text-olimpo-gold uppercase tracking-wider">
              {{ field === 'username' ? 'Héroe' : field === 'email' ? 'Email' : field === 'peso' ? 'Peso' : 'Altura' }}
            </label>
            <div class="flex justify-between items-center mt-1">
              <span v-if="!editStates[field]" class="font-black text-olimpo-blue text-sm"
                :class="field !== 'email' ? 'uppercase' : 'lowercase'">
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

    <!-- ===== MODAL AVATAR ===== -->
    <div v-if="showAvatarModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-olimpo-blue/95 backdrop-blur-md">
      <div class="bg-white w-full max-w-2xl shadow-2xl rounded-b-xl border-t-8 border-olimpo-gold max-h-[90vh] flex flex-col">
        <!-- Header modal -->
        <div class="p-6 border-b border-olimpo-gold/10 flex justify-between items-center flex-shrink-0">
          <div>
            <h3 class="font-display font-black text-olimpo-blue uppercase tracking-tighter text-xl">Elige tu Imagen</h3>
            <p class="text-[9px] font-black text-olimpo-gold uppercase tracking-widest mt-1">Almacén del Olimpo · Imágenes de Héroes</p>
          </div>
          <button @click="showAvatarModal = false" class="text-olimpo-blue/30 hover:text-olimpo-blue transition-colors text-2xl font-black leading-none">✕</button>
        </div>

        <div class="overflow-y-auto flex-1 p-6 space-y-6">
          <!-- Galería predefinida -->
          <div>
            <h4 class="text-[9px] font-black text-olimpo-gold uppercase tracking-widest border-l-4 border-olimpo-gold pl-3 mb-4">Galería del Almacén</h4>
            <div v-if="loadingAvatars" class="flex justify-center py-10">
              <div class="animate-spin h-8 w-8 border-4 border-olimpo-gold border-t-transparent rounded-full"></div>
            </div>
            <div v-else-if="predefinedAvatars.length === 0" class="text-center py-8 text-[10px] font-bold text-olimpo-blue/40 uppercase tracking-widest bg-[#F2F2EB] rounded">
              No hay imágenes en el almacén todavía.
            </div>
            <div v-else class="grid grid-cols-4 sm:grid-cols-5 gap-3">
              <button
                v-for="avatar in predefinedAvatars"
                :key="avatar.id"
                @click="selectPredefinedAvatar(avatar.image_url)"
                :disabled="savingAvatar"
                class="group relative aspect-square rounded-full overflow-hidden border-4 border-transparent hover:border-olimpo-gold transition-all shadow-md disabled:opacity-50"
                :class="{ 'border-olimpo-gold ring-2 ring-olimpo-gold/50': profile.avatar_url === avatar.image_url }"
              >
                <img :src="avatar.image_url" class="object-cover h-full w-full group-hover:scale-110 transition-transform" />
                <div v-if="profile.avatar_url === avatar.image_url" class="absolute inset-0 bg-olimpo-gold/20 flex items-center justify-center">
                  <span class="text-white text-lg font-black">✓</span>
                </div>
              </button>
            </div>
          </div>

          <!-- Divisor -->
          <div class="flex items-center gap-4">
            <div class="flex-1 h-px bg-olimpo-gold/20"></div>
            <span class="text-[9px] font-black text-olimpo-gold uppercase tracking-widest">O sube la tuya</span>
            <div class="flex-1 h-px bg-olimpo-gold/20"></div>
          </div>

          <!-- Upload personalizado -->
          <div class="bg-[#F2F2EB] p-4 rounded border border-olimpo-gold/10 space-y-3">
            <h4 class="text-[9px] font-black text-olimpo-blue uppercase tracking-widest">Imagen Personalizada</h4>
            <p class="text-[9px] text-olimpo-blue/50 font-medium">Solo puede haber una imagen personalizada a la vez. Si subes una nueva, la anterior se elimina.</p>
            <input
              type="file"
              name="file"
              accept="image/png, image/jpeg"
              @change="onCustomFileSelected"
              class="w-full text-xs font-medium p-1 text-olimpo-blue bg-white border border-olimpo-gold/20"
            />
            <button
              @click="uploadCustomAvatar"
              :disabled="uploadingCustom || !customFileToUpload"
              class="w-full py-2.5 bg-gradient-to-r from-olimpo-gold to-yellow-600 text-white font-bold text-[10px] uppercase tracking-widest shadow hover:scale-[1.01] transition-transform disabled:opacity-40"
            >
              {{ uploadingCustom ? 'Subiendo...' : 'Subir Imagen Propia' }}
            </button>
          </div>

          <p v-if="avatarError" class="text-red-500 text-[9px] font-bold text-center uppercase border border-red-100 p-2 bg-red-50">{{ avatarError }}</p>
        </div>
      </div>
    </div>

    <!-- MODAL RE-AUTH -->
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

    <!-- MODAL CONTRASEÑA -->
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