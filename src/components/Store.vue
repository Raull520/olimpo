<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'

const router = useRouter()
const props = defineProps<{ session: any }>()

// DEFINIMOS UNA INTERFAZ PARA LOS AVATARES
interface PredefinedAvatar {
  id: number;
  category: string;
  image_url: string;
}

const avatars = ref<PredefinedAvatar[]>([])
const loadingAvatars = ref(true)
const uploadingImage = ref(false)
const errorMessage = ref('')
const category = ref('Heroes') // Categoría por defecto
const fileToUpload = ref<File | null>(null)
const uploadProgress = ref(0)

const loadAvatars = async () => {
  if (!props.session?.user?.id) return
  loadingAvatars.value = true
  errorMessage.value = ''
  try {
    const { data, error } = await supabase
      .from('predefined_avatars')
      .select('id, category, image_url')
      .eq('category', category.value) // Cargamos solo la categoría seleccionada
      .order('created_at', { ascending: false })

    if (error) throw error
    if (data) {
      avatars.value = data
    }
  } catch (err: any) {
    console.error('Error cargando avatares:', err.message)
    errorMessage.value = `Error: ${err.message}`
  } finally {
    loadingAvatars.value = false
  }
}

const onFileSelected = (event: any) => {
  if (event.target.files && event.target.files[0]) {
    fileToUpload.value = event.target.files[0]
  }
}

const uploadImage = async (event: any) => { // Añadimos event aquí
  if (!props.session?.user?.id) return
  if (!fileToUpload.value) {
    errorMessage.value = "Selecciona una imagen primero."
    return
  }
  
  uploadingImage.value = true
  errorMessage.value = ''

  try {
    // 1. Preparar el nombre del archivo
    const fileExt = fileToUpload.value.name.split('.').pop()
    const fileName = `${Date.now()}.${fileExt}`
    const filePath = fileName // Lo subimos a la raíz del bucket para evitar líos de carpetas

    // 2. Subir la imagen al bucket
    const { error: uploadError } = await supabase.storage
      .from('predefined-avatars')
      .upload(filePath, fileToUpload.value)

    if (uploadError) {
      console.error("ERROR EN STORAGE:", uploadError)
      throw uploadError
    }

    // 3. OBTENER LA URL PÚBLICA (Esto es lo que faltaba)
    const { data: publicUrlData } = supabase.storage
      .from('predefined-avatars')
      .getPublicUrl(filePath)

    if (!publicUrlData?.publicUrl) {
      throw new Error("No se pudo generar la URL pública")
    }

    console.log("Subida a Storage exitosa:", publicUrlData.publicUrl)

    // 4. Insertar el registro en la Tabla
    const { error: insertError } = await supabase.from('predefined_avatars').insert([
      { 
        category: category.value, 
        image_url: publicUrlData.publicUrl 
      }
    ])

    if (insertError) {
      console.error("ERROR EN TABLA:", insertError)
      throw insertError
    }
    
    // 5. Resetear y recargar
    fileToUpload.value = null
    // Resetear el input de forma segura en Vue
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    if (input) input.value = ''
    
    alert('¡Héroe añadido al almacén!')
    await loadAvatars() 

  } catch (err: any) {
    console.error('Error detallado:', err)
    errorMessage.value = `Error: ${err.message || 'Fallo desconocido'}`
  } finally {
    uploadingImage.value = false
  }
}

const deleteAvatar = async (avatarId: number, imageUrl: string) => {
  if (!props.session?.user?.id) return
  if (!confirm('¿Estás seguro de que quieres borrar este avatar?')) return
  loadingAvatars.value = true // Ocultar galería durante el borrado
  errorMessage.value = ''
  try {
    // 1. Obtener la ruta del archivo a partir de la URL
    // La URL tiene este formato: https://[project_id].supabase.co/storage/v1/object/public/predefined-avatars/[file_path]
    const fileUrl = new URL(imageUrl)
    const filePath = fileUrl.pathname.split('/object/public/predefined-avatars/').pop()
    
    if(!filePath) throw new Error("Ruta de archivo no válida.")

    // 2. Borrar el objeto del bucket
    const { error: deleteStorageError } = await supabase.storage
      .from('predefined-avatars')
      .remove([filePath])

    if (deleteStorageError) throw deleteStorageError

    // 3. Borrar el registro de la base de datos
    const { error: deleteDatabaseError } = await supabase
      .from('predefined_avatars')
      .delete()
      .eq('id', avatarId)

    if (deleteDatabaseError) throw deleteDatabaseError

    alert('¡Avatar borrado con éxito!')
    await loadAvatars() // Recargamos para actualizar la vista

  } catch (err: any) {
    console.error('Error borrando avatar:', err.message)
    errorMessage.value = `Error: ${err.message}`
    await loadAvatars() // Volver a mostrar si hubo error
  }
}

onMounted(() => {
  loadAvatars()
})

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
          <h2 class="text-3xl font-display font-black text-olimpo-blue uppercase tracking-tighter">Almacén del Olimpo</h2>
          <div class="h-1 w-20 bg-olimpo-gold shadow-[0_0_10px_rgba(212,175,55,0.5)] mb-1"></div>
          <p class="text-[10px] font-black text-olimpo-gold uppercase tracking-widest">Gestionar Avatares Predefinidos</p>
        </div>
      </div>
    </header>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <section class="lg:col-span-1 bg-white p-8 border-l-8 border-olimpo-gold shadow-xl space-y-8">
        <h3 class="text-xs font-black text-olimpo-blue uppercase tracking-widest border-l-4 border-olimpo-gold pl-3">Nueva Imagen para {{ category }}</h3>
        <form @submit.prevent="uploadImage" class="space-y-4">
          <div class="border-b border-olimpo-blue/10 pb-2">
            <label class="block text-[9px] font-black text-olimpo-gold uppercase tracking-wider">Imagen (Archivo)</label>
            <input type="file" name="file" required accept="image/png, image/jpeg"
                @change="onFileSelected"
                class="w-full text-xs font-medium p-1 text-olimpo-blue bg-[#F2F2EB]" />
          </div>
          <button type="submit" :disabled="uploadingImage"
            class="w-full py-3 bg-gradient-to-r from-olimpo-gold to-yellow-600 text-white font-bold rounded-lg shadow-lg hover:scale-[1.02] transition-transform uppercase text-[10px] tracking-widest disabled:opacity-50">
            {{ uploadingImage ? `Subiendo... ${uploadProgress}%` : 'Subir Imagen' }}
          </button>
        </form>
         <p v-if="errorMessage" class="text-red-500 text-[9px] font-bold mt-4 text-center uppercase border border-red-100 p-2 bg-red-50">{{ errorMessage }}</p>
      </section>

      <section class="lg:col-span-2 bg-white p-8 border border-olimpo-gold/10 shadow-xl">
        <div class="flex justify-between items-center mb-6">
          <h3 class="text-xs font-black text-olimpo-blue uppercase tracking-widest border-l-4 border-olimpo-gold pl-3">Galería de {{ category }}</h3>
        </div>

        <div v-if="loadingAvatars" class="flex justify-center py-20">
          <div class="animate-spin h-10 w-10 border-4 border-olimpo-gold border-t-transparent rounded-full"></div>
        </div>

        <div v-else class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 bg-[#F2F2EB] p-4 rounded shadow-inner">
          <div v-for="avatar in avatars" :key="avatar.id" class="relative group">
            <div class="aspect-square w-full border-2 border-olimpo-gold/60 shadow-md bg-olimpo-blue overflow-hidden rounded">
              <img :src="avatar.image_url" :alt="`${avatar.category} ${avatar.id}`" class="object-cover h-full w-full" />
            </div>
            <button @click="deleteAvatar(avatar.id, avatar.image_url)" 
                class="absolute top-1 right-1 p-1 bg-red-600 rounded-full opacity-0 group-hover:opacity-100 transition-opacity focus:outline-none">
                 <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
             </button>
          </div>
          <div v-if="avatars.length === 0" class="col-span-full py-20 text-center text-xs font-bold text-olimpo-blue/50 uppercase tracking-widest">No hay imágenes en {{ category }}.</div>
        </div>
      </section>
    </div>

  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&display=swap');
.font-display { font-family: 'Cinzel', serif; }
</style>